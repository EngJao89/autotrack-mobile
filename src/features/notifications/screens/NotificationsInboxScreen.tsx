import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Loading, Screen, Text } from '@/components/ui';
import { useAuth } from '@/features/auth';
import {
  ApiError,
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from '@/services/api';
import { useAppTheme } from '@/theme';

import { NotificationListItem } from '../components/NotificationListItem';
import { hrefForNotification } from '../lib/navigateFromNotification';
import { useNotificationsStore } from '../store/notificationsStore';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * In-app notification inbox (ATP-65).
 * Push delivery is independent — this list is the durable history.
 */
export function NotificationsInboxScreen() {
  const theme = useAppTheme();
  const { profileStatus, isMockProfile } = useAuth();
  const setUnreadCount = useNotificationsStore((s) => s.setUnreadCount);

  const [items, setItems] = useState<AppNotification[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const reload = useCallback(async () => {
    if (isMockProfile) {
      setItems([]);
      setNextCursor(null);
      setLoadState('ready');
      setUnreadCount(0);
      return;
    }

    setLoadState('loading');
    setLoadError(null);
    try {
      const [page, unread] = await Promise.all([
        listNotifications({ limit: 20 }),
        getUnreadNotificationCount().catch(() => null),
      ]);
      setItems(page.items);
      setNextCursor(page.nextCursor);
      if (unread) {
        setUnreadCount(unread.unreadCount);
      }
      setLoadState('ready');
    } catch (error) {
      setLoadError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Não foi possível carregar as notificações.'
      );
      setLoadState('error');
    }
  }, [isMockProfile, setUnreadCount]);

  useFocusEffect(
    useCallback(() => {
      if (profileStatus !== 'ready') return;
      void reload();
    }, [profileStatus, reload])
  );

  const onOpen = async (item: AppNotification) => {
    if (item.readAt == null) {
      try {
        const updated = await markNotificationRead(item.id);
        setItems((list) => list.map((row) => (row.id === item.id ? updated : row)));
        setUnreadCount(Math.max(0, useNotificationsStore.getState().unreadCount - 1));
      } catch {
        // Navigation still proceeds — read state can sync on next refresh.
      }
    }
    router.push(hrefForNotification(item));
  };

  const onMarkAll = async () => {
    if (markingAll || items.length === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      setItems((list) =>
        list.map((row) => (row.readAt ? row : { ...row, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Não foi possível marcar tudo como lido.'
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const onLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await listNotifications({ limit: 20, cursor: nextCursor });
      setItems((list) => [...list, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Não foi possível carregar mais itens.'
      );
    } finally {
      setLoadingMore(false);
    }
  };

  if (profileStatus === 'idle' || profileStatus === 'loading' || loadState === 'loading') {
    return (
      <Screen>
        <Loading label="Carregando notificações…" />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={{ gap: theme.spacing[20] }}>
        <View style={{ gap: theme.spacing[4] }}>
          <Text variant="title">Notificações</Text>
          <Text variant="body" color="secondary">
            Histórico in-app dos eventos da oficina. Push usa o mesmo catálogo.
          </Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] }}>
          <Button
            label="Preferências"
            variant="secondary"
            onPress={() => router.push('/profile/notifications/preferences')}
            testID="open-notification-preferences"
          />
          <Button
            label="Marcar todas como lidas"
            variant="secondary"
            onPress={() => void onMarkAll()}
            loading={markingAll}
            disabled={markingAll || items.every((row) => row.readAt != null)}
            testID="mark-all-notifications-read"
          />
          <Button label="Voltar" variant="ghost" onPress={() => router.back()} />
        </View>

        {isMockProfile ? (
          <Card>
            <Text variant="body" color="secondary">
              Modo mock ativo — a caixa de notificações precisa da API real.
            </Text>
          </Card>
        ) : null}

        {loadState === 'error' ? (
          <Card elevated>
            <View style={{ gap: theme.spacing[12] }}>
              <Text variant="body" color="secondary" accessibilityLiveRegion="polite">
                {loadError ?? 'Falha ao carregar.'}
              </Text>
              <Button label="Tentar novamente" onPress={() => void reload()} />
            </View>
          </Card>
        ) : null}

        {loadState === 'ready' && items.length === 0 && !isMockProfile ? (
          <Card>
            <Text variant="body" color="secondary">
              Nenhuma notificação por enquanto.
            </Text>
          </Card>
        ) : null}

        <View style={{ gap: theme.spacing[12] }}>
          {items.map((item) => (
            <NotificationListItem key={item.id} item={item} onPress={(row) => void onOpen(row)} />
          ))}
        </View>

        {nextCursor ? (
          <Button
            label="Carregar mais"
            variant="secondary"
            onPress={() => void onLoadMore()}
            loading={loadingMore}
            disabled={loadingMore}
          />
        ) : null}
      </View>
    </Screen>
  );
}
