import {
  type AssetType,
  BaseProvider,
  matchesOrientation,
  orientationOf,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
} from '../base-provider'
import { mapOrientation, transformImage, transformVideo } from './transformer'
import type {
  PixabayImageHit,
  PixabayImageResponse,
  PixabayVideoHit,
  PixabayVideoResponse,
} from './types'

const IMAGE_API = 'https://pixabay.com/api/'
const VIDEO_API = 'https://pixabay.com/api/videos/'

export class PixabayProvider extends BaseProvider {
  readonly id = 'pixabay'
  readonly displayName = 'Pixabay'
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
    // Pixabay 无音频搜索端点，音频阶段 2 由 Freesound/Mixkit 覆盖
    const isVideo = query.type === 'video'
    const base = isVideo ? VIDEO_API : IMAGE_API
    const params = new URLSearchParams({
      key,
      q: query.q,
      per_page: '30',
      page: String(query.page ?? 1),
      safesearch: 'true',
    })
    const orientation = mapOrientation(orientationOf(query.ratio))
    if (orientation) params.set('orientation', orientation)

    const res = await fetch(`${base}?${params}`)
    if (!res.ok) throw new Error(`Pixabay ${res.status} ${res.statusText}`)
    const data = isVideo
      ? ((await res.json()) as PixabayVideoResponse)
      : ((await res.json()) as PixabayImageResponse)

    const hits = data.hits.map((h) =>
      isVideo ? transformVideo(h as PixabayVideoHit) : transformImage(h as PixabayImageHit),
    )
    // Pixabay 视频接口忽略 orientation 参数（竖屏搜索会静默混入横屏片），按实际尺寸兜底过滤
    const oriented = hits.filter((h) => matchesOrientation(h, orientationOf(query.ratio)))
    return filterDuration(oriented, query)
  }

  async getAsset(id: string): Promise<SearchHit> {
    const key = this.requireKey()
    const imgRes = await fetch(`${IMAGE_API}?key=${key}&id=${id}`)
    if (imgRes.ok) {
      const data = (await imgRes.json()) as PixabayImageResponse
      if (data.hits.length > 0) return transformImage(data.hits[0] as PixabayImageHit)
    }
    const vidRes = await fetch(`${VIDEO_API}?key=${key}&id=${id}`)
    if (vidRes.ok) {
      const data = (await vidRes.json()) as PixabayVideoResponse
      if (data.hits.length > 0) return transformVideo(data.hits[0] as PixabayVideoHit)
    }
    throw new Error(`Pixabay 素材 ${id} 不存在`)
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId))
    return {
      url: hit.downloadUrl as string,
      license: hit.license ?? 'Pixabay Content License',
      author: hit.author,
      sourceUrl: hit.sourceUrl,
    }
  }

  private requireKey(): string {
    if (!this.apiKey) throw new Error('Pixabay 未配置 API key')
    return this.apiKey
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
