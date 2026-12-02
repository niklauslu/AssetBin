import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

/** skill 资源目录：环境变量 > workspace 布局 > 发布布局 */
export function resolveSkillSource(): string | null {
  const candidates = [
    process.env.ASSETBIN_SKILL_DIR,
    path.resolve(here, 'skills/assetbin'), // 打包发布布局：dist/cli.js 同级 dist/skills/assetbin
    path.resolve(here, '../../../skills/assetbin'), // workspace：packages/cli/src → <root>/skills/assetbin
    path.resolve(here, '../../skills/assetbin'), // 兼容旧布局
  ].filter((p): p is string => Boolean(p))
  return candidates.find((p) => existsSync(path.join(p, 'SKILL.md'))) ?? null
}

/** 安装目标：存在哪个 agent 目录就装哪个；都没有时回退 ~/.agents/skills（跨工具标准位置） */
export function installTargets(): { base: string; dest: string; exists: boolean }[] {
  const bases = [
    path.join(os.homedir(), '.claude'),
    path.join(os.homedir(), '.agents'),
    path.join(os.homedir(), '.zcode'),
  ]
  const found = bases.filter((b) => existsSync(b))
  const list = (found.length > 0 ? found : [path.join(os.homedir(), '.agents')]).map((base) => ({
    base,
    dest: path.join(base, 'skills', 'assetbin'),
    exists: existsSync(path.join(base, 'skills', 'assetbin')),
  }))
  return list
}
