// Realtime subscriptions for CaterKing app
// TODO: Migrate RealtimeService from packages/data structure
// For now, providing stub implementations

import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabaseClient as supabase } from '@react-monorepo/supabase';

export interface RealtimeHandlers {
  onPrepListsChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onEventsChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onRecipesChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onMethodsChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onContainersChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onTasksChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onTaskAssignmentsChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onCompanyEmployeesChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
}

export interface AllAppTablesHandlers {
  onPrepListsChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onEventsChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onRecipesChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onMethodsChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onContainersChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onTasksChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onTaskAssignmentsChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
  onCompanyEmployeesChange?: (payload: RealtimePostgresChangesPayload<any>) => void;
}

/**
 * Subscribe to all app tables for real-time updates
 * @param handlers - Object containing handlers for each table
 * @param companyId - Company ID for filtering (required for RLS)
 * @returns Unsubscribe function
 */
export function subscribeToAllAppTables(
  handlers: AllAppTablesHandlers,
  companyId: string
): () => void {
  const subscriptions: Array<{ channel: any; unsubscribe: () => void }> = [];

  // Subscribe to prep_lists
  if (handlers.onPrepListsChange) {
    const channel = supabase
      .channel('prep_lists_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'prep_lists',
          filter: `company_id=eq.${companyId}`,
        },
        handlers.onPrepListsChange
      )
      .subscribe();
    subscriptions.push({ channel, unsubscribe: () => channel.unsubscribe() });
  }

  // Subscribe to events
  if (handlers.onEventsChange) {
    const channel = supabase
      .channel('events_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'events',
          filter: `company_id=eq.${companyId}`,
        },
        handlers.onEventsChange
      )
      .subscribe();
    subscriptions.push({ channel, unsubscribe: () => channel.unsubscribe() });
  }

  // Subscribe to company_employees
  if (handlers.onCompanyEmployeesChange) {
    const channel = supabase
      .channel('company_employees_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'company_employees',
          filter: `company_id=eq.${companyId}`,
        },
        handlers.onCompanyEmployeesChange
      )
      .subscribe();
    subscriptions.push({ channel, unsubscribe: () => channel.unsubscribe() });
  }

  // Return unsubscribe function
  return () => {
    subscriptions.forEach(({ unsubscribe }) => unsubscribe());
  };
}

// Legacy table-specific subscriptions for backward compatibility
export const subscribePrepLists = (cb: (payload: RealtimePostgresChangesPayload<any>) => void, companyId: string) => {
  const channel = supabase
    .channel('prep_lists')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'prep_lists',
        filter: `company_id=eq.${companyId}`,
      },
      cb
    )
    .subscribe();
  return () => channel.unsubscribe();
};

export const subscribeEvents = (cb: (payload: RealtimePostgresChangesPayload<any>) => void, companyId: string) => {
  const channel = supabase
    .channel('events')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'events',
        filter: `company_id=eq.${companyId}`,
      },
      cb
    )
    .subscribe();
  return () => channel.unsubscribe();
};

export const subscribeRecipes = (cb: (payload: RealtimePostgresChangesPayload<any>) => void, companyId: string) => {
  const channel = supabase
    .channel('recipes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'recipes',
        filter: `company_id=eq.${companyId}`,
      },
      cb
    )
    .subscribe();
  return () => channel.unsubscribe();
};

export const subscribeMethods = (cb: (payload: RealtimePostgresChangesPayload<any>) => void, companyId: string) => {
  const channel = supabase
    .channel('methods')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'methods',
        filter: `company_id=eq.${companyId}`,
      },
      cb
    )
    .subscribe();
  return () => channel.unsubscribe();
};

export const subscribeContainers = (cb: (payload: RealtimePostgresChangesPayload<any>) => void, companyId: string) => {
  const channel = supabase
    .channel('containers')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'containers',
        filter: `company_id=eq.${companyId}`,
      },
      cb
    )
    .subscribe();
  return () => channel.unsubscribe();
};

export const subscribeTasks = (cb: (payload: RealtimePostgresChangesPayload<any>) => void, companyId: string) => {
  const channel = supabase
    .channel('tasks')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'tasks',
        filter: `company_id=eq.${companyId}`,
      },
      cb
    )
    .subscribe();
  return () => channel.unsubscribe();
};
