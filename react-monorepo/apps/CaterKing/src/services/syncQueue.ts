/**
 * Robust Sync Queue System for handling failed operations and recovery
 * Addresses the 0% recovery success rate by implementing intelligent retry logic
 */

export interface QueuedOperation {
  id: string;
  table: string;
  operation: 'insert' | 'update' | 'delete';
  data: any;
  originalData?: any; // For rollback
  timestamp: number;
  retryCount: number;
  maxRetries: number;
  lastError?: string;
  priority: 'high' | 'normal' | 'low';
  userId?: string;
  companyId?: string;
}

export interface SyncQueueOptions {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  concurrentOperations: number;
  persistToLocalStorage: boolean;
}

export interface SyncStats {
  queued: number;
  processing: number;
  succeeded: number;
  failed: number;
  retryRate: number;
  avgRetryDelay: number;
}

/**
 * Advanced sync queue with exponential backoff and intelligent retry
 */
export class SyncQueue {
  private queue: Map<string, QueuedOperation> = new Map();
  private processing: Set<string> = new Set();
  private stats: SyncStats = {
    queued: 0,
    processing: 0,
    succeeded: 0,
    failed: 0,
    retryRate: 0,
    avgRetryDelay: 0,
  };

  private options: SyncQueueOptions;
  private processingTimer: NodeJS.Timeout | null = null;
  private storageKey = 'prep_chef_sync_queue';

  constructor(options: Partial<SyncQueueOptions> = {}) {
    this.options = {
      maxRetries: 5,
      baseDelay: 1000, // 1 second
      maxDelay: 30000, // 30 seconds
      concurrentOperations: 3,
      persistToLocalStorage: true,
      ...options,
    };

    this.loadFromStorage();
    this.startProcessing();
  }

  /**
   * Add operation to sync queue
   */
  enqueue(
    table: string,
    operation: 'insert' | 'update' | 'delete',
    data: any,
    originalData?: any,
    priority: 'high' | 'normal' | 'low' = 'normal',
    userId?: string,
    companyId?: string
  ): string {
    const id = crypto.randomUUID();
    const queuedOp: QueuedOperation = {
      id,
      table,
      operation,
      data,
      originalData,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: this.options.maxRetries,
      priority,
      userId,
      companyId,
    };

    this.queue.set(id, queuedOp);
    this.stats.queued++;

    if (this.options.persistToLocalStorage) {
      this.saveToStorage();
    }

    console.log(`[SyncQueue] Enqueued ${operation} for ${table}:`, id);
    return id;
  }

  /**
   * Process operations in queue with retry logic
   */
  private async processQueue(): Promise<void> {
    if (this.processing.size >= this.options.concurrentOperations) {
      return; // Already at max concurrent operations
    }

    // Get next operations to process (prioritize high priority and older operations)
    const operations = Array.from(this.queue.values())
      .filter(op => !this.processing.has(op.id))
      .sort((a, b) => {
        // Priority order: high > normal > low
        const priorityOrder = { high: 3, normal: 2, low: 1 };
        const priorityDiff =
          priorityOrder[b.priority] - priorityOrder[a.priority];
        if (priorityDiff !== 0) return priorityDiff;

        // If same priority, older operations first
        return a.timestamp - b.timestamp;
      })
      .slice(0, this.options.concurrentOperations - this.processing.size);

    // Process operations concurrently
    const processingPromises = operations.map(op => this.processOperation(op));
    await Promise.allSettled(processingPromises);
  }

