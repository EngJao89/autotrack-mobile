/**
 * Wire types aligned with autotrack-api OpenAPI (`/api/docs-json`).
 * Manual until OpenAPI codegen (ATP-12); do not invent fields beyond the contract.
 */

export type UserDocumentType = 'CPF' | 'CNPJ';

/**
 * User returned by bootstrap and by mutations (`POST/PUT/PATCH /v1/users`) — `UserResponseDto`.
 * `document` and `cnh` are digits only; `phone` is E.164 (e.g. `+5511999999999`).
 */
export type ApiUser = {
  id: string;
  firebaseUid: string | null;
  email: string;
  name: string | null;
  cnh: string | null;
  document: string | null;
  documentType: UserDocumentType | string | null;
  phone: string | null;
  /**
   * Public download URL of the profile photo (ATP-52). Not in the published autotrack-api contract yet:
   * optional until the API ships the field. Absent or `null` means "no photo" (initials avatar).
   */
  avatarUrl?: string | null;
  /** Mechanic role (ATP-57). Default `false` for existing/owner accounts. */
  isMechanic: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * Profile returned by `GET /v1/users/me` and `GET /v1/users/:id` — `UserProfileResponseDto` (ATP-49).
 * Never carries `firebaseUid`, hashes or tokens; `document` and `cnh` come in full, owner only.
 */
export type UserProfile = Omit<ApiUser, 'firebaseUid'>;

export type BootstrapResponse = {
  created: boolean;
  user: ApiUser;
};

export type HealthResponse = {
  status: 'ok' | 'degraded' | string;
  info?: Record<string, unknown> | null;
  error?: Record<string, unknown> | null;
  details?: Record<string, unknown> | null;
};

export type Vehicle = {
  id: string;
  userId: string;
  brand: string;
  model: string;
  version: string | null;
  year: number;
  licensePlate: string | null;
  color: string | null;
  fuelType: string | null;
  odometerKm: number | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateVehicleInput = {
  brand: string;
  model: string;
  year: number;
  version?: string;
  licensePlate?: string;
  color?: string;
  fuelType?: string;
  odometerKm?: number;
};

export type UpdateVehicleInput = Partial<CreateVehicleInput>;

export type MaintenanceType =
  | 'Preventiva'
  | 'Corretiva'
  | 'Revisão'
  | 'Troca de óleo'
  | 'Pneus'
  | 'Freios'
  | 'Elétrica'
  | 'Outro'
  | string;

/** Kanban status (ATP-39). Labels: A fazer / Em andamento / Concluído. */
export type MaintenanceStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export type Maintenance = {
  id: string;
  vehicleId: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  description: string | null;
  serviceDate: string;
  odometerKm: number | null;
  costCents: number | null;
  workshopName: string | null;
  notes: string | null;
  /**
   * Who created/updated the row (API user id). Present since ATP-57; null on legacy rows.
   * Names are not embedded — resolve via linked partners or the current profile.
   */
  createdById?: string | null;
  updatedById?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateMaintenanceInput = {
  type: MaintenanceType;
  serviceDate: string;
  status?: MaintenanceStatus;
  description?: string;
  odometerKm?: number;
  costCents?: number;
  workshopName?: string;
  notes?: string;
};

export type UpdateMaintenanceInput = Partial<CreateMaintenanceInput>;

export type ListMaintenancesQuery = {
  vehicleId?: string;
  status?: MaintenanceStatus;
  type?: string;
  startDate?: string;
  endDate?: string;
};

/**
 * Body of `PATCH /v1/users/:id` (ATP-49): only the fields sent are changed and an explicit `null`
 * clears a field. E-mail, id, `firebaseUid` and timestamps are immutable and must not be sent.
 * Normalization (digits for document/CNH, E.164 phone) and validation happen on the server.
 */
export type UpdateUserInput = {
  name?: string | null;
  cnh?: string | null;
  document?: string | null;
  documentType?: UserDocumentType | null;
  phone?: string | null;
  /** Profile photo reference (ATP-52). Sent alone by the photo flow; `null` removes it. */
  avatarUrl?: string | null;
  /** Marks the account as mechanic (ATP-57). Does not grant vehicle access by itself. */
  isMechanic?: boolean;
};

/** Repair estimate status (ATP-38). */
export type RepairEstimateStatus = 'DRAFT' | 'FINALIZED' | 'ARCHIVED';

export type RepairEstimateItemCategory = 'PART' | 'LABOR';

export type RepairEstimateItem = {
  id: string;
  estimateId: string;
  description: string;
  category: RepairEstimateItemCategory;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type RepairEstimate = {
  id: string;
  vehicleId: string;
  title: string;
  description: string | null;
  currency: string;
  status: RepairEstimateStatus;
  totalCents: number;
  items: RepairEstimateItem[];
  /** Audit fields from ATP-57; null on legacy rows. */
  createdById?: string | null;
  updatedById?: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Mechanic ↔ owner link status (API ATP-57 / ADR 0004). */
export type MechanicLinkStatus = 'PENDING' | 'ACTIVE' | 'REVOKED';

export type MechanicLinkRole = 'OWNER' | 'MECHANIC';

export type MechanicLinkParticipant = {
  id: string;
  name: string | null;
};

export type MechanicLinkVehicle = {
  id: string;
  brand: string;
  model: string;
  year: number;
  licensePlate: string | null;
};

export type MechanicLink = {
  id: string;
  status: MechanicLinkStatus;
  /** Role of the authenticated caller on this link. */
  myRole: MechanicLinkRole;
  owner: MechanicLinkParticipant;
  mechanic: MechanicLinkParticipant;
  requestedById: string;
  /** Vehicles with an active grant. */
  vehicles: MechanicLinkVehicle[];
  respondedAt: string | null;
  endedAt: string | null;
  endedById: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MechanicInvite = {
  /** Cleartext invite code, shown only once in the create response. */
  code: string;
  expiresAt: string;
};

export type ListMechanicLinksQuery = {
  status?: MechanicLinkStatus;
};

export type RedeemMechanicInviteInput = {
  inviteCode: string;
};

export type AcceptMechanicLinkInput = {
  vehicleIds: string[];
};

export type RepairEstimateItemInput = {
  description: string;
  category: RepairEstimateItemCategory;
  quantity: number;
  unitPriceCents: number;
};

export type CreateRepairEstimateInput = {
  title: string;
  description?: string;
  items: RepairEstimateItemInput[];
};

export type UpdateRepairEstimateInput = {
  title?: string;
  description?: string | null;
  status?: RepairEstimateStatus;
  items?: RepairEstimateItemInput[];
};

export type ListRepairEstimatesQuery = {
  vehicleId?: string;
  status?: RepairEstimateStatus;
};

/**
 * Full self-view of the mechanic professional profile (ATP-56 / ADR 0006).
 * Distinct from personal `User` / `UserProfile`. Document is owner-only (self).
 */
export type MechanicProfile = {
  id: string;
  userId: string;
  displayName: string;
  document: string | null;
  documentType: UserDocumentType | string | null;
  phone: string | null;
  city: string | null;
  serviceAddress: string | null;
  specialties: string[];
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Public view for an owner with an ACTIVE mechanic link (LGPD): no document fields.
 */
export type MechanicProfilePublic = Omit<MechanicProfile, 'document' | 'documentType'>;

/** Body of `POST /v1/mechanic-profiles` — `displayName` required; other fields optional. */
export type CreateMechanicProfileInput = {
  displayName: string;
  document?: string | null;
  documentType?: UserDocumentType | null;
  phone?: string | null;
  city?: string | null;
  serviceAddress?: string | null;
  specialties?: string[] | null;
  description?: string | null;
};

/**
 * Body of `PATCH /v1/mechanic-profiles/me` — partial; `null` clears
 * (`specialties: null` → `[]`). `displayName` must not be sent as `null`.
 */
export type UpdateMechanicProfileInput = {
  displayName?: string;
  document?: string | null;
  documentType?: UserDocumentType | null;
  phone?: string | null;
  city?: string | null;
  serviceAddress?: string | null;
  specialties?: string[] | null;
  description?: string | null;
};

/** Catálogo MVP de eventos (ATP-65 / `notification.constants.ts` na API). */
export type NotificationEventType =
  | 'MECHANIC_LINK_REQUESTED'
  | 'MECHANIC_LINK_ACCEPTED'
  | 'MECHANIC_LINK_REJECTED'
  | 'MECHANIC_LINK_REVOKED'
  | 'MAINTENANCE_CREATED'
  | 'MAINTENANCE_UPDATED'
  | 'ESTIMATE_CREATED'
  | 'ESTIMATE_FINALIZED'
  | string;

export type NotificationResourceType =
  'mechanic_link' | 'maintenance' | 'estimate' | 'vehicle' | string;

export type NotificationResource = {
  type: NotificationResourceType;
  id: string;
};

/** Item público da caixa in-app (`NotificationResponseDto`). Sem actorId/idempotencyKey. */
export type AppNotification = {
  id: string;
  type: NotificationEventType;
  title: string;
  body: string;
  resource: NotificationResource | null;
  createdAt: string;
  readAt: string | null;
};

export type NotificationListResponse = {
  items: AppNotification[];
  nextCursor: string | null;
};

export type ListNotificationsQuery = {
  limit?: number;
  cursor?: string;
  unreadOnly?: boolean;
};

export type UnreadCountResponse = {
  unreadCount: number;
};

export type MarkAllReadResponse = {
  markedCount: number;
};

export type NotificationPreference = {
  eventType: NotificationEventType;
  inAppEnabled: boolean;
  pushEnabled: boolean;
  isDefault: boolean;
};

export type NotificationPreferencesListResponse = {
  items: NotificationPreference[];
};

export type UpdateNotificationPreferenceItem = {
  eventType: NotificationEventType;
  inAppEnabled: boolean;
  pushEnabled: boolean;
};

export type UpdateNotificationPreferencesInput = {
  items: UpdateNotificationPreferenceItem[];
};

/** Plataforma do dispositivo para push (ATP-63 / ATP-67). */
export type PushDevicePlatform = 'IOS' | 'ANDROID' | 'WEB';

/** Dispositivo ativo retornado por `/v1/devices` (`DeviceResponseDto`). */
export type PushDevice = {
  id: string;
  pushToken: string;
  platform: PushDevicePlatform;
  deviceId: string | null;
  active: boolean;
  lastUsedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type PushDeviceListResponse = {
  items: PushDevice[];
};

export type RegisterPushDeviceInput = {
  pushToken: string;
  platform: PushDevicePlatform;
  deviceId?: string;
};

export type UnregisterPushDeviceInput = {
  pushToken?: string;
  deviceId?: string;
};

export type UnregisterPushDeviceResponse = {
  deactivated: number;
};
