import type { MechanicLink } from '@/services/api';

export type ActorKind = 'self' | 'owner' | 'mechanic' | 'unknown';

export type ActorDirectoryEntry = {
  id: string;
  name: string;
  kind: Exclude<ActorKind, 'unknown' | 'self'>;
};

export type ActorDirectory = {
  currentUserId: string | null;
  byId: Map<string, ActorDirectoryEntry>;
};

/**
 * Build a lookup of known actors from mechanic links (owner + mechanic names on the DTO).
 * Used to label `createdById` / `updatedById` without calling `GET /users/:id`.
 */
export function buildActorDirectory(
  currentUserId: string | null | undefined,
  links: MechanicLink[]
): ActorDirectory {
  const byId = new Map<string, ActorDirectoryEntry>();

  for (const link of links) {
    if (!byId.has(link.owner.id)) {
      byId.set(link.owner.id, {
        id: link.owner.id,
        name: link.owner.name?.trim() || 'Proprietário',
        kind: 'owner',
      });
    }
    if (!byId.has(link.mechanic.id)) {
      byId.set(link.mechanic.id, {
        id: link.mechanic.id,
        name: link.mechanic.name?.trim() || 'Mecânico',
        kind: 'mechanic',
      });
    }
  }

  return {
    currentUserId: currentUserId ?? null,
    byId,
  };
}

export function resolveActorLabel(
  userId: string | null | undefined,
  directory: ActorDirectory
): string {
  if (!userId) return 'Não informado';
  if (directory.currentUserId && userId === directory.currentUserId) {
    return 'Você';
  }
  const entry = directory.byId.get(userId);
  if (!entry) return 'Outro usuário';
  return entry.name;
}

export function resolveActorKind(
  userId: string | null | undefined,
  directory: ActorDirectory
): ActorKind {
  if (!userId) return 'unknown';
  if (directory.currentUserId && userId === directory.currentUserId) return 'self';
  return directory.byId.get(userId)?.kind ?? 'unknown';
}

/** True when the latest updater is a linked mechanic (not the current user). */
export function wasUpdatedByMechanic(
  updatedById: string | null | undefined,
  directory: ActorDirectory
): boolean {
  return resolveActorKind(updatedById, directory) === 'mechanic';
}
