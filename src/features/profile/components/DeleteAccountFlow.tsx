import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Text, TextInput } from '@/components/ui';
import {
  AccountDeletionError,
  DELETE_CONFIRMATION_WORD,
  isDeleteConfirmationValid,
  useAuth,
  useGoogleSignIn,
} from '@/features/auth';
import { useAppTheme } from '@/theme';

import { DELETION_CONSEQUENCES } from '../lib/privacyContent';

type Stage = 'idle' | 'warning' | 'confirm';

/**
 * Google re-authentication lives in its own component so the AuthSession hook only mounts
 * when the account actually signs in with Google.
 */
function GoogleReauth({ onDone, disabled }: { onDone: () => void; disabled: boolean }) {
  const theme = useAppTheme();
  const { reauthenticateWithGoogleToken } = useAuth();

  const handleIdToken = useCallback(
    async (idToken: string) => {
      await reauthenticateWithGoogleToken(idToken);
      onDone();
    },
    [reauthenticateWithGoogleToken, onDone]
  );

  const google = useGoogleSignIn({ onIdToken: handleIdToken });

  return (
    <View style={{ gap: theme.spacing[8] }}>
      <Button
        label="Confirmar identidade com Google"
        variant="secondary"
        onPress={() => void google.promptGoogleSignIn()}
        loading={google.pending}
        disabled={disabled || !google.ready}
      />
      {google.error ? (
        <Text variant="caption" color="error" accessibilityLiveRegion="polite">
          {google.error}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Account deletion (ATP-53): warning -> typed confirmation (+ re-authentication when Firebase
 * requires it) -> deletion. The order of operations is owned by `useAuth().deleteAccount`.
 */
export function DeleteAccountFlow() {
  const theme = useAppTheme();
  const { signInMethod, hasRecentSignIn, reauthenticateWithPassword, deleteAccount } = useAuth();

  const [stage, setStage] = useState<Stage>('idle');
  const [confirmation, setConfirmation] = useState('');
  const [password, setPassword] = useState('');
  const [needsReauth, setNeedsReauth] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The API data is already gone: the account must be finished, not abandoned. */
  const [partial, setPartial] = useState(false);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const openConfirm = async () => {
    setError(null);
    setStage('confirm');
    setNeedsReauth(null);
    const recent = await hasRecentSignIn();
    if (mounted.current) setNeedsReauth(!recent);
  };

  const cancel = () => {
    if (submitting) return;
    setStage('idle');
    setConfirmation('');
    setPassword('');
    setError(null);
    setNeedsReauth(null);
  };

  const onGoogleReauthDone = useCallback(() => {
    if (!mounted.current) return;
    setNeedsReauth(false);
    setError(null);
  }, []);

  const reauthResolved =
    needsReauth === false || (needsReauth === true && signInMethod === 'password');
  const canSubmit =
    !submitting &&
    reauthResolved &&
    (partial || isDeleteConfirmationValid(confirmation)) &&
    (needsReauth !== true || password.length > 0);

  const onDelete = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);

    try {
      if (needsReauth === true && signInMethod === 'password') {
        await reauthenticateWithPassword(password);
        if (mounted.current) setNeedsReauth(false);
      }
      await deleteAccount();
      // Success: the session was cleared and the auth gate sends the user to the login screen.
    } catch (err) {
      if (!mounted.current) return;
      if (err instanceof AccountDeletionError) {
        setPartial(err.apiDeleted);
        if (err.code === 'REAUTH_REQUIRED') setNeedsReauth(true);
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Não foi possível excluir a conta.');
      }
    } finally {
      if (mounted.current) setSubmitting(false);
    }
  };

  if (stage === 'idle') {
    return (
      <Button
        label="Excluir conta"
        variant="destructive"
        onPress={() => setStage('warning')}
        testID="delete-account-start"
      />
    );
  }

  if (stage === 'warning') {
    return (
      <View style={{ gap: theme.spacing[12] }} testID="delete-account-warning">
        <Text variant="subtitle" color="error">
          Excluir conta
        </Text>
        <Text variant="body" color="secondary">
          Esta ação é permanente. Antes de continuar, saiba o que acontece:
        </Text>
        <View style={{ gap: theme.spacing[8] }}>
          {DELETION_CONSEQUENCES.map((item) => (
            <Text key={item} variant="bodySmall">
              {'\u2022'} {item}
            </Text>
          ))}
        </View>
        <Button label="Continuar" variant="destructive" onPress={() => void openConfirm()} />
        <Button label="Cancelar" variant="secondary" onPress={cancel} />
      </View>
    );
  }

  return (
    <View style={{ gap: theme.spacing[12] }} testID="delete-account-confirm">
      <Text variant="subtitle" color="error">
        Confirmar exclusão
      </Text>

      {partial ? null : (
        <TextInput
          label={`Digite ${DELETE_CONFIRMATION_WORD} para confirmar`}
          value={confirmation}
          onChangeText={setConfirmation}
          autoCapitalize="characters"
          autoCorrect={false}
          disabled={submitting}
          testID="delete-account-confirmation"
        />
      )}

      {needsReauth === null ? (
        <Text variant="caption" color="secondary">
          Verificando sua sessão…
        </Text>
      ) : null}

      {needsReauth === true && signInMethod === 'password' ? (
        <TextInput
          label="Senha atual"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          helperText="Por segurança, confirme sua identidade."
          disabled={submitting}
          testID="delete-account-password"
        />
      ) : null}

      {needsReauth === true && signInMethod === 'google' ? (
        <GoogleReauth onDone={onGoogleReauthDone} disabled={submitting} />
      ) : null}

      {needsReauth === true && signInMethod === 'unknown' ? (
        <Text variant="bodySmall" color="warning">
          Não foi possível confirmar sua identidade neste método de login. Saia, entre novamente e
          tente excluir a conta de novo.
        </Text>
      ) : null}

      {error ? (
        <Card>
          <Text variant="bodySmall" color="error" accessibilityLiveRegion="polite">
            {error}
          </Text>
        </Card>
      ) : null}

      <Button
        label={partial ? 'Concluir exclusão' : 'Excluir minha conta definitivamente'}
        variant="destructive"
        onPress={() => void onDelete()}
        loading={submitting}
        disabled={!canSubmit}
        testID="delete-account-submit"
      />
      {partial ? null : <Button label="Cancelar" variant="secondary" onPress={cancel} />}
    </View>
  );
}
