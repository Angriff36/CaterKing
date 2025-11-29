import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

interface SyncManagerOptions {
  companyId?: string;
  batchUpdates?: boolean;
  batchDelay?: number;
  enableConflictDetection?: boolean;
}

interface QueuedUpdate {
  id: string;
  table: string;
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  payload: any;
  timestamp: number;
  retryCount: number;
}

interface ConflictInfo {
  recordId: string;
  table: string;
  conflictingUpdates: QueuedUpdate[];
  lastModified: number;
}

/**
 * Enhanced sync manager for intelligent real-time updates with conflict detection
 * Optimizes API usage while maintaining reliability
 */
export class SyncManager {
  private options: SyncManagerOptions;
  private updateQueue: Map<string, QueuedUpdate> = new Map();
  private batchTimer: NodeJS.Timeout | null = null;
  private conflictTracker: Map<string, ConflictInfo> = new Map();
  private lastUpdateTimes: Map<string, number> = new Map();

  constructor(options: SyncManagerOptions = {}) {
    this.options = {
      batchUpdates: true,
      batchDelay: 1000, // 1 second batch delay
      enableConflictDetection: true,
      ...options,
    };
  }

  /**
   * Process incoming real-time payload with intelligent filtering
   */
  processRealtimeUpdate(
    table: string,
    payload: RealtimePostgresChangesPayload<any>,
    onChange: (payload: RealtimePostgresChangesPayload<any>) => void
  ): boolean {
    const { new: newRecord, old: oldRecord } = payload;

    // Company-based filtering for multi-tenant tables
    if (this.options.companyId && this.isMultiTenantTable(table)) {
      if (!this.isValidForCompany(newRecord || oldRecord)) {
        console.debug(
          `[SyncManager] Filtered out cross-company update for ${table}`
        );
        return false;
      }
    }

    // Duplicate update detection
    if (this.isDuplicateUpdate(table, payload)) {
      console.debug(`[SyncManager] Filtered out duplicate update for ${table}`);
      return false;
    }

    // Conflict detection for concurrent edits
    if (
      this.options.enableConflictDetection &&
      this.detectConflict(table, payload)
    ) {
      console.warn(`[SyncManager] Conflict detected for ${table}:`, payload);
      // Still process but mark for conflict resolution
      this.trackConflict(table, payload);
    }

    // Track update timing for duplicate detection
    this.updateLastUpdateTime(table, payload);

    // Process the update
    if (this.options.batchUpdates) {
      this.queueUpdate(table, payload, onChange);
      return true;
    } else {
      onChange(payload);
      return true;
    }
  }

  /**
   * Check if table supports multi-tenant filtering
   */
  private isMultiTenantTable(table: string): boolean {
    const multiTenantTables = [
      'prep_lists',
      'events',
      'recipes',
      'methods',
      'containers',
      'company_employees',
    ];
    return multiTenantTables.includes(table);
  }

  /**
   * Validate record belongs to current company
   */
  private isValidForCompany(record: any): boolean {
    if (!record || !this.options.companyId) return true;

    // Allow orphaned records (company_id: null) for backward compatibility
    if (record.company_id === null || record.company_id === undefined) {
      return true;
    }

    return record.company_id === this.options.companyId;
  }

  /**
   * Detect duplicate updates within short time window
   */
  private isDuplicateUpdate(
    table: string,
    payload: RealtimePostgresChangesPayload<any>
  ): boolean {
    const record = payload.new || payload.old;
    if (!record?.id) return false;

    const key = `${table}:${record.id}`;
    const lastUpdate = this.lastUpdateTimes.get(key);
    const now = Date.now();

    // Consider updates within 100ms as potential duplicates
    if (lastUpdate && now - lastUpdate < 100) {
      return true;
    }

    return false;
  }

  /**
   * Update tracking for duplicate detection
   */
  private updateLastUpdateTime(
    table: string,
    payload: RealtimePostgresChangesPayload<any>
  ): void {
    const record = payload.new || payload.old;
    if (!record?.id) return;

    const key = `${table}:${record.id}`;
    this.lastUpdateTimes.set(key, Date.now());
  }

  /**
   * Detect concurrent edit conflicts
   */
  private detectConflict(
    table: string,
    payload: RealtimePostgresChangesPayload<any>
  ): boolean {
    if (payload.eventType !== 'UPDATE') return false;

    const record = payload.new;
    if (!record?.id) return false;

    const key = `${table}:${record.id}`;
    const existingConflict = this.conflictTracker.get(key);

    if (existingConflict) {
      // Check if this update is too close to previous conflicting updates
      const timeSinceLastConflict = Date.now() - existingConflict.lastModified;
      if (timeSinceLastConflict < 5000) {
        // 5 second conflict window
        return true;
      }
    }

    return false;
  }

