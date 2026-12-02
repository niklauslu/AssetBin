import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { promisify } from 'node:util'
import type { AppConfig } from '../config'

const run = promisify(execFile)

export interface FfmpegInfo {
  ffmpegPath: string | null
  ffprobePath: string | null
  version: string | null
}

export interface MediaMeta {
  durationSec: number | null
  width: number | null
  height: number | null
  fps: number | null
  hasAudio: boolean
}

async function which(bin: string): Promise<string | null> {
  try {
    const cmd = process.platform === 'win32' ? 'where' : 'which'
    const { stdout } = await run(cmd, [bin])
    const first = stdout.trim().split('\n')[0]
    return first ? first.trim() : null
  } catch {
    return null
  }
}

async function resolveBinary(configured: string | undefined, name: string): Promise<string | null> {
  if (configured && existsSync(configured)) return configured
  return which(name)
}

/** 软依赖探测：找不到时各项为 null，调用方据此降级（不报错中断） */
export async function detectFfmpeg(config: AppConfig): Promise<FfmpegInfo> {
  const ffmpegPath = await resolveBinary(config.ffmpegPath, 'ffmpeg')
  const ffprobePath = await resolveBinary(config.ffprobePath, 'ffprobe')
  let version: string | null = null
  if (ffmpegPath) {
    try {
      const { stdout } = await run(ffmpegPath, ['-version'])
      version = stdout.split(' ')[2] ?? null
    } catch {
      version = null
    }
  }
  return { ffmpegPath, ffprobePath, version }
}

interface ProbeStream {
  codec_type?: string
  width?: number
  height?: number
  duration?: string
  avg_frame_rate?: string
}

interface ProbeResult {
  streams?: ProbeStream[]
  format?: { duration?: string }
}

function parseFps(rate: string | undefined): number | null {
  if (!rate) return null
  const [num, den] = rate.split('/')
  const n = Number(num)
  const d = Number(den ?? '1')
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null
  return n / d
}

export async function probeMedia(ffprobePath: string, file: string): Promise<MediaMeta> {
  const { stdout } = await run(ffprobePath, [
    '-v',
    'quiet',
    '-print_format',
    'json',
    '-show_format',
    '-show_streams',
    file,
  ])
  const data = JSON.parse(stdout) as ProbeResult
  const video = data.streams?.find((s) => s.codec_type === 'video')
  const audio = data.streams?.find((s) => s.codec_type === 'audio')
  const duration = Number(data.format?.duration ?? video?.duration)
  return {
    durationSec: Number.isFinite(duration) && duration > 0 ? duration : null,
    width: video?.width ?? null,
    height: video?.height ?? null,
    fps: parseFps(video?.avg_frame_rate),
    hasAudio: Boolean(audio),
  }
}

export async function makeThumbnail(
  ffmpegPath: string,
  video: string,
  outPath: string,
  atSec = 1,
): Promise<string> {
  await run(ffmpegPath, [
    '-ss',
    String(atSec),
    '-i',
    video,
    '-frames:v',
    '1',
    '-vf',
    'scale=480:-2',
    '-y',
    outPath,
  ])
  return outPath
}
