import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { dbPath, openDatabase } from './db'

const tempHome = () => mkdtemp(path.join(tmpdir(), 'aicliplib-test-'))

describe('数据库迁移', () => {
  it('建表、写入、FTS 中文可查', async () => {
    const db = openDatabase(dbPath(await tempHome()))
    const names = (
      db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table', 'view')").all() as {
        name: string
      }[]
    ).map((r) => r.name)
    for (const table of [
      'assets',
      'assets_fts',
      'tags',
      'asset_tags',
      'collections',
      'collection_items',
    ]) {
      expect(names).toContain(table)
    }

    db.prepare('INSERT INTO assets (id, type, title, path) VALUES (?, ?, ?, ?)').run(
      'a1',
      'video',
      '雨夜街道',
      '/tmp/a.mp4',
    )
    db.prepare('INSERT INTO assets_fts (asset_id, search_text) VALUES (?, ?)').run(
      'a1',
      '雨 夜 街 道 rain street',
    )
    const hit = db.prepare('SELECT asset_id FROM assets_fts WHERE assets_fts MATCH ?').get('雨') as
      | { asset_id: string }
      | undefined
    expect(hit?.asset_id).toBe('a1')
  })

  it('重复打开不重复迁移', async () => {
    const home = await tempHome()
    openDatabase(dbPath(home))
    const db = openDatabase(dbPath(home))
    const rows = db.prepare('SELECT name FROM _migrations').all() as { name: string }[]
    expect(rows).toHaveLength(1)
    expect(rows[0]?.name).toBe('001_init.sql')
  })
})
