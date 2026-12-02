import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../config'
import { detectFfmpeg } from './ffmpeg'

describe('detectFfmpeg（软依赖，不抛错）', () => {
  it('本机有则返回路径与版本，无则全 null', async () => {
    const info = await detectFfmpeg(DEFAULT_CONFIG)
    if (info.ffmpegPath) {
      expect(info.version).toMatch(/^\d/)
      expect(info.ffprobePath).toBeTruthy()
    } else {
      expect(info.version).toBeNull()
      expect(info.ffprobePath).toBeNull()
    }
  })
})
