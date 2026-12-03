import {
  createDeps,
  openDatabase,
  runMigrations,
} from '@daily-finance/infrastructure'

import { createApp } from './app'
import { env } from './env'

// Migrations run explicitly at startup, never as a side effect of opening
// the database or building repositories.
const handle = openDatabase(env.databasePath)
runMigrations(handle.db)

const app = createApp(createDeps(handle.db), { docs: env.docs }).listen(
  env.serve,
)
console.log(
  `🦊 API running at http://${app.server?.hostname}:${app.server?.port}`,
)
