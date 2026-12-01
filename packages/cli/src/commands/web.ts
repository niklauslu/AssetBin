import { createCore } from '@aicliplib/core'
import { resolveWebDist, startServer } from '@aicliplib/server'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'web', description: '启动本地网页界面（仅监听 127.0.0.1）' },
  args: {
    port: { type: 'string', description: '端口，默认取配置（23580）' },
    open: { type: 'boolean', default: true, description: '自动打开浏览器（--no-open 关闭）' },
  },
  async run({ args }) {
    const core = await createCore()
    const port = Number(args.port) || core.config.port
    if (!resolveWebDist()) {
      consola.warn('未找到网页构建产物，只有 API 可用。先跑 pnpm --filter @aicliplib/web build')
    }
    try {
      const server = await startServer({ core, port })
      consola.box(`AIClipLib 已启动\n\n  ${server.url}\n\n  Ctrl+C 停止`)
      if (args.open) {
        const { default: open } = await import('open')
        await open(server.url)
      }
    } catch (error) {
      consola.error(`启动失败：${error instanceof Error ? error.message : String(error)}`)
      consola.info('端口被占用？换一个：aicliplib web --port 23581')
      process.exitCode = 1
    }
  },
})
