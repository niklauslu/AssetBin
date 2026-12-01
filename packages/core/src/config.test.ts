import { existsSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { configFilePath, ensureLibraryDirs, loadConfig, saveConfig, setConfigPath } from './config'

const tempHome = () => mkdtemp(path.join(tmpdir(), 'aicliplib-test-'))

describe('config', () => {
  it('ensureLibraryDirs 建出全部目录', async () => {
    const home = await tempHome()
    await ensureLibraryDirs(home)
    expect(existsSync(path.join(home, 'media', 'video'))).toBe(true)
    expect(existsSync(path.join(home, 'media', 'thumb'))).toBe(true)
    expect(existsSync(path.join(home, 'bin'))).toBe(true)
  })

  it('save → load 往返，setConfigPath 写嵌套 key', async () => {
    const home = await tempHome()
    const config = await loadConfig(home)
    expect(config.port).toBe(23580)
    setConfigPath(config, 'providers.pexels.apiKey', 'abc')
    await saveConfig(home, config)
    expect(existsSync(configFilePath(home))).toBe(true)
    const loaded = await loadConfig(home)
    expect(loaded.providers.pexels?.apiKey).toBe('abc')
  })

  it('坏配置文件回退默认值', async () => {
    const home = await tempHome()
    await ensureLibraryDirs(home)
    const { writeFile } = await import('node:fs/promises')
    await writeFile(configFilePath(home), '{broken', 'utf8')
    const config = await loadConfig(home)
    expect(config.port).toBe(23580)
  })
})
