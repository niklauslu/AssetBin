import { defineConfig } from 'tsup'

export default defineConfig({
  entry: { cli: 'src/main.ts' },
  outDir: 'dist',
  format: ['esm'],
  target: 'node20',
  // 原生模块保持外部依赖；workspace 包随 tsup 默认 external（链接解析）。
  // TODO(阶段 4 发布)：noExternal 打包 @aicliplib/*，并把 core 迁移 SQL 与 web dist 拷进 dist。
  external: ['better-sqlite3', 'sharp'],
  banner: { js: '#!/usr/bin/env node' },
  sourcemap: true,
})
