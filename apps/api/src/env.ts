export const env = {
  databasePath: Bun.env.DATABASE_PATH ?? 'daily-finance.db',
  // API docs are for development; production serves no documentation page.
  docs: Bun.env.NODE_ENV !== 'production',
  // Options for `.listen()`. The API has no authentication yet, so it binds to
  // loopback by default; set HOST to expose it. Bodies are small JSON.
  serve: {
    hostname: Bun.env.HOST ?? '127.0.0.1',
    port: Number(Bun.env.PORT ?? 3001),
    maxRequestBodySize: 100 * 1024,
  },
}
