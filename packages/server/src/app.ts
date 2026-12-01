import { type Core, runChecks } from '@aicliplib/core'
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
  title: string
  path: string | null
  thumb: string | null
  duration: number | null
  width: number | null
  height: number | null
}

export function createApp({ core, webDist }: ServerOptions) {
  const app = new Hono()

  const api = new Hono().basePath('/api/v1')
  api.get('/doctor', (c) => c.json({ ok: true, checks: runChecks(core) }))
  api.get('/assets', (c) => {
    const type = c.req.query('type')
    const limit = Math.min(Number(c.req.query('limit')) || 200, 500)
    const rows = (
      type
        ? core.db
            .prepare(
              'SELECT id, type, title, path, thumb, duration, width, height FROM assets WHERE type = ? LIMIT ?',
            )
            .all(type, limit)
        : core.db
            .prepare(
              'SELECT id, type, title, path, thumb, duration, width, height FROM assets LIMIT ?',
            )
            .all(limit)
    ) as AssetListItem[]
    return c.json({ items: rows, total: rows.length })
  })
  app.route('/', api)

  const dist = webDist ?? resolveWebDist()
  if (dist) {
    app.use('*', serveStaticDir(dist))
  }

  return app
}
