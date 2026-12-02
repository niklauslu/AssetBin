import { existsSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { createCore } from './core'
import { ingestBuffer } from './ingest'

async function tempCore() {
  const home = await mkdtemp(path.join(tmpdir(), 'assetbin-ingest-'))
  return createCore({ home })
}

async function pngBuf(width = 640, height = 360): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 30, g: 60, b: 120 } },
  })
    .png()
    .toBuffer()
}

describe('ingest 入库', () => {
  it('图片：写文件、生成缩略图、pHash、FTS、标签', async () => {
    const core = await tempCore()
    const buf = await pngBuf()
    const r = await ingestBuffer(
      core,
      {
        type: 'image',
        title: '雨夜街道测试图',
        source: 'pexels',
        sourceId: '999',
        sourceUrl: 'https://www.pexels.com/photo/999/',
        author: 'someone',
        license: 'Pexels License',
        tags: ['雨夜', 'test tag'],
      },
      buf,
      'png',
    )

    expect(r.deduped).toBe(false)
    expect(r.id).toBe('pexels:999')
    expect(r.path).toBeTruthy()
    expect(existsSync(r.path as string)).toBe(true)

    const row = core.db.prepare('SELECT * FROM assets WHERE id = ?').get('pexels:999') as Record<
      string,
      unknown
    >
    expect(row.type).toBe('image')
    expect(row.width).toBe(640)
    expect(row.height).toBe(360)
    expect(row.ratio).toBe('16:9')
    expect(row.license).toBe('Pexels License')
    expect(String(row.phash)).toMatch(/^[0-9a-f]{16}$/)
    expect(row.thumb).toBeTruthy()
    expect(existsSync(row.thumb as string)).toBe(true)

    const hit = core.db
      .prepare('SELECT asset_id FROM assets_fts WHERE assets_fts MATCH ?')
      .get('雨') as { asset_id: string }
    expect(hit.asset_id).toBe('pexels:999')

    const tags = core.db
      .prepare(
        'SELECT t.name FROM asset_tags at JOIN tags t ON t.id = at.tag_id WHERE at.asset_id = ? ORDER BY t.name',
      )
      .all('pexels:999') as { name: string }[]
    expect(tags.map((t) => t.name)).toEqual(['test tag', '雨夜'])
  })

  it('重复 (source, source_id) 去重跳过', async () => {
    const core = await tempCore()
    const input = { type: 'image' as const, title: 'x', source: 'pexels', sourceId: '1' }
    const buf = await pngBuf()
    await ingestBuffer(core, input, buf, 'png')
    const r2 = await ingestBuffer(core, input, buf, 'png')
    expect(r2.deduped).toBe(true)
    expect(r2.path).toBeNull()
  })

  it('无来源的本地文件按内容哈希生成 id', async () => {
    const core = await tempCore()
    const r = await ingestBuffer(
      core,
      { type: 'image', title: 'local file' },
      await pngBuf(200, 200),
      'png',
    )
    expect(r.id).toMatch(/^local-[0-9a-f]{12}$/)
  })

  it('SVG 图标保留原 .svg 文件且生成缩略图；字体文件直接落盘', async () => {
    const core = await tempCore()
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10" fill="#55b3ff"/></svg>',
    )
    const rSvg = await ingestBuffer(
      core,
      { type: 'image', title: 'dot icon', source: 'iconify', sourceId: 'demo/dot', license: 'MIT' },
      svg,
      'svg',
    )
    expect(rSvg.path).toMatch(/\.svg$/)
    expect(existsSync(rSvg.path as string)).toBe(true)

    const fontBuf = Buffer.from('fake-ttf-bytes')
    const rFont = await ingestBuffer(
      core,
      { type: 'font', title: 'Inter', source: 'fontsource', sourceId: 'inter', license: 'OFL-1.1' },
      fontBuf,
      'ttf',
    )
    expect(rFont.path).toMatch(/\.ttf$/)
    expect(existsSync(rFont.path as string)).toBe(true)
    expect(rFont.phash).toMatch(/^[0-9a-f]{16}$/)
  })
})
