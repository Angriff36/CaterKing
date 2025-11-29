/**
 * Offline Sync Integration - Connects offline storage with sync queue and conflict resolution
 * Provides high-level sync orchestration for offline-to-online data synchronization
 */

import { getOfflineStorage } from './offlineStorage';
import { getSyncQueue, EnhancedSyncQueue } from './enhancedSyncQueue';
import { ConflictResolutionService } from './conflictResolutionService';
import { supabase } from '@react-monorepo/supabase';

export interface SyncResult {
  success: boolean;
  synced: number;
  failed: number;
  conflicts: number;
  errors: string[];
}

export class OfflineSyncIntegration {
  private conflictResolver: ConflictResolutionService;

  constructor() {
    this.conflictResolver = new ConflictResolutionService();
  }

  /**
   * Sync all pending offline operations
   */
  async syncAllPendingOperations(companyId: string): Promise<SyncResult> {
    const offlineStorage = getOfflineStorage();
    const syncQueue = getSyncQueue();

    if (!offlineStorage || !syncQueue) {
      return {
        success: false,
        synced: 0,
        failed: 0,
        conflicts: 0,
        errors: ['Offline storage or sync queue not initialized']
      };
    }

    const result: SyncResult = {
      success: true,
      synced: 0,
      failed: 0,
      conflicts: 0,
      errors: []
    };

    try {
      // Get all pending operations
      const pendingOps = await offlineStorage.getPendingOperations(companyId);

      console.log(`[OfflineSync] Syncing ${pendingOps.length} pending operations...`);

      // Process each operation
      for (const op of pendingOps) {
        try {
          // Attempt to sync the operation
          const syncSuccess = await this.syncOperation(op, companyId);

          if (syncSuccess) {
            // Mark as synced in offline storage
            await offlineStorage.markOperationSynced(op.id, companyId);
            result.synced++;
          } else {
            result.failed++;
            result.errors.push(`Failed to sync ${op.type} operation on ${op.table}`);
          }
        } catch (error) {
          if ((error as Error).message.includes('conflict')) {
            result.conflicts++;
            // Conflict will be handled by ConflictResolutionService
            console.log(`[OfflineSync] Conflict detected for operation ${op.id}`);
          } else {
            result.failed++;
            result.errors.push((error as Error).message);
          }
        }
      }

      // Update last sync time
      await offlineStorage.updateLastSyncTime(companyId);

      console.log(`[OfflineSync] Sync complete: ${result.synced} synced, ${result.failed} failed, ${result.conflicts} conflicts`);

      return result;
    } catch (error) {
      console.error('[OfflineSync] Sync failed:', error);
      return {
        success: false,
        synced: 0,
        failed: 0,
        conflicts: 0,
        errors: [(error as Error).message]
      };
    }
  }

  /**
   * Sync individual operation
   */
  private async syncOperation(operation: any, companyId: string): Promise<boolean> {
    const { table, type, data, conflictData } = operation;

    try {
      switch (type) {
        case 'create':
          return await this.syncCreate(table, data, companyId);
        
        case 'update':
          return await this.syncUpdate(table, data, conflictData, companyId);
        
        case 'delete':
          return await this.syncDelete(table, data.id, companyId);
        
        default:
          console.warn(`[OfflineSync] Unknown operation type: ${type}`);
          return false;
      }
    } catch (error) {
      console.error(`[OfflineSync] Failed to sync ${type} on ${table}:`, error);
      throw error;
    }
  }

  /**
   * Sync create operation
   */
  private async syncCreate(table: string, data: any, companyId: string): Promise<boolean> {
    const { error } = await supabase
      .from(table)
      .insert({ ...data, company_id: companyId });

    if (error) {
      console.error(`[OfflineSync] Create failed on ${table}:`, error);
      return false;
    }

    return true;
  }

