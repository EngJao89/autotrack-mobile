import type { Href } from 'expo-router';
import { Alert } from 'react-native';

import type { AppRole } from '@/features/auth';
import type { NotificationResource } from '@/services/api';

import {
  authorizeNotificationResource,
  type ResourceAccessResult,
} from './authorizeNotificationResource';
import type { NotificationRoutePlan } from './navigateFromNotification';
import type { ParsedNotificationData } from './parseNotificationData';
import { resolveNotificationNavigation } from './resolveNotificationNavigation';

export type OpenNotificationNavigationResult =
  | { status: 'navigated'; plan: NotificationRoutePlan }
  | { status: 'denied'; reason: string; plan: NotificationRoutePlan }
  | { status: 'skipped_duplicate' };

type OpenNotificationNavigationInput = {
  parsed: ParsedNotificationData;
  responseKey: string;
  role: AppRole;
  profileUserId: string | null;
  lastHandledResponseKey: string | null;
  navigate: (href: Href) => void;
  onSheet: (sheet: NotificationRoutePlan['sheet']) => void;
  markHandled: (responseKey: string) => void;
  /** When false, skip Alert (tests / silent). Default true. */
  presentAlerts?: boolean;
  /**
   * When false, allow reopening the same item (inbox taps).
   * Push cold-start/tap should keep the default `true`.
   */
  dedupe?: boolean;
  /** Test seam — defaults to API probe. */
  authorize?: (resource: NotificationResource | null) => Promise<ResourceAccessResult>;
};

/**
 * Role/account gate → resource probe → navigate (ATP-68).
 * Call only when the session is authenticated with a known role.
 */
export async function openNotificationNavigation(
  input: OpenNotificationNavigationInput
): Promise<OpenNotificationNavigationResult> {
  const dedupe = input.dedupe !== false;
  const result = await resolveNotificationNavigation({
    parsed: input.parsed,
    responseKey: input.responseKey,
    role: input.role,
    profileUserId: input.profileUserId,
    lastHandledResponseKey: input.lastHandledResponseKey,
    dedupe,
    authorize: input.authorize ?? authorizeNotificationResource,
  });

  if (result.status === 'skipped_duplicate') {
    return result;
  }

  if (dedupe) {
    input.markHandled(input.responseKey);
  }

  if (result.status === 'denied') {
    if (input.presentAlerts !== false) {
      Alert.alert('Notificação', result.alertMessage);
    }
    input.onSheet(null);
    input.navigate(result.plan.href);
    return { status: 'denied', reason: result.reason, plan: result.plan };
  }

  input.onSheet(result.plan.sheet);
  input.navigate(result.plan.href);
  return { status: 'navigated', plan: result.plan };
}
