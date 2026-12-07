/**
 * Public API of the profile feature (ATP-50 / ATP-59).
 * External modules must import only from `@/features/profile`.
 */

export { ProfileFieldRow } from './components/ProfileFieldRow';
export { ProfileHeader } from './components/ProfileHeader';
export { PersonalDataSection } from './components/PersonalDataSection';
export { MechanicProfessionalSection } from './components/MechanicProfessionalSection';
export { IncompleteMechanicProfileCard } from './components/IncompleteMechanicProfileCard';
export {
  avatarSource,
  displayOrFallback,
  documentLabel,
  formatDocument,
  formatPhone,
  maskSensitive,
  PROFILE_FALLBACK,
} from './lib/format';
export { DeleteAccountFlow } from './components/DeleteAccountFlow';
export {
  DELETION_CONSEQUENCES,
  DELETION_POLICY_TEXT,
  PRIVACY_ITEMS,
  PRIVACY_TEXT_REVIEWED,
  type PrivacyItem,
} from './lib/privacyContent';
export { EditProfileScreen } from './screens/EditProfileScreen';
export { ManageAccountScreen } from './screens/ManageAccountScreen';
export { PrivacyScreen } from './screens/PrivacyScreen';
export { ProfileScreen } from './screens/ProfileScreen';
export { useMechanicProfile } from './hooks/useMechanicProfile';
export { useMechanicProfileStore } from './store/mechanicProfileStore';
