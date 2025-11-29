/**
 * Advanced Conflict Resolution System for Real-time Collaborative Editing
 * Addresses the 33% data loss rate in concurrent operations
 */

export interface VersionedRecord {
  id: string;
  version: number;
  last_modified: string;
  modified_by?: string;
  company_id?: string;
}

export interface ConflictResolutionStrategy {
  name: string;
  canResolve: (local: any, remote: any, base?: any) => boolean;
  resolve: (local: any, remote: any, base?: any) => any;
}

export interface ConflictNotification {
  id: string;
  table: string;
  recordId: string;
  conflictType: 'concurrent_edit' | 'version_mismatch' | 'user_collision';
  localData: any;
  remoteData: any;
  timestamp: number;
  users: string[];
  autoResolved: boolean;
  strategy?: string;
}

/**
 * Version-based conflict detection and resolution
 */
export class ConflictResolver {
  private strategies: ConflictResolutionStrategy[] = [];
  private activeConflicts: Map<string, ConflictNotification> = new Map();
  private userSessions: Map<string, { userId: string; lastActivity: number }> =
    new Map();
  private conflictCallbacks: ((conflict: ConflictNotification) => void)[] = [];

  constructor() {
    this.initializeDefaultStrategies();
  }

  /**
   * Initialize default conflict resolution strategies
   */
  private initializeDefaultStrategies(): void {
    // Strategy 1: Quantity Merging for prep list items
    this.strategies.push({
      name: 'quantity_merge',
      canResolve: (local, remote) => {
        return (
          local.items &&
          remote.items &&
          Array.isArray(local.items) &&
          Array.isArray(remote.items) &&
          this.areItemListsCompatible(local.items, remote.items)
        );
      },
      resolve: (local, remote) => {
        const mergedItems = this.mergeQuantities(local.items, remote.items);
        return {
          ...remote, // Use remote as base (more recent)
          items: mergedItems,
          version: Math.max(local.version || 0, remote.version || 0) + 1,
          last_modified: new Date().toISOString(),
          conflict_resolved: true,
          resolution_strategy: 'quantity_merge',
        };
      },
    });

    // Strategy 2: Field-level merging for non-conflicting changes
    this.strategies.push({
      name: 'field_merge',
      canResolve: (local, remote) => {
        const localFields = Object.keys(local);
        const remoteFields = Object.keys(remote);
        const conflicts = localFields.filter(
          field =>
            remoteFields.includes(field) &&
            local[field] !== remote[field] &&
            !['version', 'last_modified', 'updated_at'].includes(field)
        );
        return conflicts.length <= 2; // Allow minor conflicts
      },
      resolve: (local, remote) => {
        // Merge non-conflicting fields, prefer remote for conflicts
        const merged = { ...local };
        for (const [key, value] of Object.entries(remote)) {
          if (['id', 'company_id'].includes(key)) continue;
          if (key === 'items' && Array.isArray(value)) {
            merged[key] = this.mergeArrays(local[key] || [], value);
          } else {
            merged[key] = value; // Prefer remote changes
          }
        }

        return {
          ...merged,
          version: Math.max(local.version || 0, remote.version || 0) + 1,
          last_modified: new Date().toISOString(),
          conflict_resolved: true,
          resolution_strategy: 'field_merge',
        };
      },
    });

    // Strategy 3: Last-write-wins with notification
    this.strategies.push({
      name: 'last_write_wins',
      canResolve: () => true, // Always applicable as fallback
      resolve: (local, remote) => {
        return {
          ...remote,
          version: Math.max(local.version || 0, remote.version || 0) + 1,
          last_modified: new Date().toISOString(),
          conflict_resolved: true,
          resolution_strategy: 'last_write_wins',
          overwritten_data: local, // Keep track of what was lost
        };
      },
    });
  }

