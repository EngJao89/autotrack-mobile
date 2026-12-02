import { apiRequest } from './client';
import type {
  AcceptMechanicLinkInput,
  ListMechanicLinksQuery,
  MechanicInvite,
  MechanicLink,
  RedeemMechanicInviteInput,
} from './types';

function toQuery(params?: ListMechanicLinksQuery): string {
  if (!params?.status) return '';
  const search = new URLSearchParams();
  search.set('status', params.status);
  return `?${search.toString()}`;
}

/** Owner generates a one-time invite code (24h). Cleartext is only in this response. */
export function createMechanicInvite(options?: {
  idToken?: string | null;
  signal?: AbortSignal;
}): Promise<MechanicInvite> {
  return apiRequest<MechanicInvite>('/v1/mechanic-invites', {
    method: 'POST',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/** Mechanic redeems an invite code → PENDING link. */
export function requestMechanicLink(
  body: RedeemMechanicInviteInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicLink> {
  return apiRequest<MechanicLink>('/v1/mechanic-links', {
    method: 'POST',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function listMechanicLinks(
  query?: ListMechanicLinksQuery,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicLink[]> {
  return apiRequest<MechanicLink[]>(`/v1/mechanic-links${toQuery(query)}`, {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function getMechanicLink(
  id: string,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicLink> {
  return apiRequest<MechanicLink>(`/v1/mechanic-links/${id}`, {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/** Owner accepts PENDING → ACTIVE and grants vehicles. */
export function acceptMechanicLink(
  id: string,
  body: AcceptMechanicLinkInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicLink> {
  return apiRequest<MechanicLink>(`/v1/mechanic-links/${id}/accept`, {
    method: 'POST',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/** Owner rejects PENDING → REVOKED. */
export function rejectMechanicLink(
  id: string,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicLink> {
  return apiRequest<MechanicLink>(`/v1/mechanic-links/${id}/reject`, {
    method: 'POST',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/** Either party ends PENDING or ACTIVE → REVOKED. */
export function revokeMechanicLink(
  id: string,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicLink> {
  return apiRequest<MechanicLink>(`/v1/mechanic-links/${id}/revoke`, {
    method: 'POST',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/** Owner adds vehicle grants on an ACTIVE link. */
export function addMechanicLinkVehicles(
  id: string,
  body: AcceptMechanicLinkInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<MechanicLink> {
  return apiRequest<MechanicLink>(`/v1/mechanic-links/${id}/vehicles`, {
    method: 'POST',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

/** Owner withdraws a vehicle grant (row kept with revokedAt). */
export function removeMechanicLinkVehicle(
  id: string,
  vehicleId: string,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<void> {
  return apiRequest<void>(`/v1/mechanic-links/${id}/vehicles/${vehicleId}`, {
    method: 'DELETE',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}
