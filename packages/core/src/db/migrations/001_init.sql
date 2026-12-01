-- 素材主表
CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  category TEXT,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  path TEXT,
  content TEXT,
  language TEXT,
  mime TEXT,
  size INTEGER,
  width INTEGER,
  height INTEGER,
  duration REAL,
  fps REAL,
  ratio TEXT,
  source TEXT,
  source_id TEXT,
  source_url TEXT,
  author TEXT,
  license TEXT,
  license_url TEXT,
  phash TEXT,
  thumb TEXT,
  colors TEXT,
  extra TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_assets_type_category ON assets (type, category);
CREATE INDEX IF NOT EXISTS idx_assets_phash ON assets (phash);
CREATE UNIQUE INDEX IF NOT EXISTS idx_assets_source ON assets (source, source_id) WHERE source IS NOT NULL;

CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS asset_tags (
  asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (asset_id, tag_id)
);

CREATE TABLE IF NOT EXISTS collections (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS collection_items (
  collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (collection_id, asset_id)
);

-- 全文检索：search_text 由应用层写入（中文逐字、英文小写分词），原始字段保留原文
CREATE VIRTUAL TABLE IF NOT EXISTS assets_fts USING fts5(asset_id UNINDEXED, search_text);