  /**
   * Process individual operation with exponential backoff
   */
  private async processOperation(operation: QueuedOperation): Promise<void> {
    if (operation.retryCount >= operation.maxRetries) {
      console.error(
        `[SyncQueue] Max retries exceeded for operation:`,
        operation
      );
      this.stats.failed++;
      this.queue.delete(operation.id);
      this.saveToStorage();
      return;
    }

    this.processing.add(operation.id);
    this.stats.processing++;

    try {
      // Calculate retry delay with exponential backoff
      const delay = Math.min(
        this.options.baseDelay * Math.pow(2, operation.retryCount),
        this.options.maxDelay
      );

      if (operation.retryCount > 0) {
        console.log(
          `[SyncQueue] Retrying operation ${operation.id} (attempt ${operation.retryCount + 1}) after ${delay}ms`
        );
        await this.sleep(delay);
      }

      // Execute the operation
      await this.executeOperation(operation);

      // Success - remove from queue
      this.queue.delete(operation.id);
      this.stats.succeeded++;
      this.stats.queued = Math.max(0, this.stats.queued - 1);

      console.log(
        `[SyncQueue] Successfully processed operation:`,
        operation.id
      );
    } catch (error) {
      operation.retryCount++;
      operation.lastError =
        error instanceof Error ? error.message : String(error);

      console.warn(
        `[SyncQueue] Operation failed (retry ${operation.retryCount}/${operation.maxRetries}):`,
        {
          id: operation.id,
          error: operation.lastError,
        }
      );

      if (operation.retryCount >= operation.maxRetries) {
        this.stats.failed++;
        this.queue.delete(operation.id);
      }
    } finally {
      this.processing.delete(operation.id);
      this.stats.processing = Math.max(0, this.stats.processing - 1);
      this.saveToStorage();
    }
  }

  /**
   * Execute specific database operation
   */
  private async executeOperation(operation: QueuedOperation): Promise<void> {
    const { DatabaseService } = await import('../services/database');

    switch (operation.operation) {
      case 'insert':
      case 'update':
        switch (operation.table) {
          case 'prep_lists':
            await DatabaseService.savePrepList(operation.data);
            break;
          case 'events':
            await DatabaseService.saveEvent(operation.data);
            break;
          case 'recipes':
            await DatabaseService.saveRecipe(operation.data);
            break;
          case 'methods':
            await DatabaseService.saveMethod(operation.data);
            break;
          case 'containers':
            await DatabaseService.saveContainer(operation.data);
            break;
          default:
            throw new Error(
              `Unknown table for save operation: ${operation.table}`
            );
        }
        break;

      case 'delete':
        switch (operation.table) {
          case 'prep_lists':
            await DatabaseService.deletePrepList(operation.data.id);
            break;
          case 'events':
            await DatabaseService.deleteEvent(operation.data.id);
            break;
          case 'recipes':
            await DatabaseService.deleteRecipe(operation.data.id);
            break;
          case 'methods':
            await DatabaseService.deleteMethod(operation.data.id);
            break;
          case 'containers':
            await DatabaseService.deleteContainer(operation.data.id);
            break;
          default:
            throw new Error(
              `Unknown table for delete operation: ${operation.table}`
            );
        }
        break;

      default:
        throw new Error(`Unknown operation type: ${operation.operation}`);
    }
  }

  /**
   * Start background processing
   */
  private startProcessing(): void {
    this.processingTimer = setInterval(() => {
      this.processQueue().catch(error => {
        console.error('[SyncQueue] Error in background processing:', error);
      });
    }, 2000); // Process every 2 seconds
  }

  /**
   * Stop background processing
   */
  stop(): void {
    if (this.processingTimer) {
      clearInterval(this.processingTimer);
      this.processingTimer = null;
    }
  }

  /**
   * Force process all queued operations immediately
   */
  async flush(): Promise<void> {
    console.log('[SyncQueue] Flushing all queued operations...');

    const maxAttempts = 10;
    let attempts = 0;

    while (this.queue.size > 0 && attempts < maxAttempts) {
      await this.processQueue();
      await this.sleep(1000); // Wait 1 second between attempts
      attempts++;
    }

    if (this.queue.size > 0) {
      console.warn(
        `[SyncQueue] ${this.queue.size} operations remain after flush`
      );
    } else {
      console.log('[SyncQueue] All operations flushed successfully');
    }
  }

  /**
   * Remove operation from queue (cancel)
   */
  cancel(operationId: string): boolean {
    if (this.processing.has(operationId)) {
      console.warn(
        `[SyncQueue] Cannot cancel operation in progress: ${operationId}`
      );
      return false;
    }

    const removed = this.queue.delete(operationId);
    if (removed) {
      this.stats.queued = Math.max(0, this.stats.queued - 1);
      this.saveToStorage();
    }

    return removed;
  }

