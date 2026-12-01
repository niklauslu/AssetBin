import type { Core } from './core'
import { searchTextOf } from './db/search-text'
import { getAssetDetail } from './queries'

export interface TagCount {
  name: string
  count: number
}

export function listTags(core: Core): TagCount[] {
  return core.db
    .prepare(
      'SELECT t.name, COUNT(at.asset_id) AS count FROM tags t LEFT JOIN asset_tags at ON at.tag_id = t.id GROUP BY t.id ORDER BY count DESC, t.name',
    )
    .all() as TagCount[]
}

/** 整体替换一条素材的标签，并重算 FTS（search_text 含标题+标签+作者） */
export function setAssetTags(core: Core, id: string, tags: string[]): string[] {
  const found = getAssetDetail(core, id)
  if (!found) throw new Error(`库里没有 ${id}`)
  const clean = [...new Set(tags.map((t) => t.trim()).filter(Boolean))]

  core.db.prepare('DELETE FROM asset_tags WHERE asset_id = ?').run(id)
  const insertTag = core.db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)')
  const linkTag = core.db.prepare(
    'INSERT INTO asset_tags (asset_id, tag_id) SELECT ?, id FROM tags WHERE name = ?',
  )
  for (const name of clean) {
    insertTag.run(name)
    linkTag.run(id, name)
  }

  const search = searchTextOf({
    title: String(found.row.title),
    tags: clean,
    author: found.row.author ? String(found.row.author) : undefined,
  })
  core.db.prepare('UPDATE assets_fts SET search_text = ? WHERE asset_id = ?').run(search, id)
  return clean
}

export function addTags(core: Core, id: string, tags: string[]): string[] {
  const found = getAssetDetail(core, id)
  if (!found) throw new Error(`库里没有 ${id}`)
  return setAssetTags(core, id, [...found.tags, ...tags])
}

export function removeTags(core: Core, id: string, tags: string[]): string[] {
  const found = getAssetDetail(core, id)
  if (!found) throw new Error(`库里没有 ${id}`)
  const remove = new Set(tags.map((t) => t.trim()))
  return setAssetTags(
    core,
    id,
    found.tags.filter((t) => !remove.has(t)),
  )
}

// ─────────── 收藏篮 ───────────

export interface CollectionInfo {
  id: number
  name: string
  count: number
  created_at: string
}

export function listCollections(core: Core): CollectionInfo[] {
  return core.db
    .prepare(
      `SELECT c.id, c.name, c.created_at, COUNT(ci.asset_id) AS count
       FROM collections c LEFT JOIN collection_items ci ON ci.collection_id = c.id
       GROUP BY c.id ORDER BY c.created_at DESC, c.id DESC`,
    )
    .all() as CollectionInfo[]
}

export function createCollection(core: Core, name: string): { created: boolean } {
  const r = core.db.prepare('INSERT OR IGNORE INTO collections (name) VALUES (?)').run(name.trim())
  return { created: r.changes > 0 }
}

export function collectionItems(
  core: Core,
  name: string,
): { asset_id: string; added_at: string }[] {
  return core.db
    .prepare(
      'SELECT ci.asset_id, ci.added_at FROM collection_items ci JOIN collections c ON c.id = ci.collection_id WHERE c.name = ? ORDER BY ci.added_at DESC',
    )
    .all(name) as { asset_id: string; added_at: string }[]
}

export function addToCollection(core: Core, name: string, assetId: string): { added: boolean } {
  const col = core.db.prepare('SELECT id FROM collections WHERE name = ?').get(name) as
    | { id: number }
    | undefined
  if (!col) throw new Error(`收藏篮不存在：${name}（先 collection create）`)
  if (!getAssetDetail(core, assetId)) throw new Error(`库里没有 ${assetId}`)
  const r = core.db
    .prepare('INSERT OR IGNORE INTO collection_items (collection_id, asset_id) VALUES (?, ?)')
    .run(col.id, assetId)
  return { added: r.changes > 0 }
}

export function removeFromCollection(
  core: Core,
  name: string,
  assetId: string,
): { removed: boolean } {
  const r = core.db
    .prepare(
      'DELETE FROM collection_items WHERE collection_id = (SELECT id FROM collections WHERE name = ?) AND asset_id = ?',
    )
    .run(name, assetId)
  return { removed: r.changes > 0 }
}
