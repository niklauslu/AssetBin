import {
  type AssetType,
  BaseProvider,
  matchesOrientation,
  orientationOf,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const API = 'https://api.si.edu/openaccess/api/v1.0'
const SMITHSONIAN_LICENSE = 'CC0 1.0 (Smithsonian Open Access)'
const SMITHSONIAN_LICENSE_URL = 'https://www.si.edu/openaccess'

export interface SmithsonianMediaResource {
  label?: string
  url?: string
  width?: number
  height?: number
}

export interface SmithsonianMedia {
  id?: string
  type?: string
  usage?: { access?: string }
  width?: number
  height?: number
  content?: string
  thumbnail?: string
  resources?: SmithsonianMediaResource[]
}

export interface SmithsonianRow {
  id: string
  title?: string
  unitCode?: string
  url?: string
  content?: {
    descriptiveNonRepeating?: {
      title?: { content?: string }
      data_source?: string
      record_link?: string
      online_media?: { media?: SmithsonianMedia[] }
    }
    indexedStructured?: {
      object_type?: string[]
      topic?: string[]
      name?: string[]
    }
  }
}

interface SmithsonianSearchResponse {
  response?: { rows?: SmithsonianRow[] }
}

interface SmithsonianContentResponse {
  response?: SmithsonianRow
}

export class SmithsonianProvider extends BaseProvider {
  readonly id = 'smithsonian'
  readonly displayName = 'Smithsonian Open Access'
  readonly types: AssetType[] = ['image']
  override readonly requiresKey = true

  constructor(private apiKey?: string) {
    super()
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey)
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const key = this.requireKey()
    if (query.type && query.type !== 'image') return []

    const pageSize = 24
    const start = ((query.page ?? 1) - 1) * pageSize
    const trimmed = query.q.trim()
    const expr = trimmed
      ? `(${trimmed}) AND online_media_type:Images AND media_usage:CC0`
      : 'online_media_type:Images AND media_usage:CC0'

    const params = new URLSearchParams({
      q: expr,
      rows: String(pageSize),
      start: String(start),
      api_key: key,
    })

    const res = await fetch(`${API}/search?${params}`, {
      headers: { 'User-Agent': USER_AGENT },
    })
    if (!res.ok) throw new Error(`Smithsonian ${res.status} ${res.statusText}`)
    const data = (await res.json()) as SmithsonianSearchResponse
    const rows = data.response?.rows ?? []

    const orientation = orientationOf(query.ratio)
    const hits: SearchHit[] = []
    for (const row of rows) {
      const hit = transformSmithsonianRow(row)
      if (!hit) continue
      if (query.category && hit.category !== query.category) continue
      if (!matchesOrientation(hit, orientation)) continue
      hits.push(hit)
    }
    return hits
  }

  async getAsset(id: string): Promise<SearchHit> {
    const key = this.requireKey()
    const params = new URLSearchParams({ api_key: key })
    const res = await fetch(`${API}/content/${encodeURIComponent(id)}?${params}`, {
      headers: { 'User-Agent': USER_AGENT },
    })
    if (!res.ok) throw new Error(`Smithsonian 素材 ${id} 查询失败（${res.status}）`)
    const data = (await res.json()) as SmithsonianContentResponse
    const hit = data.response ? transformSmithsonianRow(data.response) : undefined
    if (!hit) throw new Error(`Smithsonian 素材 ${id} 不存在或无 CC0 图片`)
    return hit
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId))
    if (!hit.downloadUrl) throw new Error(`Smithsonian 素材 ${hit.sourceId} 缺少图片下载地址`)
    return {
      url: hit.downloadUrl,
      license: SMITHSONIAN_LICENSE,
      licenseUrl: SMITHSONIAN_LICENSE_URL,
      author: hit.author ?? 'Smithsonian Institution',
      sourceUrl: hit.sourceUrl,
    }
  }

  private requireKey(): string {
    if (!this.apiKey) throw new Error('Smithsonian Open Access 未配置 API key')
    return this.apiKey
  }
}

export function pickSmithsonianImage(media: SmithsonianMedia): {
  url?: string
  thumbUrl?: string
  width?: number
  height?: number
} {
  const resources = media.resources ?? []
  const highRes =
    resources.find((r) => r.url && /high-resolution\s+jpeg/i.test(r.label ?? '')) ??
    resources.find((r) => r.url && /\.(jpg|jpeg|png)$/i.test(r.url)) ??
    resources.find((r) => r.url && /screen\s+image/i.test(r.label ?? ''))
  const thumb = resources.find((r) => r.url && /thumbnail/i.test(r.label ?? ''))?.url

  return {
    url: highRes?.url ?? media.content,
    thumbUrl: thumb ?? media.thumbnail ?? media.content,
    width: highRes?.width ?? media.width,
    height: highRes?.height ?? media.height,
  }
}

export function transformSmithsonianRow(row: SmithsonianRow): SearchHit | undefined {
  const dnr = row.content?.descriptiveNonRepeating
  const mediaList = dnr?.online_media?.media ?? []
  // 严格校验 CC0 许可与图片类型，避免混入仅元数为 CC0 但图片受限的藏品
  const cc0Image = mediaList.find(
    (m) => m.type === 'Images' && m.usage?.access?.toUpperCase() === 'CC0',
  )
  if (!cc0Image) return undefined

  const picked = pickSmithsonianImage(cc0Image)
  if (!picked.url) return undefined

  const indexed = row.content?.indexedStructured
  const objectTypes = indexed?.object_type ?? []
  const topics = indexed?.topic ?? []
  const isPhoto = [...objectTypes, ...topics].some((v) =>
    /\bphoto(graph|graphs|graphy)?\b/i.test(v),
  )

  const tags = [...objectTypes, ...topics]
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8)

  const title = row.title?.trim() || dnr?.title?.content?.trim() || row.id
  const author = indexed?.name?.[0]?.trim() || dnr?.data_source?.trim() || 'Smithsonian Institution'
  const sourceUrl =
    dnr?.record_link ||
    (row.url ? `https://www.si.edu/object/${encodeURIComponent(row.url)}` : undefined)

  return {
    sourceId: row.id,
    type: 'image',
    category: isPhoto ? 'photo' : 'artwork',
    title,
    width: picked.width,
    height: picked.height,
    thumbUrl: picked.thumbUrl,
    previewUrl: cc0Image.content ?? picked.url,
    downloadUrl: picked.url,
    sourceUrl,
    author,
    license: SMITHSONIAN_LICENSE,
    tags: tags.length > 0 ? tags : undefined,
  }
}
