export type AssetType = 'image' | 'video' | 'audio' | 'font' | 'effect' | 'model3d' | 'code'

export interface SearchQuery {
  q: string
  type?: AssetType
  /** 二级小类过滤，如 photo / icon / texture / hdri / broll / bgm / sfx / prop */
  category?: string
  /** '16:9' | '9:16' | '1:1'，provider 自行映射到各自的 orientation 参数 */
  ratio?: string
  minDurationSec?: number
  maxDurationSec?: number
  page?: number
}

/** 一次搜索命中（尚未下载，只有元数据与地址） */
export interface SearchHit {
  /** 来源内部 id，fetch 用 `<provider>:<id>` 引用 */
  sourceId: string
  type: AssetType
  /** 二级小类，入库时直接落 assets.category */
  category?: string
  title: string
  width?: number
  height?: number
  durationSec?: number
  sizeBytes?: number
  thumbUrl?: string
  previewUrl?: string
  /** 真实下载地址；搜索响应里拿得到就带上，resolve 时优先使用，省一次详情请求 */
  downloadUrl?: string
  /** 素材原始页面（许可留痕用）；拿不到页面就留空 */
  sourceUrl?: string
  author?: string
  license?: string
  tags?: string[]
}

/** 真实下载地址与许可留痕，入库前取 */
export interface ResolvedAsset {
  url: string
  license: string
  licenseUrl?: string
  author?: string
  sourceUrl?: string
}

/** 比例 → API 的 orientation 参数（Pexels / Pixabay 通用语义） */
export function orientationOf(
  ratio: string | undefined,
): 'landscape' | 'portrait' | 'square' | undefined {
  if (ratio === '16:9') return 'landscape'
  if (ratio === '9:16') return 'portrait'
  if (ratio === '1:1') return 'square'
  return undefined
}

/**
 * 命中项方向是否符合请求比例。
 * 给 API 不支持 orientation 参数的来源做本地兜底过滤（Pixabay 视频接口即如此，
 * 不传 orientation 时会静默混入横屏片）。
 */
export function matchesOrientation(
  hit: { width?: number; height?: number },
  orientation: 'landscape' | 'portrait' | 'square' | undefined,
): boolean {
  if (!orientation) return true
  const { width, height } = hit
  if (!width || !height) return true
  if (orientation === 'portrait') return height > width
  if (orientation === 'landscape') return width > height
  return Math.abs(width / height - 1) < 0.05
}

export const USER_AGENT = 'AssetBin/0.2.0 (https://github.com/niklauslu/AssetBin)'

/**
 * 素材来源适配器契约（对齐 docs/TECHNICAL_DESIGN.md §4）。
 * 没配 key 的来源 isConfigured() 为 false，搜索时自动跳过、不报错。
 */
export abstract class BaseProvider {
  abstract readonly id: string
  abstract readonly displayName: string
  abstract readonly types: AssetType[]
  /** 是否需要用户配置 API key / token（免 key 来源为 false） */
  readonly requiresKey: boolean = false
  abstract isConfigured(): boolean
  /** 未配置时给用户看的配置命令提示 */
  configHint(): string {
    return `assetbin config set providers.${this.id}.apiKey <key>`
  }
  abstract search(query: SearchQuery): Promise<SearchHit[]>
  /** 按 id 取单条（fetch <source:id> 用）；不支持按 id 取的来源抛错并说明 */
  abstract getAsset(id: string, type?: AssetType): Promise<SearchHit>
  /** 入库前取真实下载地址与许可；优先用 hit 上已带的地址，省一次详情请求 */
  abstract resolve(hit: SearchHit): Promise<ResolvedAsset>
}