  /**
   * Track conflict information for resolution
   */
  private trackConflict(
    table: string,
    payload: RealtimePostgresChangesPayload<any>
  ): void {
    const record = payload.new || payload.old;
    if (!record?.id) return;

    const key = `${table}:${record.id}`;
    const queuedUpdate: QueuedUpdate = {
      id: record.id,
      table,
      type: payload.eventType as any,
      payload,
      timestamp: Date.now(),
      retryCount: 0,
    };

    const existingConflict = this.conflictTracker.get(key);
    if (existingConflict) {
      existingConflict.conflictingUpdates.push(queuedUpdate);
      existingConflict.lastModified = Date.now();
    } else {
      this.conflictTracker.set(key, {
        recordId: record.id,
        table,
        conflictingUpdates: [queuedUpdate],
        lastModified: Date.now(),
      });
    }
  }

  /**
   * Queue update for batch processing
   */
  private queueUpdate(
    table: string,
    payload: RealtimePostgresChangesPayload<any>,
    onChange: (payload: RealtimePostgresChangesPayload<any>) => void
  ): void {
    const record = payload.new || payload.old;
    if (!record?.id) {
      // Process immediately if no ID
      onChange(payload);
      return;
    }

    const key = `${table}:${record.id}`;
    const queuedUpdate: QueuedUpdate = {
      id: record.id,
      table,
      type: payload.eventType as any,
      payload,
      timestamp: Date.now(),
      retryCount: 0,
    };

    this.updateQueue.set(key, queuedUpdate);

    // Set up batch processing timer
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
    }

    this.batchTimer = setTimeout(() => {
      this.processBatchedUpdates(onChange);
    }, this.options.batchDelay);
  }

  /**
   * Process all queued updates in batch
   */
  private processBatchedUpdates(
    onChange: (payload: RealtimePostgresChangesPayload<any>) => void
  ): void {
    if (this.updateQueue.size === 0) return;

    console.debug(
      `[SyncManager] Processing ${this.updateQueue.size} batched updates`
    );

    // Process updates by table to maintain order
    const updatesByTable = new Map<string, QueuedUpdate[]>();

    for (const update of this.updateQueue.values()) {
      const tableUpdates = updatesByTable.get(update.table) || [];
      tableUpdates.push(update);
      updatesByTable.set(update.table, tableUpdates);
    }

    // Process each table's updates
    for (const [table, updates] of updatesByTable) {
      // Sort by timestamp to maintain order
      updates.sort((a, b) => a.timestamp - b.timestamp);

      for (const update of updates) {
        try {
          onChange(update.payload);
        } catch (error) {
          console.error(
            `[SyncManager] Error processing batched update for ${table}:`,
            error
          );
        }
      }
    }

    // Clear the queue
    this.updateQueue.clear();
    this.batchTimer = null;
  }

  /**
   * Get current conflict information
   */
  getConflicts(): ConflictInfo[] {
    return Array.from(this.conflictTracker.values());
  }

  /**
   * Resolve conflict for specific record
   */
  resolveConflict(table: string, recordId: string): void {
    const key = `${table}:${recordId}`;
    this.conflictTracker.delete(key);
  }

  /**
   * Get queue statistics for monitoring
   */
  getQueueStats(): {
    queueSize: number;
    conflictCount: number;
    lastUpdateCount: number;
  } {
    return {
      queueSize: this.updateQueue.size,
      conflictCount: this.conflictTracker.size,
      lastUpdateCount: this.lastUpdateTimes.size,
    };
  }

  /**
   * Clean up old tracking data
   */
  cleanup(): void {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 minutes

    // Clean up old update times
    for (const [key, timestamp] of this.lastUpdateTimes) {
      if (now - timestamp > maxAge) {
        this.lastUpdateTimes.delete(key);
      }
    }

    // Clean up old conflicts
    for (const [key, conflict] of this.conflictTracker) {
      if (now - conflict.lastModified > maxAge) {
        this.conflictTracker.delete(key);
      }
    }
  }
}

// Global sync manager instance
let globalSyncManager: SyncManager | null = null;

export function createSyncManager(options?: SyncManagerOptions): SyncManager {
  globalSyncManager = new SyncManager(options);
  return globalSyncManager;
}

export function getSyncManager(): SyncManager | null {
  return globalSyncManager;
}
