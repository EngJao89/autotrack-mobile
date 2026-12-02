import type { User as FirebaseUser } from 'firebase/auth';

import { env } from '@/config/env';
import { ApiError, apiRequest } from '@/services/api/client';
import type { ApiUser, BootstrapResponse, UserProfile } from '@/services/api/types';

import type { User } from '../types/user';

export type BootstrapResult = {
  profile: User;
  /** `true` when the API created a brand-new local profile (first entry). */
  created: boolean;
  mocked: boolean;
};

/**
 * Creates or returns the authenticated local profile.
 * Contract aligned with autotrack-api (ATP-30 / OpenAPI): Bearer Firebase ID token.
 * Prefer POST /v1/auth/bootstrap; fallback GET /v1/users/me.
 *
 * Mock adapter is explicit when EXPO_PUBLIC_API_MOCK=true — not a real API integration.
 */
export async function bootstrapUserProfile(
  firebaseUser: FirebaseUser,
  idToken: string
): Promise<BootstrapResult> {
  try {
    const response = await apiRequest<BootstrapResponse>('/v1/auth/bootstrap', {
      method: 'POST',
      idToken,
    });
    return {
      profile: mapApiUserToProfile(response.user, firebaseUser),
      created: Boolean(response.created),
      mocked: false,
    };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 405)) {
      // `GET /users/me` returns `UserProfile` (no firebaseUid since ATP-49).
      const me = await apiRequest<UserProfile>('/v1/users/me', { method: 'GET', idToken });
      return {
        profile: mapApiUserToProfile(me, firebaseUser),
        created: false,
        mocked: false,
      };
    }

    if (env.apiMock && shouldUseMock(error)) {
      return {
        profile: createMockProfile(firebaseUser),
        created: false,
        mocked: true,
      };
    }

    throw error;
  }
}

/**
 * Accepts bootstrap/mutation users (`ApiUser`, with `firebaseUid`) and `UserProfile` (without it).
 * Identity always falls back to the signed-in Firebase user, never to a value from `/users/me`.
 */
function mapApiUserToProfile(
  apiUser: UserProfile & Partial<Pick<ApiUser, 'firebaseUid'>>,
  firebaseUser: FirebaseUser
): User {
  return {
    id: apiUser.id,
    firebaseUid: apiUser.firebaseUid ?? firebaseUser.uid,
    email: apiUser.email,
    name: apiUser.name,
    cnh: apiUser.cnh,
    document: apiUser.document,
    documentType: apiUser.documentType,
    phone: apiUser.phone,
    avatarUrl: apiUser.avatarUrl,
    isMechanic: Boolean(apiUser.isMechanic),
    createdAt:
      typeof apiUser.createdAt === 'string'
        ? apiUser.createdAt
        : new Date(apiUser.createdAt).toISOString(),
    updatedAt:
      typeof apiUser.updatedAt === 'string'
        ? apiUser.updatedAt
        : new Date(apiUser.updatedAt).toISOString(),
    vehicles: [],
  };
}

function shouldUseMock(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return true;
  }
  // Network / not configured / API still being built — never silent success without mock flag.
  return error.status === 0 || error.status >= 500 || error.status === 404;
}

function createMockProfile(firebaseUser: FirebaseUser): User {
  const now = new Date().toISOString();
  return {
    id: `mock-${firebaseUser.uid}`,
    firebaseUid: firebaseUser.uid,
    email: firebaseUser.email ?? '',
    name: firebaseUser.displayName,
    cnh: null,
    document: null,
    documentType: null,
    phone: firebaseUser.phoneNumber,
    avatarUrl: null,
    isMechanic: false,
    createdAt: now,
    updatedAt: now,
    vehicles: [],
  };
}
