import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { type Core, createCore, ingestBuffer, loadConfig } from '@assetbin/core'
import sharp from 'sharp'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from './app'

let core: Core

beforeEach(async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'assetbin-server-'))
  core = await createCore({ home })
  const buf = await sharp({
    create: { width: 640, height: 360, channels: 3, background: { r: 40, g: 90, b: 160 } },
  })
    .png()
    .toBuffer()
  await ingestBuffer(
    core,
    {
      type: 'image',
      title: 'rain street night',
      source: 'pexels',
      sourceId: '42',
      license: 'Pexels License',
      tags: ['雨夜'],
    },
    buf,
    'png',
  )
})

describe('API', () => {
  it('GET /assets 列表带缩略图 URL 与总数', async () => {
    const res = await createApp({ core }).request('/api/v1/assets')
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      total: number
      items: { id: string; thumbUrl: string | null }[]
    }
    expect(data.total).toBe(1)
    expect(data.items[0]?.id).toBe('pexels:42')
    expect(data.items[0]?.thumbUrl).toMatch(/^\/media\/thumb\/.+\.jpg$/)
  })

  it('GET /assets?q= 走中文分词检索', async () => {
    const res = await createApp({ core }).request('/api/v1/assets?q=雨夜')
    const data = (await res.json()) as { total: number }
    expect(data.total).toBe(1)
  })

  it('GET /assets/:id 详情，404 安全', async () => {
    const app = createApp({ core })
    const ok = await app.request('/api/v1/assets/pexels:42')
    expect(ok.status).toBe(200)
    const detail = (await ok.json()) as { item: { license: string }; tags: string[] }
    expect(detail.item.license).toBe('Pexels License')
    expect(detail.tags).toEqual(['雨夜'])

    const miss = await app.request('/api/v1/assets/nope')
    expect(miss.status).toBe(404)
  })

  it('PUT /config 只允许来源 key 字段，保存后 doctor 状态更新', async () => {
    const app = createApp({ core })
    const bad = await app.request('/api/v1/config', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: 'port', value: '3000' }),
    })
    expect(bad.status).toBe(400)

    const put = await app.request('/api/v1/config', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: 'providers.pexels.apiKey', value: 'test-key' }),
    })
    expect(put.status).toBe(200)
    const data = (await put.json()) as { providers: { id: string; configured: boolean }[] }
    expect(data.providers.find((p) => p.id === 'pexels')?.configured).toBe(true)

    // 持久化验证：新进程视角读 config 文件
    const reloaded = await loadConfig(core.home)
    expect(reloaded.providers.pexels?.apiKey).toBe('test-key')

    const doctor = await app.request('/api/v1/doctor')
    const d = (await doctor.json()) as { providers: { id: string; configured: boolean }[] }
    expect(d.providers.find((p) => p.id === 'pexels')?.configured).toBe(true)
  })

  it('配置目录检查与版本号出现在 doctor 响应', async () => {
    const res = await createApp({ core }).request('/api/v1/doctor')
    const d = (await res.json()) as { version: string; checks: { name: string; ok: boolean }[] }
    expect(d.version).toMatch(/^\d+\.\d+\.\d+/)
    expect(d.checks.some((c) => c.name === '素材来源')).toBe(true)
  })
})
