import { unlinkSync } from 'node:fs'
import type { Core } from './core'
import { tokenize } from './db/search-text'

export interface FindParams {
  q?: string
  type?: string
  category?: string
  ratio?: string
  durMin?: number
  durMax?: number
  tag?: string
  limit?: number
  offset?: number
}

export interface FoundAsset {
  row: Record<string, unknown>
  tags: string[]
}

/**
 * 本地查询（find 命令与 web /assets 共用）。
 * q 走 FTS（与索引同一套分词）；其余是精确过滤。查无结果返回空数组，不是错误。
 */
export function findAssets(core: Core, p: FindParams): { items: FoundAsset[]; total: number } {
  const where: string[] = []
  const args: unknown[] = []
  const q = p.q?.trim()
  if (q) {
    const match = tokenize(q)
    if (match) {
      where.push('a.id IN (SELECT asset_id FROM assets_fts WHERE assets_fts MATCH ?)')
      args.push(match)
    }
  }
  if (p.type) {
    where.push('a.type = ?')
    args.push(p.type)
  }
  if (p.category) {
    where.push('a.category = ?')
    args.push(p.category)
  }
  if (p.ratio) {
    where.push('a.ratio = ?')
    args.push(p.ratio)
  }
  if (p.durMin) {
    where.push('a.duration >= ?')
    args.push(p.durMin)
  }
  if (p.durMax) {
    where.push('a.duration <= ?')
    args.push(p.durMax)
  }
  if (p.tag) {
    where.push(
      'a.id IN (SELECT at.asset_id FROM asset_tags at JOIN tags t ON t.id = at.tag_id WHERE t.name = ?)',
    )
    args.push(p.tag)
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''
  const limit = Math.min(p.limit ?? 50, 500)
  const offset = p.offset ?? 0

  const rows = core.db
    .prepare(
      `SELECT a.* FROM assets a ${whereSql} ORDER BY a.created_at DESC, a.id LIMIT ? OFFSET ?`,
    )
    .all(...args, limit, offset) as Record<string, unknown>[]
  const total = (
    core.db.prepare(`SELECT COUNT(*) AS n FROM assets a ${whereSql}`).get(...args) as { n: number }
  ).n
  const tagStmt = core.db.prepare(
    'SELECT t.name FROM asset_tags at JOIN tags t ON t.id = at.tag_id WHERE at.asset_id = ? ORDER BY t.name',
  )
  const items = rows.map((row) => ({
    row,
    tags: (tagStmt.all(row.id as string) as { name: string }[]).map((t) => t.name),
  }))
  return { items, total }
}

export function getAssetDetail(core: Core, id: string): FoundAsset | null {
  const row = core.db.prepare('SELECT * FROM assets WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined
  if (!row) return null
  const tags = (
    core.db
      .prepare(
        'SELECT t.name FROM asset_tags at JOIN tags t ON t.id = at.tag_id WHERE at.asset_id = ? ORDER BY t.name',
      )
      .all(id) as { name: string }[]
  ).map((t) => t.name)
  return { row, tags }
}

export interface DupGroup {
  phash: string
  /** created_at 升序，第一个是要保留的 */
  assets: { id: string; path: string | null; thumb: string | null; created_at: string }[]
}

export function duplicateGroups(core: Core): DupGroup[] {
  const groups = core.db
    .prepare('SELECT phash FROM assets WHERE phash IS NOT NULL GROUP BY phash HAVING COUNT(*) > 1')
    .all() as { phash: string }[]
  const stmt = core.db.prepare(
    'SELECT id, path, thumb, created_at FROM assets WHERE phash = ? ORDER BY created_at ASC, id ASC',
  )
  return groups.map((g) => ({ phash: g.phash, assets: stmt.all(g.phash) as DupGroup['assets'] }))
}

/** 删行 + FTS + 标签关联 + 落盘文件（仅限库目录内的文件） */
export function removeAsset(core: Core, id: string): { removedFiles: string[] } {
  const row = core.db.prepare('SELECT path, thumb FROM assets WHERE id = ?').get(id) as
    | { path: string | null; thumb: string | null }
    | undefined
  if (!row) return { removedFiles: [] }
  core.db.prepare('DELETE FROM assets_fts WHERE asset_id = ?').run(id)
  core.db.prepare('DELETE FROM asset_tags WHERE asset_id = ?').run(id)
  core.db.prepare('DELETE FROM assets WHERE id = ?').run(id)
  const removedFiles: string[] = []
  for (const file of [row.path, row.thumb]) {
    if (file?.startsWith(core.home)) {
      try {
        unlinkSync(file)
        removedFiles.push(file)
      } catch {
        // 文件已不在，忽略
      }
    }
  }
  return { removedFiles }
}
