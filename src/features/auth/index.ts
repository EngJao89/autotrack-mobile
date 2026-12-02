/**
 * Public API of the auth feature.
 * External modules must import only from `@/features/auth`.
 * Inside this feature, prefer relative imports to avoid cycles via this barrel.
 */

export { AuthGate } from './AuthGate';
export { AuthProvider, useAuth, type AuthStatus } from './AuthProvider';
export { useGoogleSignIn } from './hooks/useGoogleSignIn';
export {
  AccountDeletionError,
  DELETE_CONFIRMATION_WORD,
  isDeleteConfirmationValid,
  type AccountDeletionErrorCode,
  type SignInMethod,
} from './lib/accountDeletion';
export { mapFirebaseError } from './mapFirebaseError';
export {
  emailPasswordSchema,
  forgotPasswordSchema,
  registerSchema,
  type EmailPasswordForm,
  type ForgotPasswordForm,
  type RegisterForm,
} from './schemas';
export type { AppRole } from './lib/appRole';
export { appRoleFromProfile, homeHrefForRole } from './lib/appRole';
export { resolveAuthDestination } from './lib/resolveAuthDestination';
export { ChooseRoleScreen } from './screens/ChooseRoleScreen';
export { ForgotPasswordScreen } from './screens/ForgotPasswordScreen';
export { LoginScreen } from './screens/LoginScreen';
export { RegisterScreen } from './screens/RegisterScreen';
export { SessionHomeScreen } from './screens/SessionHomeScreen';
export type { AuthCredentials } from './services/session';
export { requestPasswordReset } from './services/session';
export { useSessionStore, type ProfileStatus } from './store/sessionStore';
export type { User, UserProfileUpdate } from './types/user';
