# CLAUDE.md — Consensus

Read this whole file before writing code. It is the single source of truth for every agent on the team.

## 1. What we are building

Consensus is a debate app. Every debate has exactly two sides (A and B). Success is measured by **minds changed**, not likes.
One Expo codebase ships web + iOS + Android. We are in a **6-hour hackathon**: demo on web + Expo Go. No store builds.

The golden demo path (must always work on `main`):
sign in → feed → open debate → vote (hold 1 s) → read the other side → tap "This changed my mind" on an argument → the split bar and the mind-change counter update live on a second screen.

## 2. Product rules (non-negotiable — enforce on the SERVER)

1. A user holds **0 or 1 stance per debate** (`stances` primary key `(user_id, debate_id)`).
2. **First vote is permanent.** No confirm sheet: the confirm step is **hold-to-vote**. The panel says "Hold your side for 1 second, then release. You can only switch later if an argument changes your mind." A short tap only warns "Too quick…" and casts nothing.
3. **No retract, no "Undecided", no free switching.** The ONLY way to switch sides is `POST /debates/:id/mind-change` with a `creditedArgumentId`.
4. Mind change rules:
   - User must already hold a stance.
   - The credited argument (or reply) must be `visible`, in the same debate, and its `author_side` must be the side the user is switching **to**.
   - A user cannot credit their own post.
   - A user credits a given argument **at most once ever**.
   - Cooldown: **max 1 mind change per user per debate per 24 h** → error `COOLDOWN_ACTIVE`.
   - Effects (ONE transaction): flip stance, move 1 vote between `votes_a`/`votes_b`, `changes_to_a`/`changes_to_b` +1, insert `mind_changes`, credited argument `persuaded_count` +1, its author's `users.persuaded_count` +1, the user's `users.minds_changed` +1.
5. Must hold a stance to post an argument **or** a reply. Posts store `author_side` at posting time and keep it forever.
6. Old posts by an author who later changed sides show the badge "author later changed their mind".
7. Individual votes are **private**. Only totals are public. A user's side shows on their own arguments/replies. Profile shows a user's votes only if `users.show_votes = true` (default false).
8. Create debate: any signed-in user, **max 3 per day** (`DAILY_DEBATE_LIMIT`). Duplicate check via `pg_trgm` similarity > 0.6 on open debates → app offers "Join that one instead?".
9. Edit debate: title + description editable for **10 minutes** after creation. Side labels are **locked from the first vote** (and never editable after the 10 min).
10. Optional end date at creation: none | 1d | 3d | 7d | 30d → `ends_at`. After `ends_at` the debate is `closed`: read-only (no votes, mind changes, arguments, replies). The API checks `ends_at` on every write; a job also flips status. Closed debates show a result card: final split, winner, minds changed, most persuasive argument.
11. All topics allowed. **Hackathon: no automated moderation** (no moderation job, no OpenAI). Moderation is manual: users report, moderators hide/restore in the admin console. New images are saved as `image_status = 'ok'`.
12. Posts: plain text + clickable URLs + **max 1 image**. Never render HTML.
13. Replies thread **3 levels deep** (`depth` 0 = argument, 1–3 = replies). Deeper → "Continue thread" opens `/d/[debateId]/t/[argumentId]`.
14. Argument ranking (per side), default sort "top":
    `score = (helpful_count + 5 * persuaded_count) / (hours_since_posted + 2) ^ 1.5`
    Other sorts: `new`, `persuasive` (persuaded_count desc).
15. Feed sorts: `trending` (hot_score), `new` (created_at), `top` (votes_a + votes_b). Category filter.
    `hot_score = (votes_a + votes_b + 3 * (changes_to_a + changes_to_b) + argument_count) / (hours_since_created + 2) ^ 1.5` (recomputed by job every 5 min).
16. Badges (computed, no tables): **Open Mind** = minds_changed ≥ 1 · **Persuader** = persuaded_count ≥ 5 · **Debate Starter** = authored a debate with ≥ 50 votes.
17. The **mind-change counter is a hero element** on the debate page, next to the split bar — not hidden inside it.
18. Account deletion: post text stays, author shown as "Deleted user"; name, avatar, email, stances' visibility, images are erased. Purge job hard-deletes PII after 30 days. Data export = JSON download.
19. English UI. Text uses `writingDirection: 'auto'`; layout uses start/end (`ps-4`, never `pl-4`) so Hebrew/RTL works.

## 3. Stack

