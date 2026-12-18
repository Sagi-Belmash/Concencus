# Consensus

Debate app — see `CLAUDE.md` for product rules, lanes and the API contract.

## Setup

Requires **Node ≥ 22.13** (Expo SDK 58), **pnpm 10** (`npm i -g pnpm@10`), Docker.

```bash
pnpm i
cp .env.example .env                    # api + db (repo root)
cp apps/app/.env.example apps/app/.env  # Expo reads only its own folder
docker compose up -d                    # Postgres 5432 + Redis 6379
pnpm db:migrate && pnpm db:seed
pnpm dev                                # api :3000 (GET /v1/health) + expo :8081
```

Checks: `pnpm typecheck && pnpm lint && pnpm test`

## Notes
- `.npmrc` uses `node-linker=hoisted` so Metro works in the monorepo. Add app deps with `pnpm --filter @consensus/app exec expo install <pkg>`.
- Workspace packages export TypeScript source directly (no build step). The API runs with `tsx`.
- API routes register in `apps/api/src/app.ts` under the `/v1` prefix. Throw `AppError(code, message, status)` from `apps/api/src/plugins/errors.ts`; responses are `{ code, message }`.
- `app.db` (Drizzle) and `app.redis` (ioredis) are decorated on the Fastify instance.
- Lint enforces start/end spacing (`ps-4`, not `pl-4`) in app/ui code.
