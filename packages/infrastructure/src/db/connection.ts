import { Database } from 'bun:sqlite'

import { drizzle } from 'drizzle-orm/bun-sqlite'

export type Db = ReturnType<typeof createDb>

// Repositories use the query builder only, so no schema is passed here.
// (drizzle-orm 1.x removed the `schema` option; relational queries would need
// `relations` instead.)
function createDb(sqlite: Database) {
  return drizzle({ client: sqlite })
}

export type DatabaseHandle = Readonly<{
  db: Db
  /** The raw connection, for PRAGMAs and tests. */
  sqlite: Database
  close(): void
}>

/**
 * Opens (creating if needed) a SQLite database. Foreign keys are off by
 * default in SQLite and are a per-connection setting, so every connection
 * must go through here.
 */
export function openDatabase(path: string): DatabaseHandle {
  const sqlite = new Database(path, { create: true })
  sqlite.run('PRAGMA foreign_keys = ON')
  return { db: createDb(sqlite), sqlite, close: () => sqlite.close() }
}
