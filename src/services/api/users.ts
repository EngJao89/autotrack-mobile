import { apiRequest } from './client';
import type { ApiUser, UpdateUserInput, UserProfile } from './types';

/**
 * `GET /v1/users/me` — profile of the Bearer user, resolved by the token's Firebase uid.
 * `404` when the local profile was not bootstrapped yet. The response has no `firebaseUid`.
 */
export function getCurrentUser(options?: {
  idToken?: string | null;
  signal?: AbortSignal;
}): Promise<UserProfile> {
  return apiRequest<UserProfile>('/v1/users/me', {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/**
 * `PATCH /v1/users/:id` — partial update of the caller's own profile (`403` for any other id).
 * Only sent fields change; `null` clears one.
 */
export function updateCurrentUser(
  userId: string,
  body: UpdateUserInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<ApiUser> {
  return apiRequest<ApiUser>(`/v1/users/${userId}`, {
    method: 'PATCH',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}
