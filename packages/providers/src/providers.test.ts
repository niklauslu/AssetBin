import { describe, expect, it, vi } from 'vitest'
import { ArchiveProvider, pickArchiveFile } from './archive'
import { matchesOrientation } from './base-provider'
import { FontsourceProvider, pickFontUrl } from './fontsource'
import { classifyFreesoundCategory, FreesoundProvider, formatFreesoundLicense } from './freesound'
import { IconifyProvider } from './iconify'
import { MixkitProvider } from './mixkit'
import { NasaProvider, pickNasaFile } from './nasa'
import { formatOpenverseLicense, OpenverseProvider } from './openverse'
import { type PexelsProvider, pickVideoFile, transformPhoto } from './pexels'
import type { PexelsVideoFile } from './pexels/types'
import { PixabayProvider } from './pixabay'
import { mapOrientation, transformImage, transformVideo } from './pixabay/transformer'
import { PolyHavenProvider, pickPolyHavenUrl } from './polyhaven'
import { createProviders } from './registry'
import { pickSmithsonianImage, SmithsonianProvider, transformSmithsonianRow } from './smithsonian'
import { isCommercialWikiLicense, WikimediaProvider } from './wikimedia'

describe('契约与 registry', () => {
  it('注册全部 12 个来源：需 key 的未配置返回 false，8 个免 key 源默认可用', () => {
    const providers = createProviders({})
    expect(providers.map((p) => p.id)).toEqual([
      'pexels',
      'pixabay',
      'smithsonian',
      'freesound',
      'mixkit',
      'openverse',
      'wikimedia',
      'nasa',
      'iconify',
      'fontsource',
      'polyhaven',
      'archive',
    ])
    const keyed = providers.slice(0, 4)
    for (const p of keyed) {
      expect(p.requiresKey, p.id).toBe(true)
      expect(p.isConfigured(), p.id).toBe(false)
    }
    const pexels = providers[0] as PexelsProvider
    expect(pexels.configHint()).toContain('providers.pexels.apiKey')
    expect(providers[3]?.configHint()).toContain('providers.freesound.token')

    const keyless = providers.slice(4)
    for (const p of keyless) {
      expect(p.requiresKey, p.id).toBe(false)
      expect(p.isConfigured(), p.id).toBe(true)
    }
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

  it('视频接口忽略 orientation 时按实际尺寸兜底过滤，竖屏不混入横屏', async () => {
    const payload = {
      hits: [
        {
          id: 1,
          pageURL: 'https://pixabay.com/videos/a-1/',
          tags: 'landscape clip',
          duration: 10,
          user: 'u',
          videos: {
            large: {
              url: 'https://a.mp4',
              width: 1920,
              height: 1080,
              size: 1,
              thumbnail: 'https://t.jpg',
            },
          },
        },
        {
          id: 2,
          pageURL: 'https://pixabay.com/videos/b-2/',
          tags: 'vertical clip',
          duration: 10,
          user: 'u',
          videos: {
            large: {
              url: 'https://b.mp4',
              width: 1080,
              height: 1920,
              size: 1,
              thumbnail: 'https://t.jpg',
            },
          },
        },
      ],
    }
    const fetchMock = vi.fn(
      async (_url: string) => new Response(JSON.stringify(payload), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)
    try {
      const hits = await new PixabayProvider('k').search({ q: 'x', type: 'video', ratio: '9:16' })
      expect(hits.map((h) => h.sourceId)).toEqual(['2'])
      expect(String(fetchMock.mock.calls[0]?.[0])).toContain('orientation=vertical')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('matchesOrientation', () => {
  it('按方向判定，缺尺寸或未指定比例时一律放行', () => {
    expect(matchesOrientation({ width: 1080, height: 1920 }, 'portrait')).toBe(true)
    expect(matchesOrientation({ width: 1920, height: 1080 }, 'portrait')).toBe(false)
    expect(matchesOrientation({ width: 1920, height: 1080 }, 'landscape')).toBe(true)
    expect(matchesOrientation({ width: 1000, height: 1000 }, 'square')).toBe(true)
    expect(matchesOrientation({ width: 1000, height: 1100 }, 'square')).toBe(false)
    expect(matchesOrientation({}, 'portrait')).toBe(true)
    expect(matchesOrientation({ width: 1080, height: 1920 }, undefined)).toBe(true)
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

describe('免 Key 商用来源', () => {
  it('Openverse 仅请求可商用许可并正确格式化许可名', async () => {
    expect(formatOpenverseLicense('cc0', '1.0')).toBe('CC0 1.0')
    expect(formatOpenverseLicense('pdm', '1.0')).toBe('Public Domain Mark')
    expect(formatOpenverseLicense('by', '4.0')).toBe('CC-BY 4.0')

    let requestedUrl = ''
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        requestedUrl = url
        return new Response(
          JSON.stringify({
            results: [
              {
                id: 'abc-1',
                title: 'Rain drop',
                url: 'https://example.com/a.mp3',
                duration: 5000,
                license: 'cc0',
                creator: 'alice',
              },
            ],
          }),
          { status: 200 },
        )
      }),
    )
    const provider = new OpenverseProvider()
    const hits = await provider.search({ q: 'rain', type: 'audio' })
    expect(requestedUrl).toContain('license=cc0%2Cpdm%2Cby')
    expect(hits[0]?.sourceId).toBe('audio-abc-1')
    expect(hits[0]?.durationSec).toBe(5)
    expect(hits[0]?.license).toBe('CC0 1.0')
    vi.unstubAllGlobals()
  })

  it('Wikimedia 严格过滤掉 NC / SA / 版权图，只留 CC0 / 公版 / CC-BY', async () => {
    expect(isCommercialWikiLicense('CC0')).toBe(true)
    expect(isCommercialWikiLicense('Public domain')).toBe(true)
    expect(isCommercialWikiLicense('CC BY 4.0')).toBe(true)
    expect(isCommercialWikiLicense('CC BY-SA 4.0')).toBe(false)
    expect(isCommercialWikiLicense('CC BY-NC 4.0')).toBe(false)
    expect(isCommercialWikiLicense('Fair use')).toBe(false)

    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              query: {
                pages: {
                  101: {
                    pageid: 101,
                    title: 'File:Safe.jpg',
                    imageinfo: [
                      {
                        url: 'https://upload.wikimedia.org/safe.jpg',
                        mime: 'image/jpeg',
                        width: 1200,
                        height: 800,
                        extmetadata: { LicenseShortName: { value: 'CC0' } },
                      },
                    ],
                  },
                  102: {
                    pageid: 102,
                    title: 'File:ShareAlike.jpg',
                    imageinfo: [
                      {
                        url: 'https://upload.wikimedia.org/sa.jpg',
                        mime: 'image/jpeg',
                        extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' } },
                      },
                    ],
                  },
                },
              },
            }),
            { status: 200 },
          ),
      ),
    )
    const hits = await new WikimediaProvider().search({ q: 'city', type: 'image' })
    expect(hits.map((h) => h.sourceId)).toEqual(['page-101'])
    vi.unstubAllGlobals()
  })

  it('NASA 选片策略与公版留痕', async () => {
    expect(
      pickNasaFile(['https://a/x~orig.mov', 'https://a/x~medium.mp4', 'https://a/x.vtt'], 'video'),
    ).toBe('https://a/x~medium.mp4')
    expect(pickNasaFile(['https://a/x~thumb.jpg', 'https://a/x~large.jpg'], 'image')).toBe(
      'https://a/x~large.jpg',
    )
    expect(new NasaProvider().isConfigured()).toBe(true)
  })

  it('Iconify 过滤不安全许可并拼出直出 SVG URL', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              icons: ['lucide:cloud-rain', 'custom:blocked'],
              collections: {
                lucide: { name: 'Lucide', license: { spdx: 'ISC' }, height: 24 },
                custom: { name: 'Blocked', license: { spdx: 'CC-BY-NC-4.0' } },
              },
            }),
            { status: 200 },
          ),
      ),
    )
    const hits = await new IconifyProvider().search({ q: 'rain', type: 'image' })
    expect(hits).toHaveLength(1)
    expect(hits[0]?.sourceId).toBe('lucide/cloud-rain')
    expect(hits[0]?.downloadUrl).toBe('https://api.iconify.design/lucide/cloud-rain.svg')
    expect(hits[0]?.license).toBe('ISC')
    vi.unstubAllGlobals()
  })

  it('Fontsource 优先选 400 normal 的 TTF 地址', () => {
    const url = pickFontUrl({
      id: 'inter',
      family: 'Inter',
      subsets: ['latin'],
      weights: [400],
      styles: ['normal'],
      defSubset: 'latin',
      category: 'sans-serif',
      license: 'OFL-1.1',
      type: 'google',
      variants: {
        '400': {
          normal: {
            latin: { url: { woff2: 'https://f/a.woff2', ttf: 'https://f/a.ttf' } },
          },
        },
      },
    })
    expect(url).toBe('https://f/a.ttf')
    expect(new FontsourceProvider().isConfigured()).toBe(true)
  })

  it('Poly Haven（纹理/HDRI/3D）与 Internet Archive 文件选择', () => {
    expect(
      pickPolyHavenUrl({ Diffuse: { '2k': { jpg: { url: 'https://dl/2k.jpg' } } } }, 'tex'),
    ).toBe('https://dl/2k.jpg')
    expect(pickPolyHavenUrl({ tonemapped: { url: 'https://dl/hdri.jpg' } }, 'hdri')).toBe(
      'https://dl/hdri.jpg',
    )
    expect(
      pickPolyHavenUrl({ gltf: { '2k': { gltf: { url: 'https://dl/chair.gltf' } } } }, 'model'),
    ).toBe('https://dl/chair.gltf')
    const ph = new PolyHavenProvider()
    expect(ph.isConfigured()).toBe(true)
    expect(ph.types).toEqual(['image', 'model3d'])

    const picked = pickArchiveFile(
      [
        { name: 'huge.mp4', size: String(500 * 1024 * 1024) },
        { name: 'ok.mp4', size: String(12 * 1024 * 1024) },
      ],
      'video',
    )
    expect(picked?.name).toBe('ok.mp4')
    expect(new ArchiveProvider().isConfigured()).toBe(true)
  })
})