  /**
   * Retry failed operation immediately
   */
  async retryNow(operationId: string): Promise<boolean> {
    const operation = this.queue.get(operationId);
    if (!operation) return false;

    if (this.processing.has(operationId)) {
      console.warn(`[SyncQueue] Operation already in progress: ${operationId}`);
      return false;
    }

    // Reset retry count and process immediately
    operation.retryCount = 0;
    operation.lastError = undefined;

    try {
      await this.processOperation(operation);
      return true;
    } catch (error) {
      console.error(`[SyncQueue] Immediate retry failed:`, error);
      return false;
    }
  }

  /**
   * Get operations for specific table/record
   */
  getOperationsFor(table: string, recordId?: string): QueuedOperation[] {
    return Array.from(this.queue.values()).filter(op => {
      if (op.table !== table) return false;
      if (recordId && op.data?.id !== recordId) return false;
      return true;
    });
  }

  /**
   * Check if operation exists for record
   */
  hasPendingOperation(table: string, recordId: string): boolean {
    return this.getOperationsFor(table, recordId).length > 0;
  }

  /**
   * Get queue statistics
   */
  getStats(): SyncStats {
    // Update current stats
    this.stats.queued = this.queue.size;
    this.stats.processing = this.processing.size;

    // Calculate retry rate
    const totalOps =
      this.stats.succeeded + this.stats.failed + this.stats.queued;
    const retriedOps = Array.from(this.queue.values()).filter(
      op => op.retryCount > 0
    ).length;
    this.stats.retryRate = totalOps > 0 ? retriedOps / totalOps : 0;

    return { ...this.stats };
  }

  /**
   * Save queue to localStorage
   */
  private saveToStorage(): void {
    if (!this.options.persistToLocalStorage) return;

    try {
      const queueData = {
        operations: Array.from(this.queue.values()),
        stats: this.stats,
        timestamp: Date.now(),
      };
      localStorage.setItem(this.storageKey, JSON.stringify(queueData));
    } catch (error) {
      console.warn('[SyncQueue] Failed to save to localStorage:', error);
    }
  }

  /**
   * Load queue from localStorage
   */
  private loadFromStorage(): void {
    if (!this.options.persistToLocalStorage) return;

    try {
      const stored = localStorage.getItem(this.storageKey);
      if (!stored) return;

      const queueData = JSON.parse(stored);

      // Don't load operations older than 1 hour
      const maxAge = 60 * 60 * 1000;
      const now = Date.now();

      if (queueData.timestamp && now - queueData.timestamp > maxAge) {
        localStorage.removeItem(this.storageKey);
        return;
      }

      // Restore operations
      if (queueData.operations && Array.isArray(queueData.operations)) {
        for (const op of queueData.operations) {
          this.queue.set(op.id, op);
        }
      }

      // Restore stats
      if (queueData.stats) {
        this.stats = { ...this.stats, ...queueData.stats };
      }

      console.log(
        `[SyncQueue] Restored ${this.queue.size} operations from storage`
      );
    } catch (error) {
      console.warn('[SyncQueue] Failed to load from localStorage:', error);
      localStorage.removeItem(this.storageKey);
    }
  }

  /**
   * Clear all operations and stats
   */
  clear(): void {
    this.queue.clear();
    this.processing.clear();
    this.stats = {
      queued: 0,
      processing: 0,
      succeeded: 0,
      failed: 0,
      retryRate: 0,
      avgRetryDelay: 0,
    };

    if (this.options.persistToLocalStorage) {
      localStorage.removeItem(this.storageKey);
    }

    console.log('[SyncQueue] Cleared all operations');
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Global sync queue instance
let globalSyncQueue: SyncQueue | null = null;

export function createSyncQueue(
  options?: Partial<SyncQueueOptions>
): SyncQueue {
  globalSyncQueue = new SyncQueue(options);
  return globalSyncQueue;
}

export function getSyncQueue(): SyncQueue | null {
  return globalSyncQueue;
}
