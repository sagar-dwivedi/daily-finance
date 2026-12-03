import { fileURLToPath } from 'node:url'

import { migrate } from 'drizzle-orm/bun-sqlite/migrator'

import type { Db } from './connection'

const defaultFolder = fileURLToPath(new URL('../../drizzle', import.meta.url))

/**
 * Applies unapplied migrations. Each migration runs in its own transaction
 * (BEGIN/COMMIT, ROLLBACK on error) and is recorded only when it commits, so a
 * failed one leaves no schema changes and is retried by the next run.
 * Nothing calls this implicitly: open the database, then run it explicitly.
 */
export function runMigrations(db: Db, migrationsFolder = defaultFolder): void {
  migrate(db, { migrationsFolder })
}
