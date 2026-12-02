import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { pHash } from './phash'

const W = 64
const H = 64

function patternBuffer(fn: (x: number, y: number) => number): Buffer {
  const buf = Buffer.alloc(W * H)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) buf[y * W + x] = fn(x, y) % 256
  }
  return buf
}

async function patternPng(fn: (x: number, y: number) => number): Promise<Buffer> {
  return sharp(patternBuffer(fn), { raw: { width: W, height: H, channels: 1 } })
    .png()
    .toBuffer()
}

describe('pHash', () => {
  it('同一图片哈希稳定，输出 16 位十六进制', async () => {
    const png = await patternPng((x, y) => x * 4 + y * 2)
    const h1 = await pHash(png)
    const h2 = await pHash(png)
    expect(h1).toBe(h2)
    expect(h1).toMatch(/^[0-9a-f]{16}$/)
  })

  it('不同图案哈希不同', async () => {
    const a = await pHash(await patternPng((x, y) => x * 4 + y * 2))
    const b = await pHash(await patternPng((x, y) => x * 7 + y * 11 + 5))
    expect(a).not.toBe(b)
  })
})
