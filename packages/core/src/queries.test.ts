import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { createCore } from './core'
import { ingestBuffer } from './ingest'
import { duplicateGroups, findAssets, getAssetDetail, removeAsset } from './queries'

const tempHome = () => mkdtemp(path.join(tmpdir(), 'aicliplib-queries-'))

async function patternPng(fn: (x: number, y: number) => number, w = 640, h = 360): Promise<Buffer> {
  const buf = Buffer.alloc(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) buf[y * w + x] = fn(x, y) % 256
  return sharp(buf, { raw: { width: w, height: h, channels: 1 } })
    .png()
    .toBuffer()
}

async function seed() {
  const core = await createCore({ home: await tempHome() })
  await ingestBuffer(
    core,
    {
      type: 'image',
      title: '雨夜街道霓虹',
      source: 'pexels',
      sourceId: '1',
      license: 'Pexels License',
      tags: ['雨夜'],
      author: 'a',
    },
    await patternPng((x, y) => x * 4 + y * 2),
    'png',
  )
  await ingestBuffer(
    core,
    {
      type: 'image',
      title: 'mountain lake',
      source: 'pixabay',
      sourceId: '2',
      license: 'Pixabay Content License',
      tags: ['自然'],
    },
    await patternPng((x, y) => x * 7 + y * 11 + 5),
    'png',
  )
  // 同一内容第二次入库（不同来源 id）→ 感知哈希相同 → 去重组
  await ingestBuffer(
    core,
    {
      type: 'image',
      title: '雨夜街道副本',
      source: 'pexels',
      sourceId: '3',
      license: 'Pexels License',
    },
    await patternPng((x, y) => x * 4 + y * 2),
    'png',
  )
  // 手工插一条带时长的记录，验证 --dur 过滤
  core.db
    .prepare(
      `INSERT INTO assets (id, type, title, path, duration, ratio, license) VALUES (?, 'video', '城市夜景 15 秒', NULL, 15, '16:9', 'Mixkit License')`,
    )
    .run('mixkit:video-9')
  core.db
    .prepare('INSERT INTO assets_fts (asset_id, search_text) VALUES (?, ?)')
    .run('mixkit:video-9', '城 市 夜 景 15 秒')
  return core
}

describe('findAssets', () => {
  it('关键词（中文逐字 FTS）', async () => {
    const core = await seed()
    const r = findAssets(core, { q: '雨夜' })
    expect(r.total).toBe(2) // 原件 + 副本
    expect(r.items.every((i) => String(i.row.title).includes('雨夜'))).toBe(true)
  })

  it('英文分词大小写不敏感', async () => {
    const core = await seed()
    expect(findAssets(core, { q: 'Mountain' }).total).toBe(1)
  })

  it('type / ratio / dur 过滤', async () => {
    const core = await seed()
    expect(findAssets(core, { type: 'video' }).total).toBe(1)
    expect(findAssets(core, { ratio: '16:9' }).total).toBeGreaterThanOrEqual(1)
    expect(findAssets(core, { durMin: 10, durMax: 20 }).items.map((i) => i.row.id)).toEqual([
      'mixkit:video-9',
    ])
    expect(findAssets(core, { durMin: 100 }).total).toBe(0)
  })

  it('tag 过滤', async () => {
    const core = await seed()
    const r = findAssets(core, { tag: '雨夜' })
    expect(r.items.map((i) => i.row.id)).toEqual(['pexels:1'])
  })

  it('查无结果不是错误', async () => {
    const core = await seed()
    const r = findAssets(core, { q: '不存在的词' })
    expect(r.total).toBe(0)
    expect(r.items).toEqual([])
  })
})

describe('getAssetDetail / duplicateGroups / removeAsset', () => {
  it('详情带标签', async () => {
    const core = await seed()
    const d = getAssetDetail(core, 'pexels:1')
    expect(d?.row.title).toBe('雨夜街道霓虹')
    expect(d?.tags).toEqual(['雨夜'])
    expect(getAssetDetail(core, 'nope')).toBeNull()
  })

  it('同内容不同 id 组成去重组，removeAsset 删行删文件', async () => {
    const core = await seed()
    const groups = duplicateGroups(core)
    expect(groups).toHaveLength(1)
    expect(groups[0]?.assets.map((a) => a.id)).toEqual(['pexels:1', 'pexels:3'])

    const victim = groups[0]?.assets[1] as { id: string; path: string | null }
    expect(victim.path).toBeTruthy()
    const { removedFiles } = removeAsset(core, victim.id)
    expect(removedFiles.length).toBeGreaterThanOrEqual(1)
    expect(getAssetDetail(core, victim.id)).toBeNull()
    expect(duplicateGroups(core)).toHaveLength(0)
  })
})
