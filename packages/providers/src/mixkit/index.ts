import {
  type AssetType,
  BaseProvider,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
} from '../base-provider'

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
}

// 缩略图 / 预览 / 下载的 URL 结构是确定性的，id 即路径数字段
// thumb: https://assets.mixkit.co/videos/{id}/{id}-thumb-360-0.jpg
// 预览与下载: https://assets.mixkit.co/videos/{id}/{id}-360.mp4
const THUMB_IMG_RE =
  /<img[^>]+assets\.mixkit\.co\/(?:videos|active_storage\/video_items)\/(\d+)[^"]*thumb-360[^>]*>/g
const AUDIO_META_RE =
  /data-audio-player-preview-url-value="([^"]+)"[^>]*?data-audio-player-item-id-value="([^"]+)"|data-audio-player-item-id-value="([^"]+)"[^>]*?data-audio-player-preview-url-value="([^"]+)"/g
const AUDIO_TITLE_RE = /class="item-grid-card__title"[^>]*>([^<]+)/
const AUDIO_AUTHOR_RE = /class="item-grid-music-preview__author"[^>]*>([^<]+)/
const TITLE_CTX_RE = /<a[^>]*>\s*([\s\S]*?)\s*<\/a>/
const MUSIC_ID_RE = /assets\.mixkit\.co\/music\/(\d+)\/\1\.mp3/g

export class MixkitProvider extends BaseProvider {
  readonly id = 'mixkit'
  readonly displayName = 'Mixkit'
  readonly types: AssetType[] = ['video', 'audio']

  isConfigured(): boolean {
    return true // 免 key
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    if (query.type === 'audio') return this.searchAudio(query)
    return this.searchVideo(query)
  }

  private async searchVideo(query: SearchQuery): Promise<SearchHit[]> {
    const html = await this.fetchPage(
      `https://mixkit.co/free-stock-video/${encodeURIComponent(query.q)}/?page=${query.page ?? 1}`,
    )
    const hits: SearchHit[] = []
    const seen = new Set<string>()
    // 标题在缩略图 img 的 alt 里；顺带用上下文里的链接文字兜底
    for (const match of html.matchAll(THUMB_IMG_RE)) {
      const tag = match[0]
      const id = match[1] as string
      if (seen.has(id)) continue
      seen.add(id)
      const alt = /alt="([^"]+)"/.exec(tag)?.[1]?.trim()
      const context = html.slice(Math.max(0, (match.index ?? 0) - 500), (match.index ?? 0) + 500)
      const title =
        cleanTitle(alt) ?? cleanTitle(context.match(TITLE_CTX_RE)?.[1]) ?? `Mixkit Video #${id}`
      hits.push({
        sourceId: `video-${id}`,
        type: 'video',
        category: 'broll',
        title,
        thumbUrl: `https://assets.mixkit.co/videos/${id}/${id}-thumb-360-0.jpg`,
        previewUrl: videoFileUrl(id),
        downloadUrl: videoFileUrl(id),
        sourceUrl: videoFileUrl(id),
        author: 'Mixkit',
        license: 'Mixkit License',
      })
    }
    return hits
  }

  private async searchAudio(query: SearchQuery): Promise<SearchHit[]> {
    const html = await this.fetchPage(
      `https://mixkit.co/free-stock-music/${encodeURIComponent(query.q)}/?page=${query.page ?? 1}`,
    )
    const hits: SearchHit[] = []
    const seen = new Set<string>()

    // 结构化卡片：data-audio-player 两个 data 属性
    for (const m of html.matchAll(AUDIO_META_RE)) {
      const url = (m[1] ?? m[4]) as string
      const itemId = (m[2] ?? m[3]) as string
      if (!url || !itemId || seen.has(itemId)) continue
      seen.add(itemId)
      const cardStart = html.lastIndexOf('item-grid__item', m.index ?? 0)
      const card = html.slice(cardStart, (m.index ?? 0) + 800)
      hits.push({
        sourceId: `audio-${itemId || url.split('/').pop()?.replace('.mp3', '')}`,
        type: 'audio',
        category: 'bgm',
        title: card.match(AUDIO_TITLE_RE)?.[1]?.trim() ?? `Mixkit Music #${itemId}`,
        author:
          card
            .match(AUDIO_AUTHOR_RE)?.[1]
            ?.replace(/^by\s*/i, '')
            .trim() || 'Mixkit',
        previewUrl: url,
        downloadUrl: url,
        sourceUrl: url,
        license: 'Mixkit License',
        tags: ['音效'],
      })
    }

    // 兜底：直接抓 mp3 直链
    for (const m of html.matchAll(MUSIC_ID_RE)) {
      const id = m[1] as string
      if (seen.has(id)) continue
      seen.add(id)
      hits.push({
        sourceId: `audio-${id}`,
        type: 'audio',
        category: 'bgm',
        title: `Mixkit Music #${id}`,
        author: 'Mixkit',
        previewUrl: m[0],
        downloadUrl: m[0],
        sourceUrl: m[0],
        license: 'Mixkit License',
        tags: ['音效'],
      })
    }
    return hits
  }

  /** 按 id 重建确定性 URL；标题拿不到就用 id 占位（search 结果里才有真标题） */
  async getAsset(id: string, type: AssetType = 'video'): Promise<SearchHit> {
    const numeric = id.replace(/^(video|audio)-/, '')
    if (!/^\d+$/.test(numeric)) throw new Error(`Mixkit 素材 id 不合法：${id}`)
    if (type === 'audio' || id.startsWith('audio-')) {
      const url = `https://assets.mixkit.co/music/${numeric}/${numeric}.mp3`
      return {
        sourceId: `audio-${numeric}`,
        type: 'audio',
        category: 'bgm',
        title: `Mixkit Music #${numeric}`,
        author: 'Mixkit',
        downloadUrl: url,
        sourceUrl: url,
        license: 'Mixkit License',
        tags: ['音效'],
      }
    }
    return {
      sourceId: `video-${numeric}`,
      type: 'video',
      category: 'broll',
      title: `Mixkit Video #${numeric}`,
      author: 'Mixkit',
      thumbUrl: `https://assets.mixkit.co/videos/${numeric}/${numeric}-thumb-360-0.jpg`,
      downloadUrl: videoFileUrl(numeric),
      sourceUrl: videoFileUrl(numeric),
      license: 'Mixkit License',
    }
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) Object.assign(hit, await this.getAsset(hit.sourceId, hit.type))
    return {
      url: hit.downloadUrl as string,
      license: hit.license ?? 'Mixkit License',
      author: hit.author ?? 'Mixkit',
      sourceUrl: hit.sourceUrl,
    }
  }

  private async fetchPage(url: string): Promise<string> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    try {
      const res = await fetch(url, { headers: BROWSER_HEADERS, signal: controller.signal })
      if (!res.ok) throw new Error(`Mixkit 请求失败 ${res.status}`)
      return await res.text()
    } finally {
      clearTimeout(timer)
    }
  }
}

function videoFileUrl(id: string): string {
  return `https://assets.mixkit.co/videos/${id}/${id}-360.mp4`
}

function cleanTitle(raw: string | undefined): string | null {
  if (!raw) return null
  const t = raw.replace(/<[^>]*>/g, '').trim()
  return t || null
}
