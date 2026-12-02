#!/usr/bin/env node
/**
 * 同步更新全仓版本号：根 package.json、各子包 package.json 与 packages/core/src/version.ts。
 *
 * 用法：
 *   pnpm version:bump patch
 *   pnpm version:bump minor
 *   pnpm version:bump major
 *   pnpm version:bump 0.2.0
 *   pnpm version:bump 0.2.0 --dry-run
 */
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const PACKAGE_FILES = [
  'package.json',
  'packages/core/package.json',
  'packages/providers/package.json',
  'packages/server/package.json',
  'packages/web/package.json',
  'packages/cli/package.json',
]

const VERSION_TS = 'packages/core/src/version.ts'
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const target = args.find((a) => !a.startsWith('-'))

if (!target) {
  console.error('用法: pnpm version:bump <patch|minor|major|x.y.z> [--dry-run]')
  process.exit(1)
}

const rootPkgPath = path.join(root, 'package.json')
const current = JSON.parse(readFileSync(rootPkgPath, 'utf8')).version
const m = SEMVER_RE.exec(current)
if (!m) {
  console.error(`当前版本号非法: ${current}`)
  process.exit(1)
}

const major = Number(m[1])
const minor = Number(m[2])
const patch = Number(m[3])

let next
if (target === 'patch') {
  next = `${major}.${minor}.${patch + 1}`
} else if (target === 'minor') {
  next = `${major}.${minor + 1}.0`
} else if (target === 'major') {
  next = `${major + 1}.0.0`
} else if (SEMVER_RE.test(target)) {
  next = target
} else {
  console.error(`不支持的版本参数: ${target}（请传 patch / minor / major 或合法 SemVer 如 0.2.0）`)
  process.exit(1)
}

if (next === current) {
  console.log(`版本号已是 ${current}，无需修改。`)
  process.exit(0)
}

for (const rel of PACKAGE_FILES) {
  const full = path.join(root, rel)
  const raw = readFileSync(full, 'utf8')
  const updated = raw.replace(/"version":\s*"[^"]+"/, `"version": "${next}"`)
  if (raw === updated) {
    console.error(`未能在 ${rel} 中找到 version 字段`)
    process.exit(1)
  }
  if (!dryRun) writeFileSync(full, updated, 'utf8')
  console.log(`${dryRun ? '[dry-run] ' : ''}更新 ${rel}: ${current} → ${next}`)
}

const versionTsFull = path.join(root, VERSION_TS)
const versionTsRaw = readFileSync(versionTsFull, 'utf8')
const versionTsNext = versionTsRaw.replace(
  /export const APP_VERSION = '[^']+'/,
  `export const APP_VERSION = '${next}'`,
)
if (versionTsRaw === versionTsNext) {
  console.error(`未能在 ${VERSION_TS} 中找到 APP_VERSION`)
  process.exit(1)
}
if (!dryRun) writeFileSync(versionTsFull, versionTsNext, 'utf8')
console.log(`${dryRun ? '[dry-run] ' : ''}更新 ${VERSION_TS}: ${current} → ${next}`)

console.log('')
console.log(`版本已${dryRun ? '计划' : ''}升级为 v${next}。后续建议：`)
console.log(`  1. 在 CHANGELOG.md 补充 [${next}] 变更记录`)
console.log('  2. 运行 pnpm typecheck && pnpm lint && pnpm build && pnpm test')
console.log(`  3. 提交并打 tag：git tag v${next}`)
