import {
  type AssetType,
  BaseProvider,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const API = 'https://images-api.nasa.gov'
const NASA_LICENSE = 'Public Domain (NASA)'
const NASA_LICENSE_URL = 'https://www.nasa.gov/nasa-brand-center/images-and-media/'

interface NasaData {
  nasa_id: string
  title?: string
  media_type?: 'image' | 'video' | 'audio'
  photographer?: string
  center?: string
  keywords?: string[]
}

interface NasaItem {
  data?: NasaData[]
  links?: { href: string; rel?: string; render?: string }[]
}

interface NasaSearchResponse {
  collection?: { items?: NasaItem[] }
}

interface NasaAssetResponse {
  collection?: { items?: { href: string }[] }
}

export class NasaProvider extends BaseProvider {
  readonly id = 'nasa'
  readonly displayName = 'NASA Library'
  readonly types: AssetType[] = ['video', 'image', 'audio']

  isConfigured(): boolean {
    return true
  }

  configHint(): string {
    return '免 key（NASA 公版库，无版权限制，免费商用）'
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const mediaType: 'video' | 'image' | 'audio' =
      query.type === 'image' || query.type === 'audio' ? query.type : 'video'
    const params = new URLSearchParams({
      q: query.q,
      media_type: mediaType,
      page_size: '15',
      page: String(query.page ?? 1),
    })

    const res = await fetch(`${API}/search?${params}`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`NASA ${res.status} ${res.statusText}`)
    const data = (await res.json()) as NasaSearchResponse
    const items = data.collection?.items ?? []

    const hits: SearchHit[] = []
    for (const item of items) {
      const d = item.data?.[0]
      if (!d?.nasa_id) continue
      const thumb = item.links?.find((l) => l.rel === 'preview')?.href
      const resolvedType = d.media_type ?? mediaType
      hits.push({
        sourceId: d.nasa_id,
        type: resolvedType,
        category:
          resolvedType === 'video' ? 'archive' : resolvedType === 'audio' ? 'ambience' : 'photo',
        title: d.title?.trim() || d.nasa_id,
        thumbUrl: toHttps(thumb),
        sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(d.nasa_id)}`,
        author: d.photographer || d.center || 'NASA',
        license: NASA_LICENSE,
        tags: d.keywords?.slice(0, 8),
      })
    }
    return hits
  }

  async getAsset(id: string): Promise<SearchHit> {
    const params = new URLSearchParams({ nasa_id: id })
    const res = await fetch(`${API}/search?${params}`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`NASA 素材 ${id} 查询失败（${res.status}）`)
    const data = (await res.json()) as NasaSearchResponse
    const item = data.collection?.items?.[0]
    const d = item?.data?.[0]
    if (!d) throw new Error(`NASA 素材 ${id} 不存在`)
    const thumb = item?.links?.find((l) => l.rel === 'preview')?.href
    const resolvedType = d.media_type ?? 'video'
    return {
      sourceId: d.nasa_id,
      type: resolvedType,
      category:
        resolvedType === 'video' ? 'archive' : resolvedType === 'audio' ? 'ambience' : 'photo',
      title: d.title?.trim() || d.nasa_id,
      thumbUrl: toHttps(thumb),
      sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(d.nasa_id)}`,
      author: d.photographer || d.center || 'NASA',
      license: NASA_LICENSE,
      tags: d.keywords?.slice(0, 8),
    }
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    const res = await fetch(`${API}/asset/${encodeURIComponent(hit.sourceId)}`, {
      headers: { 'User-Agent': USER_AGENT },
    })
    if (!res.ok) throw new Error(`NASA 清单获取失败（${res.status}）`)
    const data = (await res.json()) as NasaAssetResponse
    const hrefs = (data.collection?.items ?? [])
      .map((i) => toHttps(i.href))
      .filter(Boolean) as string[]
    const url = pickNasaFile(hrefs, hit.type)
    if (!url) throw new Error(`NASA 素材 ${hit.sourceId} 没找到可下载的 ${hit.type} 文件`)
    return {
      url,
      license: NASA_LICENSE,
      licenseUrl: NASA_LICENSE_URL,
      author: hit.author ?? 'NASA',
      sourceUrl: hit.sourceUrl,
    }
  }
}

export function pickNasaFile(urls: string[], type: AssetType): string | undefined {
  if (type === 'video') {
    return (
      urls.find((u) => /~medium\.mp4$/i.test(u)) ??
      urls.find((u) => /~large\.mp4$/i.test(u)) ??
      urls.find((u) => /~orig\.mp4$/i.test(u)) ??
      urls.find((u) => /\.mp4$/i.test(u)) ??
      urls.find((u) => /\.mov$/i.test(u))
    )
  }
  if (type === 'audio') {
    return (
      urls.find((u) => /~orig\.mp3$/i.test(u)) ??
      urls.find((u) => /\.mp3$/i.test(u)) ??
      urls.find((u) => /\.wav$/i.test(u)) ??
      urls.find((u) => /\.m4a$/i.test(u))
    )
  }
  return (
    urls.find((u) => /~large\.jpg$/i.test(u)) ??
    urls.find((u) => /~medium\.jpg$/i.test(u)) ??
    urls.find((u) => /~orig\.(jpg|jpeg|png)$/i.test(u)) ??
    urls.find((u) => /\.(jpg|jpeg|png)$/i.test(u))
  )
}

function toHttps(url?: string): string | undefined {
  return url ? url.replace(/^http:\/\//i, 'https://') : undefined
}
