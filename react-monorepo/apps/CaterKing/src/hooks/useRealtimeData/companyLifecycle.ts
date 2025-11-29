import { useEffect, useRef } from 'react';
import { clearCache } from './cache';
import type { AppData } from './types';

const emptyState: AppData = {
  prepLists: [],
  events: [],
  recipes: [],
  methods: [],
  containers: [],
  prepTasks: [],
};

interface CompanyLifecycleParams {
  companyId?: string | null;
  setData: React.Dispatch<React.SetStateAction<AppData>>;
  setIsConnected: (value: boolean) => void;
  setError: (value: string | null) => void;
  subscriptionRef: React.MutableRefObject<(() => void) | null>;
}

export const useCompanyChangeCleanup = ({
  companyId,
  setData,
  setIsConnected,
  setError,
  subscriptionRef,
}: CompanyLifecycleParams) => {
  const previousCompanyId = useRef<string | null>(null);

  useEffect(() => {
    const prev = previousCompanyId.current;
    if (prev && prev !== companyId) {
      console.debug(
        '[useRealtimeData] Company changed, cleaning up old data and subscriptions',
      );

      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
      }

      clearCache();
      setData(emptyState);
      setIsConnected(false);
      setError(null);
    }

    previousCompanyId.current = companyId ?? null;
  }, [companyId, setData, setError, setIsConnected, subscriptionRef]);
};
