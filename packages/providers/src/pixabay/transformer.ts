import type { SearchHit } from '../base-provider'
import type { PixabayImageHit, PixabayVideoHit } from './types'

export function mapOrientation(
  o: 'landscape' | 'portrait' | 'square' | undefined,
): string | undefined {
  if (o === 'landscape') return 'horizontal'
  if (o === 'portrait') return 'vertical'
  return undefined // Pixabay 无 square 档
}

function tagsOf(hit: { tags?: string }): string[] {
  return hit.tags
    ? hit.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : []
}

export function transformImage(hit: PixabayImageHit): SearchHit {
  return {
    sourceId: String(hit.id),
    type: 'image',
    category: 'photo',
    title: hit.tags || `Photo by ${hit.user}`,
    width: hit.imageWidth,
    height: hit.imageHeight,
    sizeBytes: hit.imageSize,
    thumbUrl: hit.webformatURL,
    previewUrl: hit.largeImageURL,
    downloadUrl: hit.imageURL ?? hit.fullHDURL ?? hit.largeImageURL,
    sourceUrl: hit.pageURL,
    author: hit.user,
    license: 'Pixabay Content License',
    tags: tagsOf(hit),
  }
}

export function transformVideo(hit: PixabayVideoHit): SearchHit {
  const videos = hit.videos
  const rendition = videos.large ?? videos.medium ?? videos.small ?? videos.tiny
  if (!rendition) throw new Error(`Pixabay 视频 ${hit.id} 没有任何可用清晰度`)
  return {
    sourceId: String(hit.id),
    type: 'video',
    category: 'broll',
    title: hit.tags || `Video by ${hit.user}`,
    width: rendition.width,
    height: rendition.height,
    durationSec: hit.duration,
    sizeBytes: rendition.size,
    thumbUrl: rendition.thumbnail,
    previewUrl: rendition.thumbnail,
    downloadUrl: rendition.url,
    sourceUrl: hit.pageURL,
    author: hit.user,
    license: 'Pixabay Content License',
    tags: tagsOf(hit),
  }
}
