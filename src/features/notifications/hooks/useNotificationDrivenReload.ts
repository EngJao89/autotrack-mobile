import { useEffect, useRef } from 'react';

import { useNotificationsStore } from '../store/notificationsStore';

/**
 * Reloads screen data when a foreground push bumps `dataRefreshNonce` (ATP-68).
 */
export function useNotificationDrivenReload(reload: () => void, enabled: boolean) {
  const dataRefreshNonce = useNotificationsStore((s) => s.dataRefreshNonce);
  const seenRef = useRef(dataRefreshNonce);

  useEffect(() => {
    if (!enabled) {
      seenRef.current = dataRefreshNonce;
      return;
    }
    if (dataRefreshNonce === seenRef.current) return;
    seenRef.current = dataRefreshNonce;
    reload();
  }, [dataRefreshNonce, enabled, reload]);
}
