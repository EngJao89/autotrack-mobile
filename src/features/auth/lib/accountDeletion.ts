/**
 * Pure rules for account deletion (ATP-53). No Firebase / React imports so they stay testable.
 *
 * Order of operations (documented in docs/account-management.md):
 *   1. Recent sign-in check / re-authentication (so Firebase will accept step 3).
 *   2. `DELETE /v1/users/:id` on the API (physical delete + cascade). `404` = already deleted.
 *   3. Firebase `deleteUser` (removes the identity and revokes its tokens).
 * A failure in step 2 changes nothing. A failure in step 3 leaves the API data deleted
 * (`apiDeleted: true`); the retry skips the effect of step 2 because `DELETE` answers `404`.
 */

/**
 * Firebase accepts sensitive operations only for a recent login (about 5 minutes after the token's
 * `auth_time`). We use a smaller window so we never start the API delete and then hit the limit.
 */
export const RECENT_SIGN_IN_WINDOW_MS = 4 * 60 * 1000;

export type SignInMethod = 'password' | 'google' | 'unknown';

export type AccountDeletionErrorCode =
  'NO_SESSION' | 'PROFILE_UNAVAILABLE' | 'REAUTH_REQUIRED' | 'API_FAILED' | 'FIREBASE_FAILED';

/**
 * `apiDeleted` tells the UI whether the data on the API is already gone (partial failure):
 * the account must then be finished, not abandoned.
 */
export class AccountDeletionError extends Error {
  readonly code: AccountDeletionErrorCode;
  readonly apiDeleted: boolean;

  constructor(code: AccountDeletionErrorCode, message: string, apiDeleted = false) {
    super(message);
    this.name = 'AccountDeletionError';
    this.code = code;
    this.apiDeleted = apiDeleted;
  }
}

/** `true` when the last sign-in (token `auth_time`) is inside the allowed window. */
export function isRecentSignIn(
  authTimeMs: number | null,
  nowMs: number,
  windowMs: number = RECENT_SIGN_IN_WINDOW_MS
): boolean {
  if (authTimeMs === null || !Number.isFinite(authTimeMs)) {
    return false;
  }
  const age = nowMs - authTimeMs;
  return age >= 0 && age <= windowMs;
}

/** Password wins when both providers are linked (simplest re-authentication). */
export function resolveSignInMethod(providerIds: readonly string[]): SignInMethod {
  if (providerIds.includes('password')) return 'password';
  if (providerIds.includes('google.com')) return 'google';
  return 'unknown';
}

export function isRequiresRecentLoginError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' && code === 'auth/requires-recent-login';
  }
  return false;
}

/** The two-step confirmation requires typing this word before the final action is enabled. */
export const DELETE_CONFIRMATION_WORD = 'EXCLUIR';

export function isDeleteConfirmationValid(input: string): boolean {
  return input.trim().toUpperCase() === DELETE_CONFIRMATION_WORD;
}
