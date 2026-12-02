import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import type { Core } from './core'
import { searchTextOf } from './db/search-text'
import { makeThumbnail, probeMedia } from './media/ffmpeg'
import { pHash } from './media/phash'
import type { AssetType } from './types'
import { APP_VERSION } from './version'

export interface IngestInput {
  type: AssetType
  /** 二级小类，如 photo / icon / texture / broll / bgm / sfx / prop */
  category?: string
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
  svg: 'image/svg+xml',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  ogv: 'video/ogg',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
  ttf: 'font/ttf',
  otf: 'font/otf',
  woff2: 'font/woff2',
  woff: 'font/woff',
  json: 'application/json',
  lottie: 'application/json',
  cube: 'text/plain',
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
  fbx: 'application/octet-stream',
  blend: 'application/octet-stream',
}

const DEFAULT_EXT_BY_TYPE: Record<AssetType, string> = {
  image: 'jpg',
  video: 'mp4',
  audio: 'mp3',
  font: 'ttf',
  effect: 'json',
  model3d: 'glb',
  code: 'txt',
}

const DOWNLOAD_HEADERS = {
  'User-Agent': `AssetBin/${APP_VERSION} (https://github.com/niklauslu/AssetBin)`,
}

/** 下载并入库。重复 (source, source_id) 直接跳过。 */
export async function ingestFromUrl(
  core: Core,
  input: IngestInput & { url: string },
): Promise<IngestResult> {
  const existing = findById(core, input.source, input.sourceId)
  if (existing) return { id: existing, path: null, deduped: true, phash: null }
  const res = await fetch(input.url, { headers: DOWNLOAD_HEADERS })
  if (!res.ok) throw new Error(`下载失败 ${res.status} ${input.url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  const ext = extFromUrl(input.url) ?? extFromContentType(res.headers.get('content-type'))
  return ingestBuffer(core, input, buf, ext)
}

/** 本地文件入库（assetbin add 用） */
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

  const fileHash = await sha256Buffer(buf)
  const id =
    input.source && input.sourceId
      ? `${input.source}:${input.sourceId}`
      : `local-${fileHash.slice(0, 12)}`
  const safeId = id.replace(/[^a-zA-Z0-9._-]/g, '-')

  let ext = extHint ?? ''
  let width: number | null = null
  let height: number | null = null
  let duration: number | null = null
  let fps: number | null = null
  let phash: string | null = null
  let thumbPath: string | null = null
  let mime: string | null = null
  let ratio: string | null = null
  let warn: unknown

  if (input.type === 'image') {
    const isSvg = ext === 'svg' || looksLikeSvg(buf)
    if (isSvg) ext = 'svg'
    try {
      const img = sharp(buf)
      const meta = await img.metadata()
      ext = ext || (meta.format ?? 'jpg')
      width = meta.width ?? null
      height = meta.height ?? null
      mime = MIME_BY_EXT[ext] ?? `image/${meta.format ?? 'jpeg'}`
      ratio = ratioOf(width, height)
      const thumbBuf = isSvg
        ? await sharp(buf, { density: 144 })
            .resize(480, 480, { fit: 'inside', withoutEnlargement: false })
            .flatten({ background: '#18191c' })
            .jpeg({ quality: 85 })
            .toBuffer()
        : await img.resize(480, null, { withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer()
      phash = await pHash(isSvg ? thumbBuf : buf)
      thumbPath = await writeThumb(core, safeId, thumbBuf)
    } catch (err) {
      ext = ext || 'jpg'
      mime = MIME_BY_EXT[ext] ?? 'image/jpeg'
      phash = fileHash.slice(0, 16)
      warn = err
    }
    const finalPath = await persistFile(core, input.type, safeId, ext, buf)
    return finish(
      core,
      {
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
      },
      warn,
    )
  }

  if (input.type === 'video' || input.type === 'audio') {
    const ffprobe = core.ffmpeg.ffprobePath
    const ffmpeg = core.ffmpeg.ffmpegPath
    ext = ext || DEFAULT_EXT_BY_TYPE[input.type]
    mime = MIME_BY_EXT[ext] ?? null
    const finalPath = await persistFile(core, input.type, safeId, ext, buf)
    if (ffprobe) {
      try {
        const meta = await probeMedia(ffprobe, finalPath)
        width = meta.width
        height = meta.height
        duration = meta.durationSec
        fps = meta.fps
        ratio = ratioOf(width, height)
        if (ffmpeg && input.type === 'video' && meta.durationSec) {
          const at = Math.min(1, meta.durationSec / 2)
          const shot = path.join(path.dirname(finalPath), `${safeId}-shot.png`)
          await makeThumbnail(ffmpeg, finalPath, shot, at)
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
      } catch (err) {
        warn = err
      }
    }
    if (!phash && input.type === 'audio') phash = fileHash.slice(0, 16)
    return finish(
      core,
      {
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
      },
      warn,
    )
  }

  // font / effect 等非音视频文件直接落盘并按文件哈希去重
  ext = ext || DEFAULT_EXT_BY_TYPE[input.type] || 'bin'
  mime = MIME_BY_EXT[ext] ?? 'application/octet-stream'
  const finalPath = await persistFile(core, input.type, safeId, ext, buf)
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
    phash: fileHash.slice(0, 16),
    thumbPath,
    mime,
    size: buf.length,
  })
}

function looksLikeSvg(buf: Buffer): boolean {
  const head = buf.subarray(0, 256).toString('utf8').trimStart()
  return head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))
}

function extFromContentType(ct: string | null): string | undefined {
  if (!ct) return undefined
  const base = ct.split(';')[0]?.trim().toLowerCase() ?? ''
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/ogg': 'ogv',
    'audio/mpeg': 'mp3',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/flac': 'flac',
    'font/ttf': 'ttf',
    'font/otf': 'otf',
    'font/woff2': 'woff2',
    'font/woff': 'woff',
    'application/json': 'json',
  }
  return map[base]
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
      a.input.category ?? null,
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
  const m = /\.([a-zA-Z0-9]{2,6})$/.exec(clean)
  return m?.[1]?.toLowerCase()
}
