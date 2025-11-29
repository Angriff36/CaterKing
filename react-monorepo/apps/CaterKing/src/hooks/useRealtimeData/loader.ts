import { useCallback, useRef } from 'react';
// TODO: PrepListService and TeamMemberService need to be migrated
// import { PrepListService } from '../../../packages/data/src/services/PrepListService';
// import { TeamMemberService } from '../../../packages/data/src/services/TeamMemberService';
import { DatabaseService } from '../../services/database';
import { RealTimeTaskDatabase } from '../../services/realTimeTaskDatabase';
import {
  CACHE_VERSION,
  clearCache,
  getCachedCompanyId,
  setCachedState,
} from './cache';
import type { AppData } from './types';

// Reduced throttle interval - always load fresh data, just prevent rapid-fire requests
const MIN_LOAD_INTERVAL = 1 * 1000; // 1 second minimum between loads

export interface LoaderParams {
  companyId?: string | null;
  setData: (data: AppData) => void;
  setIsLoading: (value: boolean) => void;
  setError: (value: string | null) => void;
  setIsConnected: (value: boolean) => void;
}

export const useRealtimeLoader = ({
  companyId,
  setData,
  setIsLoading,
  setError,
  setIsConnected,
}: LoaderParams) => {
  const loadingRef = useRef(false);
  const lastLoadRef = useRef(0);

  const loadData = useCallback(
    async (force = false) => {
      const now = Date.now();
      if (
        !force &&
        (loadingRef.current || now - lastLoadRef.current < MIN_LOAD_INTERVAL)
      ) {
        console.debug('[useRealtimeData] Load throttled, skipping');
        return;
      }

      loadingRef.current = true;
      lastLoadRef.current = now;

      try {
        setIsLoading(true);
        setError(null);

        if (!companyId) {
          console.debug(
            '[useRealtimeData] No company ID available, skipping data load',
          );
          setIsConnected(false);
          setData({
            prepLists: [],
            events: [],
            recipes: [],
            methods: [],
            containers: [],
            prepTasks: [],
            teamMembers: [],
            taskAssignments: [],
          });
          clearCache();
          return;
        }

        // Always load fresh data - no caching to skip loads
        // Cache is only used for syncing with realtime updates, not for skipping database queries

        const hasAccess =
          typeof window !== 'undefined' &&
          localStorage.getItem('prepchef:access_granted') === '1';

        if (!hasAccess) {
          console.debug('[useRealtimeData] Site access not granted');
          setIsConnected(false);
          setError('Authentication required');
          return;
        }

        const [
          prepLists,
          events,
          recipes,
          methods,
          containers,
          prepTasks,
          teamMembers,
          taskAssignments,
        ] = await Promise.all([
          PrepListService.findByCompanyId(companyId),
          DatabaseService.loadEventsWithTasks(companyId),
          DatabaseService.loadRecipes(companyId),
          DatabaseService.loadMethods(companyId),
          DatabaseService.loadContainers(companyId),
          DatabaseService.loadPrepTasks(companyId).catch(error => {
            console.warn(
              '[useRealtimeData] Failed to load prep tasks:',
              error,
            );
            return [];
          }),
          TeamMemberService.loadTeamMembers(companyId).catch(error => {
            console.warn(
              '[useRealtimeData] Failed to load team members:',
              error,
            );
            return [];
          }),
          RealTimeTaskDatabase.getAllTaskAssignmentsForCompany(companyId).catch(error => {
            console.warn(
              '[useRealtimeData] Failed to load task assignments:',
              error,
            );
            return [];
          }),
        ]);

        const loadedData: AppData = {
          prepLists,
          events,
          recipes,
          methods,
          containers,
          prepTasks,
          teamMembers,
          taskAssignments,
          _version: CACHE_VERSION,
        };

        setData(loadedData);
        setCachedState(companyId, loadedData);
        setIsConnected(true);
        setError(null);

        if (import.meta.env.DEV) {
          console.debug('[useRealtimeData] Loaded initial data:', {
            prepLists: prepLists.length,
            events: events.length,
            recipes: recipes.length,
            methods: methods.length,
            containers: containers.length,
            prepTasks: prepTasks.length,
            teamMembers: teamMembers.length,
            taskAssignments: taskAssignments.length,
            hasAccess,
          });
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to load data';
        setError(message);
        setIsConnected(false);
        console.error('[useRealtimeData] Load error:', error);
      } finally {
        setIsLoading(false);
        loadingRef.current = false;
      }
    },
    [companyId, setData, setError, setIsConnected, setIsLoading],
  );

  return { loadData };
};

export const syncCacheWithLatestData = (
  companyId: string | null | undefined,
  data: AppData,
) => {
  if (!companyId) return;
  const cachedCompany = getCachedCompanyId();
  if (cachedCompany && cachedCompany !== companyId) return;
  setCachedState(companyId, data);
};
