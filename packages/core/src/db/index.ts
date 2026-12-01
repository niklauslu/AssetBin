import path from 'node:path'
import Database from 'better-sqlite3'
import { runMigrations } from './migrate'

export type Db = Database.Database

export function dbPath(home: string): string {
  return path.join(home, 'library.db')
}

export function openDatabase(file: string): Db {
  const db = new Database(file)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  runMigrations(db)
  return db
}
