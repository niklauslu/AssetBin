import { createCore, runChecks } from '@aicliplib/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'doctor', description: '检查 Node、FFmpeg、数据库与来源配置' },
  args: {
    'install-ffmpeg': {
      type: 'boolean',
      default: false,
      description: '自动下载静态 FFmpeg 到 ~/.aicliplib/bin',
    },
  },
  async run({ args }) {
    const core = await createCore()
    if (args['install-ffmpeg']) {
      consola.warn('自动下载 FFmpeg 还没接上（阶段 0 收尾）；当前请手动安装：brew install ffmpeg')
    }
    for (const check of runChecks(core)) {
      consola.log(`${check.ok ? '✔' : '✘'} ${check.name}  ${check.detail}`)
      if (check.hint) consola.log(`   └─ ${check.hint}`)
    }
    const failed = runChecks(core).filter((c) => !c.ok)
    if (failed.length === 0) consola.success('一切正常')
    else consola.warn(`${failed.length} 项待处理`)
  },
})
