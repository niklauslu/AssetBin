import type { SearchHit } from '../base-provider'
import type { PexelsPhoto, PexelsVideo, PexelsVideoFile } from './types'

export function transformPhoto(photo: PexelsPhoto): SearchHit {
  return {
    sourceId: String(photo.id),
    type: 'image',
    category: 'photo',
    title: photo.alt || `Photo by ${photo.photographer}`,
    width: photo.width,
    height: photo.height,
    thumbUrl: photo.src.medium,
    previewUrl: photo.src.large,
    downloadUrl: photo.src.original,
    sourceUrl: photo.url,
    author: photo.photographer,
    license: 'Pexels License',
  }
}

/** 视频多档清晰度里挑最高的一档（≤4K），fetch 原片进库 */
export function pickVideoFile(files: PexelsVideoFile[]): PexelsVideoFile {
  const sorted = [...files].sort((a, b) => (b.width ?? 0) - (a.width ?? 0))
  const picked = sorted.find((f) => (f.width ?? 0) <= 4096) ?? sorted[0]
  if (!picked) throw new Error('Pexels 视频没有任何可用清晰度')
  return picked
}

export function transformVideo(video: PexelsVideo): SearchHit {
  const file = pickVideoFile(video.video_files)
  return {
    sourceId: String(video.id),
    type: 'video',
    category: 'broll',
    title: `Video by ${video.user.name}`,
    width: file.width ?? video.width,
    height: file.height ?? video.height,
    durationSec: video.duration,
    thumbUrl: video.image,
    previewUrl: video.video_pictures[0]?.picture ?? video.image,
    downloadUrl: file.link,
    sourceUrl: video.url,
    author: video.user.name,
    license: 'Pexels License',
  }
}
