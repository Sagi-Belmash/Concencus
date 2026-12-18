type TokenSource = () => Promise<string | null>;

const anonymous: TokenSource = async () => null;
let source: TokenSource = anonymous;

/** Set by the auth bridge inside ClerkProvider. Pass null to go anonymous. */
export function setTokenSource(fn: TokenSource | null): void {
  source = fn ?? anonymous;
}

/**
 * Current Clerk session JWT, or null when signed out / mocks / any failure.
 * Usable outside React. Never throws, so public reads keep working.
 */
export async function getToken(): Promise<string | null> {
  try {
    return (await source()) ?? null;
  } catch {
    return null;
  }
}
