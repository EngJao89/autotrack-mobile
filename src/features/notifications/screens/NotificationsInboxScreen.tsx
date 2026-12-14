import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { appRoleFromProfile, useAuth } from '@/features/auth';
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
import { NotificationListState } from '../components/NotificationListState';
import {
  decrementUnreadCount,
  markAllNotificationsLocally,
  replaceNotificationItem,
} from '../lib/inboxList';
import { openNotificationNavigation } from '../lib/openNotificationNavigation';
import { parseNotificationData } from '../lib/parseNotificationData';
import { useNotificationsStore } from '../store/notificationsStore';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

const PAGE_SIZE = 20;

/**
 * In-app notification inbox (ATP-69).
 * Push delivery is independent — this list is the durable history.
 */
export function NotificationsInboxScreen() {
  const theme = useAppTheme();
  const { profile, profileStatus, isMockProfile } = useAuth();
  const setUnreadCount = useNotificationsStore((s) => s.setUnreadCount);
  const setPendingSheetOpen = useNotificationsStore((s) => s.setPendingSheetOpen);

  const [items, setItems] = useState<AppNotification[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const requestIdRef = useRef(0);

  const reload = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (isMockProfile) {
        setItems([]);
        setNextCursor(null);
        setLoadState('ready');
        setUnreadCount(0);
        setRefreshing(false);
        return;
      }

      const requestId = ++requestIdRef.current;
      if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoadState('loading');
      }
      setLoadError(null);

      try {
        const [page, unread] = await Promise.all([
          listNotifications({ limit: PAGE_SIZE }),
          getUnreadNotificationCount().catch(() => null),
        ]);
        if (requestId !== requestIdRef.current) return;

        setItems(page.items);
        setNextCursor(page.nextCursor);
        if (unread) {
          setUnreadCount(unread.unreadCount);
        }
        setLoadState('ready');
      } catch (error) {
        if (requestId !== requestIdRef.current) return;
        setLoadError(
          error instanceof ApiError
            ? error.message
            : error instanceof Error
              ? error.message
              : 'Não foi possível carregar as notificações.'
        );
        setLoadState('error');
      } finally {
        if (requestId === requestIdRef.current) {
          setRefreshing(false);
        }
      }
    },
    [isMockProfile, setUnreadCount]
  );

  useFocusEffect(
    useCallback(() => {
      if (profileStatus !== 'ready') return;
      void reload('initial');
      return () => {
        requestIdRef.current += 1;
      };
    }, [profileStatus, reload])
  );

  const onOpen = async (item: AppNotification) => {
    if (!profile) return;

    if (item.readAt == null) {
      try {
        const updated = await markNotificationRead(item.id);
        setItems((list) => replaceNotificationItem(list, updated));
        setUnreadCount(decrementUnreadCount(useNotificationsStore.getState().unreadCount));
      } catch {
        // Navigation still proceeds — read state can sync on next refresh.
      }
    }

    const role = appRoleFromProfile(profile);
    const parsed = parseNotificationData({
      resourceType: item.resource?.type,
      resourceId: item.resource?.id,
      eventType: item.type,
      notificationId: item.id,
    });

    await openNotificationNavigation({
      parsed,
      responseKey: `inbox:${item.id}`,
      role,
      profileUserId: profile.id,
      lastHandledResponseKey: null,
      navigate: (href) => router.push(href),
      onSheet: (sheet) => setPendingSheetOpen(sheet),
      markHandled: () => undefined,
      dedupe: false,
    });
  };

  const onMarkAll = async () => {
    if (markingAll || items.length === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      const readAt = new Date().toISOString();
      setItems((list) => markAllNotificationsLocally(list, readAt));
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
    if (!nextCursor || loadingMore || isMockProfile) return;
    setLoadingMore(true);
    const requestId = requestIdRef.current;
    try {
      const page = await listNotifications({ limit: PAGE_SIZE, cursor: nextCursor });
      if (requestId !== requestIdRef.current) return;
      setItems((list) => [...list, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setLoadError(
        error instanceof Error ? error.message : 'Não foi possível carregar mais itens.'
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingMore(false);
      }
    }
  };

  const listHeader = (
    <View style={{ gap: theme.spacing[20], marginBottom: theme.spacing[12] }}>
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

      {isMockProfile ? <NotificationListState kind="mock" /> : null}

      {loadState === 'error' ? (
        <NotificationListState
          kind="error"
          message={loadError ?? 'Falha ao carregar.'}
          onRetry={() => void reload('initial')}
        />
      ) : null}
    </View>
  );

  if (profileStatus === 'idle' || profileStatus === 'loading' || loadState === 'loading') {
    return (
      <Screen>
        {listHeader}
        <NotificationListState kind="loading" />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <FlatList
        data={isMockProfile ? [] : items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NotificationListItem item={item} onPress={(row) => void onOpen(row)} />
        )}
        ListHeaderComponent={<View style={{ paddingTop: theme.spacing[16] }}>{listHeader}</View>}
        ListEmptyComponent={
          loadState === 'ready' && !isMockProfile ? <NotificationListState kind="empty" /> : null
        }
        ListFooterComponent={
          nextCursor && !isMockProfile ? (
            <View style={{ paddingVertical: theme.spacing[12] }}>
              <Button
                label="Carregar mais"
                variant="secondary"
                onPress={() => void onLoadMore()}
                loading={loadingMore}
                disabled={loadingMore}
              />
            </View>
          ) : null
        }
        contentContainerStyle={{
          paddingHorizontal: theme.layout.screenPadding,
          paddingBottom: theme.spacing[24],
          flexGrow: 1,
        }}
        ItemSeparatorComponent={() => <View style={{ height: theme.spacing[12] }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void reload('refresh')}
            tintColor={theme.colors.text.primary}
          />
        }
        onEndReached={() => void onLoadMore()}
        onEndReachedThreshold={0.4}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        windowSize={7}
        accessibilityLabel="Lista de notificações"
        testID="notifications-inbox-list"
      />
    </Screen>
  );
}
