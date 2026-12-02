import type { ProfileStatus } from '../store/sessionStore';
import type { AppRole } from './appRole';

export type AuthRouteGroup = '(auth)' | '(tabs)' | '(mechanic)' | null;

export type AuthDestination =
  | { type: 'wait' }
  | { type: 'login' }
  | { type: 'profile-error' }
  | { type: 'choose-role' }
  | { type: 'owner-home' }
  | { type: 'mechanic-home' };

export type ResolveAuthDestinationInput = {
  authStatus: 'loading' | 'authenticated' | 'unauthenticated' | 'unconfigured';
  profileStatus: ProfileStatus;
  pendingRoleSelection: boolean;
  role: AppRole | null;
  routeGroup: AuthRouteGroup;
  /** Current auth screen name when `routeGroup === '(auth)'` (e.g. `choose-role`). */
  authScreen: string | null;
};

/**
 * Pure routing decision for AuthGate (ATP-58).
 * Never assumes a role when the profile failed to load.
 */
export function resolveAuthDestination(input: ResolveAuthDestinationInput): AuthDestination {
  const { authStatus, profileStatus, pendingRoleSelection, role, routeGroup, authScreen } = input;

  if (authStatus === 'loading') {
    return { type: 'wait' };
  }

  if (authStatus === 'unauthenticated' || authStatus === 'unconfigured') {
    if (routeGroup === '(auth)' && authScreen !== 'choose-role') {
      return { type: 'wait' };
    }
    return { type: 'login' };
  }

  // authenticated
  if (profileStatus === 'loading' || profileStatus === 'idle') {
    return { type: 'wait' };
  }

  if (profileStatus === 'error') {
    return { type: 'profile-error' };
  }

  // profile ready
  if (pendingRoleSelection) {
    if (routeGroup === '(auth)' && authScreen === 'choose-role') {
      return { type: 'wait' };
    }
    return { type: 'choose-role' };
  }

  const home: AuthDestination =
    role === 'mechanic' ? { type: 'mechanic-home' } : { type: 'owner-home' };

  if (routeGroup === '(auth)') {
    return home;
  }

  if (role === 'mechanic' && routeGroup === '(tabs)') {
    return { type: 'mechanic-home' };
  }

  if (role === 'owner' && routeGroup === '(mechanic)') {
    return { type: 'owner-home' };
  }

  return { type: 'wait' };
}
