import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import type { Context, Next } from 'hono'

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
}

/**
 * 手写静态服务（不依赖 @hono/node-server/serve-static 的 cwd 相对路径行为），
 * 未命中的 GET 回退 index.html，单页应用路由可用。
 */
export function serveStaticDir(dir: string) {
  const root = path.resolve(dir)
  const index = path.join(root, 'index.html')
  return async (c: Context, next: Next) => {
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') return next()
    let file = path.resolve(root, `.${decodeURIComponent(new URL(c.req.url).pathname)}`)
    if (file !== root && !file.startsWith(root + path.sep)) return next()
    try {
      const s = await stat(file)
      if (s.isDirectory()) file = path.join(file, 'index.html')
    } catch {
      file = index
    }
    try {
      const headers = {
        'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      }
      if (c.req.method === 'HEAD') return c.body(null, 200, headers)
      return c.body(await readFile(file), 200, headers)
    } catch {
      return next()
    }
  }
}
