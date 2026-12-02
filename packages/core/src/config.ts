import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export interface AppConfig {
  port: number
  /** FFmpeg 可执行文件路径；不设则从 PATH 查找 */
  ffmpegPath?: string
  ffprobePath?: string
  /** 各素材来源的 key / token，使用者自行配置，明文存本机 */
  providers: Record<string, { apiKey?: string; token?: string }>
}

export const DEFAULT_CONFIG: AppConfig = { port: 23580, providers: {} }

export const MEDIA_SUBDIRS = [
  'image',
  'video',
  'audio',
  'font',
  'effect',
  'model3d',
  'thumb',
] as const

export function resolveHome(explicit?: string): string {
  return explicit ?? process.env.ASSETBIN_HOME ?? path.join(os.homedir(), '.assetbin')
}

export async function ensureLibraryDirs(home: string): Promise<string> {
  const dirs = [
    home,
    path.join(home, 'bin'),
    path.join(home, 'media'),
    ...MEDIA_SUBDIRS.map((t) => path.join(home, 'media', t)),
  ]
  for (const dir of dirs) await mkdir(dir, { recursive: true })
  return home
}

export function configFilePath(home: string): string {
  return path.join(home, 'config.json')
}

export async function loadConfig(home: string): Promise<AppConfig> {
  const file = configFilePath(home)
  if (!existsSync(file)) return structuredClone(DEFAULT_CONFIG)
  try {
    const raw = JSON.parse(await readFile(file, 'utf8')) as Partial<AppConfig>
    return { ...structuredClone(DEFAULT_CONFIG), ...raw, providers: raw.providers ?? {} }
  } catch {
    return structuredClone(DEFAULT_CONFIG)
  }
}

export async function saveConfig(home: string, config: AppConfig): Promise<void> {
  await ensureLibraryDirs(home)
  await writeFile(configFilePath(home), `${JSON.stringify(config, null, 2)}\n`, 'utf8')
}

/** 按点号路径设置嵌套字段，如 `providers.pexels.apiKey` */
export function setConfigPath(config: AppConfig, dotted: string, value: string): void {
  const keys = dotted.split('.')
  let target = config as unknown as Record<string, unknown>
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i] as string
    const next = target[key]
    if (typeof next !== 'object' || next === null) target[key] = {}
    target = target[key] as Record<string, unknown>
  }
  const last = keys.at(-1) as string
  target[last] = value
}

/** 打印 / 展示用的脱敏副本：key 类字段只显示是否已配置 */
export function maskConfig(config: AppConfig): Record<string, unknown> {
  const clone = structuredClone(config) as unknown as Record<string, unknown>
  const providers = clone.providers as Record<string, Record<string, unknown>>
  for (const provider of Object.values(providers)) {
    for (const key of Object.keys(provider)) {
      provider[key] = provider[key] ? '***（已配置）' : ''
    }
  }
  return clone
}
