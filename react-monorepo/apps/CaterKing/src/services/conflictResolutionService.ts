import { TaskAssignment } from '@react-monorepo/shared/types';
import { RealTimeTaskDatabase } from './realTimeTaskDatabase';

export interface ConflictDetectionResult {
  hasConflict: boolean;
  conflictType: 'concurrent_edit' | 'status_conflict' | 'assignment_conflict' | 'progress_conflict';
  localVersion: number;
  remoteVersion: number;
  conflictingFields: string[];
  localData: Partial<TaskAssignment>;
  remoteData: Partial<TaskAssignment>;
  severity: 'low' | 'medium' | 'high';
  resolution: ConflictResolutionStrategy;
}

export interface ConflictResolutionStrategy {
  strategy: 'accept_local' | 'accept_remote' | 'merge' | 'manual' | 'last_writer_wins';
  confidence: number; // 0-1
  reasoning: string;
  mergeRules?: {
    [field: string]: 'local' | 'remote' | 'merge' | 'highest' | 'lowest';
  };
}

export interface ConflictResolutionResult {
  success: boolean;
  resolvedData: Partial<TaskAssignment>;
  conflictsResolved: number;
  manualResolutionRequired: boolean;
  message: string;
}

/**
 * Advanced conflict resolution service for concurrent task modifications
 */
export class ConflictResolutionService {
  private static instance: ConflictResolutionService;
  private conflictHistory = new Map<string, ConflictDetectionResult[]>();
  private resolutionStrategies = new Map<string, ConflictResolutionStrategy>();

  static getInstance(): ConflictResolutionService {
    if (!ConflictResolutionService.instance) {
      ConflictResolutionService.instance = new ConflictResolutionService();
    }
    return ConflictResolutionService.instance;
  }

  /**
   * Detect conflicts between local and remote task data
   */
  detectConflict(
    localTask: TaskAssignment,
    remoteTask: TaskAssignment,
    localTimestamp: number,
    remoteTimestamp: number
  ): ConflictDetectionResult {
    const conflictingFields: string[] = [];
    let conflictType: ConflictDetectionResult['conflictType'] = 'concurrent_edit';
    let severity: 'low' | 'medium' | 'high' = 'low';

    // Check for conflicting fields
    const fieldsToCheck: (keyof TaskAssignment)[] = [
      'status',
      'progressPercentage',
      'assignedTo',
      'priority',
      'estimatedTime',
      'dueDate',
    ];

    for (const field of fieldsToCheck) {
      if (this.hasFieldConflict(localTask, remoteTask, field)) {
        conflictingFields.push(field);
      }
    }

    // Determine conflict type and severity
    if (conflictingFields.includes('status')) {
      conflictType = 'status_conflict';
      severity = 'high';
    } else if (conflictingFields.includes('assignedTo')) {
      conflictType = 'assignment_conflict';
      severity = 'high';
    } else if (conflictingFields.includes('progressPercentage')) {
      conflictType = 'progress_conflict';
      severity = 'medium';
    }

    // Determine resolution strategy
    const resolution = this.determineResolutionStrategy(
      conflictType,
      conflictingFields,
      localTimestamp,
      remoteTimestamp,
      localTask,
      remoteTask
    );

    const result: ConflictDetectionResult = {
      hasConflict: conflictingFields.length > 0,
      conflictType,
      localVersion: localTimestamp,
      remoteVersion: remoteTimestamp,
      conflictingFields,
      localData: this.extractConflictingFields(localTask, conflictingFields),
      remoteData: this.extractConflictingFields(remoteTask, conflictingFields),
      severity,
      resolution,
    };

    // Store conflict history
    const conflictKey = `${localTask.taskId}-${localTask.eventId}`;
    if (!this.conflictHistory.has(conflictKey)) {
      this.conflictHistory.set(conflictKey, []);
    }
    this.conflictHistory.get(conflictKey)!.push(result);

    return result;
  }

