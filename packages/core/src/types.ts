/**
 * 7 个一级大类（按媒体形态、预览器与剪辑/代码消费方式划分）：
 * - video / image / audio / font / effect / model3d：文件落地在 ~/.assetbin/media/<type>/
 * - code：文本配方（转场、动效、Shader、FFmpeg 命令、镜头模板），存数据库 content
 */
export type AssetType = 'image' | 'video' | 'audio' | 'font' | 'effect' | 'model3d' | 'code'

/** 各大类推荐的二级小类（category），按 AI 视频剪辑与创作环节用途划分 */
export const ASSET_CATEGORIES: Record<AssetType, readonly string[]> = {
  video: ['broll', 'archive', 'overlay', 'background'],
  image: ['photo', 'artwork', 'texture', 'hdri', 'icon', 'sticker'],
  audio: ['bgm', 'sfx', 'ambience'],
  font: ['sans', 'serif', 'mono', 'display', 'handwriting'],
  effect: ['lottie', 'overlay', 'lut'],
  model3d: ['prop', 'scene', 'tech', 'character'],
  code: ['transition', 'motion', 'shader', 'ffmpeg', 'template'],
} as const

/** 与数据库 assets 表列名一致（snake_case） */
export interface AssetRow {
  id: string
  type: AssetType
  category: string | null
  title: string
  description: string
  /** 本地绝对路径；code 为 NULL */
  path: string | null
  /** code 的正文 */
  content: string | null
  /** code 的语言：js / css / glsl / ffmpeg */
  language: string | null
  mime: string | null
  size: number | null
  width: number | null
  height: number | null
  duration: number | null
  fps: number | null
  ratio: string | null
  source: string | null
  source_id: string | null
  source_url: string | null
  author: string | null
  license: string | null
  license_url: string | null
  phash: string | null
  thumb: string | null
  /** JSON 数组字符串 */
  colors: string | null
  /** JSON：字体字重、代码依赖等 */
  extra: string | null
  created_at: string
  updated_at: string
}