  /**
   * Sync update operation with conflict detection
   */
  private async syncUpdate(
    table: string,
    data: any,
    originalData: any,
    companyId: string
  ): Promise<boolean> {
    // First, check for conflicts
    const { data: currentData, error: fetchError } = await supabase
      .from(table)
      .select('*')
      .eq('id', data.id)
      .eq('company_id', companyId)
      .single();

    if (fetchError) {
      console.error(`[OfflineSync] Failed to fetch current data for conflict check:`, fetchError);
      return false;
    }

    // Check if data has changed since we last saw it
    if (currentData && originalData) {
      const hasConflict = this.detectConflict(currentData, originalData);

      if (hasConflict) {
        console.log(`[OfflineSync] Conflict detected, attempting resolution...`);
        
        // Attempt automatic resolution
        const resolved = await this.conflictResolver.resolveConflict({
          table,
          localData: data,
          remoteData: currentData,
          originalData: originalData,
          userId: data.userId || '',
          companyId
        });

        if (!resolved.success) {
          throw new Error('conflict_detected');
        }

        // Use resolved data for update
        data = resolved.resolvedData;
      }
    }

    // Perform update
    const { error } = await supabase
      .from(table)
      .update(data)
      .eq('id', data.id)
      .eq('company_id', companyId);

    if (error) {
      console.error(`[OfflineSync] Update failed on ${table}:`, error);
      return false;
    }

    return true;
  }

  /**
   * Sync delete operation
   */
  private async syncDelete(table: string, id: string, companyId: string): Promise<boolean> {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('id', id)
      .eq('company_id', companyId);

    if (error) {
      console.error(`[OfflineSync] Delete failed on ${table}:`, error);
      return false;
    }

    return true;
  }

  /**
   * Detect if there's a conflict between current and original data
   */
  private detectConflict(currentData: any, originalData: any): boolean {
    // Compare timestamps if available
    if (currentData.updated_at && originalData.updated_at) {
      const currentTime = new Date(currentData.updated_at).getTime();
      const originalTime = new Date(originalData.updated_at).getTime();
      
      if (currentTime > originalTime) {
        return true; // Data has been updated by someone else
      }
    }

    // Deep comparison for other fields
    const keys = Object.keys(originalData);
    for (const key of keys) {
      if (key === 'id' || key === 'company_id' || key === 'created_at') continue;
      
      if (JSON.stringify(currentData[key]) !== JSON.stringify(originalData[key])) {
        return true; // Field has changed
      }
    }

    return false;
  }

  /**
   * Handle rapid online/offline transitions (debouncing)
   */
  private syncDebounceTimeout: NodeJS.Timeout | null = null;

  debouncedSync(companyId: string, delay: number = 5000): Promise<SyncResult> {
    return new Promise((resolve) => {
      if (this.syncDebounceTimeout) {
        clearTimeout(this.syncDebounceTimeout);
      }

      this.syncDebounceTimeout = setTimeout(async () => {
        const result = await this.syncAllPendingOperations(companyId);
        resolve(result);
      }, delay);
    });
  }

  /**
   * Clear sync debounce
   */
  clearSyncDebounce(): void {
    if (this.syncDebounceTimeout) {
      clearTimeout(this.syncDebounceTimeout);
      this.syncDebounceTimeout = null;
    }
  }
}

// Global instance
let globalOfflineSyncIntegration: OfflineSyncIntegration | null = null;

/**
 * Get offline sync integration instance
 */
export function getOfflineSyncIntegration(): OfflineSyncIntegration {
  if (!globalOfflineSyncIntegration) {
    globalOfflineSyncIntegration = new OfflineSyncIntegration();
  }
  return globalOfflineSyncIntegration;
}

/**
 * Sync all pending operations for a company
 */
export async function syncPendingOperations(companyId: string): Promise<SyncResult> {
  const integration = getOfflineSyncIntegration();
  return integration.syncAllPendingOperations(companyId);
}

/**
 * Sync with debouncing to handle rapid online/offline transitions
 */
export async function debouncedSyncPendingOperations(
  companyId: string,
  delay: number = 5000
): Promise<SyncResult> {
  const integration = getOfflineSyncIntegration();
  return integration.debouncedSync(companyId, delay);
}


