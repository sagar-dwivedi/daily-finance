# daily-finance

Bun monorepo: `apps/web` (TanStack Start), `apps/api` (Elysia), and shared `packages/*`.

```bash
bun install
bun run dev:web        # http://localhost:3000
bun run dev:api        # http://localhost:3001
bun run typecheck      # all workspaces
bun run lint           # oxlint (type-aware via tsrs); lint:fix to autofix
bun run format         # oxfmt; format:check to verify
```
