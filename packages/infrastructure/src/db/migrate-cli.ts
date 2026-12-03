import { openDatabase } from './connection'
import { runMigrations } from './migrate'

const path = process.env.DATABASE_PATH ?? 'daily-finance.db'
const handle = openDatabase(path)
runMigrations(handle.db)
handle.close()
console.log(`Migrated ${path}`)
