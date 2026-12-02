import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'tsup'

const pkgDir = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(pkgDir, '../..')

export default defineConfig({
  entry: { cli: 'src/main.ts' },
  outDir: 'dist',
  format: ['esm'],
  target: 'node20',
  clean: true,
  // 内部 workspace 包打包进单文件；原生模块与公开运行时依赖保持 external
  noExternal: [/^@assetbin\//],
  external: ['better-sqlite3', 'sharp', 'hono', '@hono/node-server', 'citty', 'consola', 'open'],
  banner: { js: '#!/usr/bin/env node' },
  sourcemap: true,
  async onSuccess() {
    const distDir = path.join(pkgDir, 'dist')
    const copies: [string, string][] = [
      [path.join(rootDir, 'packages/core/src/db/migrations'), path.join(distDir, 'migrations')],
      [path.join(rootDir, 'packages/web/dist'), path.join(distDir, 'web')],
      [path.join(rootDir, 'skills/assetbin'), path.join(distDir, 'skills/assetbin')],
      [path.join(rootDir, 'README.md'), path.join(pkgDir, 'README.md')],
    ]
    for (const [src, dest] of copies) {
      if (!existsSync(src)) continue
      rmSync(dest, { recursive: true, force: true })
      mkdirSync(path.dirname(dest), { recursive: true })
      cpSync(src, dest, { recursive: true })
    }
  },
})
