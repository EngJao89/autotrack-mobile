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
export type {
  AcceptMechanicLinkInput,
  ApiUser,
  BootstrapResponse,
  CreateMaintenanceInput,
  CreateMechanicProfileInput,
  CreateRepairEstimateInput,
  CreateVehicleInput,
  HealthResponse,
  ListMaintenancesQuery,
  ListMechanicLinksQuery,
  ListRepairEstimatesQuery,
  Maintenance,
  MaintenanceStatus,
  MaintenanceType,
  MechanicInvite,
  MechanicLink,
  MechanicLinkParticipant,
  MechanicLinkRole,
  MechanicLinkStatus,
  MechanicLinkVehicle,
  MechanicProfile,
  MechanicProfilePublic,
  RedeemMechanicInviteInput,
  RepairEstimate,
  RepairEstimateItem,
  RepairEstimateItemCategory,
  RepairEstimateItemInput,
  RepairEstimateStatus,
  UpdateMaintenanceInput,
  UpdateMechanicProfileInput,
  UpdateRepairEstimateInput,
  UpdateUserInput,
  UpdateVehicleInput,
  UserDocumentType,
  UserProfile,
  Vehicle,
} from './types';
