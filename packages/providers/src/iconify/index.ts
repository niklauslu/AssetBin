import {
  type AssetType,
  BaseProvider,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const API = 'https://api.iconify.design'

const SAFE_SPDX = new Set([
  'MIT',
  'Apache-2.0',
  'ISC',
  'CC0-1.0',
  'CC-BY-4.0',
  'CC-BY-3.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'MPL-2.0',
  '0BSD',
  'Unlicense',
])

interface IconifyCollection {
  name?: string
  author?: { name?: string; url?: string }
  license?: { title?: string; spdx?: string; url?: string }
  height?: number
}

interface IconifySearchResponse {
  icons?: string[]
  collections?: Record<string, IconifyCollection>
}

export class IconifyProvider extends BaseProvider {
  readonly id = 'iconify'
  readonly displayName = 'Iconify'
  readonly types: AssetType[] = ['image']

  isConfigured(): boolean {
    return true
  }

  configHint(): string {
    return '免 key（30 万+ 开源 SVG 图标，自动仅保留 MIT / Apache / CC0 / CC-BY）'
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    if (query.category && query.category !== 'icon') return []
    const params = new URLSearchParams({
      query: query.q,
      limit: '24',
    })
    const res = await fetch(`${API}/search?${params}`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`Iconify ${res.status} ${res.statusText}`)
    const data = (await res.json()) as IconifySearchResponse
    const collections = data.collections ?? {}

    const hits: SearchHit[] = []
    for (const full of data.icons ?? []) {
      const [prefix, name] = full.split(':')
      if (!prefix || !name) continue
      const col = collections[prefix]
      const spdx = col?.license?.spdx ?? ''
      if (spdx && !SAFE_SPDX.has(spdx)) continue
      const svgUrl = `${API}/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg`
      hits.push({
        sourceId: `${prefix}/${name}`,
        type: 'image',
        category: 'icon',
        title: `${name} (${col?.name ?? prefix})`,
        width: col?.height ?? 24,
        height: col?.height ?? 24,
        thumbUrl: svgUrl,
        previewUrl: svgUrl,
        downloadUrl: svgUrl,
        sourceUrl: `https://icon-sets.iconify.design/${prefix}/${name}/`,
        author: col?.author?.name ?? col?.name,
        license: spdx || col?.license?.title || 'MIT',
        tags: [prefix, 'icon', 'svg'],
      })
    }
    return hits
  }

  async getAsset(id: string): Promise<SearchHit> {
    const slash = id.indexOf('/')
    if (slash <= 0 || slash === id.length - 1) {
      throw new Error(`Iconify id 格式应为 <prefix>/<name>，例如 lucide/cloud-rain`)
    }
    const prefix = id.slice(0, slash)
    const name = id.slice(slash + 1)
    let col: IconifyCollection | undefined
    try {
      const res = await fetch(`${API}/collections?prefixes=${encodeURIComponent(prefix)}`, {
        headers: { 'User-Agent': USER_AGENT },
      })
      if (res.ok) {
        const map = (await res.json()) as Record<string, IconifyCollection>
        col = map[prefix]
      }
    } catch {
      // 元数据拉取失败时仍可按确定性 SVG URL 下载
    }
    const svgUrl = `${API}/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg`
    return {
      sourceId: id,
      type: 'image',
      category: 'icon',
      title: `${name} (${col?.name ?? prefix})`,
      width: col?.height ?? 24,
      height: col?.height ?? 24,
      thumbUrl: svgUrl,
      previewUrl: svgUrl,
      downloadUrl: svgUrl,
      sourceUrl: `https://icon-sets.iconify.design/${prefix}/${name}/`,
      author: col?.author?.name ?? col?.name,
      license: col?.license?.spdx ?? col?.license?.title ?? 'MIT',
      tags: [prefix, 'icon', 'svg'],
    }
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId))
    return {
      url: hit.downloadUrl as string,
      license: hit.license ?? 'MIT',
      author: hit.author,
      sourceUrl: hit.sourceUrl,
    }
  }
}
