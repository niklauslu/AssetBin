import {
  type AssetType,
  BaseProvider,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const API = 'https://commons.wikimedia.org/w/api.php'

interface WikiImageInfo {
  url?: string
  thumburl?: string
  descriptionurl?: string
  width?: number
  height?: number
  size?: number
  duration?: number
  mime?: string
  extmetadata?: {
    LicenseShortName?: { value?: string }
    LicenseUrl?: { value?: string }
    Artist?: { value?: string }
  }
}

interface WikiPage {
  pageid: number
  title: string
  imageinfo?: WikiImageInfo[]
}

interface WikiResponse {
  query?: { pages?: Record<string, WikiPage> }
}

/** 仅接受明确可商用且无传染性（非 NC / ND / SA）的许可 */
export function isCommercialWikiLicense(shortName: string | undefined): boolean {
  if (!shortName) return false
  const s = shortName.toLowerCase()
  if (/(nc|nd|sa|fair|copyright|gpl|gfdl)/i.test(s)) return false
  return /(cc0|public domain|^pd\b|pd-|cc[\s-]by|mit|apache)/i.test(s)
}

export class WikimediaProvider extends BaseProvider {
  readonly id = 'wikimedia'
  readonly displayName = 'Wikimedia Commons'
  readonly types: AssetType[] = ['image', 'video', 'audio']

  isConfigured(): boolean {
    return true
  }

  configHint(): string {
    return '免 key（自动仅保留 CC0 / 公版 / CC-BY 可商用素材）'
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const type: AssetType = query.type ?? 'image'
    const typeHint =
      type === 'video' ? ' filetype:video' : type === 'audio' ? ' filetype:audio' : ''
    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: `${query.q}${typeHint}`,
      gsrnamespace: '6',
      gsrlimit: '24',
      gsroffset: String(((query.page ?? 1) - 1) * 24),
      prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata',
      iiurlwidth: '480',
      format: 'json',
    })

    const res = await fetch(`${API}?${params}`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`Wikimedia ${res.status} ${res.statusText}`)
    const data = (await res.json()) as WikiResponse
    const pages = Object.values(data.query?.pages ?? {})

    const hits: SearchHit[] = []
    for (const p of pages) {
      const hit = pageToHit(p, type)
      if (hit) hits.push(hit)
    }
    return hits
  }

  async getAsset(id: string, type?: AssetType): Promise<SearchHit> {
    const pageId = id.replace(/^page-/, '')
    const params = new URLSearchParams({
      action: 'query',
      pageids: pageId,
      prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata',
      iiurlwidth: '480',
      format: 'json',
    })
    const res = await fetch(`${API}?${params}`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`Wikimedia ${res.status} ${res.statusText}`)
    const data = (await res.json()) as WikiResponse
    const page = data.query?.pages?.[pageId]
    const hit = page ? pageToHit(page, type, false) : null
    if (!hit) throw new Error(`Wikimedia 素材 ${id} 不存在或无可用文件`)
    return hit
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId, hit.type))
    return {
      url: hit.downloadUrl as string,
      license: hit.license ?? 'Public domain',
      author: hit.author,
      sourceUrl: hit.sourceUrl,
    }
  }
}

function pageToHit(
  page: WikiPage,
  expectedType?: AssetType,
  enforceCommercial = true,
): SearchHit | null {
  const info = page.imageinfo?.[0]
  if (!info?.url) return null
  const mime = (info.mime ?? '').toLowerCase()
  const detected: AssetType = mime.startsWith('video/')
    ? 'video'
    : mime.startsWith('audio/')
      ? 'audio'
      : 'image'
  if (expectedType && detected !== expectedType) return null
  // 跳过浏览器/sharp 不友好的 TIFF / DjVu / PDF
  if (detected === 'image' && /tiff|pdf|djvu|xcf/.test(mime)) return null

  const license = info.extmetadata?.LicenseShortName?.value?.trim()
  if (enforceCommercial && !isCommercialWikiLicense(license)) return null

  const cleanTitle = page.title.replace(/^File:/i, '').replace(/\.[a-zA-Z0-9]{2,5}$/, '')
  const rawAuthor = info.extmetadata?.Artist?.value ?? ''
  const author = stripHtml(rawAuthor).slice(0, 80) || undefined

  const category = detected === 'video' ? 'archive' : detected === 'audio' ? 'ambience' : 'photo'
  return {
    sourceId: `page-${page.pageid}`,
    type: detected,
    category,
    title: cleanTitle,
    width: info.width || undefined,
    height: info.height || undefined,
    durationSec: info.duration || undefined,
    sizeBytes: info.size || undefined,
    thumbUrl: info.thumburl ?? (detected === 'image' ? info.url : undefined),
    previewUrl: info.url,
    downloadUrl: info.url,
    sourceUrl: info.descriptionurl,
    author,
    license: license ?? 'Public domain',
  }
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
