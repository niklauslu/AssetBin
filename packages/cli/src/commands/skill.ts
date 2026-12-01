import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { defineCommand } from 'citty'
import { consola } from 'consola'
import { installTargets, resolveSkillSource } from '../skill-source'

export default defineCommand({
  meta: {
    name: 'skill',
    description: '把 aicliplib skill 装进 agent 的 skills 目录：install / uninstall / status',
  },
  async run({ args }) {
    const [action] = args._ as string[]

    if (!action || action === 'status') {
      const source = resolveSkillSource()
      consola.log(`skill 源：${source ?? '未找到（设 AICLIPLIB_SKILL_DIR 指向 skills/aicliplib）'}`)
      for (const t of installTargets()) {
        consola.log(`${t.exists ? '✔ 已安装' : '· 未安装'}  ${t.dest}`)
      }
      return
    }

    if (action === 'install') {
      const source = resolveSkillSource()
      if (!source) {
        consola.error('找不到 skill 源目录（skills/aicliplib）。开发环境请设 AICLIPLIB_SKILL_DIR')
        process.exitCode = 1
        return
      }
      const targets = installTargets()
      mkdirSync(targets[0]?.dest ?? '', { recursive: true }) // 确保回退目录可建
      for (const t of installTargets()) {
        mkdirSync(path.dirname(t.dest), { recursive: true })
        rmSync(t.dest, { recursive: true, force: true })
        cpSync(source, t.dest, { recursive: true })
        consola.success(`已安装 → ${t.dest}`)
      }
      consola.info('agent 现在能通过 skill 描述自动触发 aicliplib 流程')
      return
    }

    if (action === 'uninstall') {
      let removed = 0
      for (const t of installTargets()) {
        if (existsSync(t.dest)) {
          rmSync(t.dest, { recursive: true, force: true })
          consola.success(`已卸载 → ${t.dest}`)
          removed++
        }
      }
      if (removed === 0) consola.warn('没有发现已安装的 skill')
      return
    }

    consola.error(`未知子命令：${action}（支持 install / uninstall / status）`)
    process.exitCode = 1
  },
})
