# @consensus/db

Owner: Dev 1 / A1, the only agent that writes migrations. Need a column? Ask A1.

```ts
import { createDb, debates, stances, argumentsTable, mindChanges, type Tx } from '@consensus/db';
const { db } = createDb(process.env.DATABASE_URL);
```

| Script | What |
|---|---|
| `db:migrate` | Apply `migrations/` (0000 = citext + pg_trgm, 0001 = tables) |
| `db:seed` | Wipe and load demo content (same IDs as the app mocks). Refuses any non-local host (e.g. Neon) unless `SEED_FORCE=1` |
| `db:generate` | A1 only: generate a migration from schema changes |

Helpers for C3's jobs, exported from the package root:
- `reconcileCounters(db)`: the nightly recount.
- `refreshHotScores(db)`: the trending score, every 5 minutes.
- `closeEndedDebates(db)`: closes debates past `ends_at`.

Notes:
- `argument_count` / `reply_count` count only `visible` posts: whoever hides or restores a post (C4) must adjust them in the same transaction.
- `reconcileCounters` locks each drifted row, then recounts, so it is safe on a live DB. It returns the drifted ids; alert if any.
- Duplicate check (A3): use `title % $1` with `set pg_trgm.similarity_threshold = 0.6` so the GIN index is used.
- The arguments table is exported as `argumentsTable`, because `arguments` is reserved in JS strict mode.
- Lock order for writers: **debates → tags/debate_tags → arguments → users**.
- Tags: `tags.name` is stored normalised by `tagSchema` (citext unique as a backstop). Unused tags are kept. Max `MAX_TAGS_PER_DEBATE` per debate is checked by the API, not the DB.
- `root_id` is null on top-level rows. The API returns `rootId = root_id ?? id`.
- Reply depth is stored as `min(parent.depth + 1, 3)`. A CHECK constraint enforces 0–3.
- Seed logins: `auth_id = seed_<name>`. Real users are created by C2's upsert on first sign-in.
