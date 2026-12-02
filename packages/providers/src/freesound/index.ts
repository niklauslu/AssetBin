import {
  type AssetType,
  BaseProvider,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const API = 'https://freesound.org/apiv2'
const FIELDS = 'id,name,tags,duration,license,username,url,previews,images,type,filesize'
const COMMERCIAL_FILTER = 'license:("Creative Commons 0" OR "Attribution")'

export interface FreesoundItem {
  id: number
  name: string
  url?: string
  tags?: string[]
  duration?: number
  license?: string
  username?: string
  filesize?: number
  previews?: Record<string, string>
  images?: {
    waveform_m?: string
    waveform_l?: string
  }
}

interface FreesoundSearchResponse {
  results?: FreesoundItem[]
}

export class FreesoundProvider extends BaseProvider {
  readonly id = 'freesound'
  readonly displayName = 'Freesound'
  readonly types: AssetType[] = ['audio']
  override readonly requiresKey = true

  constructor(private token?: string) {
    super()
  }

  isConfigured(): boolean {
    return Boolean(this.token)
  }

  override configHint(): string {
    return 'assetbin config set providers.freesound.token <key>'
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const token = this.requireToken()
    if (query.type && query.type !== 'audio') return []

    const filters = [COMMERCIAL_FILTER]
    if (query.minDurationSec !== undefined || query.maxDurationSec !== undefined) {
      const min = query.minDurationSec ?? 0
      const max = query.maxDurationSec ?? '*'
      filters.push(`duration:[${min} TO ${max}]`)
    }

    const params = new URLSearchParams({
      query: query.q,
      filter: filters.join(' '),
      fields: FIELDS,
      page_size: '20',
      page: String(query.page ?? 1),
    })

    const res = await fetch(`${API}/search/text/?${params}`, {
      headers: {
        Authorization: `Token ${token}`,
        'User-Agent': USER_AGENT,
      },
    })
    if (!res.ok) throw new Error(`Freesound ${res.status} ${res.statusText}`)
    const data = (await res.json()) as FreesoundSearchResponse

    const hits: SearchHit[] = []
    for (const item of data.results ?? []) {
      const hit = transformFreesoundItem(item)
      if (!hit) continue
      if (query.category && hit.category !== query.category) continue
      hits.push(hit)
    }
    return hits
  }

  async getAsset(id: string): Promise<SearchHit> {
    const token = this.requireToken()
    const params = new URLSearchParams({ fields: FIELDS })
    const res = await fetch(`${API}/sounds/${encodeURIComponent(id)}/?${params}`, {
      headers: {
        Authorization: `Token ${token}`,
        'User-Agent': USER_AGENT,
      },
    })
    if (!res.ok) throw new Error(`Freesound 素材 ${id} 查询失败（${res.status}）`)
    const item = (await res.json()) as FreesoundItem
    const hit = transformFreesoundItem(item)
    if (!hit) throw new Error(`Freesound 素材 ${id} 无可用商用音频或已过滤非商用许可`)
    return hit
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId))
    if (!hit.downloadUrl) throw new Error(`Freesound 素材 ${hit.sourceId} 缺少音频下载地址`)
    const licenseUrl = hit.license?.startsWith('CC0')
      ? 'https://creativecommons.org/publicdomain/zero/1.0/'
      : 'https://creativecommons.org/licenses/by/4.0/'
    return {
      url: hit.downloadUrl,
      license: hit.license ?? 'CC-BY 4.0',
      licenseUrl,
      author: hit.author,
      sourceUrl: hit.sourceUrl,
    }
  }

  private requireToken(): string {
    if (!this.token) throw new Error('Freesound 未配置 API token')
    return this.token
  }
}

/**
 * 解析 Freesound 许可 URL 为标准简称；非商用（NC / Sampling+ / SA / ND）返回 undefined 以便剔除。
 */
export function formatFreesoundLicense(licenseUrl?: string): string | undefined {
  if (!licenseUrl) return undefined
  const lower = licenseUrl.toLowerCase()
  if (lower.includes('/publicdomain/zero/')) return 'CC0 1.0'
  if (lower.includes('by-nc') || lower.includes('by-nd') || lower.includes('by-sa')) {
    return undefined
  }
  const byMatch = lower.match(/\/licenses\/by\/(\d+\.\d+)/)
  if (byMatch) return `CC-BY ${byMatch[1]}`
  return undefined
}

export function classifyFreesoundCategory(tags: string[] = [], durationSec?: number): string {
  const lower = tags.map((t) => t.toLowerCase())
  if (
    lower.some((t) =>
      [
        'sfx',
        'sound-effect',
        'sound-design',
        'whoosh',
        'swoosh',
        'impact',
        'foley',
        'ui',
        'click',
        'transition',
      ].includes(t),
    )
  ) {
    return 'sfx'
  }
  if (
    lower.some((t) =>
      [
        'ambience',
        'ambient',
        'atmosphere',
        'field-recording',
        'nature',
        'rain',
        'wind',
        'room-tone',
        'background',
        'soundscape',
      ].includes(t),
    )
  ) {
    return 'ambience'
  }
  if (
    (durationSec ?? 0) >= 15 &&
    lower.some((t) => ['music', 'bgm', 'melody', 'song', 'soundtrack'].includes(t))
  ) {
    return 'bgm'
  }
  return 'sfx'
}

export function transformFreesoundItem(item: FreesoundItem): SearchHit | undefined {
  const license = formatFreesoundLicense(item.license)
  if (!license) return undefined

  const downloadUrl =
    item.previews?.['preview-hq-mp3'] ??
    item.previews?.['preview-lq-mp3'] ??
    item.previews?.['preview-hq-ogg']
  if (!downloadUrl) return undefined

  const durationSec = item.duration !== undefined ? Number(item.duration.toFixed(2)) : undefined
  const tags = item.tags?.slice(0, 8)

  return {
    sourceId: String(item.id),
    type: 'audio',
    category: classifyFreesoundCategory(item.tags, durationSec),
    title: item.name?.trim() || `freesound-${item.id}`,
    durationSec,
    thumbUrl: item.images?.waveform_m ?? item.images?.waveform_l,
    previewUrl: downloadUrl,
    downloadUrl,
    sourceUrl: item.url ?? `https://freesound.org/s/${item.id}/`,
    author: item.username,
    license,
    tags: tags && tags.length > 0 ? tags : undefined,
  }
}
