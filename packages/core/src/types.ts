export type AssetType = 'image' | 'video' | 'audio' | 'font' | 'effect' | 'transition' | 'code'

/** 与数据库 assets 表列名一致（snake_case） */
export interface AssetRow {
  id: string
  type: AssetType
  category: string | null
  title: string
  description: string
  /** 本地绝对路径；code / transition 为 NULL */
  path: string | null
  /** code / transition 的正文 */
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
