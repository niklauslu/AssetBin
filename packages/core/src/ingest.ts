import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import type { Core } from './core'
import { searchTextOf } from './db/search-text'
import { makeThumbnail, probeMedia } from './media/ffmpeg'
import { pHash } from './media/phash'
import type { AssetType } from './types'

export interface IngestInput {
  type: AssetType
  title: string
  /** 网络来源；本地 add 不带 */
  source?: string
  sourceId?: string
  sourceUrl?: string
  author?: string
  license?: string
  licenseUrl?: string
  tags?: string[]
  /** 远端缩略图；本地生成失败时存它兜底 */
  thumbUrl?: string
  description?: string
}

export interface IngestResult {
  id: string
  path: string | null
  /** (source, source_id) 已在库，跳过下载 */
  deduped: boolean
  phash: string | null
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
}

/** 下载并入库。重复 (source, source_id) 直接跳过。 */
export async function ingestFromUrl(
  core: Core,
  input: IngestInput & { url: string },
): Promise<IngestResult> {
  const existing = findById(core, input.source, input.sourceId)
  if (existing) return { id: existing, path: null, deduped: true, phash: null }
  const res = await fetch(input.url)
  if (!res.ok) throw new Error(`下载失败 ${res.status} ${input.url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  return ingestBuffer(core, input, buf, extFromUrl(input.url))
}

/** 本地文件入库（aicliplib add 用） */
export async function ingestFromFile(
  core: Core,
  input: IngestInput & { file: string },
): Promise<IngestResult> {
  const existing = findById(core, input.source, input.sourceId)
  if (existing) return { id: existing, path: null, deduped: true, phash: null }
  const { readFile } = await import('node:fs/promises')
  const buf = await readFile(input.file)
  return ingestBuffer(core, input, buf, extFromUrl(input.file) ?? 'bin')
}

export async function ingestBuffer(
  core: Core,
  input: IngestInput,
  buf: Buffer,
  extHint?: string,
): Promise<IngestResult> {
  const existing = findById(core, input.source, input.sourceId)
  if (existing) return { id: existing, path: null, deduped: true, phash: null }

  const id =
    input.source && input.sourceId
      ? `${input.source}:${input.sourceId}`
      : `local-${(await sha256Buffer(buf)).slice(0, 12)}`
  const safeId = id.replace(/[^a-zA-Z0-9._-]/g, '-')

  // 先探格式（图片走 sharp，音视频走 ffprobe）
  let ext = extHint ?? ''
  let width: number | null = null
  let height: number | null = null
  let duration: number | null = null
  let fps: number | null = null
  let phash: string | null = null
  let thumbPath: string | null = null
  let mime: string | null = null
  let ratio: string | null = null

  if (input.type === 'image') {
    const img = sharp(buf)
    const meta = await img.metadata()
    ext = ext || (meta.format ?? 'jpg')
    width = meta.width ?? null
    height = meta.height ?? null
    mime = MIME_BY_EXT[ext] ?? `image/${meta.format ?? 'jpeg'}`
    phash = await pHash(buf)
    ratio = ratioOf(width, height)
    thumbPath = await writeThumb(
      core,
      safeId,
      await img.resize(480, null, { withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer(),
    )
  } else {
    const ffprobe = core.ffmpeg.ffprobePath
    const ffmpeg = core.ffmpeg.ffmpegPath
    ext = ext || (input.type === 'audio' ? 'mp3' : 'mp4')
    mime = MIME_BY_EXT[ext] ?? null
    if (ffprobe) {
      const tmpPath = await persistFile(core, input.type, safeId, ext, buf)
      try {
        const meta = await probeMedia(ffprobe, tmpPath)
        width = meta.width
        height = meta.height
        duration = meta.durationSec
        fps = meta.fps
        ratio = ratioOf(width, height)
        if (ffmpeg && input.type === 'video' && meta.durationSec) {
          const at = Math.min(1, meta.durationSec / 2)
          const raw = tmpPath
          const shot = path.join(path.dirname(tmpPath), `${safeId}-shot.png`)
          await makeThumbnail(ffmpeg, raw, shot, at)
          phash = await pHash(shot)
          thumbPath = await writeThumb(
            core,
            safeId,
            await sharp(shot)
              .resize(480, null, { withoutEnlargement: true })
              .jpeg({ quality: 80 })
              .toBuffer(),
          )
          await rm(shot)
        }
        return finish(core, {
          id,
          input,
          path: tmpPath,
          ext,
          width,
          height,
          duration,
          fps,
          ratio,
          phash,
          thumbPath,
          mime,
          size: buf.length,
        })
      } catch (err) {
        // 探测失败也别浪费已下载的文件
        return finish(
          core,
          {
            id,
            input,
            path: tmpPath,
            ext,
            width,
            height,
            duration,
            fps,
            ratio,
            phash,
            thumbPath,
            mime,
            size: buf.length,
          },
          err,
        )
      }
    }
    // 软依赖降级：没 ffprobe，只存文件与哈希
  }

  const finalPath =
    input.type === 'image' ? await persistFile(core, input.type, safeId, ext, buf) : null
  return finish(core, {
    id,
    input,
    path: finalPath,
    ext,
    width,
    height,
    duration,
    fps,
    ratio,
    phash,
    thumbPath,
    mime,
    size: buf.length,
  })
}

function findById(core: Core, source?: string, sourceId?: string): string | null {
  if (!source || !sourceId) return null
  const row = core.db
    .prepare('SELECT id FROM assets WHERE source = ? AND source_id = ?')
    .get(source, sourceId) as { id: string } | undefined
  return row?.id ?? null
}

async function persistFile(
  core: Core,
  type: AssetType,
  safeId: string,
  ext: string,
  buf: Buffer,
): Promise<string> {
  const dir = path.join(core.home, 'media', type)
  await mkdir(dir, { recursive: true })
  const file = path.join(dir, `${safeId}.${ext}`)
  await writeFile(file, buf)
  return file
}

async function writeThumb(core: Core, safeId: string, buf: Buffer): Promise<string> {
  const dir = path.join(core.home, 'media', 'thumb')
  await mkdir(dir, { recursive: true })
  const file = path.join(dir, `${safeId}.jpg`)
  await writeFile(file, buf)
  return file
}

async function rm(file: string): Promise<void> {
  const { unlink } = await import('node:fs/promises')
  await unlink(file).catch(() => {})
}

async function sha256Buffer(buf: Buffer): Promise<string> {
  const { createHash } = await import('node:crypto')
  return createHash('sha256').update(buf).digest('hex')
}

function ratioOf(width: number | null, height: number | null): string | null {
  if (!width || !height) return null
  const r = width / height
  if (Math.abs(r - 16 / 9) < 0.05) return '16:9'
  if (Math.abs(r - 9 / 16) < 0.05) return '9:16'
  if (Math.abs(r - 1) < 0.05) return '1:1'
  if (Math.abs(r - 4 / 3) < 0.05) return '4:3'
  if (Math.abs(r - 3 / 4) < 0.05) return '3:4'
  return `${width}:${height}`
}

interface FinishArgs {
  id: string
  input: IngestInput
  path: string | null
  ext: string
  width: number | null
  height: number | null
  duration: number | null
  fps: number | null
  ratio: string | null
  phash: string | null
  thumbPath: string | null
  mime: string | null
  size: number
}

function finish(core: Core, a: FinishArgs, warn?: unknown): IngestResult {
  const search = searchTextOf({ title: a.input.title, tags: a.input.tags, author: a.input.author })
  const thumb = a.thumbPath ?? a.input.thumbUrl ?? null
  core.db
    .prepare(
      `INSERT INTO assets
        (id, type, category, title, description, path, content, language, mime, size, width, height,
         duration, fps, ratio, source, source_id, source_url, author, license, license_url,
         phash, thumb, colors, extra)
       VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`,
    )
    .run(
      a.id,
      a.input.type,
      null,
      a.input.title,
      a.input.description ?? '',
      a.path,
      a.mime,
      a.size,
      a.width,
      a.height,
      a.duration,
      a.fps,
      a.ratio,
      a.input.source ?? null,
      a.input.sourceId ?? null,
      a.input.sourceUrl ?? null,
      a.input.author ?? null,
      a.input.license ?? null,
      a.input.licenseUrl ?? null,
      a.phash,
      thumb,
    )
  core.db.prepare('INSERT INTO assets_fts (asset_id, search_text) VALUES (?, ?)').run(a.id, search)

  const insertTag = core.db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)')
  const linkTag = core.db.prepare(
    'INSERT OR IGNORE INTO asset_tags (asset_id, tag_id) SELECT ?, id FROM tags WHERE name = ?',
  )
  for (const tag of a.input.tags ?? []) {
    const name = tag.trim()
    if (!name) continue
    insertTag.run(name)
    linkTag.run(a.id, name)
  }

  if (warn) {
    // 探测失败不中断入库，但留痕在 extra 里便于排查
    core.db
      .prepare('UPDATE assets SET extra = ? WHERE id = ?')
      .run(JSON.stringify({ probeError: String(warn) }), a.id)
  }
  return { id: a.id, path: a.path, deduped: false, phash: a.phash }
}

function extFromUrl(url: string): string | undefined {
  const clean = url.split('?')[0] ?? url
  const m = /\.([a-zA-Z0-9]{2,5})$/.exec(clean)
  return m?.[1]?.toLowerCase()
}
