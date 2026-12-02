import {
  type AssetType,
  BaseProvider,
  type ResolvedAsset,
  type SearchHit,
  type SearchQuery,
  USER_AGENT,
} from '../base-provider'

const API = 'https://api.polyhaven.com'

interface PolyHavenEntry {
  type: number // 0 = hdri, 1 = texture, 2 = model
  name: string
  categories?: string[]
  tags?: string[]
  authors?: Record<string, string>
}

interface PolyHavenFileNode {
  url?: string
  size?: number
}

interface PolyHavenFiles {
  tonemapped?: PolyHavenFileNode
  Diffuse?: Record<string, Record<string, PolyHavenFileNode>>
  gltf?: Record<string, { gltf?: PolyHavenFileNode }>
  fbx?: Record<string, { fbx?: PolyHavenFileNode }>
  blend?: Record<string, { blend?: PolyHavenFileNode }>
}

export class PolyHavenProvider extends BaseProvider {
  readonly id = 'polyhaven'
  readonly displayName = 'Poly Haven'
  readonly types: AssetType[] = ['image', 'model3d']

  private imageCache: [string, PolyHavenEntry][] | null = null
  private modelCache: [string, PolyHavenEntry][] | null = null

  isConfigured(): boolean {
    return true
  }

  configHint(): string {
    return '免 key（全 CC0 纹理贴图、HDRI 与 3D 模型，免署名可商用）'
  }

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const isModel = query.type === 'model3d'
    const entries = isModel ? await this.loadModels() : await this.loadImages()
    const terms = query.q.trim().toLowerCase().split(/\s+/).filter(Boolean)

    const matched = entries.filter(([id, item]) => {
      if (query.category) {
        const cat = categoryOf(item)
        if (cat !== query.category) return false
      }
      if (terms.length === 0) return true
      const hay = [id, item.name, ...(item.categories ?? []), ...(item.tags ?? [])]
        .join(' ')
        .toLowerCase()
      return terms.every((t) => hay.includes(t))
    })

    const page = query.page ?? 1
    const size = 20
    return matched.slice((page - 1) * size, page * size).map(([id, item]) => toHit(id, item))
  }

  async getAsset(id: string): Promise<SearchHit> {
    const kind = id.startsWith('model-') ? 'model' : id.startsWith('hdri-') ? 'hdri' : 'tex'
    const rawId = id.replace(/^(tex|hdri|model)-/, '')
    const res = await fetch(`${API}/info/${encodeURIComponent(rawId)}`, {
      headers: { 'User-Agent': USER_AGENT },
    })
    if (!res.ok) throw new Error(`Poly Haven 素材 ${id} 不存在（${res.status}）`)
    const info = (await res.json()) as PolyHavenEntry
    const forcedType = kind === 'model' ? 2 : kind === 'hdri' ? 0 : (info.type ?? 1)
    const hit = toHit(rawId, { ...info, type: forcedType })
    const filesRes = await fetch(`${API}/files/${encodeURIComponent(rawId)}`, {
      headers: { 'User-Agent': USER_AGENT },
    })
    if (filesRes.ok) {
      const files = (await filesRes.json()) as PolyHavenFiles
      const url = pickPolyHavenUrl(files, kind)
      if (url) hit.downloadUrl = url
    }
    return hit
  }

  async resolve(hit: SearchHit): Promise<ResolvedAsset> {
    if (!hit.downloadUrl) {
      const kind = hit.sourceId.startsWith('model-')
        ? 'model'
        : hit.sourceId.startsWith('hdri-')
          ? 'hdri'
          : 'tex'
      const rawId = hit.sourceId.replace(/^(tex|hdri|model)-/, '')
      const res = await fetch(`${API}/files/${encodeURIComponent(rawId)}`, {
        headers: { 'User-Agent': USER_AGENT },
      })
      if (!res.ok) throw new Error(`Poly Haven 文件列表获取失败（${res.status}）`)
      const files = (await res.json()) as PolyHavenFiles
      const url = pickPolyHavenUrl(files, kind)
      if (!url) throw new Error(`Poly Haven 素材 ${hit.sourceId} 没找到可下载文件`)
      hit.downloadUrl = url
    }
    return {
      url: hit.downloadUrl,
      license: 'CC0 1.0',
      licenseUrl: 'https://polyhaven.com/license',
      author: hit.author,
      sourceUrl: hit.sourceUrl,
    }
  }

  private async loadImages(): Promise<[string, PolyHavenEntry][]> {
    if (this.imageCache) return this.imageCache
    const [texRes, hdriRes] = await Promise.all([
      fetch(`${API}/assets?t=textures`, { headers: { 'User-Agent': USER_AGENT } }),
      fetch(`${API}/assets?t=hdris`, { headers: { 'User-Agent': USER_AGENT } }),
    ])
    if (!texRes.ok && !hdriRes.ok) {
      throw new Error(`Poly Haven ${texRes.status} / ${hdriRes.status}`)
    }
    const merged: [string, PolyHavenEntry][] = []
    if (texRes.ok) {
      const data = (await texRes.json()) as Record<string, PolyHavenEntry>
      for (const [k, v] of Object.entries(data)) merged.push([k, v])
    }
    if (hdriRes.ok) {
      const data = (await hdriRes.json()) as Record<string, PolyHavenEntry>
      for (const [k, v] of Object.entries(data)) merged.push([k, v])
    }
    this.imageCache = merged
    return merged
  }

  private async loadModels(): Promise<[string, PolyHavenEntry][]> {
    if (this.modelCache) return this.modelCache
    const res = await fetch(`${API}/assets?t=models`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`Poly Haven ${res.status} ${res.statusText}`)
    const data = (await res.json()) as Record<string, PolyHavenEntry>
    this.modelCache = Object.entries(data)
    return this.modelCache
  }
}

