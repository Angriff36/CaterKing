import { useCallback, useMemo } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type {
  Container,
  Event,
  Method,
  Recipe,
  RealtimePayload,
  TaskAssignment,
} from './types';
import type { PrepList } from '@react-monorepo/shared/types';

export const useRealtimeChangeHandlers = <
  T extends {
    prepLists: PrepList[];
    events: Event[];
    recipes: Recipe[];
    methods: Method[];
    containers: Container[];
    taskAssignments: TaskAssignment[];
  },
>(
  setData: Dispatch<SetStateAction<T>>,
) => {
  const handlePrepListsChange = useCallback(
    (payload: RealtimePayload) => {
      if (import.meta.env.DEV) {
        console.debug('[useRealtimeData] prep_lists change:', payload);
      }

      setData(prev => {
        const next = { ...prev };
        const record = payload.new as Record<string, any>;
        const oldRecord = payload.old as Record<string, any>;

        switch (payload.eventType) {
          case 'INSERT':
          case 'UPDATE':
            if (record?.id) {
              // Use all fields from database (now includes all 20 fields)
              const prepList: PrepList = {
                id: record.id,
                name: record.name,
                company_id: record.company_id,
                event_id: record.event_id,
                invoice: record.invoice,
                event_lead: record.event_lead,
                status: record.status,
                priority: record.priority,
                due_date: record.due_date,
                earliest_start_date: record.earliest_start_date,
                started_at: record.started_at,
                completed_at: record.completed_at,
                estimated_hours: record.estimated_hours,
                actual_hours: record.actual_hours,
                assigned_to: record.assigned_to,
                auto_generated: record.auto_generated,
                items: record.items || [], // DEPRECATED: Legacy JSONB storage
                deleted_at: record.deleted_at,
                created_at: record.created_at,
                updated_at: record.updated_at
              };

              const index = next.prepLists.findIndex(
                p => p.id === prepList.id,
              );
              if (index >= 0) {
                next.prepLists[index] = prepList;
              } else {
                next.prepLists.push(prepList);
              }
            }
            break;
          case 'DELETE':
            if (oldRecord?.id) {
              next.prepLists = next.prepLists.filter(
                p => p.id !== oldRecord.id,
              );
            }
            break;
        }

        return next;
      });
    },
    [setData],
  );

  const handleEventsChange = useCallback(
    (payload: RealtimePayload) => {
      if (import.meta.env.DEV) {
        console.debug('[useRealtimeData] events change:', payload);
      }

      setData(prev => {
        const next = { ...prev };
        const record = payload.new as Record<string, any>;
        const oldRecord = payload.old as Record<string, any>;

        switch (payload.eventType) {
          case 'INSERT':
          case 'UPDATE':
            if (record?.id) {
              const event: Event = {
                id: record.id,
                name: record.name || record.title || 'Untitled Event',
                date: record.event_date || record.date,
                invoiceNumber: record.invoice_number,
                prepItems: record.prep_items || [],
                status: record.status || 'planning',
                totalServings: record.total_servings || 0,
              };

              const index = next.events.findIndex(e => e.id === event.id);
              if (index >= 0) {
                next.events[index] = event;
              } else {
                next.events.push(event);
              }
            }
            break;
          case 'DELETE':
            if (oldRecord?.id) {
              next.events = next.events.filter(e => e.id !== oldRecord.id);
            }
            break;
        }

        return next;
      });
    },
    [setData],
  );

  const handleRecipesChange = useCallback(
    (payload: RealtimePayload) => {
      if (import.meta.env.DEV) {
        console.debug('[useRealtimeData] recipes change:', payload);
      }

      setData(prev => {
        const next = { ...prev };
        const record = payload.new as Record<string, any>;
        const oldRecord = payload.old as Record<string, any>;

        switch (payload.eventType) {
          case 'INSERT':
          case 'UPDATE':
            if (record?.id) {
              const existing = next.recipes.find(r => r.id === record.id);
              const recipe: Recipe = {
                id: record.id,
                name: record.name,
                description: record.description,
                ingredients: existing?.ingredients || [],
                instructions: existing?.instructions || [],
                prep_time: record.prep_time,
                cook_time: record.cook_time,
                servings: record.servings,
                category: record.category,
                company_id: record.company_id,
                created_at: record.created_at,
                updated_at: record.updated_at,
              };

              const index = next.recipes.findIndex(r => r.id === recipe.id);
              if (index >= 0) {
                next.recipes[index] = recipe;
              } else {
                next.recipes.push(recipe);
              }
            }
            break;
          case 'DELETE':
            if (oldRecord?.id) {
              next.recipes = next.recipes.filter(r => r.id !== oldRecord.id);
            }
            break;
        }

        return next;
      });
    },
    [setData],
  );

  const handleMethodsChange = useCallback(
    (payload: RealtimePayload) => {
      if (import.meta.env.DEV) {
        console.debug('[useRealtimeData] methods change:', payload);
      }

      setData(prev => {
        const next = { ...prev };
        const record = payload.new as Record<string, any>;
        const oldRecord = payload.old as Record<string, any>;

        switch (payload.eventType) {
          case 'INSERT':
          case 'UPDATE':
            if (record?.id) {
              const method: Method = {
                id: record.id,
                name: record.name,
                description: record.description,
                steps: record.instructions || [],
                equipment: record.equipment || [],
                company_id: record.company_id,
                created_at: record.created_at,
                updated_at: record.updated_at,
              };

              const index = next.methods.findIndex(m => m.id === method.id);
              if (index >= 0) {
                next.methods[index] = method;
              } else {
                next.methods.push(method);
              }
            }
            break;
          case 'DELETE':
            if (oldRecord?.id) {
              next.methods = next.methods.filter(m => m.id !== oldRecord.id);
            }
            break;
        }

        return next;
      });
    },
    [setData],
  );

  const handleContainersChange = useCallback(
    (payload: RealtimePayload) => {
      if (import.meta.env.DEV) {
        console.debug('[useRealtimeData] containers change:', payload);
      }

      setData(prev => {
        const next = { ...prev };
        const record = payload.new as Record<string, any>;
        const oldRecord = payload.old as Record<string, any>;

        switch (payload.eventType) {
          case 'INSERT':
          case 'UPDATE':
            if (record?.id) {
              const container: Container = {
                id: record.id,
                name: record.name,
                type: record.type,
                capacity: record.capacity,
                unit: record.unit,
                company_id: record.company_id,
              };

              const index = next.containers.findIndex(
                c => c.id === container.id,
              );
              if (index >= 0) {
                next.containers[index] = container;
              } else {
                next.containers.push(container);
              }
            }
            break;
          case 'DELETE':
            if (oldRecord?.id) {
              next.containers = next.containers.filter(
                c => c.id !== oldRecord.id,
              );
            }
            break;
        }

        return next;
      });
    },
    [setData],
  );

  const handleTaskAssignmentsChange = useCallback(
    (payload: RealtimePayload) => {
      if (import.meta.env.DEV) {
        console.debug('[useRealtimeData] task_assignments change:', payload);
      }

      setData(prev => {
        const next = { ...prev };
        const record = payload.new as Record<string, any>;
        const oldRecord = payload.old as Record<string, any>;

        switch (payload.eventType) {
          case 'INSERT':
          case 'UPDATE':
            if (record?.id) {
              const taskAssignment: TaskAssignment = {
                id: record.id,
                taskId: record.task_id,
                assignedTo: record.user_id, // Database column name (NOT "assigned_to")
                eventId: record.event_id,
                assignedDate: record.assigned_date, // Database column name (NOT "assigned_at")
                createdAt: record.created_at,
                updatedAt: record.updated_at,
                companyId: record.company_id,
                // Note: dishId, quantity, status, completedAt don't exist in database
                // These would need to be added to database or tracked elsewhere
              };

              const index = next.taskAssignments.findIndex(
                a => a.id === taskAssignment.id
              );
              if (index >= 0) {
                next.taskAssignments[index] = taskAssignment;
              } else {
                next.taskAssignments.push(taskAssignment);
              }
            }
            break;
          case 'DELETE':
            if (oldRecord?.id) {
              next.taskAssignments = next.taskAssignments.filter(
                a => a.id !== oldRecord.id
              );
            }
            break;
        }

        return next;
      });
    },
    [setData],
  );

  return useMemo(
    () => ({
      handlePrepListsChange,
      handleEventsChange,
      handleRecipesChange,
      handleMethodsChange,
      handleContainersChange,
      handleTaskAssignmentsChange,
    }),
    [
      handleContainersChange,
      handleEventsChange,
      handleMethodsChange,
      handlePrepListsChange,
      handleRecipesChange,
      handleTaskAssignmentsChange,
    ],
  );
};
