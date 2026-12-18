# @consensus/shared: the API contract

Owner: Dev 1 / A1. After Gate 1, any change here needs a PR reviewed by Dev 1.

```ts
import { debateDetailSchema, type DebateDetail, AppError, ERROR_HTTP_STATUS, LIMITS } from '@consensus/shared';
import { mockFeed, mockDebate, mockArguments, mockReplies, mockMe } from '@consensus/shared/mocks';
```

| File | What |
|---|---|
| `src/constants.ts` | Limits, cooldowns, enums (sides, statuses, sorts, badges) |
| `src/errors.ts` | `ERROR_CODES`, `ERROR_HTTP_STATUS`, `AppError` (throw from services), `apiErrorSchema` |
| `src/ranking.ts` | `argumentScore`, `hotScore` (+ `HOT_SCORE_SQL`, `ARGUMENT_SCORE_SQL`), `computeBadges`, `winnerOf` |
| `src/schemas/*` | Zod schema + inferred type for every request body, query and response in CLAUDE.md §6 |
| `src/ws.ts` | WebSocket client messages and server events, `debateChannel(id)` |
| `src/mocks/` | `mock*()` builders for every GET, built from `mocks/content` (the same content the db seed uses, with the same IDs) |

Conventions:
- Errors: the 16 codes from CLAUDE.md §6 plus `INTERNAL` (500) for unhandled errors. Unknown routes return `NOT_FOUND`.
- `DELETE /me`, `DELETE /blocks/:userId` style "no body" successes return 204.
- `argument.created` WS events carry `BroadcastArgument` (no `viewer`); compute `isMine` from `author.id`.
- Timestamps are ISO strings. IDs are uuids. Lists are `{ items, nextCursor }`.
- Request bodies are `.strict()`, so unknown keys (e.g. counts) are rejected.
- Votes are private: `myStance` is only ever the viewer's own, and `mind.changed` events carry no user.
- Reply depth: stored `depth = min(parent.depth + 1, 3)`. A depth-3 post with `replyCount > 0` shows "Continue thread".
- In mock mode the signed-in user is `maya_reads`. She has no stance in debate 3 (vote there) and is on side B in debate 2 (change her mind there).
