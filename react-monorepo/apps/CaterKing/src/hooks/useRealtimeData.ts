import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
// Removed getCachedState import - no longer using cached initial state
import { useRealtimeChangeHandlers } from './useRealtimeData/changeHandlers';
import { useCompanyChangeCleanup } from './useRealtimeData/companyLifecycle';
import { useRealtimeLoader, syncCacheWithLatestData } from './useRealtimeData/loader';
import { useRealtimeMutations } from './useRealtimeData/mutations';
import {
  useRealtimeSubscriptions,
  useSiteAccessWatcher,
} from './useRealtimeData/subscriptions';
import type {
  AppData,
  Company,
  UseRealtimeDataReturn,
} from './useRealtimeData/types';

const emptyState: AppData = {
  prepLists: [],
  events: [],
  recipes: [],
  methods: [],
  containers: [],
  prepTasks: [],
  teamMembers: [],
  taskAssignments: [],
};

export function useRealtimeData(
  company?: Company | null,
): UseRealtimeDataReturn {
  const companyId = company?.id ?? null;
  // Always start with empty state - no cached initial data
  // Data will be loaded fresh from database via loadData()
  const [data, setData] = useState<AppData>(emptyState);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const subscriptionRef = useRef<(() => void) | null>(null);

  // Memoize setData wrapper to prevent infinite re-renders
  const stableSetData = useCallback((newData: AppData) => {
    setData(newData);
  }, []);

  const { loadData } = useRealtimeLoader({
    companyId,
    setData: stableSetData,
    setIsLoading,
    setError,
    setIsConnected,
  });

  const changeHandlers = useRealtimeChangeHandlers(setData);
  const mutations = useRealtimeMutations({ data, setData, company });

  useRealtimeSubscriptions({
    companyId,
    handlers: changeHandlers,
    loadData,
    setIsConnected,
    setError,
    subscriptionRef,
  });

  useCompanyChangeCleanup({
    companyId,
    setData,
    setIsConnected,
    setError,
    subscriptionRef,
  });

  useSiteAccessWatcher(companyId, setIsConnected);

  useEffect(() => {
    if (!companyId) return;
    syncCacheWithLatestData(companyId, data);
  }, [companyId, data]);

  const refreshData = useCallback(() => loadData(true), [loadData]);

  return useMemo(
    () => ({
      ...data,
      isLoading,
      error,
      isConnected,
      refetch: refreshData,
      refreshData,
      ...mutations,
    }),
    [data, error, isConnected, isLoading, mutations, refreshData],
  );
}
