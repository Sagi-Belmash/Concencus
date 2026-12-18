import type { ErrorCode } from '@consensus/shared';
import { ImageTooLargeError } from '../media/prepareImage';
import { isApiError } from './client';

export const ERROR_TEXT: Record<ErrorCode, string> = {
  UNAUTHENTICATED: 'Please sign in to do that.',
  FORBIDDEN: "You don't have permission to do that.",
  NOT_FOUND: "We couldn't find that. It may have been removed.",
  VALIDATION: 'Something in your input needs fixing.',
  NO_STANCE: 'Pick a side first to join this debate.',
  ALREADY_VOTED: "You've already voted. You can only switch if an argument changes your mind.",
  COOLDOWN_ACTIVE: 'You can change your mind once a day per debate. Try again later.',
  ALREADY_CREDITED: "You've already credited this argument.",
  CANNOT_CREDIT_OWN: "You can't credit your own argument.",
  WRONG_SIDE_CREDIT: 'Only an argument from the other side can change your mind.',
  DEBATE_CLOSED: 'This debate has ended. It is read-only now.',
  DEBATE_LOCKED: 'This debate was locked by a moderator.',
  EDIT_WINDOW_PASSED: 'Debates can only be edited in the first 10 minutes.',
  DAILY_LIMIT: "You've started 3 debates today. Come back tomorrow.",
  RATE_LIMITED: "You're going a bit fast. Try again in a moment.",
  BLOCKED: "You can't interact with this user.",
  INTERNAL: 'Something went wrong. Please try again.',
};

export function errorText(e: unknown): string {
  if (e instanceof ImageTooLargeError) return e.message;
  return isApiError(e) ? ERROR_TEXT[e.code] : ERROR_TEXT.INTERNAL;
}
