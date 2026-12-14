import type { AppRole } from '@/features/auth';
import type { NotificationResource } from '@/services/api';

/**
 * Normalized payload carried in Expo push `content.data` (and mirrored in inbox resources).
 * Unknown / missing fields are ignored — never invent identity from the payload alone.
 */
export type ParsedNotificationData = {
  resource: NotificationResource | null;
  eventType: string | null;
  notificationId: string | null;
  /** When the sender tags an intended navigation role. */
  intendedRole: AppRole | null;
  /** Target local user id, when present — used to block cross-account opens. */
  accountUserId: string | null;
};

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseIntendedRole(value: unknown): AppRole | null {
  const raw = asNonEmptyString(value)?.toLowerCase();
  if (!raw) return null;
  if (raw === 'owner' || raw === 'user') return 'owner';
  if (raw === 'mechanic') return 'mechanic';
  return null;
}

/**
 * Parses push/inbox navigation fields without trusting them for authorization.
 */
export function parseNotificationData(
  data: Record<string, unknown> | null | undefined
): ParsedNotificationData {
  if (!data) {
    return {
      resource: null,
      eventType: null,
      notificationId: null,
      intendedRole: null,
      accountUserId: null,
    };
  }

  const resourceType = asNonEmptyString(data.resourceType) ?? asNonEmptyString(data.resource_type);
  const resourceId = asNonEmptyString(data.resourceId) ?? asNonEmptyString(data.resource_id);

  return {
    resource: resourceType && resourceId ? { type: resourceType, id: resourceId } : null,
    eventType: asNonEmptyString(data.eventType) ?? asNonEmptyString(data.type),
    notificationId: asNonEmptyString(data.notificationId) ?? asNonEmptyString(data.notification_id),
    intendedRole:
      parseIntendedRole(data.intendedRole) ??
      parseIntendedRole(data.audienceRole) ??
      parseIntendedRole(data.role),
    accountUserId:
      asNonEmptyString(data.accountUserId) ??
      asNonEmptyString(data.userId) ??
      asNonEmptyString(data.targetUserId),
  };
}

/** Stable key to avoid handling the same OS notification response twice. */
export function notificationResponseKey(input: {
  notificationId?: string | null;
  identifier?: string | null;
  date?: number | null;
}): string {
  if (input.notificationId) return `nid:${input.notificationId}`;
  if (input.identifier) return `id:${input.identifier}`;
  if (input.date != null) return `date:${input.date}`;
  return `anon:${Date.now()}`;
}
