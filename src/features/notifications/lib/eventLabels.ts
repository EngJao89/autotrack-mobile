import type { NotificationEventType } from '@/services/api';

const EVENT_LABELS: Record<string, string> = {
  MECHANIC_LINK_REQUESTED: 'Pedido de vínculo',
  MECHANIC_LINK_ACCEPTED: 'Vínculo aceito',
  MECHANIC_LINK_REJECTED: 'Vínculo recusado',
  MECHANIC_LINK_REVOKED: 'Vínculo revogado',
  MAINTENANCE_CREATED: 'Novo reparo',
  MAINTENANCE_UPDATED: 'Reparo atualizado',
  ESTIMATE_CREATED: 'Novo orçamento',
  ESTIMATE_FINALIZED: 'Orçamento finalizado',
};

/** Human label for preference rows and filters (ATP-69 catalog). */
export function notificationEventLabel(eventType: NotificationEventType): string {
  return EVENT_LABELS[eventType] ?? String(eventType);
}
