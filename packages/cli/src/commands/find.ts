import { createCore, findAssets } from '@assetbin/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'find', description: '查本地库（不联网）' },
  args: {
    type: {
      type: 'string',
      description: '限定类型：image / video / audio / font / effect / model3d / code',
    },
    category: {
      type: 'string',
      description: '二级小类：photo / icon / texture / hdri / broll / archive / bgm / sfx 等',
    },
    ratio: { type: 'string', description: '比例：16:9 / 9:16 / 1:1' },
    dur: { type: 'string', description: '时长秒数区间：10-30 / 10- / -30' },
    tag: { type: 'string', description: '标签（精确匹配）' },
    limit: { type: 'string', description: '条数上限，默认 50' },
    json: {
      type: 'boolean',
      default: false,
      description: '输出 JSON（给程序用，path 为绝对路径）',
    },
  },
  async run({ args }) {
    const [q] = args._ as string[]
    const core = await createCore()

    let durMin: number | undefined
    let durMax: number | undefined
    if (args.dur) {
      const m = /^(\d+(?:\.\d+)?)?-(\d+(?:\.\d+)?)?$/.exec(args.dur)
      if (!m) {
        consola.error('--dur 格式：min-max / min- / -max，如 --dur 10-30')
        process.exitCode = 1
        return
      }
      durMin = m[1] ? Number(m[1]) : undefined
      durMax = m[2] ? Number(m[2]) : undefined
    }

    const { items, total } = findAssets(core, {
      q,
      type: args.type,
      category: args.category,
      ratio: args.ratio,
      durMin,
      durMax,
      tag: args.tag,
      limit: args.limit ? Number(args.limit) : undefined,
    })

    if (args.json) {
      console.log(
        JSON.stringify(
          {
            q: q ?? null,
            total,
            items: items.map(({ row, tags }) => ({
              id: row.id,
              type: row.type,
              category: row.category ?? null,
              title: row.title,
              path: row.path,
              duration: row.duration,
              width: row.width,
              height: row.height,
              ratio: row.ratio,
              source: row.source,
              license: row.license,
              phash: row.phash,
              thumb: row.thumb,
              tags,
            })),
          },
          null,
          2,
        ),
      )
      return
    }

    if (total === 0) {
      consola.warn('本地库没有命中。上网补库：assetbin search <关键词> --json')
      return
    }
    consola.info(`命中 ${total} 条`)
    for (const { row, tags } of items) {
      const dim = [
        row.width && row.height ? `${row.width}×${row.height}` : null,
        row.duration ? `${Math.round(row.duration as number)}s` : null,
      ]
        .filter(Boolean)
        .join(' · ')
      consola.log(
        `  ${row.id}  ${row.title}  ${dim}${tags.length > 0 ? `  #${tags.join(' #')}` : ''}`,
      )
      if (row.path) consola.log(`    ${row.path}`)
    }
    consola.log(`取用：assetbin get <id>　详情：assetbin info <id>`)
  },
})
