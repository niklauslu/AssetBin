import { serve } from '@hono/node-server'
import { createApp, type ServerOptions } from './app'

export interface RunningServer {
  port: number
  url: string
  close(): Promise<void>
}

export async function startServer(
  options: ServerOptions & { port?: number },
): Promise<RunningServer> {
  const app = createApp(options)
  const port = options.port ?? 23580
  const server = serve({ fetch: app.fetch, port, hostname: '127.0.0.1' })
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })
  return {
    port,
    url: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
      }),
  }
}

export { createApp } from './app'
export { resolveWebDist } from './paths'
