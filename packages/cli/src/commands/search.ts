import { createCore } from '@assetbin/core'
import { type AssetType, createProviders, type SearchHit } from '@assetbin/providers'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'search', description: '上网搜素材（多来源并列），不动本地库' },
  args: {
    type: {
      type: 'string',
      description: '限定类型：image / video / audio / font / effect / model3d',
    },
    category: {
      type: 'string',
      description:
        '二级小类：photo / icon / texture / hdri / broll / archive / bgm / sfx / prop 等',
    },
    ratio: { type: 'string', description: '画面比例：16:9 / 9:16 / 1:1' },
    source: { type: 'string', description: '只搜某个来源，如 pexels / openverse / iconify' },
    json: { type: 'boolean', default: false, description: '输出 JSON（给程序用）' },
  },
  async run({ args }) {
    const [q] = args._ as string[]
    if (!q) {
      consola.error('用法：assetbin search <关键词> [--type video] [--source pexels] [--json]')
      process.exitCode = 1
      return
    }
    const core = await createCore()
    const type = args.type as AssetType | undefined
    const providers = createProviders(core.config).filter(
      (p) => !args.source || p.id === args.source,
    )

    const usable = providers.filter((p) => p.isConfigured() && (!type || p.types.includes(type)))
    const skipped = providers.filter((p) => !usable.includes(p))

    interface SourceResult {
      id: string
      displayName: string
      configured: boolean
      hint: string
      error: string | null
      hits: SearchHit[]
      unsupported?: boolean
    }

    const sources: SourceResult[] = await Promise.all(
      usable.map(async (p) => {
        try {
          const rawHits = await p.search({ q, type, category: args.category, ratio: args.ratio })
          const hits = args.category
            ? rawHits.filter((h) => !h.category || h.category === args.category)
            : rawHits
          return {
            id: p.id,
            displayName: p.displayName,
            configured: true,
            hint: '',
            error: null,
            hits,
          }
        } catch (error) {
          return {
            id: p.id,
            displayName: p.displayName,
            configured: true,
            hint: '',
            error: String(error).replace(/^Error:\s*/, ''),
            hits: [] as SearchHit[],
          }
        }
      }),
    )
    for (const p of skipped) {
      sources.push({
        id: p.id,
        displayName: p.displayName,
        configured: p.isConfigured(),
        hint: p.isConfigured()
          ? `不支持 ${type} 类型（支持：${p.types.join('/')}）`
          : p.configHint(),
        error: null,
        hits: [],
        unsupported: p.isConfigured() && Boolean(type) && !p.types.includes(type as never),
      })
    }

    if (args.json) {
      console.log(JSON.stringify({ q, type, sources }, null, 2))
      return
    }

    let total = 0
    for (const s of sources) {
      if (!s.configured) {
        consola.warn(`${s.displayName}  未配置，已跳过 → ${s.hint}`)
        continue
      }
      if (s.unsupported) {
        consola.log(`− ${s.displayName}  ${s.hint}`)
        continue
      }
      if (s.error) {
        consola.error(`${s.displayName}  搜索失败：${s.error}`)
        continue
      }
      total += s.hits.length
      consola.info(`${s.displayName}  ${s.hits.length} 条`)
      for (const h of s.hits.slice(0, 8)) {
        const dim = [
          h.width && h.height ? `${h.width}×${h.height}` : null,
          h.durationSec ? `${Math.round(h.durationSec)}s` : null,
        ]
          .filter(Boolean)
          .join(' · ')
        consola.log(`  ${s.id}:${h.sourceId}  ${h.title}  ${dim}  [${h.license ?? '许可未知'}]`)
      }
      if (s.hits.length > 8) consola.log(`  … 其余 ${s.hits.length - 8} 条见 --json`)
    }
    if (total === 0) {
      consola.warn('没有搜到结果。换个更短的关键词，或检查来源配置：assetbin doctor')
    } else {
      const first = sources.find((s) => s.hits.length > 0)?.hits[0]
      const firstRef = first ? sources.find((s) => s.hits.includes(first))?.id : undefined
      if (first && firstRef) consola.success(`入库：assetbin fetch ${firstRef}:${first.sourceId}`)
    }
  },
})
