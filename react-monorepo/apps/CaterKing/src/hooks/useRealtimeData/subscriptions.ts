import { useEffect } from 'react';
// TODO: RealtimeService needs to be migrated
// import { RealtimeService } from '../../../packages/data/src/services/RealtimeService';
import { authService } from '../../services/auth';
import { DatabaseService } from '../../services/database';
import { settingsStorage } from '../../services/settingsStorage';
import type { RealtimePayload } from './types';

interface SubscriptionHandlers {
  onPrepListsChange: (payload: RealtimePayload) => void;
  onEventsChange: (payload: RealtimePayload) => void;
  onRecipesChange: (payload: RealtimePayload) => void;
  onMethodsChange: (payload: RealtimePayload) => void;
  onContainersChange: (payload: RealtimePayload) => void;
  onTaskAssignmentsChange: (payload: RealtimePayload) => void;
}

interface SubscriptionParams {
  companyId?: string | null;
  handlers: SubscriptionHandlers;
  loadData: (force?: boolean) => Promise<void>;
  setIsConnected: (value: boolean) => void;
  setError: (value: string | null) => void;
  subscriptionRef: React.MutableRefObject<(() => void) | null>;
}

export const useRealtimeSubscriptions = ({
  companyId,
  handlers,
  loadData,
  setIsConnected,
  setError,
  subscriptionRef,
}: SubscriptionParams) => {
  useEffect(() => {
    if (!companyId) {
      console.debug(
        '[useRealtimeData] No company ID, skipping subscription setup',
      );
      return;
    }

    if (
      subscriptionRef.current &&
      (subscriptionRef as any).companyId === companyId
    ) {
      console.debug(
        '[useRealtimeData] Subscription already exists for this company, skipping setup',
      );
      return;
    }

    let unsubscribe: (() => void) | null = null;

    const setupSubscriptions = async () => {
      const hasAccess =
        typeof window !== 'undefined' &&
        localStorage.getItem('prepchef:access_granted') === '1';
      const currentUser = await authService.getAuthState();

      if (import.meta.env.DEV) {
        console.debug(
          '[useRealtimeData] Setting up subscriptions for company:',
          companyId,
          'hasAccess:',
          hasAccess,
          'currentUser exists:',
          !!currentUser,
          'currentUser.isAuthenticated:',
          currentUser?.isAuthenticated,
          'currentUser.employee exists:',
          !!currentUser?.employee,
          'currentUser.employee.id:',
          currentUser?.employee?.id,
          'timestamp:',
          Date.now(),
        );
      }

      if (!hasAccess) {
        console.debug(
          '[useRealtimeData] No access, skipping subscription setup',
        );
        setIsConnected(false);
        return;
      }

      // Guard: Don't subscribe if user isn't authenticated yet
      if (!currentUser?.isAuthenticated || !currentUser?.employee?.id) {
        console.debug(
          '[useRealtimeData] User not authenticated or no employee ID, skipping subscription setup',
          { 
            isAuthenticated: currentUser?.isAuthenticated, 
            hasEmployeeId: !!currentUser?.employee?.id 
          }
        );
        setIsConnected(false);
        return;
      }

      try {
        console.log('[useRealtimeData] About to call subscribeToAllAppTables with userId:', currentUser.employee.id);
        unsubscribe = RealtimeService.subscribeToAllAppTables(
          {
            ...handlers,
            onTaskAssignmentsChange: handlers.onTaskAssignmentsChange,
            onUserSettingsChange: payload => {
              console.debug(
                '[useRealtimeData] User settings changed, clearing cache',
                payload,
              );
              settingsStorage.clearCache();
            },
          },
          false, // persistent
          currentUser.employee.id, // userId - now guaranteed to exist
        );

        subscriptionRef.current = () => {
          unsubscribe?.();
          subscriptionRef.current = null;
          (subscriptionRef as any).companyId = null;
        };
        (subscriptionRef as any).companyId = companyId;
        setIsConnected(true);
      } catch (error) {
        console.error(
          '[useRealtimeData] Failed to set up subscriptions:',
          error,
        );
        setIsConnected(false);
        setError(
          error instanceof Error ? error.message : 'Failed to subscribe',
        );
      }
    };

    const initialize = async () => {
      try {
        await loadData();
        await setupSubscriptions();
      } catch (error) {
        console.error('[useRealtimeData] Failed to initialize data:', error);
        setError(
          error instanceof Error ? error.message : 'Failed to initialize data',
        );
      }
    };

    initialize();

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current();
      } else {
        unsubscribe?.();
      }
    };
  }, [companyId, handlers, loadData, setError, setIsConnected, subscriptionRef]);
};

const REAUTH_THROTTLE = 60 * 1000;

export const useSiteAccessWatcher = (
  companyId: string | undefined | null,
  setIsConnected: (value: boolean) => void,
) => {
  useEffect(() => {
    let lastCheck = 0;

    const checkSiteAccess = () => {
      const now = Date.now();
      if (now - lastCheck < REAUTH_THROTTLE) return;
      lastCheck = now;

      try {
        const hasAccess =
          typeof window !== 'undefined' &&
          localStorage.getItem('prepchef:access_granted') === '1';
        if (hasAccess) {
          authService.refreshAuthCache();
          DatabaseService.refreshConnectionCache();
        }
        setIsConnected(Boolean(hasAccess));
        if (hasAccess && import.meta.env.DEV) {
          console.debug(
            '[useRealtimeData] Re-authenticated due to site access change',
          );
        }
      } catch (error) {
        console.warn('[useRealtimeData] Error checking site access:', error);
      }
    };

    checkSiteAccess();
    const interval = setInterval(checkSiteAccess, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [companyId, setIsConnected]);
};