  /**
   * Resolve conflicts automatically or with user guidance
   */
  async resolveConflict(
    conflict: ConflictDetectionResult,
    taskId: string,
    eventId: string,
    userId: string,
    userPreference?: 'accept_local' | 'accept_remote' | 'merge'
  ): Promise<ConflictResolutionResult> {
    try {
      let resolvedData: Partial<TaskAssignment> = {};
      let manualResolutionRequired = false;

      switch (conflict.resolution.strategy) {
        case 'accept_local':
          resolvedData = conflict.localData;
          break;

        case 'accept_remote':
          resolvedData = conflict.remoteData;
          break;

        case 'last_writer_wins':
          resolvedData = conflict.localVersion > conflict.remoteVersion 
            ? conflict.localData 
            : conflict.remoteData;
          break;

        case 'merge':
          resolvedData = this.mergeTaskData(
            conflict.localData,
            conflict.remoteData,
            conflict.resolution.mergeRules || {}
          );
          break;

        case 'manual':
          manualResolutionRequired = true;
          resolvedData = conflict.localData; // Keep local as default
          break;

        default:
          throw new Error(`Unknown resolution strategy: ${conflict.resolution.strategy}`);
      }

      // Apply user preference if provided
      if (userPreference) {
        switch (userPreference) {
          case 'accept_local':
            resolvedData = conflict.localData;
            break;
          case 'accept_remote':
            resolvedData = conflict.remoteData;
            break;
          case 'merge':
            resolvedData = this.mergeTaskData(
              conflict.localData,
              conflict.remoteData,
              conflict.resolution.mergeRules || {}
            );
            break;
        }
      }

      // Update the task in the database
      if (!manualResolutionRequired) {
        const success = await this.applyResolution(taskId, eventId, resolvedData, userId);
        if (!success) {
          throw new Error('Failed to apply conflict resolution');
        }
      }

      return {
        success: true,
        resolvedData,
        conflictsResolved: conflict.conflictingFields.length,
        manualResolutionRequired,
        message: manualResolutionRequired 
          ? 'Manual resolution required' 
          : `Resolved ${conflict.conflictingFields.length} conflicts using ${conflict.resolution.strategy} strategy`,
      };

    } catch (error) {
      console.error('[ConflictResolutionService] Error resolving conflict:', error);
      return {
        success: false,
        resolvedData: conflict.localData,
        conflictsResolved: 0,
        manualResolutionRequired: true,
        message: `Failed to resolve conflict: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Check if a specific field has a conflict
   */
  private hasFieldConflict(
    local: TaskAssignment,
    remote: TaskAssignment,
    field: keyof TaskAssignment
  ): boolean {
    const localValue = local[field];
    const remoteValue = remote[field];

    // Handle undefined/null values
    if (localValue === undefined && remoteValue === undefined) return false;
    if (localValue === undefined || remoteValue === undefined) return true;

    // Handle arrays (like activeUsers)
    if (Array.isArray(localValue) && Array.isArray(remoteValue)) {
      return JSON.stringify(localValue.sort()) !== JSON.stringify(remoteValue.sort());
    }

    // Handle objects (like realTimeMetadata)
    if (typeof localValue === 'object' && typeof remoteValue === 'object') {
      return JSON.stringify(localValue) !== JSON.stringify(remoteValue);
    }

    // Handle primitive values
    return localValue !== remoteValue;
  }

  /**
   * Extract only the conflicting fields from task data
   */
  private extractConflictingFields(
    task: TaskAssignment,
    conflictingFields: string[]
  ): Partial<TaskAssignment> {
    const result: Partial<TaskAssignment> = {};
    
    for (const field of conflictingFields) {
      if (field in task) {
        (result as any)[field] = (task as any)[field];
      }
    }

    return result;
  }

  /**
   * Determine the best resolution strategy for a conflict
   */
  private determineResolutionStrategy(
    conflictType: ConflictDetectionResult['conflictType'],
    conflictingFields: string[],
    localTimestamp: number,
    remoteTimestamp: number,
    localTask: TaskAssignment,
    remoteTask: TaskAssignment
  ): ConflictResolutionStrategy {
    // High confidence strategies for specific conflict types
    switch (conflictType) {
      case 'status_conflict':
        // For status conflicts, prefer the more advanced status
        const statusPriority = { 'pending': 1, 'in-progress': 2, 'completed': 3 };
        const localStatusPriority = statusPriority[localTask.status] || 0;
        const remoteStatusPriority = statusPriority[remoteTask.status] || 0;
        
        if (localStatusPriority > remoteStatusPriority) {
          return {
            strategy: 'accept_local',
            confidence: 0.9,
            reasoning: 'Local status is more advanced',
          };
        } else if (remoteStatusPriority > localStatusPriority) {
          return {
            strategy: 'accept_remote',
            confidence: 0.9,
            reasoning: 'Remote status is more advanced',
          };
        } else {
          return {
            strategy: 'last_writer_wins',
            confidence: 0.7,
            reasoning: 'Same status level, using timestamp',
          };
        }

      case 'assignment_conflict':
        // For assignment conflicts, prefer the more recent assignment
        return {
          strategy: 'last_writer_wins',
          confidence: 0.8,
          reasoning: 'Assignment conflicts resolved by timestamp',
        };

      case 'progress_conflict':
        // For progress conflicts, prefer the higher progress percentage
        const localProgress = localTask.progressPercentage || 0;
        const remoteProgress = remoteTask.progressPercentage || 0;
        
        if (localProgress > remoteProgress) {
          return {
            strategy: 'accept_local',
            confidence: 0.8,
            reasoning: 'Local progress is higher',
          };
        } else if (remoteProgress > localProgress) {
          return {
            strategy: 'accept_remote',
            confidence: 0.8,
            reasoning: 'Remote progress is higher',
          };
        } else {
          return {
            strategy: 'last_writer_wins',
            confidence: 0.6,
            reasoning: 'Same progress, using timestamp',
          };
        }

      default:
        // For general concurrent edits, use merge strategy
        return {
          strategy: 'merge',
          confidence: 0.7,
          reasoning: 'Merging concurrent edits',
          mergeRules: {
            status: 'highest',
            progressPercentage: 'highest',
            assignedTo: 'last_writer_wins',
            priority: 'highest',
            estimatedTime: 'average',
            dueDate: 'earliest',
          },
        };
    }
  }

  /**
   * Merge task data using specified rules
   */
  private mergeTaskData(
    local: Partial<TaskAssignment>,
    remote: Partial<TaskAssignment>,
    mergeRules: { [field: string]: string }
  ): Partial<TaskAssignment> {
    const merged: Partial<TaskAssignment> = { ...local };

    for (const [field, rule] of Object.entries(mergeRules)) {
      const localValue = (local as any)[field];
      const remoteValue = (remote as any)[field];

      if (localValue === undefined && remoteValue === undefined) continue;

      switch (rule) {
        case 'local':
          merged[field as keyof TaskAssignment] = localValue;
          break;
        case 'remote':
          merged[field as keyof TaskAssignment] = remoteValue;
          break;
        case 'highest':
          merged[field as keyof TaskAssignment] = this.getHigherValue(localValue, remoteValue);
          break;
        case 'lowest':
          merged[field as keyof TaskAssignment] = this.getLowerValue(localValue, remoteValue);
          break;
        case 'average':
          merged[field as keyof TaskAssignment] = this.getAverageValue(localValue, remoteValue);
          break;
        case 'earliest':
          merged[field as keyof TaskAssignment] = this.getEarliestValue(localValue, remoteValue);
          break;
        case 'latest':
          merged[field as keyof TaskAssignment] = this.getLatestValue(localValue, remoteValue);
          break;
        default:
          // Default to local value
          merged[field as keyof TaskAssignment] = localValue;
      }
    }

    return merged;
  }

  /**
   * Apply the resolved data to the database
   */
  private async applyResolution(
    taskId: string,
    eventId: string,
    resolvedData: Partial<TaskAssignment>,
    userId: string
  ): Promise<boolean> {
    try {
      // Update the task with resolved data
      const success = await RealTimeTaskDatabase.updateTaskProgress(
        taskId,
        eventId,
        resolvedData.progressPercentage || 0,
        resolvedData.status || 'pending',
        userId,
        resolvedData.estimatedTimeRemaining
      );

      // If assignment changed, update assignment
      if (resolvedData.assignedTo) {
        await RealTimeTaskDatabase.assignTask(
          taskId,
          eventId,
          resolvedData.assignedTo,
          userId,
          resolvedData.priority || 'medium'
        );
      }

      return success;
    } catch (error) {
      console.error('[ConflictResolutionService] Error applying resolution:', error);
      return false;
    }
  }

  /**
   * Helper methods for value comparison
   */
  private getHigherValue(a: any, b: any): any {
    if (typeof a === 'number' && typeof b === 'number') {
      return Math.max(a, b);
    }
    if (typeof a === 'string' && typeof b === 'string') {
      return a > b ? a : b;
    }
    return a || b;
  }

  private getLowerValue(a: any, b: any): any {
    if (typeof a === 'number' && typeof b === 'number') {
      return Math.min(a, b);
    }
    if (typeof a === 'string' && typeof b === 'string') {
      return a < b ? a : b;
    }
    return a || b;
  }

  private getAverageValue(a: any, b: any): any {
    if (typeof a === 'number' && typeof b === 'number') {
      return Math.round((a + b) / 2);
    }
    return a || b;
  }

  private getEarliestValue(a: any, b: any): any {
    if (a instanceof Date && b instanceof Date) {
      return a < b ? a : b;
    }
    if (typeof a === 'string' && typeof b === 'string') {
      return new Date(a) < new Date(b) ? a : b;
    }
    return a || b;
  }

  private getLatestValue(a: any, b: any): any {
    if (a instanceof Date && b instanceof Date) {
      return a > b ? a : b;
    }
    if (typeof a === 'string' && typeof b === 'string') {
      return new Date(a) > new Date(b) ? a : b;
    }
    return a || b;
  }

  /**
   * Get conflict history for a task
   */
  getConflictHistory(taskId: string, eventId: string): ConflictDetectionResult[] {
    const key = `${taskId}-${eventId}`;
    return this.conflictHistory.get(key) || [];
  }

  /**
   * Clear conflict history for a task
   */
  clearConflictHistory(taskId: string, eventId: string): void {
    const key = `${taskId}-${eventId}`;
    this.conflictHistory.delete(key);
  }

  /**
   * Get conflict statistics
   */
  getConflictStatistics(): {
    totalConflicts: number;
    conflictsByType: { [type: string]: number };
    averageResolutionTime: number;
  } {
    let totalConflicts = 0;
    const conflictsByType: { [type: string]: number } = {};
    let totalResolutionTime = 0;

    for (const conflicts of this.conflictHistory.values()) {
      for (const conflict of conflicts) {
        totalConflicts++;
        conflictsByType[conflict.conflictType] = (conflictsByType[conflict.conflictType] || 0) + 1;
        // Note: In a real implementation, you'd track actual resolution times
        totalResolutionTime += 100; // Mock resolution time
      }
    }

    return {
      totalConflicts,
      conflictsByType,
      averageResolutionTime: totalConflicts > 0 ? totalResolutionTime / totalConflicts : 0,
    };
  }
}
