import {
  type AssetType,
  BaseProvider,
  orientationOf,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const API = 'https://api.openverse.org/v1'
/** 仅返回可商用且无传染性（SA）的许可：CC0 / Public Domain Mark / CC-BY */
const COMMERCIAL_LICENSES = 'cc0,pdm,by'

interface OpenverseTag {
  name: string
}

interface OpenverseItem {
  id: string
  title?: string
  url?: string
  thumbnail?: string
  foreign_landing_url?: string
  creator?: string
  license?: string
  license_version?: string
  license_url?: string
  width?: number
  height?: number
  duration?: number
  tags?: OpenverseTag[]
}

interface OpenverseResponse {
  results: OpenverseItem[]
}

export class OpenverseProvider extends BaseProvider {
  readonly id = 'openverse'
  readonly displayName = 'Openverse'
  readonly types: AssetType[] = ['image', 'audio']

  isConfigured(): boolean {
    return true
  }

  configHint(): string {
    return '免 key（自动仅检索 CC0 / PDM / CC-BY 可商用素材）'
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const kind = query.type === 'audio' ? 'audio' : 'image'
    const endpoint = kind === 'audio' ? `${API}/audio/` : `${API}/images/`
    const params = new URLSearchParams({
      q: query.q,
      license: COMMERCIAL_LICENSES,
      page_size: '20',
      page: String(query.page ?? 1),
    })
    if (kind === 'image') {
      const orient = orientationOf(query.ratio)
      if (orient === 'landscape') params.set('aspect_ratio', 'wide')
      else if (orient === 'portrait') params.set('aspect_ratio', 'tall')
      else if (orient === 'square') params.set('aspect_ratio', 'square')
    }

    const res = await fetch(`${endpoint}?${params}`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`Openverse ${res.status} ${res.statusText}`)
    const data = (await res.json()) as OpenverseResponse
    const hits = (data.results ?? []).filter((r) => Boolean(r.url)).map((r) => toHit(r, kind))
    return filterDuration(hits, query)
  }

  async getAsset(id: string, type?: AssetType): Promise<SearchHit> {
    const isAudio = id.startsWith('audio-') || type === 'audio'
    const kind: 'image' | 'audio' = isAudio ? 'audio' : 'image'
    const rawId = id.replace(/^(image|audio)-/, '')
    const endpoint = kind === 'audio' ? `${API}/audio/${rawId}/` : `${API}/images/${rawId}/`
    const res = await fetch(endpoint, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`Openverse 素材 ${id} 不存在（${res.status}）`)
    const item = (await res.json()) as OpenverseItem
    return toHit(item, kind)
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId, hit.type))
    return {
      url: hit.downloadUrl as string,
      license: hit.license ?? 'CC0',
      author: hit.author,
      sourceUrl: hit.sourceUrl,
    }
  }
}

export function formatOpenverseLicense(license?: string, version?: string): string {
  const code = (license ?? '').toLowerCase()
  if (code === 'cc0') return 'CC0 1.0'
  if (code === 'pdm') return 'Public Domain Mark'
  if (code === 'by') return `CC-BY ${version ?? '4.0'}`.trim()
  return license ? `${license.toUpperCase()} ${version ?? ''}`.trim() : 'CC0'
}

function toHit(r: OpenverseItem, kind: 'image' | 'audio'): SearchHit {
  const durationSec = r.duration ? r.duration / 1000 : undefined
  const category =
    kind === 'image' ? 'photo' : durationSec !== undefined && durationSec <= 15 ? 'sfx' : 'bgm'
  return {
    sourceId: `${kind}-${r.id}`,
    type: kind,
    category,
    title: r.title?.trim() || `Openverse ${kind} ${r.id.slice(0, 8)}`,
    width: r.width,
    height: r.height,
    durationSec,
    thumbUrl: r.thumbnail,
    previewUrl: r.url,
    downloadUrl: r.url,
    sourceUrl: r.foreign_landing_url,
    author: r.creator,
    license: formatOpenverseLicense(r.license, r.license_version),
    tags: r.tags
      ?.map((t) => t.name)
      .filter(Boolean)
      .slice(0, 8),
  }
}

function filterDuration(hits: SearchHit[], query: SearchQuery): SearchHit[] {
  const { minDurationSec, maxDurationSec } = query
  if (!minDurationSec && !maxDurationSec) return hits
  return hits.filter((h) => {
    if (h.durationSec === undefined) return true
    return (
      (!minDurationSec || h.durationSec >= minDurationSec) &&
      (!maxDurationSec || h.durationSec <= maxDurationSec)
    )
  })
}
