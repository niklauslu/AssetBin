import { createCore } from '@aicliplib/core'
import { consola } from 'consola'
import { startServer } from './index'

/** 开发时单独起 API 服务（配合 pnpm dev:web，Vite 会代理 /api 过来） */
const core = await createCore()
const server = await startServer({ core, port: 23580 })
consola.box(`AIClipLib API 已启动\n${server.url}（仅本机）`)
