import type { Href } from 'expo-router';

import type { AppRole } from '@/features/auth';
import type { AppNotification, NotificationResource } from '@/services/api';

import type { ParsedNotificationData } from './parseNotificationData';

export type NotificationNavContext = {
  role: AppRole;
};

export type SheetOpenTarget = {
  type: 'maintenance' | 'estimate';
  id: string;
};

export type NotificationRoutePlan = {
  href: Href;
  /** When set, home screens should open this sheet after load. */
  sheet: SheetOpenTarget | null;
};

export type NotificationOpenGate =
  | { ok: true; plan: NotificationRoutePlan }
  | {
      ok: false;
      reason: 'role_mismatch' | 'account_mismatch';
      message: string;
      fallback: NotificationRoutePlan;
    };

function inboxHref(role: AppRole): Href {
  return role === 'mechanic'
    ? '/(mechanic)/profile/notifications'
    : '/(tabs)/profile/notifications';
}

function homeHref(role: AppRole): Href {
  return role === 'mechanic' ? '/(mechanic)' : '/(tabs)';
}

function linksHref(role: AppRole, id: string): Href {
  return role === 'mechanic'
    ? { pathname: '/(mechanic)/profile/links/[id]', params: { id } }
    : { pathname: '/(tabs)/profile/links/[id]', params: { id } };
}

function vehicleHref(role: AppRole, vehicleId: string): Href {
  return role === 'mechanic'
    ? { pathname: '/(mechanic)/vehicles/[vehicleId]', params: { vehicleId } }
    : { pathname: '/(tabs)/vehicles/[vehicleId]', params: { vehicleId } };
}

/**
 * Maps a notification resource to an in-app route for the active session role.
 * Falls back to the role-scoped inbox when the resource type is unknown.
 */
export function hrefForNotificationResource(
  resource: NotificationResource | null,
  ctx: NotificationNavContext
): Href {
  return planForNotificationResource(resource, ctx).href;
}

export function planForNotificationResource(
  resource: NotificationResource | null,
  ctx: NotificationNavContext
): NotificationRoutePlan {
  if (!resource?.id) {
    return { href: inboxHref(ctx.role), sheet: null };
  }

  switch (resource.type) {
    case 'mechanic_link':
      return { href: linksHref(ctx.role, resource.id), sheet: null };
    case 'maintenance':
      return {
        href: homeHref(ctx.role),
        sheet: { type: 'maintenance', id: resource.id },
      };
    case 'estimate':
      // Owner home still has no estimate detail sheet — inbox is the safe surface.
      if (ctx.role === 'owner') {
        return { href: inboxHref(ctx.role), sheet: null };
      }
      return {
        href: homeHref(ctx.role),
        sheet: { type: 'estimate', id: resource.id },
      };
    case 'vehicle':
      return { href: vehicleHref(ctx.role, resource.id), sheet: null };
    default:
      return { href: inboxHref(ctx.role), sheet: null };
  }
}

export function hrefForNotification(
  notification: AppNotification,
  ctx: NotificationNavContext
): Href {
  return hrefForNotificationResource(notification.resource, ctx);
}

export function planForNotification(
  notification: AppNotification,
  ctx: NotificationNavContext
): NotificationRoutePlan {
  return planForNotificationResource(notification.resource, ctx);
}

/**
 * Role/account gate before navigation (ATP-68).
 * Does not call the API — resource existence is checked separately.
 */
export function gateNotificationOpen(
  parsed: ParsedNotificationData,
  ctx: {
    role: AppRole;
    profileUserId: string | null;
  }
): NotificationOpenGate {
  const fallback: NotificationRoutePlan = {
    href: inboxHref(ctx.role),
    sheet: null,
  };

  if (parsed.intendedRole && parsed.intendedRole !== ctx.role) {
    return {
      ok: false,
      reason: 'role_mismatch',
      message:
        'Esta notificação é para outro papel de conta. Abrimos a caixa de notificações deste perfil.',
      fallback,
    };
  }

  if (parsed.accountUserId && ctx.profileUserId && parsed.accountUserId !== ctx.profileUserId) {
    return {
      ok: false,
      reason: 'account_mismatch',
      message: 'Esta notificação pertence a outra conta. Nada foi aberto.',
      fallback,
    };
  }

  return {
    ok: true,
    plan: planForNotificationResource(parsed.resource, { role: ctx.role }),
  };
}

export const NOTIFICATION_ACCESS_MESSAGES = {
  not_found: 'Este item não está mais disponível. Abrimos a caixa de notificações.',
  unauthorized: 'Você não tem acesso a este item. Abrimos a caixa de notificações.',
  error: 'Não foi possível abrir este item agora. Tente pela caixa de notificações.',
} as const;
