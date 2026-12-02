import path from 'node:path'
import {
  APP_VERSION,
  type Core,
  findAssets,
  getAssetDetail,
  loadConfig,
  maskConfig,
  runChecks,
  saveConfig,
  setConfigPath,
} from '@assetbin/core'
import { createProviders, providerStatuses } from '@assetbin/providers'
import { Hono } from 'hono'
import { resolveWebDist } from './paths'
import { serveStaticDir } from './static'

export interface ServerOptions {
  core: Core
  /** 覆盖 web 产物目录；默认自动探测 */
  webDist?: string
}

interface AssetListItem {
  id: string
  type: string
  category: string | null
  title: string
  path: string | null
  duration: number | null
  width: number | null
  height: number | null
  ratio: string | null
  source: string | null
  license: string | null
  phash: string | null
  thumb: string | null
  tags: string[]
  thumbUrl: string | null
  previewUrl: string | null
}

/** 库媒体目录下的本地文件 → /media/... 供网页访问；其余原样（远端地址） */
export function toMediaUrl(core: Core, p: string | null | undefined): string | null {
  if (!p) return null
  const mediaRoot = path.join(core.home, 'media')
  if (!p.startsWith(mediaRoot)) return p
  const rel = path.relative(mediaRoot, p).split(path.sep).map(encodeURIComponent).join('/')
  return `/media/${rel}`
}

function itemOf(
  core: Core,
  found: { row: Record<string, unknown>; tags: string[] },
): AssetListItem {
  const r = found.row
  return {
    id: String(r.id),
    type: String(r.type),
    category: (r.category as string | null) ?? null,
    title: String(r.title),
    path: (r.path as string | null) ?? null,
    duration: (r.duration as number | null) ?? null,
    width: (r.width as number | null) ?? null,
    height: (r.height as number | null) ?? null,
    ratio: (r.ratio as string | null) ?? null,
    source: (r.source as string | null) ?? null,
    license: (r.license as string | null) ?? null,
    phash: (r.phash as string | null) ?? null,
    thumb: (r.thumb as string | null) ?? null,
    tags: found.tags,
    thumbUrl: toMediaUrl(core, r.thumb as string | null),
    previewUrl: toMediaUrl(core, r.path as string | null),
  }
}

export function createApp({ core, webDist }: ServerOptions) {
  const app = new Hono()

  // 库媒体文件（缩略图 / 视频预览）先于其余路由
  app.use('/media/*', serveStaticDir(core.home))

  const api = new Hono().basePath('/api/v1')

  api.get('/doctor', (c) => {
    const statuses = providerStatuses(createProviders(core.config))
    return c.json({
      ok: true,
      version: APP_VERSION,
      checks: runChecks(core, statuses),
      providers: statuses,
    })
  })

  api.get('/assets', (c) => {
    const { items, total } = findAssets(core, {
      q: c.req.query('q') ?? undefined,
      type: c.req.query('type') ?? undefined,
      category: c.req.query('category') ?? undefined,
      ratio: c.req.query('ratio') ?? undefined,
      tag: c.req.query('tag') ?? undefined,
      limit: Number(c.req.query('limit')) || 60,
      offset: Number(c.req.query('offset')) || 0,
    })
    return c.json({ q: c.req.query('q') ?? null, total, items: items.map((f) => itemOf(core, f)) })
  })

  api.get('/assets/:id', (c) => {
    const found = getAssetDetail(core, c.req.param('id'))
    if (!found) return c.json({ error: 'not found' }, 404)
    const r = found.row
    return c.json({
      item: {
        ...itemOf(core, found),
        description: r.description ?? '',
        mime: r.mime ?? null,
        size: r.size ?? null,
        fps: r.fps ?? null,
        sourceUrl: r.source_url ?? null,
        author: r.author ?? null,
        licenseUrl: r.license_url ?? null,
        createdAt: r.created_at ?? null,
      },
      tags: found.tags,
    })
  })

  api.get('/config', (c) => {
    const statuses = providerStatuses(createProviders(core.config))
    return c.json({ config: maskConfig(core.config), providers: statuses })
  })

  api.put('/config', async (c) => {
    const body = (await c.req.json().catch(() => null)) as { key?: string; value?: string } | null
    const key = body?.key ?? ''
    const value = body?.value ?? ''
    if (!/^providers\.[a-z0-9]+\.(apiKey|token)$/.test(key)) {
      return c.json({ error: 'key 只允许 providers.<来源>.apiKey|token' }, 400)
    }
    setConfigPath(core.config, key, value)
    await saveConfig(core.home, core.config)
    const statuses = providerStatuses(createProviders(core.config))
    return c.json({ ok: true, config: maskConfig(core.config), providers: statuses })
  })

  app.route('/', api)

  const dist = webDist ?? resolveWebDist()
  if (dist) {
    app.use('*', serveStaticDir(dist))
  }

  return app
}

export { loadConfig }
