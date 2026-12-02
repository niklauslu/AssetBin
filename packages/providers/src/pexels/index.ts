import {
  type AssetType,
  BaseProvider,
  orientationOf,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
} from '../base-provider'
import { pickVideoFile, transformPhoto, transformVideo } from './transformer'
import type { PexelsPhoto, PexelsPhotoResponse, PexelsVideo, PexelsVideoResponse } from './types'

export { pickVideoFile, transformPhoto, transformVideo }

const PHOTO_API = 'https://api.pexels.com/v1'
const VIDEO_API = 'https://api.pexels.com/videos'

export class PexelsProvider extends BaseProvider {
  readonly id = 'pexels'
  readonly displayName = 'Pexels'
  readonly types: AssetType[] = ['image', 'video']
  override readonly requiresKey = true

  constructor(private apiKey?: string) {
    super()
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey)
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const key = this.requireKey()
    const isVideo = query.type === 'video'
    const base = isVideo ? `${VIDEO_API}/search` : `${PHOTO_API}/search`
    const params = new URLSearchParams({
      query: query.q,
      per_page: '30',
      page: String(query.page ?? 1),
    })
    const orientation = orientationOf(query.ratio)
    if (orientation) params.set('orientation', orientation)

    const res = await fetch(`${base}?${params}`, { headers: { Authorization: key } })
    if (!res.ok) throw new Error(`Pexels ${res.status} ${res.statusText}`)
    const data = (await res.json()) as PexelsPhotoResponse | PexelsVideoResponse

    let hits: SearchHit[]
    let all: (PexelsPhoto | PexelsVideo)[]
    if ('videos' in data) {
      hits = data.videos.map(transformVideo)
      all = data.videos
    } else {
      hits = data.photos.map(transformPhoto)
      all = data.photos
    }
    return filterDuration(hits, all, query)
  }

  async getAsset(id: string): Promise<SearchHit> {
    const key = this.requireKey()
    const photoRes = await fetch(`${PHOTO_API}/photos/${id}`, { headers: { Authorization: key } })
    if (photoRes.ok) return transformPhoto((await photoRes.json()) as PexelsPhoto)
    const videoRes = await fetch(`${VIDEO_API}/videos/${id}`, { headers: { Authorization: key } })
    if (videoRes.ok) return transformVideo((await videoRes.json()) as PexelsVideo)
    throw new Error(`Pexels 素材 ${id} 不存在`)
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId))
    return {
      url: hit.downloadUrl as string,
      license: hit.license ?? 'Pexels License',
      author: hit.author,
      sourceUrl: hit.sourceUrl,
    }
  }

  private requireKey(): string {
    if (!this.apiKey) throw new Error('Pexels 未配置 API key')
    return this.apiKey
  }
}

function filterDuration(
  hits: SearchHit[],
  all: (PexelsPhoto | PexelsVideo)[],
  query: SearchQuery,
): SearchHit[] {
  const { minDurationSec, maxDurationSec } = query
  if (!minDurationSec && !maxDurationSec) return hits
  return hits.filter((_, i) => {
    const d = (all[i] as { duration?: number }).duration
    if (d === undefined) return true
    return (!minDurationSec || d >= minDurationSec) && (!maxDurationSec || d <= maxDurationSec)
  })
}
