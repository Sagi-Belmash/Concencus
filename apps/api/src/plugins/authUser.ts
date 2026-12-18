import { randomBytes } from 'node:crypto';
import { users, type Db } from '@consensus/db';
import { LIMITS } from '@consensus/shared';
import { eq } from 'drizzle-orm';
import type { ClerkProfile, FetchProfile } from './clerk';

export type AuthUser = {
  /** users.id (uuid) */
  id: string;
  /** Clerk user id (`sub`) */
  authId: string;
  role: 'user' | 'moderator' | 'admin';
  status: 'active' | 'suspended' | 'deleted';
};

const ROLES = ['user', 'moderator', 'admin'] as const;
const STATUSES = ['active', 'suspended', 'deleted'] as const;

const authColumns = {
  id: users.id,
  authId: users.authId,
  role: users.role,
  status: users.status,
  deletedAt: users.deletedAt,
};
type AuthRow = { id: string; authId: string; role: string; status: string; deletedAt: Date | null };

/** A set `deleted_at` wins over `status`: the account is gone either way. */
function toAuthUser(row: AuthRow): AuthUser {
  const role = ROLES.find((r) => r === row.role) ?? 'user';
  const status = row.deletedAt ? 'deleted' : (STATUSES.find((s) => s === row.status) ?? 'active');
  return { id: row.id, authId: row.authId, role, status };
}

export async function findUserById(db: Db, id: string): Promise<AuthUser | null> {
  const [row] = await db.select(authColumns).from(users).where(eq(users.id, id));
  return row ? toAuthUser(row) : null;
}

async function findUserByAuthId(db: Db, authId: string): Promise<AuthUser | null> {
  const [row] = await db.select(authColumns).from(users).where(eq(users.authId, authId));
  return row ? toAuthUser(row) : null;
}

const MIN_USERNAME = 3;
const SUFFIX_CHARS = 5; // "_" + 4 hex
const MAX_USERNAME = LIMITS.username;
/** Attempts with a random suffix before falling back to a fully random name. */
const USERNAME_ATTEMPTS = 6;

const hex = (bytes: number) => randomBytes(bytes).toString('hex');

/** Clerk username → email local part → display name → "user"; squeezed into USERNAME_PATTERN. */
export function baseUsername(p: ClerkProfile): string {
  const raw = p.username ?? p.email?.split('@')[0] ?? p.displayName ?? '';
  let name = raw
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, MAX_USERNAME - SUFFIX_CHARS);
  if (name.length < MIN_USERNAME) name = name ? `${name}_user` : 'user';
  return name;
}

/** First try the clean base; then base_xxxx; finally user_<12 hex>. */
function candidate(base: string, attempt: number): string {
  if (attempt === 0) return base;
  if (attempt < USERNAME_ATTEMPTS) return `${base}_${hex(2)}`;
  return `user_${hex(6)}`;
}

const EMPTY_PROFILE: ClerkProfile = { username: null, email: null, displayName: null };

/**
 * Find the `users` row for a Clerk user, creating it on first sign-in.
 * Races are safe: `on conflict do nothing` + reselect handles both a concurrent first request
 * (auth_id taken → the other request's row is returned) and a username clash (retry with a suffix).
 */
export async function findOrCreateUser(
  db: Db,
  authId: string,
  fetchProfile: FetchProfile | null,
  onProfileError: (err: unknown) => void = () => {},
): Promise<AuthUser> {
  const existing = await findUserByAuthId(db, authId);
  if (existing) return existing;

  let profile = EMPTY_PROFILE;
  if (fetchProfile) {
    try {
      profile = await fetchProfile(authId);
    } catch (err) {
      onProfileError(err); // still let them in; profile can be edited later via PATCH /me
    }
  }
  const base = baseUsername(profile);
  const displayName = profile.displayName?.slice(0, LIMITS.displayName) || null;

  for (let attempt = 0; attempt <= USERNAME_ATTEMPTS; attempt++) {
    const [row] = await db
      .insert(users)
      .values({ authId, username: candidate(base, attempt), email: profile.email, displayName })
      .onConflictDoNothing()
      .returning(authColumns);
    if (row) return toAuthUser(row);
    const raced = await findUserByAuthId(db, authId);
    if (raced) return raced;
  }
  throw new Error(`Could not allocate a username for ${authId}`);
}
