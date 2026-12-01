import { copyFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { createCore, getAssetDetail } from '@aicliplib/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'get', description: '取素材：默认打印绝对路径，--out 复制到目录' },
  args: {
    out: { type: 'string', description: '复制到该目录（保留原文件名）' },
    json: { type: 'boolean', default: false, description: '输出 JSON' },
  },
  async run({ args }) {
    const [id] = args._ as string[]
    if (!id) {
      consola.error('用法：aicliplib get <id> [--out <dir>]')
      process.exitCode = 1
      return
    }
    const core = await createCore()
    const found = getAssetDetail(core, id)
    if (!found) {
      consola.error(`库里没有 ${id}。先查：aicliplib find <关键词> --json`)
      process.exitCode = 1
      return
    }
    const p = found.row.path as string | null
    if (!p) {
      consola.warn('这是文本素材（code/transition），正文在 content 字段，用 info 查看')
      process.exitCode = 1
      return
    }

    if (args.out) {
      mkdirSync(args.out, { recursive: true })
      const dest = path.join(args.out, path.basename(p))
      copyFileSync(p, dest)
      if (args.json) console.log(JSON.stringify({ id, path: dest, copied: true }, null, 2))
      else consola.success(`已复制到 ${dest}`)
      return
    }
    if (args.json)
      console.log(
        JSON.stringify(
          { id, path: p, license: found.row.license, source: found.row.source },
          null,
          2,
        ),
      )
    else consola.log(p)
  },
})
