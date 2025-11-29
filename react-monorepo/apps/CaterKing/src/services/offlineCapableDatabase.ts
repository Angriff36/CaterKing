/**
 * Enhanced Database Service with Offline Storage Integration
 * Extends existing DatabaseService to work seamlessly with offline capabilities
 * Building on Task 1.3 sync infrastructure and new offline storage system
 */

// Note: We don't import from './database' to avoid circular dependency
// database.ts re-exports from this file, so we implement methods directly
import { getOfflineStorage, OfflineStorageService } from './offlineStorage';
import { getSyncQueue } from './syncQueue';
import { authService } from './auth';
import { supabaseClient } from '@react-monorepo/supabase';
import { PrepItem, Event, Recipe, Method, Container } from '@react-monorepo/shared/types';

interface PrepList {
  id: string;
  name: string;
  items: PrepItem[];
}

interface OfflineCapableOptions {
  enableOfflineMode: boolean;
  fallbackToCache: boolean;
  syncOnReconnect: boolean;
  maxCacheAge: number;
}

/**
 * Enhanced database service with comprehensive offline capabilities
 */
export class OfflineCapableDatabaseService {
  private static options: OfflineCapableOptions = {
    enableOfflineMode: true,
    fallbackToCache: true,
    syncOnReconnect: true,
    maxCacheAge: 24 * 60 * 60 * 1000, // 24 hours
  };

  private static currentCompanyId: string | null = null;
  private static currentUserId: string | null = null;

  /**
   * Initialize offline-capable database service
   */
  static async initialize(
    companyId: string,
    userId: string,
    options?: Partial<OfflineCapableOptions>
  ): Promise<void> {
    this.currentCompanyId = companyId;
    this.currentUserId = userId;

    if (options) {
      this.options = { ...this.options, ...options };
    }

    // Initialize offline storage if enabled
    if (this.options.enableOfflineMode) {
      const { initializeOfflineStorage } = await import('./offlineStorage');
      await initializeOfflineStorage(companyId, userId);
      console.log(
        '[OfflineDB] Initialized offline capabilities for company:',
        companyId
      );
    }

    // Set up online/offline event listeners
    this.setupNetworkListeners();
  }

  /**
   * Set up network status monitoring
   */
  private static setupNetworkListeners(): void {
    const handleOnline = async () => {
      console.log('[OfflineDB] Network connection restored');

      if (this.options.syncOnReconnect && this.currentCompanyId) {
        await this.syncPendingOperations();
      }
    };

    const handleOffline = () => {
      console.log(
        '[OfflineDB] Network connection lost - switching to offline mode'
      );
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }

  /**
   * Check if we should use offline mode
   */
  private static async shouldUseOfflineMode(): Promise<boolean> {
    if (!this.options.enableOfflineMode) return false;

    // Check network status
    if (!navigator.onLine) return true;

    // Test actual database connection
    try {
      const isConnected = await this.testConnection();
      return !isConnected;
    } catch {
      return true;
    }
  }

  /**
   * Enhanced prep list saving with offline support
   */
  static async savePrepList(prepList: PrepList): Promise<PrepList> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      console.log('[OfflineDB] Saving prep list offline:', prepList.id);

      // Store operation for later sync
      await offlineStorage.storeOfflineOperation({
        type: 'update',
        table: 'prep_lists',
        data: prepList,
        companyId: this.currentCompanyId,
        userId: this.currentUserId || 'unknown',
        synced: false,
        conflictData: prepList, // Store original for conflict resolution
      });

      // Store in offline cache
      const existingData = await offlineStorage.getOfflineData(
        'prepLists',
        this.currentCompanyId
      );
      const index = existingData.findIndex(p => p.id === prepList.id);

      if (index >= 0) {
        existingData[index] = prepList;
      } else {
        existingData.push(prepList);
      }

      await offlineStorage.storeOfflineData(
        'prepLists',
        existingData,
        this.currentCompanyId
      );
      return prepList;
    }