describe('Smithsonian Open Access', () => {
  it('仅保留 CC0 图片，优先选 High-resolution JPEG，并按对象类型区分 photo 与 artwork', () => {
    expect(
      transformSmithsonianRow({
        id: 'restricted-1',
        title: 'Restricted',
        content: {
          descriptiveNonRepeating: {
            online_media: {
              media: [
                {
                  type: 'Images',
                  usage: { access: 'Usage conditions apply' },
                  content: 'https://ids.si.edu/restricted',
                },
              ],
            },
          },
        },
      }),
    ).toBeUndefined()

    const hit = transformSmithsonianRow({
      id: 'ld1-1',
      title: 'Astronomy Study',
      content: {
        descriptiveNonRepeating: {
          data_source: 'Cooper Hewitt',
          record_link: 'https://collection.cooperhewitt.org/1',
          online_media: {
            media: [
              {
                type: 'Images',
                usage: { access: 'CC0' },
                width: 1000,
                height: 1500,
                content: 'https://ids.si.edu/delivery?id=1',
                resources: [
                  {
                    label: 'High-resolution JPEG',
                    url: 'https://ids.si.edu/download?id=1.jpg',
                    width: 4000,
                    height: 5000,
                  },
                  { label: 'Thumbnail Image', url: 'https://ids.si.edu/download?id=1_thumb' },
                ],
              },
            ],
          },
        },
        indexedStructured: {
          object_type: ['Drawings'],
          name: ['Cox, Kenyon'],
        },
      },
    })
    expect(hit).toMatchObject({
      sourceId: 'ld1-1',
      type: 'image',
      category: 'artwork',
      width: 4000,
      height: 5000,
      downloadUrl: 'https://ids.si.edu/download?id=1.jpg',
      thumbUrl: 'https://ids.si.edu/download?id=1_thumb',
      author: 'Cox, Kenyon',
      license: 'CC0 1.0 (Smithsonian Open Access)',
    })

    const picked = pickSmithsonianImage({
      content: 'https://ids.si.edu/fallback',
      resources: [{ label: 'Screen Image', url: 'https://ids.si.edu/screen' }],
    })
    expect(picked.url).toBe('https://ids.si.edu/screen')
  })

  it('search 强制附带 media_usage:CC0 并按 ratio 过滤方向', async () => {
    let requestedUrl = ''
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        requestedUrl = url
        return new Response(
          JSON.stringify({
            response: {
              rows: [
                {
                  id: 'land-1',
                  title: 'Wide Galaxy',
                  content: {
                    descriptiveNonRepeating: {
                      online_media: {
                        media: [
                          {
                            type: 'Images',
                            usage: { access: 'CC0' },
                            width: 1920,
                            height: 1080,
                            content: 'https://ids.si.edu/land',
                          },
                        ],
                      },
                    },
                    indexedStructured: { object_type: ['Photographs'] },
                  },
                },
                {
                  id: 'port-1',
                  title: 'Tall Vase',
                  content: {
                    descriptiveNonRepeating: {
                      online_media: {
                        media: [
                          {
                            type: 'Images',
                            usage: { access: 'CC0' },
                            width: 900,
                            height: 1600,
                            content: 'https://ids.si.edu/port',
                          },
                        ],
                      },
                    },
                  },
                },
              ],
            },
          }),
          { status: 200 },
        )
      }),
    )

    const provider = new SmithsonianProvider('test-key')
    expect(provider.isConfigured()).toBe(true)
    const hits = await provider.search({ q: 'galaxy', type: 'image', ratio: '16:9' })
    expect(requestedUrl).toContain('media_usage%3ACC0')
    expect(hits.map((h) => [h.sourceId, h.category])).toEqual([['land-1', 'photo']])
    vi.unstubAllGlobals()
  })
})

