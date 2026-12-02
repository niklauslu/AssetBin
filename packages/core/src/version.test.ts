import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { APP_VERSION } from './version'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

const PACKAGE_FILES = [
  'package.json',
  'packages/core/package.json',
  'packages/providers/package.json',
  'packages/server/package.json',
  'packages/web/package.json',
  'packages/cli/package.json',
]

describe('APP_VERSION 一致性', () => {
  it('符合 SemVer 且与根及所有子包 package.json 一致', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)
    for (const rel of PACKAGE_FILES) {
      const pkg = JSON.parse(readFileSync(path.join(root, rel), 'utf8')) as { version: string }
      expect(pkg.version, rel).toBe(APP_VERSION)
    }
  })
})