| Piece | Choice |
|---|---|
| App (web + iOS + Android) | Expo (React Native), Expo Router, TanStack Query, Zustand, NativeWind, React Hook Form + Zod |
| API | Node.js + Fastify (REST + WebSocket via `@fastify/websocket`), TypeScript strict |
| DB | PostgreSQL + Drizzle ORM (migrations in `packages/db`) + `pg_trgm` |
| Redis | rate limits, feed cache, BullMQ queues, pub/sub for live updates |
| Jobs | BullMQ workers **inside the API process** (Render free has no background workers) |
| Auth | Clerk (email + Google). API verifies Clerk JWT on every request |
| Images | Cloudflare R2 via presigned PUT URLs |
| Moderation | text + image moderation API (OpenAI moderation endpoint) in a job |
| Hosting | API: Render free web service · DB: Neon free · Redis: Render Key Value free · Web: Vercel (Expo web export) |
| Monitoring | Sentry + PostHog (optional, last hour only) |
| Tests | Vitest (+ Testcontainers for vote logic) |
| Monorepo | pnpm workspaces |

## 4. Repo layout

```
consensus/
  apps/
    app/                      Expo app (web + mobile)
      app/                    Expo Router routes
        (tabs)/index.tsx      feed
        (tabs)/new.tsx        create debate
        (tabs)/profile.tsx    my profile
        d/[debateId].tsx      debate page
        d/[debateId]/t/[argumentId].tsx  reply thread
        u/[username].tsx      public profile
        settings.tsx          show votes, blocked users, export, delete account
        sign-in.tsx
        admin/                moderation console (web only, role moderator/admin)
      src/api/                API client + mock layer (EXPO_PUBLIC_USE_MOCKS)
      src/hooks/              useDebate, useVote, useMindChange, useRealtime, ...
      src/features/           screen-specific components
    api/
      src/routes/             one file per resource
      src/services/           business logic (vote.ts, mindChange.ts, ...)
      src/jobs/               BullMQ queues + processors
      src/realtime/           WebSocket server + Redis pub/sub
      src/og/                 share-image generation
      src/plugins/            auth, rate-limit, errors, redis, db
  packages/
    shared/                   Zod schemas, API types, error codes, constants, mock fixtures
    db/                       Drizzle schema, migrations, seed
    ui/                       design tokens + base components
```

## 5. Commands (C1 creates these scripts on day zero)

```
pnpm i
docker compose up -d          # local Postgres 5432 + Redis 6379
pnpm db:migrate               # drizzle migrations
pnpm db:seed                  # demo users, debates, arguments
pnpm dev                      # api (3000) + expo (8081) in parallel
pnpm dev:api | pnpm dev:app
pnpm typecheck && pnpm lint && pnpm test
```

## 6. API contract (lives in `packages/shared` — A1 writes it first)

All routes under `/v1`. JSON. Cursor pagination `{ items, nextCursor }`. Errors: `{ code, message }`.
Write requests carry header `Idempotency-Key` (vote, mind change); API ignores repeats for 24 h (Redis).

| Method | Path | Notes | Access |
|---|---|---|---|
| GET | `/me` | profile, settings, badges | user |
| PATCH | `/me` | username, bio, avatarKey, showVotes | user |
| DELETE | `/me` | soft delete | user |
| GET | `/me/export` | JSON export | user |
| GET | `/users/:username` | public profile, stats, badges, votes if showVotes | public |
| GET | `/debates?sort=trending\|new\|top&category=&cursor=` | feed | public |
| POST | `/debates` | `{ title, description, sideALabel, sideBLabel, categoryId, endsIn? }` | user |
| GET | `/debates/similar?title=` | duplicate check | user |
| PATCH | `/debates/:id` | title/description, 10-min window | author |
| GET | `/debates/:id` | counts + `myStance` + result if closed | public |
| POST | `/debates/:id/stance` | `{ side }` first vote only | user |
| POST | `/debates/:id/mind-change` | `{ creditedArgumentId, note? }` → new counts | user |
| GET | `/debates/:id/arguments?side=A&sort=top\|new\|persuasive&cursor=` | top-level | public |
| POST | `/debates/:id/arguments` | `{ body, imageKey? }` | user |
| GET | `/arguments/:id/replies?cursor=` | thread | public |
| POST | `/arguments/:id/replies` | `{ body, imageKey? }` | user |
| PUT/DELETE | `/arguments/:id/reactions/helpful` | strong point | user |
| POST | `/uploads` | `{ contentType }` → `{ uploadUrl, imageKey }` | user |
| POST | `/reports` | `{ targetType, targetId, reason }` | user |
| PUT/DELETE | `/blocks/:userId` | block/unblock | user |
| GET | `/categories` | list | public |
| GET | `/og/debates/:id.png` | share image | public |
| GET/POST | `/admin/reports`, `/admin/actions` | queue, hide/restore, lock, suspend | moderator |
| GET | `/health` | health check (Render, pinger) | public |

