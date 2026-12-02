import {
  type AssetType,
  BaseProvider,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const API = 'https://api.fontsource.org/v1/fonts'

interface FontListItem {
  id: string
  family: string
  subsets: string[]
  weights: number[]
  styles: string[]
  defSubset: string
  category: string
  license: string
  type: string
}

interface FontDetail extends FontListItem {
  variants?: Record<
    string,
    Record<string, Record<string, { url?: { ttf?: string; woff2?: string; woff?: string } }>>
  >
}

export class FontsourceProvider extends BaseProvider {
  readonly id = 'fontsource'
  readonly displayName = 'Fontsource'
  readonly types: AssetType[] = ['font']

  private catalogCache: FontListItem[] | null = null

  isConfigured(): boolean {
    return true
  }

  configHint(): string {
    return '免 key（覆盖全套 Google Fonts 与开源字体，OFL / Apache-2.0 可商用）'
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const catalog = await this.loadCatalog()
    const terms = query.q.trim().toLowerCase().split(/\s+/).filter(Boolean)

    const matched = catalog.filter((f) => {
      if (query.category && mapFontCategory(f.category) !== query.category) return false
      if (terms.length === 0) return true
      const hay = `${f.family} ${f.id} ${f.category} ${f.subsets.join(' ')}`.toLowerCase()
      return terms.every((t) => hay.includes(t))
    })

    const page = query.page ?? 1
    const size = 20
    return matched.slice((page - 1) * size, page * size).map((f) => ({
      sourceId: f.id,
      type: 'font',
      category: mapFontCategory(f.category),
      title: `${f.family} (${f.category})`,
      sourceUrl: `https://fontsource.org/fonts/${encodeURIComponent(f.id)}`,
      license: f.license || 'OFL-1.1',
      tags: [f.category, ...f.subsets.slice(0, 4)],
    }))
  }

  async getAsset(id: string): Promise<SearchHit> {
    const res = await fetch(`${API}/${encodeURIComponent(id)}`, {
      headers: { 'User-Agent': USER_AGENT },
    })
    if (!res.ok) throw new Error(`Fontsource 字体 ${id} 不存在（${res.status}）`)
    const font = (await res.json()) as FontDetail
    const url = pickFontUrl(font)
    if (!url) throw new Error(`Fontsource 字体 ${id} 没有可用下载文件`)
    return {
      sourceId: font.id,
      type: 'font',
      category: mapFontCategory(font.category),
      title: `${font.family} (${font.category})`,
      downloadUrl: url,
      sourceUrl: `https://fontsource.org/fonts/${encodeURIComponent(font.id)}`,
      license: font.license || 'OFL-1.1',
      tags: [font.category, ...font.subsets.slice(0, 4)],
    }
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId))
    return {
      url: hit.downloadUrl as string,
      license: hit.license ?? 'OFL-1.1',
      sourceUrl: hit.sourceUrl,
    }
  }

  private async loadCatalog(): Promise<FontListItem[]> {
    if (this.catalogCache) return this.catalogCache
    const res = await fetch(API, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`Fontsource ${res.status} ${res.statusText}`)
    this.catalogCache = (await res.json()) as FontListItem[]
    return this.catalogCache
  }
}

function mapFontCategory(raw: string): string {
  const s = raw.toLowerCase()
  if (s.includes('sans')) return 'sans'
  if (s.includes('mono')) return 'mono'
  if (s.includes('serif')) return 'serif'
  if (s.includes('display')) return 'display'
  if (s.includes('handwriting')) return 'handwriting'
  return 'sans'
}

/** 优先挑 Regular (400) normal 默认字符集的 TTF（FFmpeg drawtext 与系统安装最兼容），否则回退 woff2 */
export function pickFontUrl(font: FontDetail): string | undefined {
  const variants = font.variants
  if (!variants) return undefined
  const weightKey = variants['400'] ? '400' : Object.keys(variants)[0]
  if (!weightKey) return undefined
  const styles = variants[weightKey]
  if (!styles) return undefined
  const styleKey = styles.normal ? 'normal' : Object.keys(styles)[0]
  if (!styleKey) return undefined
  const subsets = styles[styleKey]
  if (!subsets) return undefined
  const subsetKey =
    (font.defSubset && subsets[font.defSubset] ? font.defSubset : undefined) ??
    (subsets.latin ? 'latin' : Object.keys(subsets)[0])
  if (!subsetKey) return undefined
  const urls = subsets[subsetKey]?.url
  return urls?.ttf ?? urls?.woff2 ?? urls?.woff
}
