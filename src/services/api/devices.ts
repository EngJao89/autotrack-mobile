/**
 * Registro de dispositivos para push (ATP-63 contract / ATP-67 client).
 * userId never comes from the body — Bearer / X-User-Id only.
 */

import { apiRequest } from './client';
import type {
  PushDevice,
  PushDeviceListResponse,
  RegisterPushDeviceInput,
  UnregisterPushDeviceInput,
  UnregisterPushDeviceResponse,
} from './types';

export function registerPushDevice(
  body: RegisterPushDeviceInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<PushDevice> {
  return apiRequest<PushDevice>('/v1/devices', {
    method: 'PUT',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function listPushDevices(options?: {
  idToken?: string | null;
  signal?: AbortSignal;
}): Promise<PushDeviceListResponse> {
  return apiRequest<PushDeviceListResponse>('/v1/devices', {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function unregisterPushDevice(
  body: UnregisterPushDeviceInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<UnregisterPushDeviceResponse> {
  return apiRequest<UnregisterPushDeviceResponse>('/v1/devices/unregister', {
    method: 'POST',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function deletePushDevice(
  id: string,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<void> {
  return apiRequest<void>(`/v1/devices/${id}`, {
    method: 'DELETE',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}
