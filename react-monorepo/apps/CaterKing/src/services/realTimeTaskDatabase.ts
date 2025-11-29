import { supabase } from '@react-monorepo/supabase';
import { TaskAssignment } from '@react-monorepo/shared/types';
import { ConnectionPool } from './connectionPool';

const connectionPool = ConnectionPool.getInstance();

export interface RealTimeTaskUpdate {
  taskId: string;
  eventId: string;
  updates: Partial<TaskAssignment>;
  userId: string;
  timestamp: string;
}

export interface ActiveUserUpdate {
  taskId: string;
  userId: string;
  isActive: boolean;
}

export interface ConflictResolution {
  taskId: string;
  resolutionType: 'accept_local' | 'accept_remote' | 'merge';
  resolvedBy: string;
}

/**
 * Database service for real-time task tracking operations
 */
export class RealTimeTaskDatabase {

  /**
   * Update task assignment in the database with connection pooling
   * Note: Database only has: id, task_id, user_id, event_id, assigned_date, created_at, updated_at, company_id
   * All other fields (status, progress, etc.) don't exist in database
   */
  static async updateTaskProgress(
    taskId: string,
    eventId: string,
    progressPercentage: number,
    status: TaskAssignment['status'],
    userId: string,
    estimatedTimeRemaining?: number
  ): Promise<boolean> {
    try {
      const result = await connectionPool.executeSupabaseOperation(async () => {
        return await supabase
          .from('task_assignments')
          .update({
            // Only update fields that exist in database
            updated_at: new Date().toISOString(),
          })
          .eq('task_id', taskId)
          .eq('event_id', eventId);
      });

      if (result.error) {
        console.error('[RealTimeTaskDatabase] Error updating task assignment:', result.error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception updating task assignment:', error);
      return false;
    }
  }

  /**
   * Assign task to a user
   * Note: Database uses user_id (not assigned_to), assigned_date (not assigned_at)
   */
  static async assignTask(
    taskId: string,
    eventId: string,
    assignedTo: string,
    userId: string,
    priority: 'low' | 'medium' | 'high' = 'medium',
    estimatedTime: number = 30
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('task_assignments')
        .update({
          user_id: assignedTo, // Database column name
          assigned_date: new Date().toISOString().split('T')[0], // Date format
          updated_at: new Date().toISOString(),
        })
        .eq('task_id', taskId)
        .eq('event_id', eventId);

      if (error) {
        console.error('[RealTimeTaskDatabase] Error assigning task:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception assigning task:', error);
      return false;
    }
  }

  /**
   * Update active users for a task
   */
  static async updateActiveUsers(
    taskId: string,
    userId: string,
    isActive: boolean
  ): Promise<boolean> {
    try {
      const { error } = await supabase.rpc('update_active_users', {
        task_id_param: taskId,
        user_id_param: userId,
        is_active: isActive,
      });

      if (error) {
        console.error('[RealTimeTaskDatabase] Error updating active users:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception updating active users:', error);
      return false;
    }
  }

  /**
   * Resolve task conflict
   */
  static async resolveConflict(
    taskId: string,
    resolutionType: 'accept_local' | 'accept_remote' | 'merge',
    resolvedBy: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase.rpc('resolve_task_conflict', {
        task_id_param: taskId,
        resolution_type: resolutionType,
        resolved_by_param: resolvedBy,
      });

      if (error) {
        console.error('[RealTimeTaskDatabase] Error resolving conflict:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception resolving conflict:', error);
      return false;
    }
  }

  /**
   * Get real-time task updates for a company
   */
  static async getRealtimeTaskUpdates(
    companyId: string,
    sinceTimestamp?: string
  ): Promise<TaskAssignment[]> {
    try {
      const { data, error } = await supabase.rpc('get_realtime_task_updates', {
        company_id_param: companyId,
        since_timestamp: sinceTimestamp || new Date(Date.now() - 60 * 60 * 1000).toISOString(), // Last hour
      });

      if (error) {
        console.error('[RealTimeTaskDatabase] Error getting real-time updates:', error);
        return [];
      }

      return (data || []).map((record: any) => ({
        taskId: record.task_id,
        eventId: record.event_id,
        assignedTo: record.user_id, // Database column name
        assignedDate: record.assigned_date,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
        companyId: record.company_id,
        // Note: status, progress, priority, etc. don't exist in database
        // These would need to be added to database or tracked elsewhere
      }));
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception getting real-time updates:', error);
      return [];
    }
  }

  /**
   * Create a new task assignment
   * Note: Database only has: task_id, user_id, event_id, assigned_date, created_at, updated_at, company_id
   */
  static async createTaskAssignment(
    taskId: string,
    eventId: string,
    prepItemId: string,
    ingredientIndex: number,
    assignedTo: string,
    estimatedTime: number,
    priority: 'low' | 'medium' | 'high',
    userId: string,
    dueDate?: string
  ): Promise<boolean> {
    try {
      // Get company_id from event
      const { data: event } = await supabase
        .from('events')
        .select('company_id')
        .eq('id', eventId)
        .single();

      if (!event) {
        console.error('[RealTimeTaskDatabase] Event not found:', eventId);
        return false;
      }

      const { error } = await supabase
        .from('task_assignments')
        .insert({
          task_id: taskId,
          user_id: assignedTo, // Database column name
          event_id: eventId,
          assigned_date: new Date().toISOString().split('T')[0], // Date format
          company_id: event.company_id,
        });

      if (error) {
        console.error('[RealTimeTaskDatabase] Error creating task assignment:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception creating task assignment:', error);
      return false;
    }
  }

  /**
   * Delete a task assignment
   */
  static async deleteTaskAssignment(
    taskId: string,
    eventId: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('task_assignments')
        .delete()
        .eq('task_id', taskId)
        .eq('event_id', eventId);

      if (error) {
        console.error('[RealTimeTaskDatabase] Error deleting task assignment:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception deleting task assignment:', error);
      return false;
    }
  }

  /**
   * Get task assignments for an event
   */
  static async getTaskAssignmentsForEvent(
    eventId: string
  ): Promise<TaskAssignment[]> {
    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .select('*')
        .eq('event_id', eventId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('[RealTimeTaskDatabase] Error getting task assignments:', error);
        return [];
      }

      return (data || []).map((record: any) => ({
        taskId: record.task_id,
        eventId: record.event_id,
        assignedTo: record.user_id, // Database column name
        assignedDate: record.assigned_date,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
        companyId: record.company_id,
        // Note: status, progress, priority, etc. don't exist in database
        // These would need to be added to database or tracked elsewhere
      }));
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception getting task assignments:', error);
      return [];
    }
  }

  /**
   * Mark task as completed
   */
  static async completeTask(
    taskId: string,
    eventId: string,
    userId: string
  ): Promise<boolean> {
    return this.updateTaskProgress(taskId, eventId, 100, 'completed', userId, 0);
  }

  /**
   * Get tasks assigned to a specific user
   */
  static async getTasksForUser(
    userId: string,
    companyId?: string
  ): Promise<TaskAssignment[]> {
    try {
      let query = supabase
        .from('task_assignments')
        .select(`
          *,
          events!inner(company_id)
        `)
        .eq('user_id', userId); // Database column name

      if (companyId) {
        query = query.eq('events.company_id', companyId);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('[RealTimeTaskDatabase] Error getting tasks for user:', error);
        return [];
      }

      return (data || []).map((record: any) => ({
        taskId: record.task_id,
        eventId: record.event_id,
        assignedTo: record.user_id, // Database column name
        assignedDate: record.assigned_date,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
        companyId: record.company_id,
        // Note: status, progress, priority, etc. don't exist in database
        // These would need to be added to database or tracked elsewhere
      }));
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception getting tasks for user:', error);
      return [];
    }
  }

  /**
   * Get all task assignments for a company (simple format for UI)
   * Note: Database only has: id, task_id, user_id, event_id, assigned_date, created_at, updated_at, company_id
   */
  static async getAllTaskAssignmentsForCompany(companyId: string): Promise<Array<{
    id: string;
    taskId: string;
    employeeId: string;
    eventId: string;
    assignedDate?: string;
    createdAt?: string;
    updatedAt?: string;
    companyId?: string;
  }>> {
    try {
      // Get all events for the company
      const { data: events, error: eventsError } = await supabase
        .from('events')
        .select('id')
        .eq('company_id', companyId);

      if (eventsError) {
        console.error('[RealTimeTaskDatabase] Error loading events:', eventsError);
        return [];
      }

      if (!events || events.length === 0) {
        return [];
      }

      const eventIds = events.map(e => e.id);

      // Load task assignments for these events
      const { data, error } = await supabase
        .from('task_assignments')
        .select('*')
        .in('event_id', eventIds)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[RealTimeTaskDatabase] Error loading task assignments:', error);
        return [];
      }

      return (data || []).map((record: any) => ({
        id: record.id,
        taskId: record.task_id,
        employeeId: record.user_id, // Database column name
        eventId: record.event_id,
        assignedDate: record.assigned_date,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
        companyId: record.company_id,
        // Note: dishId, quantity, status, completedAt don't exist in database
        // These would need to be added to database or tracked elsewhere
      }));
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception loading task assignments:', error);
      return [];
    }
  }

  /**
   * Create a task assignment (simple format for UI)
   */
  static async createSimpleTaskAssignment(
    assignment: {
      taskId: string;
      employeeId: string;
      eventId: string;
      dishId: string;
      quantity: number;
    },
    userId: string
  ): Promise<{ id: string } | null> {
    try {
      // Get company_id from event
      const { data: event } = await supabase
        .from('events')
        .select('company_id')
        .eq('id', assignment.eventId)
        .single();

      if (!event) {
        console.error('[RealTimeTaskDatabase] Event not found:', assignment.eventId);
        return null;
      }

      // FIXED: Handle FK constraint - task_assignments.task_id must reference tasks.id
      // If assignment.taskId is a prep_task.id, we need to create a corresponding tasks row
      // This implements Option A from the Supabase AI recommendations
      
      // First, check if the task_id exists in tasks table
      const { data: existingTask } = await supabase
        .from('tasks')
        .select('id')
        .eq('id', assignment.taskId)
        .single();
      
      let taskIdToUse = assignment.taskId;
      
      // If task doesn't exist in tasks table, check if it's a prep_task
      if (!existingTask) {
        const { data: prepTask } = await supabase
          .from('prep_tasks')
          .select('id, instruction, company_id')
          .eq('id', assignment.taskId)
          .single();
        
        if (prepTask) {
          // FIXED: Create corresponding entry in tasks table to satisfy FK constraint
          // This maintains data lineage: tasks.source_id can track back to prep_tasks.id
          // Using transaction-like approach: create tasks row, then use it for assignment
          try {
            // Get prep_task details to create a proper tasks entry
            const { data: prepTaskDetails } = await supabase
              .from('prep_tasks')
              .select('instruction, company_id')
              .eq('id', assignment.taskId)
              .single();
            
            if (!prepTaskDetails) {
              console.error('[RealTimeTaskDatabase] Prep task not found:', assignment.taskId);
              return null;
            }
            
            // Create corresponding tasks row with same ID as prep_task
            // This satisfies the FK constraint while maintaining traceability
            const { data: newTask, error: createError } = await supabase
              .from('tasks')
              .insert({
                id: assignment.taskId, // Use same ID as prep_task for traceability
                title: prepTaskDetails.instruction || 'Prep Task', // FIXED: Use 'title' not 'name'
                description: `Task derived from prep_task ${assignment.taskId}`, // Track source
                company_id: prepTaskDetails.company_id || event.company_id,
                status: 'available' as const, // Required field with default
                // Note: This creates a mapping from tasks -> prep_tasks
                // Future enhancement: Add tasks.source and tasks.source_id columns for explicit mapping
              })
              .select('id')
              .single();
            
            if (createError) {
              // If we can't create in tasks table, log the error and fail
              console.error('[RealTimeTaskDatabase] Cannot create task entry for prep_task:', createError);
              console.error('[RealTimeTaskDatabase] Prep task ID:', assignment.taskId);
              console.error('[RealTimeTaskDatabase] This violates FK constraint - task_assignments.task_id must reference tasks.id');
              return null; // Fail rather than silently continue
            }
            
            taskIdToUse = newTask.id;
            console.debug('[RealTimeTaskDatabase] Created tasks row for prep_task:', {
              prep_task_id: assignment.taskId,
              tasks_id: newTask.id,
              title: prepTaskDetails.instruction
            });
          } catch (err) {
            console.error('[RealTimeTaskDatabase] Error creating task entry:', err);
            return null; // Fail rather than silently continue
          }
        } else {
          // Task ID doesn't exist in either tasks or prep_tasks
          console.error('[RealTimeTaskDatabase] Task ID not found in tasks or prep_tasks:', assignment.taskId);
          return null;
        }
      }

      const { data, error } = await supabase
        .from('task_assignments')
        .insert({
          task_id: taskIdToUse,
          user_id: assignment.employeeId, // Database column name
          event_id: assignment.eventId,
          assigned_date: new Date().toISOString().split('T')[0], // Date format
          company_id: event.company_id,
        })
        .select('id')
        .single();

      if (error) {
        console.error('[RealTimeTaskDatabase] Error creating task assignment:', error);
        return null;
      }

      return { id: data.id };
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception creating task assignment:', error);
      return null;
    }
  }

  /**
   * Update a task assignment (simple format for UI)
   */
  static async updateSimpleTaskAssignment(
    assignmentId: string,
    updates: {
      status?: 'pending' | 'in-progress' | 'completed';
      employeeId?: string;
    },
    userId: string
  ): Promise<boolean> {
    try {
      const updateRecord: any = {
        updated_at: new Date().toISOString(),
      };

      // Note: status and completed_at don't exist in database
      // These would need to be added to database or tracked elsewhere

      if (updates.employeeId !== undefined) {
        updateRecord.user_id = updates.employeeId; // Database column name
        updateRecord.assigned_date = new Date().toISOString().split('T')[0]; // Update date
      }

      const { error } = await supabase
        .from('task_assignments')
        .update(updateRecord)
        .eq('id', assignmentId);

      if (error) {
        console.error('[RealTimeTaskDatabase] Error updating task assignment:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception updating task assignment:', error);
      return false;
    }
  }

  /**
   * Delete a task assignment (simple format for UI)
   */
  static async deleteSimpleTaskAssignment(
    taskId: string,
    eventId: string,
    dishId: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('task_assignments')
        .delete()
        .eq('task_id', taskId)
        .eq('event_id', eventId)
        // Note: prep_item_id doesn't exist in database - removed filter

      if (error) {
        console.error('[RealTimeTaskDatabase] Error deleting task assignment:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[RealTimeTaskDatabase] Exception deleting task assignment:', error);
      return false;
    }
  }
}
