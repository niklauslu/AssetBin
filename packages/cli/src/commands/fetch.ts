import { createCore, ingestFromUrl } from '@assetbin/core'
import { createProviders, type SearchHit } from '@assetbin/providers'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'fetch', description: '下载素材入库（含元数据、缩略图、感知哈希、许可留痕）' },
  args: {
    json: { type: 'boolean', default: false, description: '输出 JSON' },
  },
  async run({ args }) {
    const [ref] = args._ as string[]
    if (!ref?.includes(':')) {
      consola.error('用法：assetbin fetch <provider:id>   如 assetbin fetch pexels:12345')
      process.exitCode = 1
      return
    }
    const sep = ref.indexOf(':')
    const providerId = ref.slice(0, sep)
    const assetId = ref.slice(sep + 1)

    const core = await createCore()
    const providers = createProviders(core.config)
    const provider = providers.find((p) => p.id === providerId)
    if (!provider) {
      consola.error(`未知来源：${providerId}（已接入：${providers.map((p) => p.id).join(' / ')}）`)
      process.exitCode = 1
      return
    }

    let hit: SearchHit
    try {
      hit = await provider.getAsset(assetId)
    } catch (error) {
      consola.error(`获取失败：${error instanceof Error ? error.message : error}`)
      process.exitCode = 1
      return
    }
    const resolved = await provider.resolve(hit)

    if (!args.json) consola.start(`下载中：${resolved.url}`)
    const result = await ingestFromUrl(core, {
      url: resolved.url,
      type: hit.type,
      category: hit.category,
      title: hit.title,
      source: provider.id,
      sourceId: hit.sourceId,
      sourceUrl: resolved.sourceUrl,
      author: resolved.author,
      license: resolved.license,
      licenseUrl: resolved.licenseUrl,
      tags: hit.tags,
      thumbUrl: hit.thumbUrl,
    })

    if (args.json) {
      console.log(JSON.stringify(result, null, 2))
      return
    }
    if (result.deduped) {
      consola.warn(`已在库中，跳过重复下载：${result.id}`)
      return
    }
    const commercial =
      /CC0|Public Domain|PDM|CC[\s-]BY|OFL|MIT|Apache|ISC|BSD|Unlicense|Pexels|Pixabay|Mixkit/i.test(
        resolved.license,
      )
        ? '可商用'
        : '注意许可限制'
    consola.success(`已入库 ${result.id}`)
    consola.log(`  路径  ${result.path ?? '（详情见 info）'}`)
    consola.log(
      `  许可  ${resolved.license} · ${commercial}${resolved.author ? ` · 作者 ${resolved.author}` : ''}`,
    )
    consola.log(`  查库  assetbin find "${hit.title.slice(0, 12)}" --json`)
  },
})
