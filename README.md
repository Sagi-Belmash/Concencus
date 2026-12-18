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
- Use **extensionless** relative imports (`./foo`, not `./foo.js`): Metro cannot resolve `.js` to `.ts`.
- Phones on Expo Go cannot reach `localhost`: set `EXPO_PUBLIC_API_URL`/`EXPO_PUBLIC_WS_URL` to your laptop LAN IP.
- API routes register in `apps/api/src/app.ts` under the `/v1` prefix. Throw `AppError(code, message?)` from `@consensus/shared` (status comes from `ERROR_HTTP_STATUS`); responses are `{ code, message }`.
- `app.db` (Drizzle) and `app.redis` (ioredis) are decorated on the Fastify instance.
- Prod DB: `.env.neon` (gitignored) holds the Neon URL. Render runs `pnpm db:migrate` on every deploy.
- Lint enforces start/end spacing (`ps-4`, not `pl-4`) in app/ui code.
- Until Clerk lands, `AUTH_STUB=1` in `.env` (never in production; ignored when `NODE_ENV=production`) lets the `x-user-id` header (a `users.id` uuid, e.g. from `pnpm db:seed`) act as the signed-in user: `curl -X POST localhost:3000/v1/debates/<debateId>/stance -H 'content-type: application/json' -H 'x-user-id: <userId>' -H 'Idempotency-Key: test-1' -d '{"side":"A"}'`
