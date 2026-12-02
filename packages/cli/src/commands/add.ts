import { readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import type { AssetType } from '@assetbin/core'
import { createCore, ingestFromFile, sha256File } from '@assetbin/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

const EXT_TYPE: Record<string, AssetType> = {
  jpg: 'image',
  jpeg: 'image',
  png: 'image',
  webp: 'image',
  gif: 'image',
  svg: 'image',
  mp4: 'video',
  mov: 'video',
  webm: 'video',
  mkv: 'video',
  mp3: 'audio',
  wav: 'audio',
  aac: 'audio',
  flac: 'audio',
  ogg: 'audio',
  m4a: 'audio',
  ttf: 'font',
  otf: 'font',
  woff: 'font',
  woff2: 'font',
  cube: 'effect',
  glb: 'model3d',
  gltf: 'model3d',
}

export default defineCommand({
  meta: { name: 'add', description: '把本地已有文件收进库（元数据 + 缩略图 + 感知哈希）' },
  args: {
    type: { type: 'string', description: '类型；不给则按扩展名推断（.json 等推断不了的必须给）' },
    category: { type: 'string', description: '二级小类，如 photo / icon / texture / sfx / prop' },
    tag: { type: 'string', description: '标签，逗号分隔' },
    source: { type: 'string', description: '素材来源，如 pexels / mixkit；不给记为 local' },
    license: { type: 'string', description: '许可名称，如 Pexels License；不给记为自有素材' },
    author: { type: 'string', description: '作者 / 摄影者' },
    sourceUrl: { type: 'string', description: '素材原始页面链接' },
    json: { type: 'boolean', default: false, description: '输出 JSON' },
  },
  async run({ args }) {
    const [target] = args._ as string[]
    if (!target) {
      consola.error('用法：assetbin add <文件或目录> [--type video] [--tag 雨,夜]')
      process.exitCode = 1
      return
    }
    const core = await createCore()
    const stat = statSync(target)
    const files = stat.isDirectory()
      ? readdirSync(target)
          .map((f) => path.join(target, f))
          .filter((f) => statSync(f).isFile())
      : [target]

    const tags = (args.tag ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    const results: { file: string; id?: string; deduped?: boolean; error?: string }[] = []
    let ok = 0
    let skipped = 0

    for (const file of files) {
      const ext = path.extname(file).slice(1).toLowerCase()
      const type = (args.type as AssetType | undefined) ?? EXT_TYPE[ext]
      if (!type) {
        results.push({ file, error: `推断不出类型（.${ext}），用 --type 指定` })
        skipped++
        continue
      }
      const title = path.basename(file).replace(/\.[^.]+$/, '')
      try {
        const r = await ingestFromFile(core, {
          type,
          category: args.category ?? (ext === 'svg' ? 'icon' : ext === 'cube' ? 'lut' : undefined),
          title,
          source: args.source ?? 'local',
          sourceId: await sha256File(file),
          license: args.license ?? '自有素材',
          author: args.author,
          sourceUrl: args.sourceUrl,
          tags,
          file,
        })
        results.push({ file, id: r.id, deduped: r.deduped })
        if (r.deduped) skipped++
        else ok++
      } catch (error) {
        results.push({ file, error: String(error).replace(/^Error:\s*/, '') })
        skipped++
      }
    }

    if (args.json) {
      console.log(JSON.stringify({ added: ok, skipped, results }, null, 2))
      return
    }
    for (const r of results) {
      if (r.error) consola.error(`${r.file}  ${r.error}`)
      else if (r.deduped) consola.warn(`${r.file}  已在库（按内容去重跳过）`)
      else consola.success(`${r.file}  → ${r.id}`)
    }
    consola.info(`入库 ${ok} 条，跳过 ${skipped} 条`)
  },
})
