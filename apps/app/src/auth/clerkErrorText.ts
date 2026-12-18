type ErrorLike = { code?: unknown; message?: unknown; longMessage?: unknown; errors?: unknown };

const FRIENDLY: Record<string, string> = {
  form_identifier_not_found: "We couldn't find an account with that email.",
  form_code_incorrect: 'That code is not right. Check the email and try again.',
  verification_expired: 'That code expired. Send a new one.',
  verification_failed: 'Too many wrong codes. Send a new one.',
  form_param_format_invalid: 'Please enter a valid email address.',
  form_identifier_exists: 'An account with that email already exists. Sign in instead.',
  too_many_requests: 'Too many attempts. Wait a minute and try again.',
  oauth_access_denied: 'Google sign-in was cancelled.',
  network_error: 'Network problem. Check your connection and try again.',
};

function firstApiError(err: ErrorLike): ErrorLike | null {
  return Array.isArray(err.errors) && err.errors.length > 0 && typeof err.errors[0] === 'object'
    ? (err.errors[0] as ErrorLike)
    : null;
}

/** Clerk error code (API error code when present), for branching. */
export function clerkErrorCode(err: unknown): string | null {
  if (!err || typeof err !== 'object') return null;
  const e = err as ErrorLike;
  const inner = firstApiError(e);
  if (inner && typeof inner.code === 'string') return inner.code;
  return typeof e.code === 'string' ? e.code : null;
}

/** Plain-text, user-facing message for any Clerk error. */
export function clerkErrorText(err: unknown): string {
  const code = clerkErrorCode(err);
  if (code && FRIENDLY[code]) return FRIENDLY[code];
  if (err && typeof err === 'object') {
    const e = firstApiError(err as ErrorLike) ?? (err as ErrorLike);
    if (typeof e.longMessage === 'string' && e.longMessage) return e.longMessage;
    if (typeof e.message === 'string' && e.message) return e.message;
  }
  return 'Something went wrong. Please try again.';
}