Error codes: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION`, `NO_STANCE`, `ALREADY_VOTED`, `COOLDOWN_ACTIVE`, `ALREADY_CREDITED`, `CANNOT_CREDIT_OWN`, `WRONG_SIDE_CREDIT`, `DEBATE_CLOSED`, `DEBATE_LOCKED`, `EDIT_WINDOW_PASSED`, `DAILY_LIMIT`, `RATE_LIMITED`, `BLOCKED`.

WebSocket `/v1/ws`: client sends `{ type: 'subscribe', debateId }` / `unsubscribe`. Server pushes on channel `debate:<id>`:
`counts.updated` (throttled 1/s per debate), `argument.created`, `mind.changed`, `debate.closed`. Fallback: app polls `GET /debates/:id` every 15 s if the socket is down.

## 7. Data model (Drizzle, `packages/db`)

Base schema = the design doc. Changes from decisions:
- `debates`: add `ends_at timestamptz null`; `status` = `open | closed | locked | removed`; add `edited_at`.
- `users`: add `show_votes boolean default false`, `deleted_at`.
- `arguments`: add `image_key text null`, `image_status text null` (`pending | ok | hidden`).
- `mind_changes.credited_argument_id` is **NOT NULL**; unique `(user_id, credited_argument_id)`.
- No grace window, no stance deletion.
- Extensions: `citext`, `pg_trgm`. Index `debates using gin (title gin_trgm_ops)`.

## 8. Conventions

- TypeScript strict everywhere. No `any`. Zod validates every request body; types come from `packages/shared`.
- Counters: `col = col + 1` inside the transaction. Never read-modify-write in app code. Clients never send counts.
- Mind change uses `SELECT ... FOR UPDATE` on the stance row.
- After commit: publish to Redis `debate:<id>`, enqueue jobs. Never inside the transaction.
- All user text rendered as plain text with auto-linked URLs. No HTML, ever.
- Optimistic updates for vote/mind change/helpful via TanStack Query, roll back on error.
- Map error codes to friendly text in `apps/app/src/api/errors.ts`.
- Styling only via NativeWind classes + tokens from `packages/ui`. No hard-coded colors.
- Side colors come from tokens `sideA` / `sideB`. Every argument/reply shows its side color.
- Files < 300 lines. One component per file.

## 9. Team, lanes and ownership

**Each agent edits ONLY its folders.** Need a change elsewhere? Ask the owner (write a note in the PR or tell your human).
Each person runs their agents in separate git worktrees/branches and is the integrator who merges them.

### Dev 1 — Backend core (owns `packages/shared`, `packages/db`, `apps/api/src/services`, `apps/api/src/routes` except those listed under Dev 3)
- **A1 Contract + data**: `packages/shared` (all Zod schemas, types, error codes, constants, mock fixtures for every GET), `packages/db` (schema, migrations, seed with ~15 fun debates, users, arguments, replies). Ships contract by **T+0:30**. Only agent allowed to create migrations.
- **A2 Votes + persuasion**: `services/vote.ts`, `services/mindChange.ts`, `services/reactions.ts`, routes `stance`, `mind-change`, `reactions`. Integration tests: every rule in §2.1–2.5, plus 100 concurrent mind changes leave correct counts.
- **A3 Content + feed**: routes/services for debates (create, limit, similar, edit window, end date, closed result), arguments, replies (depth), feed sorts, ranking formula, users/me/profile/badges/showVotes, categories, blocks filtering in reads.

### Dev 2 — App experience (owns `apps/app/app`, `apps/app/src` except files listed under Dev 3)
- **B1 Shell + feed + create**: tab navigation, API client + mock layer (`src/api`), feed (tabs, category filter, DebateCard with split bar), create debate (form, preview, end date picker, duplicate prompt).
- **B2 Debate page**: split bar + hero mind-change counter, two columns ≥768 px / side switcher on phones, hold-to-vote side buttons (1 s hold), ArgumentCard (side color, strong point, "This changed my mind", "author later changed their mind" badge, image), composer (text + 1 image), MindChangeSheet (confirm + optional note), closed result card, `useRealtime` wiring.
- **B3 Threads + profile**: reply thread screen (3 levels + continue thread), profile + public profile (stats, badges, votes if shown), settings (show votes, blocked users, export, delete account), report/block menus on every post.

### Dev 3 — Platform + trust (owns root config, `apps/api/src/plugins`, `src/jobs`, `src/realtime`, `apps/app/app/sign-in.tsx`, `apps/app/app/admin/`, `apps/app/src/auth/`, routes `uploads`, `reports`, `admin`, `me/export`, `DELETE /me`)
- **C1 Scaffold + infra**: monorepo, pnpm workspaces, docker compose, scripts (§5), Fastify bootstrap, error plugin, `/health`, CI (typecheck/lint/test), deploy: Render (API), Neon, Render Key Value, Vercel (web), env vars, cron pinger (off: scheduled runs disabled, see `.github/workflows/pinger.yml` for why; run it by hand to wake the API before a demo). Scaffold pushed by **T+0:20**.
- **C2 Auth + accounts**: Clerk in app (sign-in screen, token on every request, route guards) and API (JWT verify plugin, user upsert on first request), rate-limit plugin (Redis), idempotency plugin, account delete + export + purge job.
- **C3 Realtime + jobs**: WebSocket server + Redis pub/sub + `useRealtime` hook + polling fallback, BullMQ setup, jobs: trending score (5 min), close debates at `ends_at`, nightly count reconciliation, vote-burst anomaly flag.
- **C4 Trust + media**: uploads (R2 presign, image resize client util `src/media/`), reports (automated moderation cut for the hackathon), blocks endpoints, admin console (web-only: report queue, hide/restore, lock debate, suspend user).

### Designer — Look and feel (owns `packages/ui`, `apps/app/assets`, `apps/api/src/og`)
- **D1 Tokens**: `packages/ui/tokens.ts` + NativeWind/Tailwind config: colors (incl. `sideA`, `sideB`, light + dark), type scale, spacing, radius, shadows, motion durations. Placeholder tokens by **T+0:30**, final by **T+1:30**.
- **D2 Components**: `packages/ui` base components: Button, Card, SplitBar (animated), MindChangeCounter (hero), SideBadge, Avatar, BadgeChip, Sheet, Input, Tabs, EmptyState + a `/dev/ui` gallery screen. By **T+2:30**.
- **D3 Brand + demo**: app icon, splash, OG share image template (`src/og`, satori), seed content copy for A1 (fun debates + strong arguments both sides), demo script.

## 10. Timeline (T = start)

| Time | Gate |
|---|---|
| T+0:00–0:30 | C1 scaffold (pushed T+0:20) · A1 contract + schema · C creates Clerk/Neon/Render/Vercel/R2 accounts, shares `.env` · D1 placeholder tokens · B agents build screens on mock fixtures |
| **T+0:30** | **Gate 1: contract merged.** Everyone rebases. Contract changes after this = PR reviewed by Dev 1 |
| T+0:30–3:00 | Build in parallel. Merge to `main` every ~45 min. `main` must always run |
| **T+3:00** | **Gate 2: integration.** API deployed. App sets `EXPO_PUBLIC_USE_MOCKS=false` |
| T+3:00–4:30 | Wire live updates, auth everywhere, swap in designer components, images, moderation |
| **T+4:30** | **Gate 3: feature freeze.** Bugs, seed data, polish only |
| T+4:30–5:30 | Everyone tests the golden path on phones + web. Fix |
| T+5:30–6:00 | Final deploy, wake the API (run Pinger by hand), rehearse demo, record a backup video |

## 11. Definition of done (every agent, every task)

- `pnpm typecheck && pnpm lint && pnpm test` pass.
- Works against mocks AND real API (app agents) / has a test (API agents).
- No edits outside your folders. No new dependencies without telling your human.
- Small PR, clear title `[A2] mind-change cooldown`.

## 12. Environment variables

```
# api
DATABASE_URL=            # Neon (prod) / local docker
REDIS_URL=               # Render Key Value (prod) / local docker
CLERK_SECRET_KEY=
CLERK_PUBLISHABLE_KEY=
R2_ACCOUNT_ID= R2_ACCESS_KEY_ID= R2_SECRET_ACCESS_KEY= R2_BUCKET= R2_PUBLIC_URL=
OPENAI_API_KEY=          # unused: automated moderation cut for the hackathon
SENTRY_DSN=
# app
EXPO_PUBLIC_API_URL=
EXPO_PUBLIC_WS_URL=
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=
EXPO_PUBLIC_USE_MOCKS=true
EXPO_PUBLIC_POSTHOG_KEY=
```
Never commit `.env`. Share secrets through your team's password manager, not chat.
