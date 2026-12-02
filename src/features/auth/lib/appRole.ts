import type { User } from '../types/user';

/** App-facing roles derived from the API `isMechanic` flag (ATP-58). */
export type AppRole = 'owner' | 'mechanic';

export function appRoleFromProfile(profile: Pick<User, 'isMechanic'>): AppRole {
  return profile.isMechanic ? 'mechanic' : 'owner';
}

export function homeHrefForRole(role: AppRole): '/(tabs)' | '/(mechanic)' {
  return role === 'mechanic' ? '/(mechanic)' : '/(tabs)';
}