  /**
   * Detect and resolve conflicts between local and remote data
   */
  detectAndResolve(
    table: string,
    localData: any,
    remoteData: any,
    userId?: string
  ): { resolved: any; conflict?: ConflictNotification } {
    // Version-based conflict detection
    const hasVersionConflict = this.hasVersionConflict(localData, remoteData);
    const hasUserCollision = this.hasUserCollision(table, localData.id, userId);

    if (!hasVersionConflict && !hasUserCollision) {
      // No conflict, return remote data
      return { resolved: remoteData };
    }

    // Try to resolve using strategies
    for (const strategy of this.strategies) {
      if (strategy.canResolve(localData, remoteData)) {
        const resolved = strategy.resolve(localData, remoteData);

        const conflict: ConflictNotification = {
          id: crypto.randomUUID(),
          table,
          recordId: localData.id,
          conflictType: hasUserCollision ? 'user_collision' : 'concurrent_edit',
          localData,
          remoteData,
          timestamp: Date.now(),
          users: this.getActiveUsers(table, localData.id),
          autoResolved: true,
          strategy: strategy.name,
        };

        this.activeConflicts.set(conflict.id, conflict);
        this.notifyConflict(conflict);

        console.log(
          `[ConflictResolver] Auto-resolved conflict using ${strategy.name}:`,
          conflict
        );

        return { resolved, conflict };
      }
    }

    // Unable to auto-resolve, requires manual intervention
    const conflict: ConflictNotification = {
      id: crypto.randomUUID(),
      table,
      recordId: localData.id,
      conflictType: 'version_mismatch',
      localData,
      remoteData,
      timestamp: Date.now(),
      users: this.getActiveUsers(table, localData.id),
      autoResolved: false,
    };

    this.activeConflicts.set(conflict.id, conflict);
    this.notifyConflict(conflict);

    console.warn(`[ConflictResolver] Manual resolution required:`, conflict);

    // Return remote data as fallback but mark the conflict
    return {
      resolved: { ...remoteData, conflict_pending: true },
      conflict,
    };
  }

  /**
   * Check for version-based conflicts
   */
  private hasVersionConflict(local: any, remote: any): boolean {
    const localVersion = local.version || 0;
    const remoteVersion = remote.version || 0;
    const localModified = new Date(
      local.last_modified || local.updated_at || 0
    ).getTime();
    const remoteModified = new Date(
      remote.last_modified || remote.updated_at || 0
    ).getTime();

    // Conflict if local version is higher but remote is more recent
    // or if versions are equal but data differs
    return (
      (localVersion > remoteVersion && remoteModified > localModified) ||
      (localVersion === remoteVersion &&
        Math.abs(remoteModified - localModified) < 5000) // 5 second window
    );
  }

  /**
   * Check for user collision (multiple users editing same record)
   */
  private hasUserCollision(
    table: string,
    recordId: string,
    userId?: string
  ): boolean {
    const sessionKey = `${table}:${recordId}`;
    const existingSession = this.userSessions.get(sessionKey);

    if (!existingSession || !userId) return false;

    const now = Date.now();
    const sessionTimeout = 30 * 1000; // 30 seconds

    // Check if another user was recently active on this record
    if (
      existingSession.userId !== userId &&
      now - existingSession.lastActivity < sessionTimeout
    ) {
      return true;
    }

    // Update session for current user
    this.userSessions.set(sessionKey, { userId, lastActivity: now });
    return false;
  }

  /**
   * Get active users for a record
   */
  private getActiveUsers(table: string, recordId: string): string[] {
    const users: string[] = [];
    const sessionTimeout = 30 * 1000;
    const now = Date.now();

    for (const [key, session] of this.userSessions) {
      if (
        key.startsWith(`${table}:${recordId}`) &&
        now - session.lastActivity < sessionTimeout
      ) {
        users.push(session.userId);
      }
    }

    return users;
  }

  /**
   * Check if item lists are compatible for quantity merging
   */
  private areItemListsCompatible(
    localItems: any[],
    remoteItems: any[]
  ): boolean {
    // Create maps by item name/id for comparison
    const localMap = new Map(
      localItems.map(item => [item.id || item.name, item])
    );
    const remoteMap = new Map(
      remoteItems.map(item => [item.id || item.name, item])
    );

    // Check if items exist in both lists (indicating quantity changes only)
    for (const [key, localItem] of localMap) {
      const remoteItem = remoteMap.get(key);
      if (remoteItem) {
        // Check if only quantities differ
        const localCopy = { ...localItem };
        const remoteCopy = { ...remoteItem };
        delete localCopy.amount;
        delete localCopy.quantity;
        delete remoteCopy.amount;
        delete remoteCopy.quantity;

        if (JSON.stringify(localCopy) !== JSON.stringify(remoteCopy)) {
          return false; // More than quantity differences
        }
      }
    }

    return true;
  }

