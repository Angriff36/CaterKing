import { useCallback, useMemo } from 'react';
import { DatabaseService } from '../../services/database';
// TODO: RealtimeService needs to be migrated
// import { RealtimeService } from '../../../packages/data/src/services/RealtimeService';
import { RealTimeTaskDatabase } from '../../services/realTimeTaskDatabase';
import { authService } from '../../services/auth';
import type { AppData, Company, Container, Event, Method, PrepList, Recipe, TaskAssignment } from './types';

interface MutationParams {
  data: AppData;
  setData: React.Dispatch<React.SetStateAction<AppData>>;
  company?: Company | null;
}

export const useRealtimeMutations = ({
  data,
  setData,
  company,
}: MutationParams) => {
  const companyId = company?.id;

  const updatePrepList = useCallback(
    async (id: string, updates: Partial<PrepList>) => {
      const existing = data.prepLists.find(p => p.id === id);
      if (!existing) {
        console.warn('[useRealtimeData] Prep list not found for update:', id);
        return;
      }

      const updated = { ...existing, ...updates };

      if (!updated.name || updated.name.trim() === '') {
        console.error(
          '[useRealtimeData] Invalid prep list name, aborting update',
        );
        return;
      }

      RealtimeService.markOptimisticUpdate('prep_lists', id, updated);

      setData(prev => ({
        ...prev,
        prepLists: prev.prepLists.map(p => (p.id === id ? updated : p)),
      }));

      try {
        const saved = await DatabaseService.savePrepList(updated);
        RealtimeService.clearOptimisticUpdate('prep_lists', id);

        if (
          saved.name !== updated.name ||
          JSON.stringify(saved.items) !== JSON.stringify(updated.items)
        ) {
          setData(prev => ({
            ...prev,
            prepLists: prev.prepLists.map(p => (p.id === id ? saved : p)),
          }));
        }
      } catch (error) {
        RealtimeService.clearOptimisticUpdate('prep_lists', id);
        console.error(
          '[useRealtimeData] Failed to save prep list, reverting optimistic update:',
          error,
        );
        setData(prev => ({
          ...prev,
          prepLists: prev.prepLists.map(p => (p.id === id ? existing : p)),
        }));
        throw error;
      }
    },
    [data.prepLists, setData],
  );

  const addPrepList = useCallback(
    async (prepList: Omit<PrepList, 'id'>) => {
      if (!prepList.name || prepList.name.trim() === '') {
        throw new Error('Prep list name is required');
      }

      const existingByName = data.prepLists.find(p => {
        const nameMatch =
          p.name.toLowerCase().trim() === prepList.name.toLowerCase().trim();
        const companyMatch = company ? p.company_id === company.id : true;
        return nameMatch && companyMatch;
      });

      if (existingByName) {
        console.warn(
          '[useRealtimeData] Prep list with name already exists for this company:',
          prepList.name,
        );
        return existingByName;
      }

      const newPrepList = {
        ...prepList,
        id: crypto.randomUUID(),
        company_id: company?.id,
      };

      setData(prev => ({
        ...prev,
        prepLists: [...prev.prepLists, newPrepList],
      }));

      try {
        const saved = await DatabaseService.savePrepList(newPrepList);
        setData(prev => ({
          ...prev,
          prepLists: prev.prepLists.map(p =>
            p.id === newPrepList.id ? saved : p,
          ),
        }));

        return saved;
      } catch (error) {
        console.error(
          '[useRealtimeData] Failed to save new prep list, reverting:',
          error,
        );
        setData(prev => ({
          ...prev,
          prepLists: prev.prepLists.filter(p => p.id !== newPrepList.id),
        }));
        throw error;
      }
    },
    [company, data.prepLists, setData],
  );

  const deletePrepList = useCallback(
    async (id: string) => {
      const existing = data.prepLists.find(p => p.id === id);
      if (!existing) {
        console.warn('[useRealtimeData] Prep list not found for deletion:', id);
        return;
      }

      setData(prev => ({
        ...prev,
        prepLists: prev.prepLists.filter(p => p.id !== id),
      }));

      try {
        await DatabaseService.deletePrepList(id);
      } catch (error) {
        console.error(
          '[useRealtimeData] Failed to delete prep list, reverting:',
          error,
        );
        setData(prev => ({
          ...prev,
          prepLists: [...prev.prepLists, existing],
        }));
        throw error;
      }
    },
    [data.prepLists, setData],
  );

  const updateEvent = useCallback(
    async (id: string, updates: Partial<Event>) => {
      const existing = data.events.find(e => e.id === id);
      if (!existing) return;

      const updated = { ...existing, ...updates };

      setData(prev => ({
        ...prev,
        events: prev.events.map(e => (e.id === id ? updated : e)),
      }));

      try {
        await DatabaseService.saveEvent(updated);
      } catch (error) {
        setData(prev => ({
          ...prev,
          events: prev.events.map(e => (e.id === id ? existing : e)),
        }));
        throw error;
      }
    },
    [data.events, setData],
  );

  const addEvent = useCallback(
    async (event: Omit<Event, 'id'>) => {
      const newEvent = { ...event, id: crypto.randomUUID() };

      setData(prev => ({
        ...prev,
        events: [...prev.events, newEvent],
      }));

      try {
        const saved = await DatabaseService.saveEvent(newEvent);
        setData(prev => ({
          ...prev,
          events: prev.events.map(e => (e.id === newEvent.id ? saved : e)),
        }));
        return saved;
      } catch (error) {
        setData(prev => ({
          ...prev,
          events: prev.events.filter(e => e.id !== newEvent.id),
        }));
        throw error;
      }
    },
    [setData],
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      const existing = data.events.find(e => e.id === id);
      if (!existing) return;

      setData(prev => ({
        ...prev,
        events: prev.events.filter(e => e.id !== id),
      }));

      try {
        await DatabaseService.deleteEvent(id);
      } catch (error) {
        setData(prev => ({
          ...prev,
          events: [...prev.events, existing],
        }));
        throw error;
      }
    },
    [data.events, setData],
  );

  const updateRecipe = useCallback(
    async (id: string, updates: Partial<Recipe>) => {
      const existing = data.recipes.find(r => r.id === id);
      if (!existing) return;

      const updated = {
        ...existing,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      setData(prev => ({
        ...prev,
        recipes: prev.recipes.map(r => (r.id === id ? updated : r)),
      }));

      try {
        await DatabaseService.saveRecipe(updated);
      } catch (error) {
        setData(prev => ({
          ...prev,
          recipes: prev.recipes.map(r => (r.id === id ? existing : r)),
        }));
        throw error;
      }
    },
    [data.recipes, setData],
  );

  const addRecipe = useCallback(
    async (recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newRecipe = {
        ...recipe,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };

      setData(prev => ({
        ...prev,
        recipes: [...prev.recipes, newRecipe],
      }));

      try {
        const saved = await DatabaseService.saveRecipe(newRecipe);
        setData(prev => ({
          ...prev,
          recipes: prev.recipes.map(r => (r.id === newRecipe.id ? saved : r)),
        }));
        return saved;
      } catch (error) {
        setData(prev => ({
          ...prev,
          recipes: prev.recipes.filter(r => r.id !== newRecipe.id),
        }));
        throw error;
      }
    },
    [setData],
  );

  const deleteRecipe = useCallback(
    async (id: string) => {
      const existing = data.recipes.find(r => r.id === id);
      if (!existing) return;

      setData(prev => ({
        ...prev,
        recipes: prev.recipes.filter(r => r.id !== id),
      }));

      try {
        await DatabaseService.deleteRecipe(id);
      } catch (error) {
        setData(prev => ({
          ...prev,
          recipes: [...prev.recipes, existing],
        }));
        throw error;
      }
    },
    [data.recipes, setData],
  );

  const updateMethod = useCallback(
    async (id: string, updates: Partial<Method>) => {
      const existing = data.methods.find(m => m.id === id);
      if (!existing) return;

      const updated = {
        ...existing,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      setData(prev => ({
        ...prev,
        methods: prev.methods.map(m => (m.id === id ? updated : m)),
      }));

      try {
        await DatabaseService.saveMethod(updated);
      } catch (error) {
        setData(prev => ({
          ...prev,
          methods: prev.methods.map(m => (m.id === id ? existing : m)),
        }));
        throw error;
      }
    },
    [data.methods, setData],
  );

  const addMethod = useCallback(
    async (method: Omit<Method, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newMethod = {
        ...method,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };

      setData(prev => ({
        ...prev,
        methods: [...prev.methods, newMethod],
      }));

      try {
        const saved = await DatabaseService.saveMethod(newMethod);
        setData(prev => ({
          ...prev,
          methods: prev.methods.map(m =>
            m.id === newMethod.id ? saved : m,
          ),
        }));
        return saved;
      } catch (error) {
        setData(prev => ({
          ...prev,
          methods: prev.methods.filter(m => m.id !== newMethod.id),
        }));
        throw error;
      }
    },
    [setData],
  );

  const deleteMethod = useCallback(
    async (id: string) => {
      const existing = data.methods.find(m => m.id === id);
      if (!existing) return;

      setData(prev => ({
        ...prev,
        methods: prev.methods.filter(m => m.id !== id),
      }));

      try {
        await DatabaseService.deleteMethod(id);
      } catch (error) {
        setData(prev => ({
          ...prev,
          methods: [...prev.methods, existing],
        }));
        throw error;
      }
    },
    [data.methods, setData],
  );

  const addContainer = useCallback(
    async (container: Omit<Container, 'id'>) => {
      const newContainer = { ...container, id: crypto.randomUUID() };

      setData(prev => ({
        ...prev,
        containers: [...prev.containers, newContainer],
      }));

      try {
        const saved = await DatabaseService.saveContainer(newContainer);
        setData(prev => ({
          ...prev,
          containers: prev.containers.map(c =>
            c.id === newContainer.id ? saved : c,
          ),
        }));
        return saved;
      } catch (error) {
        setData(prev => ({
          ...prev,
          containers: prev.containers.filter(
            c => c.id !== newContainer.id,
          ),
        }));
        throw error;
      }
    },
    [setData],
  );

  const deleteContainer = useCallback(
    async (id: string) => {
      const existing = data.containers.find(c => c.id === id);
      if (!existing) return;

      setData(prev => ({
        ...prev,
        containers: prev.containers.filter(c => c.id !== id),
      }));

      try {
        await DatabaseService.deleteContainer(id);
      } catch (error) {
        setData(prev => ({
          ...prev,
          containers: [...prev.containers, existing],
        }));
        throw error;
      }
    },
    [data.containers, setData],
  );

  const createTaskAssignment = useCallback(
    async (
      assignment: Omit<TaskAssignment, 'id' | 'assignedAt'>,
      companyId: string,
      userId: string
    ): Promise<TaskAssignment | null> => {
      const newAssignment: TaskAssignment = {
        ...assignment,
        id: crypto.randomUUID(),
        assignedAt: new Date().toISOString(),
        status: assignment.status || 'pending', // Ensure default is 'pending'
      };

      // Optimistic update
      setData(prev => ({
        ...prev,
        taskAssignments: [...prev.taskAssignments, newAssignment],
      }));

      try {
        const result = await RealTimeTaskDatabase.createSimpleTaskAssignment(
          {
            taskId: assignment.taskId,
            employeeId: assignment.employeeId,
            eventId: assignment.eventId,
            dishId: assignment.dishId,
            quantity: assignment.quantity,
          },
          userId
        );

        if (!result) {
          // Revert optimistic update
          setData(prev => ({
            ...prev,
            taskAssignments: prev.taskAssignments.filter(a => a.id !== newAssignment.id),
          }));
          return null;
        }

        // Update with real ID from database
        setData(prev => ({
          ...prev,
          taskAssignments: prev.taskAssignments.map(a =>
            a.id === newAssignment.id ? { ...a, id: result.id } : a
          ),
        }));

        return { ...newAssignment, id: result.id };
      } catch (error) {
        // Revert optimistic update
        setData(prev => ({
          ...prev,
          taskAssignments: prev.taskAssignments.filter(a => a.id !== newAssignment.id),
        }));
        throw error;
      }
    },
    [setData]
  );

  const updateTaskAssignment = useCallback(
    async (
      assignmentId: string,
      updates: Partial<TaskAssignment>,
      userId: string
    ): Promise<boolean> => {
      const existing = data.taskAssignments.find(a => a.id === assignmentId);
      if (!existing) {
        console.warn('[useRealtimeData] Task assignment not found for update:', assignmentId);
        return false;
      }

      const updated = { ...existing, ...updates };

      // Optimistic update
      setData(prev => ({
        ...prev,
        taskAssignments: prev.taskAssignments.map(a =>
          a.id === assignmentId ? updated : a
        ),
      }));

      try {
        const success = await RealTimeTaskDatabase.updateSimpleTaskAssignment(
          assignmentId,
          {
            status: updates.status,
            employeeId: updates.employeeId,
          },
          userId
        );

        if (!success) {
          // Revert optimistic update
          setData(prev => ({
            ...prev,
            taskAssignments: prev.taskAssignments.map(a =>
              a.id === assignmentId ? existing : a
            ),
          }));
          return false;
        }

        return true;
      } catch (error) {
        // Revert optimistic update
        setData(prev => ({
          ...prev,
          taskAssignments: prev.taskAssignments.map(a =>
            a.id === assignmentId ? existing : a
          ),
        }));
        throw error;
      }
    },
    [data.taskAssignments, setData]
  );

  const deleteTaskAssignment = useCallback(
    async (taskId: string, eventId: string, dishId: string): Promise<boolean> => {
      const existing = data.taskAssignments.find(
        a => a.taskId === taskId && a.eventId === eventId && a.dishId === dishId
      );
      if (!existing) {
        console.warn('[useRealtimeData] Task assignment not found for deletion');
        return false;
      }

      // Optimistic update
      setData(prev => ({
        ...prev,
        taskAssignments: prev.taskAssignments.filter(
          a => !(a.taskId === taskId && a.eventId === eventId && a.dishId === dishId)
        ),
      }));

      try {
        const success = await RealTimeTaskDatabase.deleteSimpleTaskAssignment(
          taskId,
          eventId,
          dishId
        );

        if (!success) {
          // Revert optimistic update
          setData(prev => ({
            ...prev,
            taskAssignments: [...prev.taskAssignments, existing],
          }));
          return false;
        }

        return true;
      } catch (error) {
        // Revert optimistic update
        setData(prev => ({
          ...prev,
          taskAssignments: [...prev.taskAssignments, existing],
        }));
        throw error;
      }
    },
    [data.taskAssignments, setData]
  );

  return useMemo(
    () => ({
      updatePrepList,
      addPrepList,
      deletePrepList,
      updateEvent,
      addEvent,
      deleteEvent,
      updateRecipe,
      addRecipe,
      deleteRecipe,
      updateMethod,
      addMethod,
      deleteMethod,
      addContainer,
      deleteContainer,
      createTaskAssignment,
      updateTaskAssignment,
      deleteTaskAssignment,
    }),
    [
      addContainer,
      addEvent,
      addMethod,
      addPrepList,
      addRecipe,
      createTaskAssignment,
      deleteContainer,
      deleteEvent,
      deleteMethod,
      deletePrepList,
      deleteRecipe,
      deleteTaskAssignment,
      updateEvent,
      updateMethod,
      updatePrepList,
      updateRecipe,
      updateTaskAssignment,
    ],
  );
};
