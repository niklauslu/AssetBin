import type { Core } from './core'

export interface CheckItem {
  name: string
  ok: boolean
  detail: string
  hint?: string
}

export interface ProviderStatus {
  id: string
  displayName: string
  types?: string[]
  requiresKey?: boolean
  configured: boolean
  hint: string
}

/** doctor 检查：cli 打印成表格，server 原样返回 JSON */
export function runChecks(core: Core, providers?: ProviderStatus[]): CheckItem[] {
  const count = (core.db.prepare('SELECT COUNT(*) AS n FROM assets').get() as { n: number }).n
  const missing = providers?.filter((p) => !p.configured) ?? []
  const sourceDetail = providers
    ? providers.map((p) => `${p.displayName} ${p.configured ? '已配置' : '未配置'}`).join(' · ')
    : '暂未接入 provider'
  return [
    { name: 'Node.js', ok: true, detail: process.version },
    { name: '配置目录', ok: true, detail: core.home },
    { name: '数据库', ok: true, detail: `${count} 条素材` },
    core.ffmpeg.ffmpegPath
      ? {
          name: 'FFmpeg',
          ok: true,
          detail: `${core.ffmpeg.version ?? '未知版本'} · ${core.ffmpeg.ffmpegPath}`,
        }
      : {
          name: 'FFmpeg',
          ok: false,
          detail: '未检测到（缩略图 / 时长 / 视频 pHash 已降级）',
          hint: 'brew install ffmpeg；或等 assetbin doctor --install-ffmpeg 接入自动下载',
        },
    {
      name: '素材来源',
      ok: true,
      detail: sourceDetail,
      hint: missing.length > 0 ? missing.map((p) => p.hint).join('；') : undefined,
    },
  ]
}
