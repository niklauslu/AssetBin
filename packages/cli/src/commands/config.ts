import { loadConfig, maskConfig, resolveHome, saveConfig, setConfigPath } from '@aicliplib/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'config', description: '查看或设置配置（来源 API key 等）' },
  async run({ args }) {
    const home = resolveHome()
    const [action, key, value] = args._ as string[]

    if (!action || action === 'list') {
      const config = await loadConfig(home)
      consola.log(JSON.stringify(maskConfig(config), null, 2))
      consola.info('设置示例：aicliplib config set providers.pexels.apiKey <your-key>')
      return
    }

    if (action === 'set') {
      if (!key || !value) {
        consola.error('用法：aicliplib config set <key> <value>')
        process.exitCode = 1
        return
      }
      const config = await loadConfig(home)
      setConfigPath(config, key, value)
      await saveConfig(home, config)
      consola.success(`已保存 ${key}`)
      return
    }

    consola.error(`未知子命令：${action}（支持 list / set）`)
    process.exitCode = 1
  },
})