describe('Freesound', () => {
  it('严格过滤非商用许可并按标签自动区分 sfx / ambience / bgm', () => {
    expect(formatFreesoundLicense('http://creativecommons.org/publicdomain/zero/1.0/')).toBe(
      'CC0 1.0',
    )
    expect(formatFreesoundLicense('https://creativecommons.org/licenses/by/4.0/')).toBe('CC-BY 4.0')
    expect(
      formatFreesoundLicense('https://creativecommons.org/licenses/by-nc/4.0/'),
    ).toBeUndefined()
    expect(
      formatFreesoundLicense('https://creativecommons.org/licenses/sampling+/1.0/'),
    ).toBeUndefined()

    expect(classifyFreesoundCategory(['whoosh', 'sfx', 'transition'], 1.5)).toBe('sfx')
    expect(classifyFreesoundCategory(['rain', 'field-recording'], 25)).toBe('ambience')
    expect(classifyFreesoundCategory(['piano', 'music', 'loop'], 30)).toBe('bgm')
  })

  it('search 附带 Token 认证头、商用与时长过滤并保留高清 MP3 与波形图', async () => {
    let requestedUrl = ''
    let authHeader = ''
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        requestedUrl = url
        authHeader = (init?.headers as Record<string, string>)?.Authorization ?? ''
        return new Response(
          JSON.stringify({
            results: [
              {
                id: 877981,
                name: 'Whoosh Magic',
                url: 'https://freesound.org/people/u/sounds/877981/',
                tags: ['whoosh', 'transition'],
                duration: 2.345,
                license: 'http://creativecommons.org/publicdomain/zero/1.0/',
                username: 'Qvantor',
                previews: { 'preview-hq-mp3': 'https://cdn.freesound.org/877981-hq.mp3' },
                images: { waveform_m: 'https://cdn.freesound.org/877981_wave.png' },
              },
              {
                id: 999999,
                name: 'Non Commercial',
                license: 'https://creativecommons.org/licenses/by-nc/4.0/',
                previews: { 'preview-hq-mp3': 'https://cdn.freesound.org/999999-hq.mp3' },
              },
            ],
          }),
          { status: 200 },
        )
      }),
    )

    const provider = new FreesoundProvider('fs-secret')
    const hits = await provider.search({
      q: 'whoosh',
      type: 'audio',
      minDurationSec: 1,
      maxDurationSec: 5,
    })
    expect(authHeader).toBe('Token fs-secret')
    expect(requestedUrl).toContain('duration%3A%5B1+TO+5%5D')
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({
      sourceId: '877981',
      type: 'audio',
      category: 'sfx',
      durationSec: 2.35,
      downloadUrl: 'https://cdn.freesound.org/877981-hq.mp3',
      thumbUrl: 'https://cdn.freesound.org/877981_wave.png',
      license: 'CC0 1.0',
    })
    vi.unstubAllGlobals()
  })
})
