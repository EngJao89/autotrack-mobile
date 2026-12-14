import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Switch, View } from 'react-native';

import { Button, Card, Loading, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import {
  ApiError,
  listNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreference,
} from '@/services/api';
import { useAppTheme } from '@/theme';

import { notificationEventLabel } from '../lib/eventLabels';
import { applyPreferencePatchLocally } from '../lib/preferencesPatch';
import {
  PUSH_PERMISSION_BENEFIT_COPY,
  mapPushRegistrationFailureToPermission,
  pushPermissionStatusLabel,
  shouldOfferOpenSettings,
} from '../lib/pushPermissionCopy';
import { registerForPushNotificationsAsync } from '../lib/registerForPush';
import { syncPushDeviceWithApi } from '../lib/syncPushDevice';
import { useNotificationsStore } from '../store/notificationsStore';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Per-event in-app / push toggles (ATP-69) + Expo permission prompt for the push client.
 */
export function NotificationPreferencesScreen() {
  const theme = useAppTheme();
  const { profileStatus, isMockProfile } = useAuth();
  const setExpoPushToken = useNotificationsStore((s) => s.setExpoPushToken);
  const setPushPermission = useNotificationsStore((s) => s.setPushPermission);
  const pushPermission = useNotificationsStore((s) => s.pushPermission);
  const expoPushToken = useNotificationsStore((s) => s.expoPushToken);

  const [items, setItems] = useState<NotificationPreference[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (isMockProfile) {
      setItems([]);
      setLoadState('ready');
      return;
    }
    setLoadState('loading');
    setLoadError(null);
    try {
      const response = await listNotificationPreferences();
      setItems(response.items);
      setLoadState('ready');
    } catch (error) {
      setLoadError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Não foi possível carregar as preferências.'
      );
      setLoadState('error');
    }
  }, [isMockProfile]);

  useFocusEffect(
    useCallback(() => {
      if (profileStatus !== 'ready') return;
      void reload();
      // Refresh OS permission / token without prompting (contextual opt-in stays on the button).
      void (async () => {
        const result = await registerForPushNotificationsAsync({ requestPermission: false });
        if (result.ok) {
          setExpoPushToken(result.token);
          setPushPermission('granted');
        } else if (
          result.reason === 'permission_denied' ||
          result.reason === 'permission_blocked'
        ) {
          setPushPermission('denied');
        } else if (
          result.reason === 'web' ||
          result.reason === 'not_device' ||
          result.reason === 'expo_go'
        ) {
          setPushPermission('unavailable');
        }
      })();
    }, [profileStatus, reload, setExpoPushToken, setPushPermission])
  );

  const patchItem = async (
    item: NotificationPreference,
    patch: Partial<Pick<NotificationPreference, 'inAppEnabled' | 'pushEnabled'>>
  ) => {
    const key = item.eventType;
    if (savingKey) return;
    setSavingKey(key);
    const next = {
      eventType: item.eventType,
      inAppEnabled: patch.inAppEnabled ?? item.inAppEnabled,
      pushEnabled: patch.pushEnabled ?? item.pushEnabled,
    };
    setItems((list) =>
      applyPreferencePatchLocally(list, item.eventType, {
        inAppEnabled: next.inAppEnabled,
        pushEnabled: next.pushEnabled,
      })
    );
    try {
      const response = await updateNotificationPreferences({ items: [next] });
      setItems(response.items);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Não foi possível salvar a preferência.'
      );
      await reload();
    } finally {
      setSavingKey(null);
    }
  };

  const enablePush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    setPushMessage(null);
    try {
      const result = await registerForPushNotificationsAsync({ requestPermission: true });
      if (result.ok) {
        setExpoPushToken(result.token);
        setPushPermission('granted');
        const registered = await syncPushDeviceWithApi(result.token);
        setPushMessage(
          registered
            ? 'Notificações push ativadas neste aparelho.'
            : 'Permissão concedida. O registro no servidor falhou temporariamente — vamos tentar de novo em segundo plano.'
        );
      } else {
        setPushPermission(mapPushRegistrationFailureToPermission(result.reason));
        setPushMessage(result.message ?? `Não foi possível ativar push (${result.reason}).`);
      }
    } finally {
      setPushBusy(false);
    }
  };

  const openSystemSettings = () => {
    void Linking.openSettings();
  };

  if (profileStatus === 'idle' || profileStatus === 'loading' || loadState === 'loading') {
    return (
      <Screen>
        <Loading label="Carregando preferências…" />
      </Screen>
    );
  }

  const showOpenSettings = shouldOfferOpenSettings(pushPermission);

  return (
    <Screen scroll>
      <View style={{ gap: theme.spacing[20] }}>
        <View style={{ gap: theme.spacing[4] }}>
          <Text variant="title">Preferências</Text>
          <Text variant="body" color="secondary">
            Controle o que aparece na caixa e o que pode gerar push.
          </Text>
        </View>

        <Button label="Voltar" variant="ghost" onPress={() => router.back()} />

        <Card elevated>
          <View style={{ gap: theme.spacing[12] }}>
            <Text variant="subtitle">Push neste aparelho</Text>
            <Text variant="bodySmall" color="secondary">
              {PUSH_PERMISSION_BENEFIT_COPY}
            </Text>
            <Text
              variant="bodySmall"
              color="secondary"
              accessibilityLiveRegion="polite"
              testID="push-permission-status"
            >
              {pushPermissionStatusLabel(pushPermission)}
              {expoPushToken ? ' · token obtido' : ''}
            </Text>
            {pushMessage ? (
              <Text variant="bodySmall" color="secondary" accessibilityLiveRegion="polite">
                {pushMessage}
              </Text>
            ) : null}
            {showOpenSettings ? (
              <View style={{ gap: theme.spacing[8] }}>
                <Text variant="bodySmall" color="secondary">
                  As notificações push estão desativadas no sistema. Ative-as nas configurações do
                  aparelho para receber alertas.
                </Text>
                <Button
                  label="Abrir configurações"
                  variant="secondary"
                  onPress={openSystemSettings}
                  testID="open-system-notification-settings"
                />
              </View>
            ) : null}
            <Button
              label="Ativar notificações push"
              variant="secondary"
              onPress={() => void enablePush()}
              loading={pushBusy}
              disabled={
                pushBusy || isMockProfile || showOpenSettings || pushPermission === 'granted'
              }
              testID="enable-push-notifications"
            />
          </View>
        </Card>

        {isMockProfile ? (
          <Card>
            <Text variant="body" color="secondary">
              Preferências indisponíveis no modo mock.
            </Text>
          </Card>
        ) : null}

        {loadState === 'error' ? (
          <Card elevated>
            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="body" color="secondary">
                {loadError}
              </Text>
              <Button label="Tentar novamente" onPress={() => void reload()} />
            </View>
          </Card>
        ) : null}

        <View style={{ gap: theme.spacing[12] }}>
          {items.map((item) => (
            <Card key={item.eventType} testID={`pref-${item.eventType}`}>
              <View style={{ gap: theme.spacing[12] }}>
                <View style={{ gap: theme.spacing[4] }}>
                  <Text variant="subtitle">{notificationEventLabel(item.eventType)}</Text>
                  {item.isDefault ? (
                    <Text variant="caption" color="secondary">
                      Padrão do catálogo
                    </Text>
                  ) : null}
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text variant="body">Na caixa</Text>
                  <Switch
                    value={item.inAppEnabled}
                    disabled={savingKey === item.eventType}
                    onValueChange={(value) => void patchItem(item, { inAppEnabled: value })}
                    accessibilityLabel={`Mostrar ${notificationEventLabel(item.eventType)} na caixa`}
                  />
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text variant="body">Push</Text>
                  <Switch
                    value={item.pushEnabled}
                    disabled={savingKey === item.eventType}
                    onValueChange={(value) => void patchItem(item, { pushEnabled: value })}
                    accessibilityLabel={`Enviar push para ${notificationEventLabel(item.eventType)}`}
                  />
                </View>
              </View>
            </Card>
          ))}
        </View>
      </View>
    </Screen>
  );
}