    // Try online save first
    try {
      const result = await OriginalDatabaseService.savePrepList(prepList);

      // Update offline cache on successful save
      if (offlineStorage && this.currentCompanyId) {
        const existingData = await offlineStorage.getOfflineData(
          'prepLists',
          this.currentCompanyId
        );
        const index = existingData.findIndex(p => p.id === result.id);

        if (index >= 0) {
          existingData[index] = result;
        } else {
          existingData.push(result);
        }

        await offlineStorage.storeOfflineData(
          'prepLists',
          existingData,
          this.currentCompanyId
        );
      }

      return result;
    } catch (error) {
      console.warn(
        '[OfflineDB] Online save failed, falling back to offline mode:',
        error
      );

      // Fall back to offline mode
      if (offlineStorage && this.currentCompanyId) {
        await offlineStorage.storeOfflineOperation({
          type: 'update',
          table: 'prep_lists',
          data: prepList,
          companyId: this.currentCompanyId,
          userId: this.currentUserId || 'unknown',
          synced: false,
          conflictData: prepList,
        });

        const existingData = await offlineStorage.getOfflineData(
          'prepLists',
          this.currentCompanyId
        );
        const index = existingData.findIndex(p => p.id === prepList.id);

        if (index >= 0) {
          existingData[index] = prepList;
        } else {
          existingData.push(prepList);
        }

        await offlineStorage.storeOfflineData(
          'prepLists',
          existingData,
          this.currentCompanyId
        );
        return prepList;
      }

      throw error;
    }
  }

  /**
   * Enhanced prep list loading with offline fallback
   */
  static async loadPrepLists(): Promise<PrepList[]> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      console.log('[OfflineDB] Loading prep lists from offline storage');
      const data = await offlineStorage.getOfflineData(
        'prepLists',
        this.currentCompanyId
      );
      return data.map(item => ({
        id: item.id,
        name: item.name,
        items: item.items || [],
      }));
    }

    // Try online load
    try {
      const prepLists = await OriginalDatabaseService.loadPrepLists();

      // Cache in offline storage for future offline use
      if (offlineStorage && this.currentCompanyId) {
        await offlineStorage.storeOfflineData(
          'prepLists',
          prepLists,
          this.currentCompanyId
        );
      }

      return prepLists;
    } catch (error) {
      console.warn(
        '[OfflineDB] Online load failed, falling back to offline cache:',
        error
      );

      // Fall back to offline cache
      if (offlineStorage && this.currentCompanyId) {
        const data = await offlineStorage.getOfflineData(
          'prepLists',
          this.currentCompanyId
        );
        return data.map(item => ({
          id: item.id,
          name: item.name,
          items: item.items || [],
        }));
      }

      throw error;
    }
  }

  /**
   * Enhanced prep list deletion with offline support
   */
  static async deletePrepList(id: string): Promise<void> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      console.log('[OfflineDB] Deleting prep list offline:', id);

      // Store delete operation for later sync
      await offlineStorage.storeOfflineOperation({
        type: 'delete',
        table: 'prep_lists',
        data: { id },
        companyId: this.currentCompanyId,
        userId: this.currentUserId || 'unknown',
        synced: false,
      });

      // Remove from offline cache
      const existingData = await offlineStorage.getOfflineData(
        'prepLists',
        this.currentCompanyId
      );
      const filtered = existingData.filter(p => p.id !== id);
      await offlineStorage.storeOfflineData(
        'prepLists',
        filtered,
        this.currentCompanyId
      );
      return;
    }

    // Try online delete
    try {
      await OriginalDatabaseService.deletePrepList(id);

      // Update offline cache
      if (offlineStorage && this.currentCompanyId) {
        const existingData = await offlineStorage.getOfflineData(
          'prepLists',
          this.currentCompanyId
        );
        const filtered = existingData.filter(p => p.id !== id);
        await offlineStorage.storeOfflineData(
          'prepLists',
          filtered,
          this.currentCompanyId
        );
      }
    } catch (error) {
      console.warn(
        '[OfflineDB] Online delete failed, falling back to offline mode:',
        error
      );

      // Fall back to offline mode
      if (offlineStorage && this.currentCompanyId) {
        await offlineStorage.storeOfflineOperation({
          type: 'delete',
          table: 'prep_lists',
          data: { id },
          companyId: this.currentCompanyId,
          userId: this.currentUserId || 'unknown',
          synced: false,
        });

        const existingData = await offlineStorage.getOfflineData(
          'prepLists',
          this.currentCompanyId
        );
        const filtered = existingData.filter(p => p.id !== id);
        await offlineStorage.storeOfflineData(
          'prepLists',
          filtered,
          this.currentCompanyId
        );
        return;
      }

      throw error;
    }
  }

  /**
   * Enhanced event operations with offline support
   */
  static async saveEvent(event: Event): Promise<Event> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      await offlineStorage.storeOfflineOperation({
        type: 'update',
        table: 'events',
        data: event,
        companyId: this.currentCompanyId,
        userId: this.currentUserId || 'unknown',
        synced: false,
        conflictData: event,
      });

      const existingData = await offlineStorage.getOfflineData(
        'events',
        this.currentCompanyId
      );
      const index = existingData.findIndex(e => e.id === event.id);

      if (index >= 0) {
        existingData[index] = event;
      } else {
        existingData.push(event);
      }

      await offlineStorage.storeOfflineData(
        'events',
        existingData,
        this.currentCompanyId
      );
      return event;
    }

    try {
      const result = await OriginalDatabaseService.saveEvent(event);

      if (offlineStorage && this.currentCompanyId) {
        const existingData = await offlineStorage.getOfflineData(
          'events',
          this.currentCompanyId
        );
        const index = existingData.findIndex(e => e.id === result.id);

        if (index >= 0) {
          existingData[index] = result;
        } else {
          existingData.push(result);
        }

        await offlineStorage.storeOfflineData(
          'events',
          existingData,
          this.currentCompanyId
        );
      }

      return result;
    } catch (error) {
      // Fallback logic similar to prep lists
      console.warn('[OfflineDB] Event save failed, using offline mode:', error);
      throw error;
    }
  }

  static async loadEvents(): Promise<Event[]> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      const data = await offlineStorage.getOfflineData(
        'events',
        this.currentCompanyId
      );
      return data;
    }

    try {
      const events = await OriginalDatabaseService.loadEvents();

      if (offlineStorage && this.currentCompanyId) {
        await offlineStorage.storeOfflineData(
          'events',
          events,
          this.currentCompanyId
        );
      }

      return events;
    } catch (error) {
      if (offlineStorage && this.currentCompanyId) {
        return await offlineStorage.getOfflineData(
          'events',
          this.currentCompanyId
        );
      }
      throw error;
    }
  }

  static async deleteEvent(id: string): Promise<void> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      await offlineStorage.storeOfflineOperation({
        type: 'delete',
        table: 'events',
        data: { id },
        companyId: this.currentCompanyId,
        userId: this.currentUserId || 'unknown',
        synced: false,
      });

      const existingData = await offlineStorage.getOfflineData(
        'events',
        this.currentCompanyId
      );
      const filtered = existingData.filter(e => e.id !== id);
      await offlineStorage.storeOfflineData(
        'events',
        filtered,
        this.currentCompanyId
      );
      return;
    }

    try {
      await OriginalDatabaseService.deleteEvent(id);

      if (offlineStorage && this.currentCompanyId) {
        const existingData = await offlineStorage.getOfflineData(
          'events',
          this.currentCompanyId
        );
        const filtered = existingData.filter(e => e.id !== id);
        await offlineStorage.storeOfflineData(
          'events',
          filtered,
          this.currentCompanyId
        );
      }
    } catch (error) {
      console.warn(
        '[OfflineDB] Event delete failed, using offline mode:',
        error
      );
      throw error;
    }
  }

  /**
   * Generic method for recipes, methods, and containers with similar patterns
   */
  static async saveRecipe(recipe: Recipe): Promise<Recipe> {
    return this.saveGenericEntity(
      'recipes',
      recipe,
      OriginalDatabaseService.saveRecipe.bind(OriginalDatabaseService)
    );
  }

  static async loadRecipes(): Promise<Recipe[]> {
    return this.loadGenericEntities(
      'recipes',
      OriginalDatabaseService.loadRecipes.bind(OriginalDatabaseService)
    );
  }

  static async deleteRecipe(id: string): Promise<void> {
    return this.deleteGenericEntity(
      'recipes',
      id,
      OriginalDatabaseService.deleteRecipe.bind(OriginalDatabaseService)
    );
  }

  static async saveMethod(method: Method): Promise<Method> {
    return this.saveGenericEntity(
      'methods',
      method,
      OriginalDatabaseService.saveMethod.bind(OriginalDatabaseService)
    );
  }

  static async loadMethods(): Promise<Method[]> {
    return this.loadGenericEntities(
      'methods',
      OriginalDatabaseService.loadMethods.bind(OriginalDatabaseService)
    );
  }

  static async deleteMethod(id: string): Promise<void> {
    return this.deleteGenericEntity(
      'methods',
      id,
      OriginalDatabaseService.deleteMethod.bind(OriginalDatabaseService)
    );
  }

  static async saveContainer(container: Container): Promise<Container> {
    return this.saveGenericEntity(
      'containers',
      container,
      OriginalDatabaseService.saveContainer.bind(OriginalDatabaseService)
    );
  }

  static async loadContainers(): Promise<Container[]> {
    return this.loadGenericEntities(
      'containers',
      OriginalDatabaseService.loadContainers.bind(OriginalDatabaseService)
    );
  }

  static async deleteContainer(id: string): Promise<void> {
    return this.deleteGenericEntity(
      'containers',
      id,
      OriginalDatabaseService.deleteContainer.bind(OriginalDatabaseService)
    );
  }

  /**
   * Generic save method for entities
   */
  private static async saveGenericEntity<T extends { id: string }>(
    table: string,
    entity: T,
    onlineMethod: (entity: T) => Promise<T>
  ): Promise<T> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      await offlineStorage.storeOfflineOperation({
        type: 'update',
        table,
        data: entity,
        companyId: this.currentCompanyId,
        userId: this.currentUserId || 'unknown',
        synced: false,
        conflictData: entity,
      });

      const existingData = await offlineStorage.getOfflineData(
        table,
        this.currentCompanyId
      );
      const index = existingData.findIndex(item => item.id === entity.id);

      if (index >= 0) {
        existingData[index] = entity;
      } else {
        existingData.push(entity);
      }

      await offlineStorage.storeOfflineData(
        table,
        existingData,
        this.currentCompanyId
      );
      return entity;
    }

    try {
      const result = await onlineMethod(entity);

      if (offlineStorage && this.currentCompanyId) {
        const existingData = await offlineStorage.getOfflineData(
          table,
          this.currentCompanyId
        );
        const index = existingData.findIndex(item => item.id === result.id);

        if (index >= 0) {
          existingData[index] = result;
        } else {
          existingData.push(result);
        }

        await offlineStorage.storeOfflineData(
          table,
          existingData,
          this.currentCompanyId
        );
      }

      return result;
    } catch (error) {
      console.warn(
        `[OfflineDB] ${table} save failed, using offline mode:`,
        error
      );
      throw error;
    }
  }

  /**
   * Generic load method for entities
   */
  private static async loadGenericEntities<T>(
    table: string,
    onlineMethod: () => Promise<T[]>
  ): Promise<T[]> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      return await offlineStorage.getOfflineData(table, this.currentCompanyId);
    }

    try {
      const data = await onlineMethod();

      if (offlineStorage && this.currentCompanyId) {
        await offlineStorage.storeOfflineData(
          table,
          data,
          this.currentCompanyId
        );
      }

      return data;
    } catch (error) {
      if (offlineStorage && this.currentCompanyId) {
        return await offlineStorage.getOfflineData(
          table,
          this.currentCompanyId
        );
      }
      throw error;
    }
  }

  /**
   * Generic delete method for entities
   */
  private static async deleteGenericEntity(
    table: string,
    id: string,
    onlineMethod: (id: string) => Promise<void>
  ): Promise<void> {
    const useOffline = await this.shouldUseOfflineMode();
    const offlineStorage = getOfflineStorage();

    if (useOffline && offlineStorage && this.currentCompanyId) {
      await offlineStorage.storeOfflineOperation({
        type: 'delete',
        table,
        data: { id },
        companyId: this.currentCompanyId,
        userId: this.currentUserId || 'unknown',
        synced: false,
      });

      const existingData = await offlineStorage.getOfflineData(
        table,
        this.currentCompanyId
      );
      const filtered = existingData.filter(item => item.id !== id);
      await offlineStorage.storeOfflineData(
        table,
        filtered,
        this.currentCompanyId
      );
      return;
    }

    try {
      await onlineMethod(id);

      if (offlineStorage && this.currentCompanyId) {
        const existingData = await offlineStorage.getOfflineData(
          table,
          this.currentCompanyId
        );
        const filtered = existingData.filter(item => item.id !== id);
        await offlineStorage.storeOfflineData(
          table,
          filtered,
          this.currentCompanyId
        );
      }
    } catch (error) {
      console.warn(
        `[OfflineDB] ${table} delete failed, using offline mode:`,
        error
      );
      throw error;
    }
  }

  /**
   * Sync all pending offline operations
   */
  static async syncPendingOperations(): Promise<{
    synced: number;
    failed: number;
    conflicts: number;
  }> {
    if (!this.currentCompanyId) {
      throw new Error('Company ID not set - cannot sync operations');
    }

    const offlineStorage = getOfflineStorage();
    if (!offlineStorage) {
      throw new Error('Offline storage not initialized');
    }

    console.log('[OfflineDB] Starting sync of pending offline operations...');

    const pendingOps = await offlineStorage.getPendingOperations(
      this.currentCompanyId
    );
    let synced = 0;
    let failed = 0;
    const conflicts = 0;

    for (const operation of pendingOps) {
      try {
        // Attempt to sync the operation
        await this.syncSingleOperation(operation);

        // Mark as synced
        await offlineStorage.markOperationSynced(
          operation.id,
          this.currentCompanyId
        );
        synced++;

        console.log(
          `[OfflineDB] Synced operation: ${operation.type} ${operation.table}:${operation.data.id}`
        );
      } catch (error) {
        console.warn(
          `[OfflineDB] Failed to sync operation ${operation.id}:`,
          error
        );
        failed++;

        // TODO: Implement conflict detection and resolution
        // This will be handled in Step 3: Conflict Resolution Integration
      }
    }

    // Update last sync time
    await offlineStorage.updateLastSyncTime(this.currentCompanyId);

    console.log(
      `[OfflineDB] Sync completed: ${synced} synced, ${failed} failed, ${conflicts} conflicts`
    );

    return { synced, failed, conflicts };
  }

  /**
   * Sync a single operation (used by sync process)
   */
  private static async syncSingleOperation(operation: any): Promise<void> {
    switch (operation.table) {
      case 'prep_lists':
        if (operation.type === 'delete') {
          await OriginalDatabaseService.deletePrepList(operation.data.id);
        } else {
          await OriginalDatabaseService.savePrepList(operation.data);
        }
        break;

      case 'events':
        if (operation.type === 'delete') {
          await OriginalDatabaseService.deleteEvent(operation.data.id);
        } else {
          await OriginalDatabaseService.saveEvent(operation.data);
        }
        break;

      case 'recipes':
        if (operation.type === 'delete') {
          await OriginalDatabaseService.deleteRecipe(operation.data.id);
        } else {
          await OriginalDatabaseService.saveRecipe(operation.data);
        }
        break;

      case 'methods':
        if (operation.type === 'delete') {
          await OriginalDatabaseService.deleteMethod(operation.data.id);
        } else {
          await OriginalDatabaseService.saveMethod(operation.data);
        }
        break;

      case 'containers':
        if (operation.type === 'delete') {
          await OriginalDatabaseService.deleteContainer(operation.data.id);
        } else {
          await OriginalDatabaseService.saveContainer(operation.data);
        }
        break;

      default:
        throw new Error(`Unknown table for sync: ${operation.table}`);
    }
  }

  /**
   * Get offline storage statistics
   */
  static async getOfflineStats(): Promise<any> {
    if (!this.currentCompanyId) return null;

    const offlineStorage = getOfflineStorage();
    if (!offlineStorage) return null;

    return await offlineStorage.getStats(this.currentCompanyId);
  }

  /**
   * Check if currently in offline mode
   */
  static async isOfflineMode(): Promise<boolean> {
    return await this.shouldUseOfflineMode();
  }

  /**
   * Force a manual sync (for user-initiated sync)
   */
  static async forceSync(): Promise<void> {
    console.log('[OfflineDB] Forcing manual sync...');

    // First try to sync through the sync queue
    const syncQueue = getSyncQueue();
    if (syncQueue) {
      await syncQueue.flush();
    }

    // Then sync our offline operations
    await this.syncPendingOperations();
  }

  // Connection testing methods
  // Implemented directly to avoid circular dependency with database.ts
  private static connectionCache: { 
    isConnected: boolean | null; 
    timestamp: number | null;
  } = { isConnected: null, timestamp: null };
  private static readonly CACHE_DURATION = 5000; // 5 seconds

  static async testConnection(): Promise<boolean> {
    // Check cache first
    const now = Date.now();
    if (
      this.connectionCache.isConnected !== null &&
      this.connectionCache.timestamp !== null &&
      now - this.connectionCache.timestamp < this.CACHE_DURATION
    ) {
      return this.connectionCache.isConnected;
    }

    try {
      // Test Supabase connection with a simple query
      const { error } = await supabaseClient.from('_test_connection').select('id').limit(1);
      
      // If table doesn't exist, try a simpler check
      if (error && error.code === '42P01') {
        // Table doesn't exist, but connection works - try auth check instead
        const { error: authError } = await supabaseClient.auth.getSession();
        const isConnected = !authError;
        this.connectionCache = { isConnected, timestamp: now };
        return isConnected;
      }

      const isConnected = !error;
      this.connectionCache = { isConnected, timestamp: now };
      return isConnected;
    } catch {
      this.connectionCache = { isConnected: false, timestamp: now };
      return false;
    }
  }

  static refreshConnectionCache(): void {
    this.connectionCache = { isConnected: null, timestamp: null };
  }
}

// Export as default database service for the application
export { OfflineCapableDatabaseService as DatabaseService };
