/**
 * Enhanced Offline Storage System for Chef Prep Application
 * Extends existing localStorage retry queue with IndexedDB and service worker integration
 * Building on Task 1.3 sync infrastructure for robust offline capability
 */

interface OfflineStorageConfig {
  dbName: string;
  dbVersion: number;
  enableIndexedDB: boolean;
  enableServiceWorker: boolean;
  maxOfflineAge: number; // Max age for offline data in ms
  companyId?: string;
  userId?: string;
}

interface OfflineOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  table: string;
  data: any;
  timestamp: number;
  companyId: string;
  userId: string;
  localId?: string; // For optimistic updates
  synced: boolean;
  conflictData?: any; // Store original for conflict resolution
}

interface OfflineData {
  prepLists: any[];
  events: any[];
  recipes: any[];
  methods: any[];
  containers: any[];
  lastSync: number;
  operations: OfflineOperation[];
  companyId: string;
}

/**
 * Enhanced offline storage service with IndexedDB and localStorage fallback
 */
export class OfflineStorageService {
  private config: OfflineStorageConfig;
  private db: IDBDatabase | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;

  constructor(config: Partial<OfflineStorageConfig> = {}) {
    this.config = {
      dbName: 'ChefPrepOffline',
      dbVersion: 3, // Incremented to force schema upgrade
      enableIndexedDB: true,
      enableServiceWorker: true,
      maxOfflineAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      ...config,
    };
  }

