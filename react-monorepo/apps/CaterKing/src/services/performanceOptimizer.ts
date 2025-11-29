import { TaskAssignment } from '@react-monorepo/shared/types';
import { RealTimeTaskDatabase } from './realTimeTaskDatabase';

export interface PerformanceMetrics {
  responseTime: number;
  throughput: number;
  errorRate: number;
  memoryUsage: number;
  cacheHitRate: number;
  connectionLatency: number;
}

export interface OptimizationConfig {
  enableCaching: boolean;
  cacheSize: number;
  batchSize: number;
  debounceMs: number;
  maxRetries: number;
  connectionPoolSize: number;
  enableCompression: boolean;
  enablePrefetching: boolean;
}

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
}

/**
 * Performance optimization service for real-time task tracking
 * Restored from legacy PrepChefApp implementation and adapted to Nx path mappings.
 */
export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer;
  private cache = new Map<string, CacheEntry<any>>();
  private metrics: PerformanceMetrics = {
    responseTime: 0,
    throughput: 0,
    errorRate: 0,
    memoryUsage: 0,
    cacheHitRate: 0,
    connectionLatency: 0,
  };
  private config: OptimizationConfig = {
    enableCaching: true,
    cacheSize: 1000,
    batchSize: 50,
    debounceMs: 100,
    maxRetries: 3,
    connectionPoolSize: 10,
    enableCompression: true,
    enablePrefetching: true,
  };
  private pendingUpdates = new Map<string, { data: any; timestamp: number }>();
  private updateQueue: Array<{ taskId: string; eventId: string; updates: Partial<TaskAssignment> }> = [];
  private isProcessingQueue = false;

  static getInstance(): PerformanceOptimizer {
    if (!PerformanceOptimizer.instance) {
      PerformanceOptimizer.instance = new PerformanceOptimizer();
    }
    return PerformanceOptimizer.instance;
  }

  /**
   * Optimized task progress update with batching and caching
   */
  async updateTaskProgressOptimized(
    taskId: string,
    eventId: string,
    progressPercentage: number,
    status: TaskAssignment['status'],
    userId: string,
    estimatedTimeRemaining?: number
  ): Promise<boolean> {
    const startTime = performance.now();
    const cacheKey = `progress-${taskId}-${eventId}`;

    try {
      // Check cache first
      if (this.config.enableCaching) {
        const cached = this.getFromCache<TaskAssignment>(cacheKey);
        if (cached && this.isRecentUpdate(cached.timestamp)) {
          this.metrics.cacheHitRate = (this.metrics.cacheHitRate + 1) / 2;
          return true;
        }
      }

      // Add to update queue for batching
      this.updateQueue.push({
        taskId,
        eventId,
        updates: {
          progressPercentage,
          status,
          estimatedTimeRemaining,
          statusTimestamp: new Date().toISOString(),
          lastModifiedBy: userId,
        },
      });

      // Process queue if it's time
      if (this.updateQueue.length >= this.config.batchSize) {
        await this.processUpdateQueue();
      }

      // Update cache
      if (this.config.enableCaching) {
        this.setCache(cacheKey, {
          taskId,
          eventId,
          progressPercentage,
          status,
          estimatedTimeRemaining,
          statusTimestamp: new Date().toISOString(),
          lastModifiedBy: userId,
        });
      }

      // Update metrics
      const responseTime = performance.now() - startTime;
      this.updateMetrics(responseTime, true);

      return true;
    } catch (error) {
      this.updateMetrics(performance.now() - startTime, false);
      return false;
    }
  }

  /**
   * Process batched updates for better performance
   */
  private async processUpdateQueue(): Promise<void> {
    if (this.isProcessingQueue || this.updateQueue.length === 0) return;

    this.isProcessingQueue = true;
    const startTime = performance.now();

    try {
      // Group updates by event for efficient database operations
      const updatesByEvent = new Map<string, Array<typeof this.updateQueue[0]>>();

      for (const update of this.updateQueue) {
        if (!updatesByEvent.has(update.eventId)) {
          updatesByEvent.set(update.eventId, []);
        }
        updatesByEvent.get(update.eventId)!.push(update);
      }

      // Process each event's updates
      const promises = Array.from(updatesByEvent.entries()).map(async ([eventId, updates]) => {
        return this.processEventUpdates(eventId, updates);
      });

      await Promise.all(promises);

      // Clear processed updates
      this.updateQueue = [];

      // Update metrics
      const processingTime = performance.now() - startTime;
      this.metrics.throughput = this.updateQueue.length / (processingTime / 1000);
    } finally {
      this.isProcessingQueue = false;
    }
  }

  /**
   * Process updates for a specific event
   */
  private async processEventUpdates(
    eventId: string,
    updates: Array<{ taskId: string; eventId: string; updates: Partial<TaskAssignment> }>
  ): Promise<void> {
    for (const update of updates) {
      await RealTimeTaskDatabase.updateTaskProgress(
        update.taskId,
        update.eventId,
        update.updates.progressPercentage || 0,
        update.updates.status || 'pending',
        update.updates.lastModifiedBy || 'system',
        update.updates.estimatedTimeRemaining
      );
    }
  }

  /**
   * Optimized task assignment with connection pooling
   */
  async assignTaskOptimized(
    taskId: string,
    eventId: string,
    assignedTo: string,
    userId: string,
    priority: 'low' | 'medium' | 'high' = 'medium'
  ): Promise<boolean> {
    const startTime = performance.now();
    const cacheKey = `assignment-${taskId}-${eventId}`;

    try {
      // Check cache first
      if (this.config.enableCaching) {
        const cached = this.getFromCache<TaskAssignment>(cacheKey);
        if (cached && cached.data.assignedTo === assignedTo) {
          this.metrics.cacheHitRate = (this.metrics.cacheHitRate + 1) / 2;
          return true;
        }
      }

      // Execute assignment with retry logic
      let success = false;
      let retries = 0;

      while (!success && retries < this.config.maxRetries) {
        try {
          success = await RealTimeTaskDatabase.assignTask(
            taskId,
            eventId,
            assignedTo,
            userId,
            priority,
            30
          );
        } catch (error) {
          retries++;
          if (retries >= this.config.maxRetries) {
            throw error;
          }
          // Exponential backoff
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 100));
        }
      }

      // Update cache
      if (success && this.config.enableCaching) {
        this.setCache(cacheKey, {
          taskId,
          eventId,
          assignedTo,
          priority,
          assignedAt: new Date().toISOString(),
        } as any);
      }

      // Update metrics
      const responseTime = performance.now() - startTime;
      this.updateMetrics(responseTime, success);

      return success;
    } catch (error) {
      this.updateMetrics(performance.now() - startTime, false);
      return false;
    }
  }

  /**
   * Prefetch related data for better performance
   */
  async prefetchTaskData(eventId: string, userId: string): Promise<void> {
    if (!this.config.enablePrefetching) return;

    try {
      // Prefetch task assignments for the event
      const tasks = await RealTimeTaskDatabase.getTaskAssignmentsForEvent(eventId);

      // Cache the prefetched data
      const cacheKey = `event-tasks-${eventId}`;
      this.setCache(cacheKey, tasks);

      // Prefetch user-specific tasks
      const userTasks = await RealTimeTaskDatabase.getTasksForUser(userId);
      const userCacheKey = `user-tasks-${userId}`;
      this.setCache(userCacheKey, userTasks);
    } catch (error) {
      // Swallow errors to avoid impacting UI
    }
  }

  /**
   * Cache management
   */
  private getFromCache<T>(key: string): CacheEntry<T> | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    // Check TTL
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    // Update access count
    entry.accessCount++;
    return entry;
  }

  private setCache<T>(key: string, data: T, ttl: number = 300000): void {
    // Implement LRU eviction if cache is full
    if (this.cache.size >= this.config.cacheSize) {
      this.evictLeastRecentlyUsed();
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
      accessCount: 1,
    });
  }

  private evictLeastRecentlyUsed(): void {
    let oldestKey = '';
    let oldestTime = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  private isRecentUpdate(timestamp: number): boolean {
    return Date.now() - timestamp < this.config.debounceMs;
  }

  /**
   * Update performance metrics
   */
  private updateMetrics(responseTime: number, success: boolean): void {
    this.metrics.responseTime = (this.metrics.responseTime + responseTime) / 2;
    this.metrics.errorRate = success
      ? Math.max(0, this.metrics.errorRate - 0.01)
      : Math.min(1, this.metrics.errorRate + 0.01);

    // Update memory usage
    this.metrics.memoryUsage = this.estimateMemoryUsage();
  }

  private estimateMemoryUsage(): number {
    let totalSize = 0;
    for (const entry of this.cache.values()) {
      totalSize += JSON.stringify(entry.data).length;
    }
    return totalSize;
  }

  /**
   * Get current performance metrics
   */
  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  /**
   * Update optimization configuration
   */
  updateConfig(newConfig: Partial<OptimizationConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    size: number;
    maxSize: number;
    hitRate: number;
    memoryUsage: number;
  } {
    return {
      size: this.cache.size,
      maxSize: this.config.cacheSize,
      hitRate: this.metrics.cacheHitRate,
      memoryUsage: this.metrics.memoryUsage,
    };
  }

  /**
   * Force process pending updates
   */
  async flushUpdates(): Promise<void> {
    if (this.updateQueue.length > 0) {
      await this.processUpdateQueue();
    }
  }

  /**
   * Optimize database queries
   */
  async optimizeDatabaseQueries(): Promise<void> {
    // Placeholder for database-specific optimizations
  }

  /**
   * Monitor and auto-tune performance
   */
  async autoTune(): Promise<void> {
    const metrics = this.getMetrics();

    // Auto-adjust batch size based on throughput
    if (metrics.throughput > 100) {
      this.config.batchSize = Math.min(100, this.config.batchSize + 10);
    } else if (metrics.throughput < 50) {
      this.config.batchSize = Math.max(10, this.config.batchSize - 5);
    }

    // Auto-adjust cache size based on hit rate
    if (metrics.cacheHitRate > 0.8) {
      this.config.cacheSize = Math.min(2000, this.config.cacheSize + 100);
    } else if (metrics.cacheHitRate < 0.5) {
      this.config.cacheSize = Math.max(100, this.config.cacheSize - 50);
    }

    // Auto-adjust debounce based on response time
    if (metrics.responseTime > 200) {
      this.config.debounceMs = Math.min(500, this.config.debounceMs + 50);
    } else if (metrics.responseTime < 50) {
      this.config.debounceMs = Math.max(50, this.config.debounceMs - 25);
    }
  }
}



