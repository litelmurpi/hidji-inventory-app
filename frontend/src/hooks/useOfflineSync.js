import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getPendingMutations } from '../offline/queueDb';
import { syncOfflineQueue } from '../api/services';

export function useOfflineSync() {
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const refreshPendingCount = useCallback(async () => {
    try {
      const items = await getPendingMutations();
      setPendingCount(items.length);
      return items.length;
    } catch {
      setPendingCount(0);
      return 0;
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { syncedCount: 0, remainingCount: await refreshPendingCount() };
    }

    setIsSyncing(true);
    try {
      const result = await syncOfflineQueue();
      setPendingCount(result.remainingCount);
      if (result.syncedCount > 0) {
        setLastSyncedAt(new Date().toISOString());
        queryClient.invalidateQueries({ queryKey: ['materials'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
        queryClient.invalidateQueries({ queryKey: ['restock-recommendations'] });
      }
      return result;
    } finally {
      setIsSyncing(false);
    }
  }, [queryClient, refreshPendingCount]);

  useEffect(() => {
    let active = true;

    getPendingMutations()
      .then((items) => {
        if (active) setPendingCount(items.length);
      })
      .catch(() => {
        if (active) setPendingCount(0);
      });

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };

    const handleOffline = () => {
      setIsOnline(false);
      refreshPendingCount();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshPendingCount, syncNow]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    lastSyncedAt,
    refreshPendingCount,
    syncNow,
  };
}
