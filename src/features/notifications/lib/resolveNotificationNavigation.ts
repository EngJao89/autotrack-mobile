import type { AppRole } from '@/features/auth';
import type { NotificationResource } from '@/services/api';

import type { ResourceAccessResult } from './authorizeNotificationResource';
import {
  NOTIFICATION_ACCESS_MESSAGES,
  gateNotificationOpen,
  type NotificationRoutePlan,
} from './navigateFromNotification';
import type { ParsedNotificationData } from './parseNotificationData';

export type ResolveNotificationNavigationResult =
  | {
      status: 'navigated';
      plan: NotificationRoutePlan;
      alertMessage?: undefined;
    }
  | {
      status: 'denied';
      reason: string;
      plan: NotificationRoutePlan;
      alertMessage: string;
    }
  | { status: 'skipped_duplicate' };

export type ResolveNotificationNavigationInput = {
  parsed: ParsedNotificationData;
  responseKey: string;
  role: AppRole;
  profileUserId: string | null;
  lastHandledResponseKey: string | null;
  dedupe?: boolean;
  /** Injected so unit tests stay free of React Native / API client imports. */
  authorize: (resource: NotificationResource | null) => Promise<ResourceAccessResult>;
};

function inboxPlan(role: AppRole): NotificationRoutePlan {
  return {
    href:
      role === 'mechanic' ? '/(mechanic)/profile/notifications' : '/(tabs)/profile/notifications',
    sheet: null,
  };
}

/**
 * Pure navigation decision (no Alert / router). Used by UI + unit tests (ATP-68).
 */
export async function resolveNotificationNavigation(
  input: ResolveNotificationNavigationInput
): Promise<ResolveNotificationNavigationResult> {
  const dedupe = input.dedupe !== false;
  if (
    dedupe &&
    input.lastHandledResponseKey &&
    input.lastHandledResponseKey === input.responseKey
  ) {
    return { status: 'skipped_duplicate' };
  }

  const gate = gateNotificationOpen(input.parsed, {
    role: input.role,
    profileUserId: input.profileUserId,
  });

  if (!gate.ok) {
    return {
      status: 'denied',
      reason: gate.reason,
      plan: gate.fallback,
      alertMessage: gate.message,
    };
  }

  const access = await input.authorize(input.parsed.resource);
  if (access === 'not_found' || access === 'unauthorized' || access === 'error') {
    return {
      status: 'denied',
      reason: access,
      plan: inboxPlan(input.role),
      alertMessage: NOTIFICATION_ACCESS_MESSAGES[access],
    };
  }

  return { status: 'navigated', plan: gate.plan };
}
