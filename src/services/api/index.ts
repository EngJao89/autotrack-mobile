/**
 * Shared HTTP infrastructure for autotrack-api (ATP-40).
 * Features import from here or from `@/services/api/<module>` — screens must not create Axios clients.
 */

export { ApiError, isAbortError, messageFromApiBody, type ApiFieldError } from './errors';
export {
  apiRequest,
  cancelPendingApiRequests,
  getApiClient,
  resetApiClientForTests,
  type ApiRequestOptions,
} from './client';
export { getCurrentIdToken } from './token';
export { getApiHealth } from './health';
export { deleteCurrentUser, getCurrentUser, updateCurrentUser } from './users';
export { createVehicle, deleteVehicle, getVehicle, listVehicles, updateVehicle } from './vehicles';
export {
  createVehicleMaintenance,
  deleteMaintenance,
  getMaintenance,
  listMaintenances,
  listVehicleMaintenances,
  updateMaintenance,
} from './maintenances';
export {
  createVehicleRepairEstimate,
  deleteRepairEstimate,
  getRepairEstimate,
  listRepairEstimates,
  listVehicleRepairEstimates,
  updateRepairEstimate,
} from './estimates';
export {
  acceptMechanicLink,
  addMechanicLinkVehicles,
  createMechanicInvite,
  getMechanicLink,
  listMechanicLinks,
  rejectMechanicLink,
  removeMechanicLinkVehicle,
  requestMechanicLink,
  revokeMechanicLink,
} from './mechanicLinks';
export {
  createMechanicProfile,
  getMechanicProfileByUserId,
  getMyMechanicProfile,
  updateMyMechanicProfile,
} from './mechanicProfiles';
export {
  deletePushDevice,
  listPushDevices,
  registerPushDevice,
  unregisterPushDevice,
} from './devices';
export {
  getUnreadNotificationCount,
  listNotificationPreferences,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from './notifications';
export type {
  AcceptMechanicLinkInput,
  ApiUser,
  AppNotification,
  BootstrapResponse,
  CreateMaintenanceInput,
  CreateMechanicProfileInput,
  CreateRepairEstimateInput,
  CreateVehicleInput,
  HealthResponse,
  ListMaintenancesQuery,
  ListMechanicLinksQuery,
  ListNotificationsQuery,
  ListRepairEstimatesQuery,
  Maintenance,
  MaintenanceStatus,
  MaintenanceType,
  MarkAllReadResponse,
  MechanicInvite,
  MechanicLink,
  MechanicLinkParticipant,
  MechanicLinkRole,
  MechanicLinkStatus,
  MechanicLinkVehicle,
  MechanicProfile,
  MechanicProfilePublic,
  NotificationEventType,
  NotificationListResponse,
  NotificationPreference,
  NotificationPreferencesListResponse,
  NotificationResource,
  NotificationResourceType,
  PushDevice,
  PushDeviceListResponse,
  PushDevicePlatform,
  RedeemMechanicInviteInput,
  RegisterPushDeviceInput,
  RepairEstimate,
  RepairEstimateItem,
  RepairEstimateItemCategory,
  RepairEstimateItemInput,
  RepairEstimateStatus,
  UnreadCountResponse,
  UpdateMaintenanceInput,
  UpdateMechanicProfileInput,
  UnregisterPushDeviceInput,
  UnregisterPushDeviceResponse,
  UpdateNotificationPreferenceItem,
  UpdateNotificationPreferencesInput,
  UpdateRepairEstimateInput,
  UpdateUserInput,
  UpdateVehicleInput,
  UserDocumentType,
  UserProfile,
  Vehicle,
} from './types';
