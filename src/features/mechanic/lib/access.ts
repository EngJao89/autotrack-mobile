import { ApiError } from '@/services/api/errors';

export const ACCESS_REVOKED_MESSAGE =
  'Seu acesso a este veículo foi revogado. Os dados locais foram limpos.';

export const LINK_SCOPE_EMPTY_MESSAGE =
  'Nenhum veículo liberado neste vínculo. Peça ao proprietário para conceder acesso.';

/**
 * Detect lost grant / revoked link responses from the API.
 * Prefer status 403; also treat explicit ACCESS codes when present.
 */
export function isAccessRevokedError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.status === 403) return true;
  const code = error.code?.toUpperCase() ?? '';
  return (
    code.includes('FORBIDDEN') ||
    code.includes('ACCESS_REVOKED') ||
    code.includes('LINK_REVOKED') ||
    code.includes('VEHICLE_GRANT')
  );
}

export function messageForMechanicAccessError(error: unknown, fallback: string): string {
  if (isAccessRevokedError(error)) return ACCESS_REVOKED_MESSAGE;
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}
