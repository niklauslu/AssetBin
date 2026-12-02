import {
  type AssetType,
  BaseProvider,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const SEARCH_API = 'https://archive.org/advancedsearch.php'
const META_API = 'https://archive.org/metadata'

interface ArchiveDoc {
  identifier: string
  title?: string | string[]
  creator?: string | string[]
  licenseurl?: string
  subject?: string | string[]
}

interface ArchiveSearchResponse {
  response?: { docs?: ArchiveDoc[] }
}

interface ArchiveFile {
  name: string
  format?: string
  size?: string
  length?: string
}

interface ArchiveMetadata {
  metadata?: {
    identifier?: string
    title?: string | string[]
    creator?: string | string[]
    mediatype?: string
    licenseurl?: string
  }
  files?: ArchiveFile[]
}

export class ArchiveProvider extends BaseProvider {
  readonly id = 'archive'
  readonly displayName = 'Internet Archive'
  readonly types: AssetType[] = ['video', 'audio']

  isConfigured(): boolean {
    return true
  }

  configHint(): string {
    return '免 key（自动仅检索公版 / CC0 影像与音频）'
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const kind: 'video' | 'audio' = query.type === 'audio' ? 'audio' : 'video'
    const mediaType = kind === 'audio' ? 'audio' : 'movies'
    const safeQ = query.q.replace(/[()"]/g, ' ').trim()
    const lucene = `mediatype:${mediaType} AND (${safeQ}) AND (licenseurl:*publicdomain* OR licenseurl:*zero*)`
    const params = new URLSearchParams({
      q: lucene,
      rows: '15',
      page: String(query.page ?? 1),
      output: 'json',
    })
    for (const fl of ['identifier', 'title', 'creator', 'licenseurl', 'subject']) {
      params.append('fl[]', fl)
    }

    const res = await fetch(`${SEARCH_API}?${params}`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`Internet Archive ${res.status} ${res.statusText}`)
    const data = (await res.json()) as ArchiveSearchResponse
    const docs = data.response?.docs ?? []

    return docs.map((d) => ({
      sourceId: `${kind}-${d.identifier}`,
      type: kind,
      category: kind === 'video' ? 'archive' : 'bgm',
      title: firstText(d.title) || d.identifier,
      thumbUrl: `https://archive.org/services/img/${encodeURIComponent(d.identifier)}`,
      sourceUrl: `https://archive.org/details/${encodeURIComponent(d.identifier)}`,
      author: firstText(d.creator),
      license: formatArchiveLicense(d.licenseurl),
      tags: listText(d.subject).slice(0, 6),
    }))
  }

  async getAsset(id: string, type?: AssetType): Promise<SearchHit> {
    const kind: 'video' | 'audio' = id.startsWith('audio-') || type === 'audio' ? 'audio' : 'video'
    const identifier = id.replace(/^(video|audio)-/, '')
    const res = await fetch(`${META_API}/${encodeURIComponent(identifier)}`, {
      headers: { 'User-Agent': USER_AGENT },
    })
    if (!res.ok) throw new Error(`Internet Archive 素材 ${id} 不存在（${res.status}）`)
    const data = (await res.json()) as ArchiveMetadata
    const picked = pickArchiveFile(data.files ?? [], kind)
    if (!picked) {
      throw new Error(`Internet Archive 条目 ${identifier} 下没有可直接下载的 ${kind} 文件`)
    }
    const downloadUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURI(picked.name)}`
    return {
      sourceId: `${kind}-${identifier}`,
      type: kind,
      category: kind === 'video' ? 'archive' : 'bgm',
      title: firstText(data.metadata?.title) || identifier,
      durationSec: picked.length ? Number(picked.length) || undefined : undefined,
      sizeBytes: picked.size ? Number(picked.size) || undefined : undefined,
      thumbUrl: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
      previewUrl: downloadUrl,
      downloadUrl,
      sourceUrl: `https://archive.org/details/${encodeURIComponent(identifier)}`,
      author: firstText(data.metadata?.creator),
      license: formatArchiveLicense(data.metadata?.licenseurl),
    }
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId, hit.type))
    return {
      url: hit.downloadUrl as string,
      license: hit.license ?? 'Public Domain',
      author: hit.author,
      sourceUrl: hit.sourceUrl,
    }
  }
}

export function pickArchiveFile(
  files: ArchiveFile[],
  kind: 'video' | 'audio',
): ArchiveFile | undefined {
  if (kind === 'video') {
    const mp4s = files.filter((f) => /\.mp4$/i.test(f.name) && !/_thumb/i.test(f.name))
    if (mp4s.length > 0) {
      // 选体积适中（优先 ≤ 80MB）的最大 mp4，避免动辄几 GB 的原始归档文件
      const reasonable = mp4s
        .filter((f) => !f.size || Number(f.size) <= 80 * 1024 * 1024)
        .sort((a, b) => Number(b.size ?? 0) - Number(a.size ?? 0))
      return reasonable[0] ?? mp4s[0]
    }
    return files.find((f) => /\.(ogv|webm|mov)$/i.test(f.name))
  }
  return (
    files.find((f) => /\.mp3$/i.test(f.name)) ??
    files.find((f) => /\.(ogg|wav|flac)$/i.test(f.name))
  )
}

function formatArchiveLicense(url?: string): string {
  if (!url) return 'Public Domain'
  if (/zero/i.test(url)) return 'CC0 1.0'
  return 'Public Domain'
}

function firstText(v: string | string[] | undefined): string | undefined {
  if (!v) return undefined
  return Array.isArray(v) ? v[0] : v
}

function listText(v: string | string[] | undefined): string[] {
  if (!v) return []
  return Array.isArray(v)
    ? v
    : v
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean)
}
