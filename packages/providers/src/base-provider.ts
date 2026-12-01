export type AssetType = 'image' | 'video' | 'audio' | 'font' | 'effect' | 'transition' | 'code'

export interface SearchQuery {
  q: string
  type?: AssetType
  ratio?: string
  minDurationSec?: number
  maxDurationSec?: number
  page?: number
}

/** 一次搜索命中（尚未下载，只有元数据与预览地址） */
export interface SearchHit {
  /** 来源内部 id，fetch 用 `<provider>:<id>` 引用 */
  sourceId: string
  type: AssetType
  title: string
  width?: number
  height?: number
  durationSec?: number
  previewUrl?: string
  sourceUrl: string
  author?: string
  license?: string
}

/** 真实下载地址与许可留痕，入库前取 */
export interface ResolvedAsset {
  url: string
  license: string
  licenseUrl?: string
  author?: string
  sourceUrl: string
}

/**
 * 素材来源适配器契约（对齐 docs/TECHNICAL_DESIGN.md §4）。
 * 没配 key 的来源 isConfigured() 为 false，搜索时自动跳过、不报错。
 */
export abstract class BaseProvider {
  abstract readonly id: string
  abstract readonly types: AssetType[]
  abstract isConfigured(): boolean
  abstract search(query: SearchQuery): Promise<SearchHit[]>
  abstract resolve(hit: SearchHit): Promise<ResolvedAsset>
}