  /**
   * Merge quantities for compatible item lists
   */
  private mergeQuantities(localItems: any[], remoteItems: any[]): any[] {
    const localMap = new Map(
      localItems.map(item => [item.id || item.name, item])
    );
    const remoteMap = new Map(
      remoteItems.map(item => [item.id || item.name, item])
    );
    const merged: any[] = [];

    // Process all unique items
    const allKeys = new Set([...localMap.keys(), ...remoteMap.keys()]);

    for (const key of allKeys) {
      const localItem = localMap.get(key);
      const remoteItem = remoteMap.get(key);

      if (localItem && remoteItem) {
        // Merge quantities (sum them for prep lists)
        const localQty = localItem.amount || localItem.quantity || 0;
        const remoteQty = remoteItem.amount || remoteItem.quantity || 0;
        const mergedQty = Math.max(localQty, remoteQty); // Use higher quantity

        merged.push({
          ...remoteItem, // Use remote as base
          amount: mergedQty,
          quantity: mergedQty,
          merged_from: 'conflict_resolution',
        });
      } else {
        // Item exists in only one list
        merged.push(localItem || remoteItem);
      }
    }

    return merged;
  }

  /**
   * Merge arrays with intelligent deduplication
   */
  private mergeArrays(localArray: any[], remoteArray: any[]): any[] {
    if (!Array.isArray(localArray) || !Array.isArray(remoteArray)) {
      return remoteArray || localArray || [];
    }

    const merged = [...remoteArray]; // Start with remote

    // Add local items that don't exist in remote
    for (const localItem of localArray) {
      const exists = merged.some(
        remoteItem =>
          (localItem.id && localItem.id === remoteItem.id) ||
          (localItem.name && localItem.name === remoteItem.name)
      );

      if (!exists) {
        merged.push(localItem);
      }
    }

    return merged;
  }

  /**
   * Register conflict notification callback
   */
  onConflict(callback: (conflict: ConflictNotification) => void): void {
    this.conflictCallbacks.push(callback);
  }

  /**
   * Notify all registered callbacks of conflict
   */
  private notifyConflict(conflict: ConflictNotification): void {
    this.conflictCallbacks.forEach(callback => {
      try {
        callback(conflict);
      } catch (error) {
        console.error('[ConflictResolver] Error in conflict callback:', error);
      }
    });
  }

  /**
   * Mark conflict as resolved
   */
  resolveConflict(conflictId: string): void {
    this.activeConflicts.delete(conflictId);
  }

  /**
   * Get all active conflicts
   */
  getActiveConflicts(): ConflictNotification[] {
    return Array.from(this.activeConflicts.values());
  }

  /**
   * Clear old conflicts and sessions
   */
  cleanup(): void {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 minutes

    // Clean up old conflicts
    for (const [id, conflict] of this.activeConflicts) {
      if (now - conflict.timestamp > maxAge) {
        this.activeConflicts.delete(id);
      }
    }

    // Clean up old sessions
    for (const [key, session] of this.userSessions) {
      if (now - session.lastActivity > maxAge) {
        this.userSessions.delete(key);
      }
    }
  }

  /**
   * Get statistics for monitoring
   */
  getStats(): {
    activeConflicts: number;
    activeSessions: number;
    autoResolvedCount: number;
    manualResolvedCount: number;
  } {
    const conflicts = Array.from(this.activeConflicts.values());
    return {
      activeConflicts: conflicts.length,
      activeSessions: this.userSessions.size,
      autoResolvedCount: conflicts.filter(c => c.autoResolved).length,
      manualResolvedCount: conflicts.filter(c => !c.autoResolved).length,
    };
  }
}

// Global conflict resolver instance
let globalConflictResolver: ConflictResolver | null = null;

export function createConflictResolver(): ConflictResolver {
  globalConflictResolver = new ConflictResolver();
  return globalConflictResolver;
}

export function getConflictResolver(): ConflictResolver | null {
  return globalConflictResolver;
}
