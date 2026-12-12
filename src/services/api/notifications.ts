/**
 * Caixa de notificações e preferências (ATP-69).
 * Produzidas pelo serviço de envio (ATP-64); este módulo só lê/marca/configura.
 */

import { apiRequest } from './client';
import type {
  AppNotification,
  ListNotificationsQuery,
  MarkAllReadResponse,
  NotificationListResponse,
  NotificationPreferencesListResponse,
  UnreadCountResponse,
  UpdateNotificationPreferencesInput,
} from './types';

function toQuery(params?: ListNotificationsQuery): string {
  if (!params) return '';
  const search = new URLSearchParams();
  if (params.limit != null) search.set('limit', String(params.limit));
  if (params.cursor) search.set('cursor', params.cursor);
  if (params.unreadOnly === true) search.set('unreadOnly', 'true');
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export function listNotifications(
  query?: ListNotificationsQuery,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<NotificationListResponse> {
  return apiRequest<NotificationListResponse>(`/v1/notifications${toQuery(query)}`, {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function getUnreadNotificationCount(options?: {
  idToken?: string | null;
  signal?: AbortSignal;
}): Promise<UnreadCountResponse> {
  return apiRequest<UnreadCountResponse>('/v1/notifications/unread-count', {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function markNotificationRead(
  id: string,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<AppNotification> {
  return apiRequest<AppNotification>(`/v1/notifications/${id}/read`, {
    method: 'PATCH',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function markAllNotificationsRead(options?: {
  idToken?: string | null;
  signal?: AbortSignal;
}): Promise<MarkAllReadResponse> {
  return apiRequest<MarkAllReadResponse>('/v1/notifications/read-all', {
    method: 'POST',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function listNotificationPreferences(options?: {
  idToken?: string | null;
  signal?: AbortSignal;
}): Promise<NotificationPreferencesListResponse> {
  return apiRequest<NotificationPreferencesListResponse>('/v1/notifications/preferences', {
    method: 'GET',
    idToken: options?.idToken,
    signal: options?.signal,
  });
}

export function updateNotificationPreferences(
  body: UpdateNotificationPreferencesInput,
  options?: { idToken?: string | null; signal?: AbortSignal }
): Promise<NotificationPreferencesListResponse> {
  return apiRequest<NotificationPreferencesListResponse>('/v1/notifications/preferences', {
    method: 'PUT',
    body,
    idToken: options?.idToken,
    signal: options?.signal,
  });
}