export function pickPolyHavenUrl(
  files: PolyHavenFiles,
  kind: 'tex' | 'hdri' | 'model',
): string | undefined {
  if (kind === 'model') {
    for (const res of ['2k', '1k', '4k']) {
      const url = files.gltf?.[res]?.gltf?.url ?? files.fbx?.[res]?.fbx?.url
      if (url) return url
    }
    return files.blend?.['2k']?.blend?.url ?? files.blend?.['1k']?.blend?.url
  }
  if (kind === 'hdri' && files.tonemapped?.url) return files.tonemapped.url
  const diff = files.Diffuse
  if (diff) {
    for (const res of ['2k', '1k', '4k']) {
      const url = diff[res]?.jpg?.url ?? diff[res]?.png?.url
      if (url) return url
    }
  }
  return files.tonemapped?.url
}

function categoryOf(item: PolyHavenEntry): string {
  if (item.type === 0) return 'hdri'
  if (item.type === 2) {
    const joined = [...(item.categories ?? []), ...(item.tags ?? [])].join(' ').toLowerCase()
    if (/(tech|electronic|camera|industrial|machine|tool|weapon|vehicle)/.test(joined))
      return 'tech'
    if (/(building|architecture|nature|landscape|rock|tree)/.test(joined)) return 'scene'
    return 'prop'
  }
  return 'texture'
}

function toHit(rawId: string, item: PolyHavenEntry): SearchHit {
  const isModel = item.type === 2
  const isHdri = item.type === 0
  const prefix = isModel ? 'model' : isHdri ? 'hdri' : 'tex'
  const authors = item.authors ? Object.keys(item.authors).join(', ') : undefined
  const label = isModel ? '3D Model' : isHdri ? 'HDRI' : 'Texture'
  return {
    sourceId: `${prefix}-${rawId}`,
    type: isModel ? 'model3d' : 'image',
    category: categoryOf(item),
    title: `${item.name} (${label})`,
    thumbUrl: `https://cdn.polyhaven.com/asset_img/thumbs/${rawId}.png?height=360`,
    sourceUrl: `https://polyhaven.com/a/${rawId}`,
    author: authors,
    license: 'CC0 1.0',
    tags: [...(item.categories ?? []), ...(item.tags ?? [])].slice(0, 8),
  }
}
