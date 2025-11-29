import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { subscribeToAllAppTables } from '../features/realtime';
import { Event, TeamMember } from '@react-monorepo/shared/types';

interface TaskStatusUpdate {
  taskId: string;
  eventId: string;
  prepItemId: string;
  ingredientIndex: number;
  status: 'pending' | 'in-progress' | 'completed' | 'paused' | 'overdue';
  assignedTo?: string;
  startTime?: Date;
  completedTime?: Date;
  actualTime?: number; // in minutes
  lastUpdated: Date;
  updatedBy?: string;
}

interface ProgressUpdate {
  type: 'task_status' | 'assignment' | 'completion' | 'team_change';
  taskId?: string;
  eventId?: string;
  teamMemberId?: string;
  timestamp: Date;
  data: any;
}

interface RealTimeProgressContextType {
  taskStatuses: Record<string, TaskStatusUpdate>;
  progressUpdates: ProgressUpdate[];
  isConnected: boolean;
  lastUpdate: Date | null;

  // Task status management
  updateTaskStatus: (
    taskId: string,
    status: TaskStatusUpdate['status']
  ) => void;
  assignTask: (taskId: string, teamMemberId: string) => void;
  startTask: (taskId: string, teamMemberId: string) => void;
  completeTask: (taskId: string, actualTime?: number) => void;
  pauseTask: (taskId: string) => void;
  resumeTask: (taskId: string) => void;

  // Progress tracking
  getTaskProgress: (eventId: string) => {
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
  };
  getTeamMemberProgress: (teamMemberId: string) => {
    assignedTasks: number;
    completedTasks: number;
    activeTasks: number;
    efficiency: number;
  };

  // Real-time subscriptions
  subscribeToTaskUpdates: (
    callback: (update: ProgressUpdate) => void
  ) => () => void;
}

const RealTimeProgressContext =
  createContext<RealTimeProgressContextType | null>(null);

export const useRealTimeProgress = () => {
  const context = useContext(RealTimeProgressContext);
  if (!context) {
    throw new Error(
      'useRealTimeProgress must be used within RealTimeProgressProvider'
    );
  }
  return context;
};

interface RealTimeProgressProviderProps {
  children: React.ReactNode;
  events: Event[];
  teamMembers: TeamMember[];
  companyId?: string;
  currentUserId?: string;
}

export const RealTimeProgressProvider: React.FC<
  RealTimeProgressProviderProps
