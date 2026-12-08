import type { MechanicLink, MechanicLinkVehicle } from '@/services/api';

/** Minimal vehicle shape safe to show a linked mechanic (grant payload only). */
export type LinkedVehicleRef = {
  id: string;
  brand: string;
  model: string;
  year: number;
  licensePlate: string | null;
  linkId: string;
  ownerId: string;
  ownerName: string;
};

export type MechanicClientGroup = {
  linkId: string;
  ownerId: string;
  ownerName: string;
  vehicles: MechanicLinkVehicle[];
};

function ownerLabel(link: MechanicLink): string {
  const name = link.owner.name?.trim();
  return name && name.length > 0 ? name : 'Cliente';
}

/**
 * Active mechanic↔owner links for the authenticated mechanic, with granted vehicles.
 */
export function listActiveMechanicClientGroups(links: MechanicLink[]): MechanicClientGroup[] {
  return links
    .filter((link) => link.myRole === 'MECHANIC' && link.status === 'ACTIVE')
    .map((link) => ({
      linkId: link.id,
      ownerId: link.owner.id,
      ownerName: ownerLabel(link),
      vehicles: link.vehicles,
    }))
    .sort((a, b) => a.ownerName.localeCompare(b.ownerName, 'pt-BR'));
}

/** Pending solicitations waiting on the owner (mechanic view). */
export function listPendingMechanicSolicitations(links: MechanicLink[]): MechanicLink[] {
  return links
    .filter((link) => link.myRole === 'MECHANIC' && link.status === 'PENDING')
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** Flatten unique granted vehicles across active links (first grant wins). */
export function collectGrantedVehicles(links: MechanicLink[]): LinkedVehicleRef[] {
  const seen = new Set<string>();
  const result: LinkedVehicleRef[] = [];

  for (const group of listActiveMechanicClientGroups(links)) {
    for (const vehicle of group.vehicles) {
      if (seen.has(vehicle.id)) continue;
      seen.add(vehicle.id);
      result.push({
        id: vehicle.id,
        brand: vehicle.brand,
        model: vehicle.model,
        year: vehicle.year,
        licensePlate: vehicle.licensePlate,
        linkId: group.linkId,
        ownerId: group.ownerId,
        ownerName: group.ownerName,
      });
    }
  }

  return result.sort((a, b) => {
    const byOwner = a.ownerName.localeCompare(b.ownerName, 'pt-BR');
    if (byOwner !== 0) return byOwner;
    return `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, 'pt-BR');
  });
}

export function findGrantedVehicle(
  links: MechanicLink[],
  vehicleId: string
): LinkedVehicleRef | null {
  return collectGrantedVehicles(links).find((item) => item.id === vehicleId) ?? null;
}

export function linkedVehicleTitle(vehicle: Pick<LinkedVehicleRef, 'brand' | 'model'>): string {
  return `${vehicle.brand} ${vehicle.model}`.trim();
}
