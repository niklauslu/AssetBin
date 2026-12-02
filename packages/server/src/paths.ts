import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

/**
 * web 构建产物位置，按优先级：
 * 1. ASSETBIN_WEB_DIST 环境变量（打包 / 发布布局可显式指定）
 * 2. workspace 布局：packages/web/dist
 * 3. 发布布局：与 server 产物同级的 web/
 */
export function resolveWebDist(): string | null {
  const candidates = [
    process.env.ASSETBIN_WEB_DIST,
    path.resolve(here, 'web'), // 打包发布布局：dist/cli.js 同级 dist/web/
    path.resolve(here, '../../web/dist'), // workspace 布局：packages/server/src → packages/web/dist
    path.resolve(here, '../web'),
  ].filter((p): p is string => Boolean(p))
  return candidates.find((p) => existsSync(path.join(p, 'index.html'))) ?? null
}
