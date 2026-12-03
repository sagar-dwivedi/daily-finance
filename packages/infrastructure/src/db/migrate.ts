import { fileURLToPath } from 'node:url'

import { migrate } from 'drizzle-orm/bun-sqlite/migrator'

import type { Db } from './connection'

const migrationsFolder = fileURLToPath(
  new URL('../../drizzle', import.meta.url),
)

/** Applies unapplied migrations, each in a transaction; completed ones are skipped. */
export function runMigrations(db: Db): void {
  migrate(db, { migrationsFolder })
}
