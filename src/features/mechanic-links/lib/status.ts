import type { MechanicLink, MechanicLinkStatus } from '@/services/api';

export function mechanicLinkStatusLabel(status: MechanicLinkStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Pendente';
    case 'ACTIVE':
      return 'Ativo';
    case 'REVOKED':
      return 'Encerrado';
    default:
      return status;
  }
}

export function mechanicLinkStatusTone(
  status: MechanicLinkStatus
): 'warning' | 'success' | 'neutral' {
  switch (status) {
    case 'PENDING':
      return 'warning';
    case 'ACTIVE':
      return 'success';
    case 'REVOKED':
    default:
      return 'neutral';
  }
}

/** Counterparty name for the authenticated role on the link. */
export function mechanicLinkPartnerName(link: MechanicLink): string {
  const partner = link.myRole === 'OWNER' ? link.mechanic : link.owner;
  const name = partner.name?.trim();
  return name || (link.myRole === 'OWNER' ? 'Mecânico' : 'Proprietário');
}

export function formatGrantedVehiclesSummary(link: MechanicLink): string {
  if (link.vehicles.length === 0) {
    return link.status === 'ACTIVE' ? 'Nenhum veículo concedido' : 'Sem veículos';
  }
  if (link.vehicles.length === 1) {
    const vehicle = link.vehicles[0];
    return `${vehicle.brand} ${vehicle.model}`;
  }
  return `${link.vehicles.length} veículos concedidos`;
}

export function isOwnerPendingLink(link: MechanicLink): boolean {
  return link.status === 'PENDING' && link.myRole === 'OWNER';
}

export function sortMechanicLinks(links: MechanicLink[]): MechanicLink[] {
  const rank: Record<MechanicLinkStatus, number> = {
    PENDING: 0,
    ACTIVE: 1,
    REVOKED: 2,
  };
  return [...links].sort((a, b) => {
    const byStatus = rank[a.status] - rank[b.status];
    if (byStatus !== 0) return byStatus;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}
