import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import sharp from 'sharp'

const SIZE = 32
const LOW = 8

export async function sha256File(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    const stream = createReadStream(file)
    stream.on('error', reject)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
  })
}

/**
 * 64-bit 感知哈希：32×32 灰度 → 2D DCT → 左上 8×8 低频块按 AC 中值出 64 位，
 * 十六进制 16 字符。音频不走这里（用 sha256File 去重）。
 */
export async function pHash(input: string | Buffer): Promise<string> {
  const { data } = await sharp(input)
    .greyscale()
    .resize(SIZE, SIZE, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  const pixels = new Float64Array(SIZE * SIZE)
  for (let i = 0; i < pixels.length; i++) pixels[i] = data[i] ?? 0

  const freq = dct2d(pixels)
  const low: number[] = []
  for (let u = 0; u < LOW; u++) {
    for (let v = 0; v < LOW; v++) low.push(freq[u * SIZE + v] as number)
  }
  const sorted = [...low.slice(1)].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)] as number

  let bits = ''
  for (let i = 1; i < low.length; i++) bits += (low[i] as number) > median ? '1' : '0'
  return BigInt(`0b${bits}`).toString(16).padStart(16, '0')
}

function dct2d(px: Float64Array): Float64Array {
  const tmp = new Float64Array(SIZE * SIZE)
  const out = new Float64Array(SIZE * SIZE)
  for (let y = 0; y < SIZE; y++) {
    dct1dInto(px.subarray(y * SIZE, (y + 1) * SIZE), tmp.subarray(y * SIZE, (y + 1) * SIZE))
  }
  const col = new Float64Array(SIZE)
  const dst = new Float64Array(SIZE)
  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) col[y] = tmp[y * SIZE + x] as number
    dct1dInto(col, dst)
    for (let y = 0; y < SIZE; y++) out[y * SIZE + x] = dst[y] as number
  }
  return out
}

function dct1dInto(input: Float64Array, out: Float64Array): void {
  const n = input.length
  for (let u = 0; u < n; u++) {
    let sum = 0
    for (let x = 0; x < n; x++)
      sum += (input[x] as number) * Math.cos(((2 * x + 1) * u * Math.PI) / (2 * n))
    out[u] = sum * (u === 0 ? Math.SQRT1_2 : 1) * Math.sqrt(2 / n)
  }
}
