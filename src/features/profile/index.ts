/**
 * Public API of the profile feature (ATP-50).
 * External modules must import only from `@/features/profile`.
 */

export { ProfileFieldRow } from './components/ProfileFieldRow';
export { ProfileHeader } from './components/ProfileHeader';
export {
  avatarSource,
  displayOrFallback,
  documentLabel,
  formatDocument,
  formatPhone,
  maskSensitive,
  PROFILE_FALLBACK,
} from './lib/format';
export { ProfileScreen } from './screens/ProfileScreen';
