import { apiRequest } from './client';
import type {
  CreateMechanicProfileInput,
  MechanicProfile,
  MechanicProfilePublic,
  UpdateMechanicProfileInput,
} from './types';

/**
 * `POST /v1/mechanic-profiles` — create the caller's professional profile (`201`).
 * Requires MECHANIC role (`403` otherwise). `409` when a profile already exists.
 */
export function createMechanicProfile(
  body: CreateMechanicProfileInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicProfile> {
  return apiRequest<MechanicProfile>('/v1/mechanic-profiles', {
    method: 'POST',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/**
 * `GET /v1/mechanic-profiles/me` — full self-view (includes document).
 * `404` when the mechanic has not created a professional profile yet.
 */
export function getMyMechanicProfile(options?: {
  idToken?: string | null;
  signal?: AbortSignal;
}): Promise<MechanicProfile> {
  return apiRequest<MechanicProfile>('/v1/mechanic-profiles/me', {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/**
 * `PATCH /v1/mechanic-profiles/me` — partial update of the caller's professional profile.
 * `404` when it does not exist yet; `null` clears a field (`specialties` → `[]`).
 */
export function updateMyMechanicProfile(
  body: UpdateMechanicProfileInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicProfile> {
  return apiRequest<MechanicProfile>('/v1/mechanic-profiles/me', {
    method: 'PATCH',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/**
 * `GET /v1/mechanic-profiles/:userId` — self → full view; owner with ACTIVE link → public view.
 * Other callers get `404` (no enumeration).
 */
export function getMechanicProfileByUserId(
  userId: string,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicProfile | MechanicProfilePublic> {
  return apiRequest<MechanicProfile | MechanicProfilePublic>(`/v1/mechanic-profiles/${userId}`, {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}