  /**
   * Initialize offline storage system
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this._initialize();
    await this.initPromise;
  }

  private async _initialize(): Promise<void> {
    try {
      console.log('[OfflineStorage] Initializing enhanced offline storage...');

      // Initialize IndexedDB if supported and enabled
      if (this.config.enableIndexedDB && 'indexedDB' in window) {
        await this.initIndexedDB();
      }

      // Initialize service worker caching if enabled
      if (this.config.enableServiceWorker && 'serviceWorker' in navigator) {
        await this.initServiceWorkerCaching();
      }

      // Clean up old offline data (AFTER IndexedDB is initialized)
      // Only run cleanup if DB is ready to avoid "NotFoundError"
      if (this.db) {
        await this.cleanupOldData();
      }

      this.isInitialized = true;
      console.log(
        '[OfflineStorage] Enhanced offline storage initialized successfully'
      );
    } catch (error) {
      console.error('[OfflineStorage] Failed to initialize:', error);
      // Fall back to localStorage only
      this.config.enableIndexedDB = false;
      this.config.enableServiceWorker = false;
      this.isInitialized = true;
    }
  }

  /**
   * Initialize IndexedDB for robust offline storage
   */
  private async initIndexedDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.config.dbName, this.config.dbVersion);

      request.onerror = () => {
        console.error(
          '[OfflineStorage] IndexedDB failed to open:',
          request.error
        );
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('[OfflineStorage] IndexedDB initialized successfully');
        resolve();
      };

      request.onupgradeneeded = event => {
        const db = (event.target as IDBOpenDBRequest).result;

        console.log('[OfflineStorage] Starting IndexedDB schema upgrade...');

        // Define all required stores
        const storeNames = [
          'containers',
          'events',
          'methods',
          'operations',
          'prepLists',
          'recipes',
          'metadata',
        ];

        // Create stores BEFORE trying to use them
        for (const storeName of storeNames) {
          if (!db.objectStoreNames.contains(storeName)) {
            const store = db.createObjectStore(storeName, {
              keyPath: 'id',
              autoIncrement: true,
            });

            console.log(`[OfflineStorage] Created object store: ${storeName}`);

            // Add indices for querying (except metadata)
            if (storeName !== 'metadata') {
              store.createIndex('companyId', 'companyId', { unique: false });
              store.createIndex('timestamp', 'timestamp', { unique: false });
            }

            // Add operation-specific indices
            if (storeName === 'operations') {
              store.createIndex('synced', 'synced', { unique: false });
              store.createIndex('type', 'type', { unique: false });
            }
          } else {
            console.log(`[OfflineStorage] Object store already exists: ${storeName}`);
          }
        }

        console.log('[OfflineStorage] IndexedDB schema upgrade complete');
      };
    });
  }

  /**
   * Initialize service worker for data caching
   */
  private async initServiceWorkerCaching(): Promise<void> {
    try {
      if ('serviceWorker' in navigator) {
        // Check if service worker is already registered
        const registration = await navigator.serviceWorker.getRegistration();

        if (registration) {
          console.log(
            '[OfflineStorage] Service worker already registered for offline caching'
          );

          // Send configuration to service worker
          if (registration.active) {
            registration.active.postMessage({
              type: 'CONFIGURE_OFFLINE',
              config: {
                maxOfflineAge: this.config.maxOfflineAge,
                companyId: this.config.companyId,
              },
            });
          }
        } else {
          console.log(
            '[OfflineStorage] No service worker found - offline caching will use IndexedDB only'
          );
        }
      }
    } catch (error) {
      console.warn(
        '[OfflineStorage] Service worker initialization failed:',
        error
      );
    }
  }

  /**
   * Store data offline with company isolation
   */
  async storeOfflineData(
    table: string,
    data: any[],
    companyId: string
  ): Promise<void> {
    await this.initialize();

    const timestamp = Date.now();
    const enhancedData = data.map(item => ({
      ...item,
      companyId,
      offlineTimestamp: timestamp,
      offlineVersion: 1,
    }));

    // Store in IndexedDB if available
    if (this.db) {
      await this.storeInIndexedDB(table, enhancedData);
    }

    // Always store in localStorage as fallback
    await this.storeInLocalStorage(table, enhancedData, companyId);

    console.log(
      `[OfflineStorage] Stored ${enhancedData.length} ${table} items offline for company ${companyId}`
    );
  }

  /**
   * Store in IndexedDB
   */
  private async storeInIndexedDB(table: string, data: any[]): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([table], 'readwrite');
      const store = transaction.objectStore(table);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);

      // Clear existing data for this table
      const clearRequest = store.clear();

      clearRequest.onsuccess = () => {
        // Add new data
        data.forEach(item => {
          store.add(item);
        });
      };
    });
  }

  /**
   * Store in localStorage with company isolation
   */
  private async storeInLocalStorage(
    table: string,
    data: any[],
    companyId: string
  ): Promise<void> {
    try {
      const key = `offline_${table}_${companyId}`;
      const offlineData = {
        data,
        timestamp: Date.now(),
        companyId,
      };

      localStorage.setItem(key, JSON.stringify(offlineData));
    } catch (error) {
      console.error(
        `[OfflineStorage] Failed to store ${table} in localStorage:`,
        error
      );

      // If storage is full, try to clean up old data
      await this.cleanupOldData();

      // Retry once
      try {
        const key = `offline_${table}_${companyId}`;
        localStorage.setItem(
          key,
          JSON.stringify({ data, timestamp: Date.now(), companyId })
        );
      } catch (retryError) {
        console.error(
          `[OfflineStorage] Retry failed for ${table}:`,
          retryError
        );
      }
    }
  }

  /**
   * Retrieve offline data with company filtering
   */
  async getOfflineData(table: string, companyId: string): Promise<any[]> {
    await this.initialize();

    let data: any[] = [];

    // Try IndexedDB first
    if (this.db) {
      data = await this.getFromIndexedDB(table, companyId);
    }

    // Fallback to localStorage
    if (data.length === 0) {
      data = await this.getFromLocalStorage(table, companyId);
    }

    // Filter out expired data
    const maxAge = this.config.maxOfflineAge;
    const now = Date.now();

    return data.filter(item => {
      const age = now - (item.offlineTimestamp || 0);
      return age < maxAge;
    });
  }

  /**
   * Get data from IndexedDB
   */
  private async getFromIndexedDB(
    table: string,
    companyId: string
  ): Promise<any[]> {
    if (!this.db) return [];

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([table], 'readonly');
      const store = transaction.objectStore(table);
      const index = store.index('companyId');
      const request = index.getAll(companyId);

      request.onsuccess = () => {
        resolve(request.result || []);
      };

      request.onerror = () => {
        console.warn(
          `[OfflineStorage] Failed to get ${table} from IndexedDB:`,
          request.error
        );
        resolve([]);
      };
    });
  }

  /**
   * Get data from localStorage
   */
  private async getFromLocalStorage(
    table: string,
    companyId: string
  ): Promise<any[]> {
    try {
      const key = `offline_${table}_${companyId}`;
      const stored = localStorage.getItem(key);

      if (!stored) return [];

      const parsed = JSON.parse(stored);

      // Check if data is too old
      const age = Date.now() - parsed.timestamp;
      if (age > this.config.maxOfflineAge) {
        localStorage.removeItem(key);
        return [];
      }

      return parsed.data || [];
    } catch (error) {
      console.warn(
        `[OfflineStorage] Failed to get ${table} from localStorage:`,
        error
      );
      return [];
    }
  }

  /**
   * Store offline operation for later sync
   */
  async storeOfflineOperation(
    operation: Omit<OfflineOperation, 'id' | 'timestamp'>
  ): Promise<string> {
    await this.initialize();

    const fullOperation: OfflineOperation = {
      ...operation,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };

    // Store in IndexedDB
    if (this.db) {
      await this.storeOperationInIndexedDB(fullOperation);
    }

    // Store in localStorage (integrating with existing sync queue)
    await this.storeOperationInLocalStorage(fullOperation);

    console.log(
      `[OfflineStorage] Stored offline operation: ${fullOperation.type} ${fullOperation.table}`
    );
    return fullOperation.id;
  }

  /**
   * Store operation in IndexedDB
   */
  private async storeOperationInIndexedDB(
    operation: OfflineOperation
  ): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['operations'], 'readwrite');
      const store = transaction.objectStore('operations');

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);

      store.add(operation);
    });
  }

  /**
   * Store operation in localStorage and sync with existing sync queue
   */
  private async storeOperationInLocalStorage(
    operation: OfflineOperation
  ): Promise<void> {
    try {
      // Store in our offline operations list
      const key = `offline_operations_${operation.companyId}`;
      const existing = localStorage.getItem(key);
      const operations = existing ? JSON.parse(existing) : [];

      operations.push(operation);
      localStorage.setItem(key, JSON.stringify(operations));

      // Integrate with existing sync queue from Task 1.3
      const { getSyncQueue } = await import('./syncQueue');
      const syncQueue = getSyncQueue();

      if (syncQueue) {
        // Add to sync queue for automatic retry
        syncQueue.enqueue(
          operation.table,
          operation.type as any,
          operation.data,
          operation.conflictData,
          'normal',
          operation.userId,
          operation.companyId
        );
      }
    } catch (error) {
      console.error(
        '[OfflineStorage] Failed to store operation in localStorage:',
        error
      );
    }
  }

  /**
   * Get pending offline operations
   */
  async getPendingOperations(companyId: string): Promise<OfflineOperation[]> {
    await this.initialize();

    let operations: OfflineOperation[] = [];

    // Get from IndexedDB
    if (this.db) {
      operations = await this.getOperationsFromIndexedDB(companyId);
    }

    // Get from localStorage
    const localOperations = await this.getOperationsFromLocalStorage(companyId);

    // Merge and deduplicate
    const allOperations = [...operations, ...localOperations];
    const uniqueOperations = allOperations.filter(
      (op, index, arr) => arr.findIndex(o => o.id === op.id) === index
    );

    return uniqueOperations.filter(op => !op.synced);
  }

  /**
   * Get operations from IndexedDB
   */
  private async getOperationsFromIndexedDB(
    companyId: string
  ): Promise<OfflineOperation[]> {
    if (!this.db) return [];

    return new Promise(resolve => {
      const transaction = this.db!.transaction(['operations'], 'readonly');
      const store = transaction.objectStore('operations');
      const index = store.index('companyId');
      const request = index.getAll(companyId);

      request.onsuccess = () => {
        resolve(request.result || []);
      };

      request.onerror = () => {
        console.warn(
          '[OfflineStorage] Failed to get operations from IndexedDB:',
          request.error
        );
        resolve([]);
      };
    });
  }

  /**
   * Get operations from localStorage
   */
  private async getOperationsFromLocalStorage(
    companyId: string
  ): Promise<OfflineOperation[]> {
    try {
      const key = `offline_operations_${companyId}`;
      const stored = localStorage.getItem(key);

      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn(
        '[OfflineStorage] Failed to get operations from localStorage:',
        error
      );
      return [];
    }
  }

  /**
   * Mark operation as synced
   */
  async markOperationSynced(
    operationId: string,
    companyId: string
  ): Promise<void> {
    await this.initialize();

    // Update in IndexedDB
    if (this.db) {
      await this.updateOperationInIndexedDB(operationId, { synced: true });
    }

    // Update in localStorage
    await this.updateOperationInLocalStorage(operationId, companyId, {
      synced: true,
    });
  }

  /**
   * Update operation in IndexedDB
   */
  private async updateOperationInIndexedDB(
    operationId: string,
    updates: Partial<OfflineOperation>
  ): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['operations'], 'readwrite');
      const store = transaction.objectStore('operations');

      const getRequest = store.get(operationId);

      getRequest.onsuccess = () => {
        const operation = getRequest.result;
        if (operation) {
          const updated = { ...operation, ...updates };
          const putRequest = store.put(updated);

          putRequest.onsuccess = () => resolve();
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          resolve(); // Operation not found
        }
      };

      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  /**
   * Update operation in localStorage
   */
  private async updateOperationInLocalStorage(
    operationId: string,
    companyId: string,
    updates: Partial<OfflineOperation>
  ): Promise<void> {
    try {
      const key = `offline_operations_${companyId}`;
      const stored = localStorage.getItem(key);

      if (!stored) return;

      const operations = JSON.parse(stored);
      const index = operations.findIndex(
        (op: OfflineOperation) => op.id === operationId
      );

      if (index >= 0) {
        operations[index] = { ...operations[index], ...updates };
        localStorage.setItem(key, JSON.stringify(operations));
      }
    } catch (error) {
      console.warn(
        '[OfflineStorage] Failed to update operation in localStorage:',
        error
      );
    }
  }

  /**
   * Clean up old offline data
   */
  async cleanupOldData(): Promise<void> {
    const maxAge = this.config.maxOfflineAge;
    const now = Date.now();

    // Clean up localStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('offline_')) {
        try {
          const data = JSON.parse(localStorage.getItem(key) || '{}');
          if (data.timestamp && now - data.timestamp > maxAge) {
            keysToRemove.push(key);
          }
        } catch (error) {
          // Invalid data, remove it
          keysToRemove.push(key);
        }
      }
    }

    keysToRemove.forEach(key => localStorage.removeItem(key));

    if (keysToRemove.length > 0) {
      console.log(
        `[OfflineStorage] Cleaned up ${keysToRemove.length} old offline data entries`
      );
    }

    // Clean up IndexedDB (if available)
    if (this.db) {
      await this.cleanupIndexedDB(maxAge);
    }
  }

  /**
   * Clean up old data from IndexedDB
   */
  private async cleanupIndexedDB(maxAge: number): Promise<void> {
    if (!this.db) return;

    const now = Date.now();
    const stores = [
      'prepLists',
      'events',
      'recipes',
      'methods',
      'containers',
      'operations',
    ];

    for (const storeName of stores) {
      // Skip if store doesn't exist (during initial setup)
      if (!this.db.objectStoreNames.contains(storeName)) {
        console.warn(
          `[OfflineStorage] Skipping cleanup, store not found: ${storeName}`
        );
        continue;
      }

      try {
        await new Promise<void>((resolve, reject) => {
          const transaction = this.db!.transaction([storeName], 'readwrite');
          const store = transaction.objectStore(storeName); // Fixed: was hardcoded to 'operations'
          const index = store.index('timestamp');

          // Get all records older than maxAge
          const range = IDBKeyRange.upperBound(now - maxAge);
          const request = index.openCursor(range);

          request.onsuccess = event => {
            const cursor = (event.target as IDBRequest).result;
            if (cursor) {
              cursor.delete();
              cursor.continue();
            } else {
              resolve();
            }
          };

          request.onerror = () => reject(request.error);
        });
      } catch (error) {
        console.warn(`[OfflineStorage] Failed to cleanup ${storeName}:`, error);
      }
    }
  }

  /**
   * Check if device is online
   */
  isOnline(): boolean {
    return navigator.onLine;
  }

  /**
   * Get offline storage statistics
   */
  async getStats(companyId: string): Promise<{
    offlineDataSize: number;
    pendingOperations: number;
    lastSync: number;
    storageMethod: 'indexeddb' | 'localstorage';
  }> {
    await this.initialize();

    const pendingOps = await this.getPendingOperations(companyId);

    // Calculate approximate storage size
    let dataSize = 0;
    const tables = ['prepLists', 'events', 'recipes', 'methods', 'containers'];

    for (const table of tables) {
      const data = await this.getOfflineData(table, companyId);
      dataSize += JSON.stringify(data).length;
    }

    return {
      offlineDataSize: dataSize,
      pendingOperations: pendingOps.length,
      lastSync: this.getLastSyncTime(companyId),
      storageMethod: this.db ? 'indexeddb' : 'localstorage',
    };
  }

  /**
   * Get last sync time
   */
  private getLastSyncTime(companyId: string): number {
    try {
      const key = `last_sync_${companyId}`;
      const stored = localStorage.getItem(key);
      return stored ? parseInt(stored) : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Update last sync time
   */
  async updateLastSyncTime(companyId: string): Promise<void> {
    const key = `last_sync_${companyId}`;
    localStorage.setItem(key, Date.now().toString());
  }
}

// Global instance
let globalOfflineStorage: OfflineStorageService | null = null;

/**
 * Create enhanced offline storage service
 */
export function createOfflineStorage(
  config?: Partial<OfflineStorageConfig>
): OfflineStorageService {
  globalOfflineStorage = new OfflineStorageService(config);
  return globalOfflineStorage;
}

/**
 * Get global offline storage instance
 */
export function getOfflineStorage(): OfflineStorageService | null {
  return globalOfflineStorage;
}

/**
 * Initialize offline storage for company
 */
export async function initializeOfflineStorage(
  companyId: string,
  userId: string
): Promise<OfflineStorageService> {
  const config = {
    companyId,
    userId,
    enableIndexedDB: true,
    enableServiceWorker: true,
  };

  const storage = createOfflineStorage(config);
  await storage.initialize();

  console.log(
    `[OfflineStorage] Initialized for company ${companyId}, user ${userId}`
  );
  return storage;
}
