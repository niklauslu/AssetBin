import { type AppConfig, ensureLibraryDirs, loadConfig, resolveHome } from './config'
import { type Db, dbPath, openDatabase } from './db'
import { detectFfmpeg, type FfmpegInfo } from './media/ffmpeg'

/** 组装好的本地运行时：cli 与 server 都吃这一个对象 */
export interface Core {
  home: string
  config: AppConfig
  db: Db
  ffmpeg: FfmpegInfo
}

export async function createCore(options: { home?: string } = {}): Promise<Core> {
  const home = resolveHome(options.home)
  await ensureLibraryDirs(home)
  const config = await loadConfig(home)
  const ffmpeg = await detectFfmpeg(config)
  const db = openDatabase(dbPath(home))
  return { home, config, db, ffmpeg }
}
