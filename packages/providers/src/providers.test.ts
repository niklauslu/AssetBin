import { describe, expect, it, vi } from 'vitest'
import { MixkitProvider } from './mixkit'
import { type PexelsProvider, pickVideoFile, transformPhoto } from './pexels'
import type { PexelsVideoFile } from './pexels/types'
import { mapOrientation, transformImage, transformVideo } from './pixabay/transformer'
import { createProviders } from './registry'

describe('契约与 registry', () => {
  it('未配 key 的来源 isConfigured=false 且带配置提示', () => {
    const providers = createProviders({})
    expect(providers.map((p) => p.id)).toEqual(['pexels', 'pixabay', 'mixkit'])
    const pexels = providers[0] as PexelsProvider
    expect(pexels.isConfigured()).toBe(false)
    expect(pexels.configHint()).toContain('providers.pexels.apiKey')
    const mixkit = providers[2] as MixkitProvider
    expect(mixkit.isConfigured()).toBe(true) // 免 key
  })
})

describe('Pexels', () => {
  it('pickVideoFile 在 4K 内挑最高清', () => {
    const files = [
      { width: 640, height: 360, link: 'sd' },
      { width: 1920, height: 1080, link: 'hd' },
      { width: 7680, height: 4320, link: '8k' },
    ] as unknown as PexelsVideoFile[]
    expect(pickVideoFile(files).link).toBe('hd')
  })

  it('transformPhoto 保留来源页与许可', () => {
    const hit = {
      id: 123,
      width: 4000,
      height: 2250,
      url: 'https://www.pexels.com/photo/123/',
      photographer: 'someone',
      alt: 'rain street',
      src: {
        original: 'https://img/p.jpg',
        large: 'https://img/l.jpg',
        medium: 'https://img/m.jpg',
      },
    }
    const r = transformPhoto(hit as never)
    expect(r.sourceId).toBe('123')
    expect(r.downloadUrl).toBe('https://img/p.jpg')
    expect(r.sourceUrl).toBe('https://www.pexels.com/photo/123/')
    expect(r.license).toBe('Pexels License')
  })
})

describe('Pixabay', () => {
  it('orientation 映射', () => {
    expect(mapOrientation('landscape')).toBe('horizontal')
    expect(mapOrientation('portrait')).toBe('vertical')
    expect(mapOrientation('square')).toBeUndefined()
  })

  it('transformImage 带标签且下载地址逐级回退', () => {
    const hit = {
      id: 9,
      pageURL: 'https://pixabay.com/photos/x-9/',
      tags: 'rain, street, night',
      webformatURL: 'https://cdn/w_640.jpg',
      largeImageURL: 'https://cdn/l_1280.jpg',
      imageWidth: 4000,
      imageHeight: 2250,
      imageSize: 1024,
      user: 'u',
    }
    const r = transformImage(hit as never)
    expect(r.downloadUrl).toBe('https://cdn/l_1280.jpg')
    expect(r.tags).toEqual(['rain', 'street', 'night'])
    expect(r.license).toBe('Pixabay Content License')

    const withFull = transformImage({ ...hit, imageURL: 'https://full.jpg' } as never)
    expect(withFull.downloadUrl).toBe('https://full.jpg')
  })

  it('transformVideo 选 large 档', () => {
    const hit = {
      id: 7,
      pageURL: 'https://pixabay.com/videos/x-7/',
      tags: 'sea, waves',
      duration: 12,
      user: 'u',
      videos: {
        medium: {
          url: 'https://m.mp4',
          width: 1280,
          height: 720,
          size: 1,
          thumbnail: 'https://t.jpg',
        },
        large: {
          url: 'https://l.mp4',
          width: 1920,
          height: 1080,
          size: 2,
          thumbnail: 'https://t.jpg',
        },
      },
    }
    const r = transformVideo(hit as never)
    expect(r.downloadUrl).toBe('https://l.mp4')
    expect(r.durationSec).toBe(12)
    expect(r.tags).toEqual(['sea', 'waves'])
  })
})

describe('Mixkit', () => {
  it('从 HTML 里解析视频卡片（标题取 img alt）并按确定性 id 重建 URL', async () => {
    const html = `<div>
      <img src="https://assets.mixkit.co/videos/123/123-thumb-360-0.jpg" alt="Soft rain and sun shine.">
      <img src="https://assets.mixkit.co/videos/123/123-thumb-360-1.jpg" alt="dup">
      <img src="https://assets.mixkit.co/active_storage/video_items/456/456-thumb-360-0.jpg" alt="Forest under a tropical rain.">
    </div>`
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(html, { status: 200 })),
    )
    const provider = new MixkitProvider()
    const hits = await provider.search({ q: 'rain', type: 'video' })
    expect(hits).toHaveLength(2)
    expect(hits[0]?.sourceId).toBe('video-123')
    expect(hits[0]?.downloadUrl).toBe('https://assets.mixkit.co/videos/123/123-360.mp4')
    expect(hits[0]?.title).toBe('Soft rain and sun shine.')

    const asset = await provider.getAsset('video-456')
    expect(asset.downloadUrl).toBe('https://assets.mixkit.co/videos/456/456-360.mp4')
    vi.unstubAllGlobals()
  })

  it('音频卡片与 mp3 兜底都能解析', async () => {
    const html = `<div class="item-grid__item">
      <span data-audio-player-preview-url-value="https://assets.mixkit.co/music/88/88.mp3" data-audio-player-item-id-value="88"></span>
      <div class="item-grid-card__title">deep night bgm</div>
      <div class="item-grid-music-preview__author">by Night Tapes</div>
    </div>`
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(html, { status: 200 })),
    )
    const provider = new MixkitProvider()
    const hits = await provider.search({ q: 'bgm', type: 'audio' })
    expect(hits).toHaveLength(1)
    expect(hits[0]?.sourceId).toBe('audio-88')
    expect(hits[0]?.title).toBe('deep night bgm')
    expect(hits[0]?.author).toBe('Night Tapes')

    const asset = await provider.getAsset('audio-88', 'audio')
    expect(asset.downloadUrl).toBe('https://assets.mixkit.co/music/88/88.mp3')
    vi.unstubAllGlobals()
  })
})