> = ({
  children,
  events,
  // teamMembers, // TODO: Use for team status tracking
  // companyId, // TODO: Use for company-specific subscriptions
  // currentUserId // TODO: Use for user-specific real-time updates
}) => {
  const [taskStatuses, setTaskStatuses] = useState<
    Record<string, TaskStatusUpdate>
  >({});
  const [progressUpdates, setProgressUpdates] = useState<ProgressUpdate[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [subscribers, setSubscribers] = useState<
    ((update: ProgressUpdate) => void)[]
  >([]);

  // Initialize task statuses from events data
  useEffect(() => {
    const initialStatuses: Record<string, TaskStatusUpdate> = {};

    (events || [])
      .filter(event => event && event.id)
      .forEach(event => {
        (event.prepItems || []).forEach(item => {
          (item.ingredients || []).forEach((ingredient, ingredientIndex) => {
            const taskId = `${event.id}-${item.prepListId || item.id}-${ingredientIndex}`;

            initialStatuses[taskId] = {
              taskId,
              eventId: event.id,
              prepItemId: item.prepListId || item.id,
              ingredientIndex,
              status: ingredient.isCompleted
                ? 'completed'
                : ingredient.assignedTo
                  ? 'in-progress'
                  : 'pending',
              assignedTo: ingredient.assignedTo,
              lastUpdated: new Date(),
              actualTime: ingredient.estimatedTime, // Mock actual time
            };
          });
        });
      });

    setTaskStatuses(initialStatuses);
  }, [events]);

  // Notify subscribers of updates
  const notifySubscribers = useCallback(
    (update: ProgressUpdate) => {
      subscribers.forEach(callback => callback(update));
    },
    [subscribers]
  );

  // Real-time subscription management
  useEffect(() => {
    // Guard: Don't subscribe until we have company and user context
    // This prevents "anonymous" subscription attempts
    // TODO: Add companyId parameter when implementing company-specific subscriptions
    // if (!companyId) return;

    const unsubscribe = subscribeToAllAppTables(
      {
        onEventsChange: (payload: RealtimePostgresChangesPayload<any>) => {
          console.log('Real-time event change:', payload);
          setIsConnected(true);
          setLastUpdate(new Date());

          const update: ProgressUpdate = {
            type: 'completion',
            eventId: (payload.new as any)?.id || (payload.old as any)?.id,
            timestamp: new Date(),
            data: payload,
          };

          setProgressUpdates(prev => [update, ...prev.slice(0, 99)]); // Keep last 100 updates
          notifySubscribers(update);
        },

        onCompanyEmployeesChange: (
          payload: RealtimePostgresChangesPayload<any>
        ) => {
          console.log('Real-time team member change:', payload);
          setIsConnected(true);
          setLastUpdate(new Date());

          const update: ProgressUpdate = {
            type: 'team_change',
            teamMemberId: (payload.new as any)?.id || (payload.old as any)?.id,
            timestamp: new Date(),
            data: payload,
          };

          setProgressUpdates(prev => [update, ...prev.slice(0, 99)]);
          notifySubscribers(update);
        },
      },
      'company-id-todo'
    ); // TODO: Replace with actual companyId

    return unsubscribe;
  }, [notifySubscribers]); // TODO: Add companyId dependency when implementing

  // Task status management functions
  const updateTaskStatus = useCallback(
    (taskId: string, status: TaskStatusUpdate['status']) => {
      setTaskStatuses(prev => {
        const currentTask = prev[taskId];
        if (!currentTask) return prev;

        const updatedTask: TaskStatusUpdate = {
          ...currentTask,
          status,
          lastUpdated: new Date(),
          ...(status === 'in-progress' &&
            !currentTask.startTime && { startTime: new Date() }),
          ...(status === 'completed' && { completedTime: new Date() }),
        };

        const update: ProgressUpdate = {
          type: 'task_status',
          taskId,
          eventId: currentTask.eventId,
          timestamp: new Date(),
          data: { oldStatus: currentTask.status, newStatus: status },
        };

        setProgressUpdates(prev => [update, ...prev.slice(0, 99)]);
        notifySubscribers(update);

        return { ...prev, [taskId]: updatedTask };
      });
    },
    [notifySubscribers]
  );

  const assignTask = useCallback(
    (taskId: string, teamMemberId: string) => {
      setTaskStatuses(prev => {
        const currentTask = prev[taskId];
        if (!currentTask) return prev;

        const updatedTask: TaskStatusUpdate = {
          ...currentTask,
          assignedTo: teamMemberId,
          status: 'pending',
          lastUpdated: new Date(),
        };

        const update: ProgressUpdate = {
          type: 'assignment',
          taskId,
          eventId: currentTask.eventId,
          teamMemberId,
          timestamp: new Date(),
          data: { assignedTo: teamMemberId },
        };

        setProgressUpdates(prev => [update, ...prev.slice(0, 99)]);
        notifySubscribers(update);

        return { ...prev, [taskId]: updatedTask };
      });
    },
    [notifySubscribers]
  );

  const startTask = useCallback(
    (taskId: string, teamMemberId: string) => {
      setTaskStatuses(prev => {
        const currentTask = prev[taskId];
        if (!currentTask) return prev;

        const updatedTask: TaskStatusUpdate = {
          ...currentTask,
          status: 'in-progress',
          assignedTo: teamMemberId,
          startTime: new Date(),
          lastUpdated: new Date(),
        };

        const update: ProgressUpdate = {
          type: 'task_status',
          taskId,
          eventId: currentTask.eventId,
          teamMemberId,
          timestamp: new Date(),
          data: { status: 'started' },
        };

        setProgressUpdates(prev => [update, ...prev.slice(0, 99)]);
        notifySubscribers(update);

        return { ...prev, [taskId]: updatedTask };
      });
    },
    [notifySubscribers]
  );

  const completeTask = useCallback(
    (taskId: string, actualTime?: number) => {
      setTaskStatuses(prev => {
        const currentTask = prev[taskId];
        if (!currentTask) return prev;

        const completedTime = new Date();
        const calculatedActualTime =
          actualTime ||
          (currentTask.startTime
            ? Math.round(
                (completedTime.getTime() - currentTask.startTime.getTime()) /
                  (1000 * 60)
              )
            : currentTask.actualTime);

        const updatedTask: TaskStatusUpdate = {
          ...currentTask,
          status: 'completed',
          completedTime,
          actualTime: calculatedActualTime,
          lastUpdated: new Date(),
        };

        const update: ProgressUpdate = {
          type: 'completion',
          taskId,
          eventId: currentTask.eventId,
          timestamp: new Date(),
          data: { actualTime: calculatedActualTime },
        };

        setProgressUpdates(prev => [update, ...prev.slice(0, 99)]);
        notifySubscribers(update);

        return { ...prev, [taskId]: updatedTask };
      });
    },
    [notifySubscribers]
  );

  const pauseTask = useCallback(
    (taskId: string) => {
      updateTaskStatus(taskId, 'paused');
    },
    [updateTaskStatus]
  );

  const resumeTask = useCallback(
    (taskId: string) => {
      updateTaskStatus(taskId, 'in-progress');
    },
    [updateTaskStatus]
  );

  // Progress calculation functions
  const getTaskProgress = useCallback(
    (eventId: string) => {
      const eventTasks = Object.values(taskStatuses).filter(
        task => task.eventId === eventId
      );

      return {
        total: eventTasks.length,
        completed: eventTasks.filter(task => task.status === 'completed')
          .length,
        inProgress: eventTasks.filter(task => task.status === 'in-progress')
          .length,
        pending: eventTasks.filter(task => task.status === 'pending').length,
      };
    },
    [taskStatuses]
  );

  const getTeamMemberProgress = useCallback(
    (teamMemberId: string) => {
      const memberTasks = Object.values(taskStatuses).filter(
        task => task.assignedTo === teamMemberId
      );
      const completedTasks = memberTasks.filter(
        task => task.status === 'completed'
      );
      const activeTasks = memberTasks.filter(
        task => task.status === 'in-progress' || task.status === 'paused'
      );

      const efficiency =
        memberTasks.length > 0
          ? (completedTasks.length / memberTasks.length) * 100
          : 0;

      return {
        assignedTasks: memberTasks.length,
        completedTasks: completedTasks.length,
        activeTasks: activeTasks.length,
        efficiency,
      };
    },
    [taskStatuses]
  );

  // Subscription management
  const subscribeToTaskUpdates = useCallback(
    (callback: (update: ProgressUpdate) => void) => {
      setSubscribers(prev => [...prev, callback]);

      return () => {
        setSubscribers(prev => prev.filter(cb => cb !== callback));
      };
    },
    []
  );

  const contextValue: RealTimeProgressContextType = {
    taskStatuses,
    progressUpdates,
    isConnected,
    lastUpdate,
    updateTaskStatus,
    assignTask,
    startTask,
    completeTask,
    pauseTask,
    resumeTask,
    getTaskProgress,
    getTeamMemberProgress,
    subscribeToTaskUpdates,
  };

  return (
    <RealTimeProgressContext.Provider value={contextValue}>
      {children}
    </RealTimeProgressContext.Provider>
  );
};

export default RealTimeProgressProvider;
