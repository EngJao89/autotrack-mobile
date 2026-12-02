/**
 * Local AutoTrack user profile (API model).
 * Identity source of truth is Firebase (`firebaseUid`); the API never stores passwords or tokens.
 */

export type User = {
  id: string;
  firebaseUid: string;
  email: string;
  name: string | null;
  cnh: string | null;
  document: string | null;
  documentType: string | null;
  phone: string | null;
  /** Profile photo URL (ATP-52). Optional until the API returns it; `null`/absent shows initials. */
  avatarUrl?: string | null;
  /**
   * Mechanic role flag from the API (`isMechanic`, ATP-57 / ATP-58).
   * Authority is always the API — never invent a default on client failure.
   */
  isMechanic: boolean;
  createdAt: string;
  updatedAt: string;
  vehicles: unknown[];
};

/** Public create/update payloads must NEVER include firebaseUid. */
export type UserProfileUpdate = {
  name?: string | null;
  cnh?: string | null;
  document?: string | null;
  documentType?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  isMechanic?: boolean;
};
