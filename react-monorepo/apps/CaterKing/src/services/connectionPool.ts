// ConnectionPool provides connection pooling abstraction
// The actual Supabase client usage is handled by calling code

export interface ConnectionConfig {
  maxConnections: number;
  minConnections: number;
  connectionTimeout: number;
  idleTimeout: number;
  retryAttempts: number;
  retryDelay: number;
}

export interface ConnectionStats {
  active: number;
  idle: number;
  total: number;
  waiting: number;
  errors: number;
  avgResponseTime: number;
}

export interface PooledConnection {
  id: string;
  createdAt: number;
  lastUsed: number;
  isActive: boolean;
  responseTime: number;
  errorCount: number;
}

/**
 * Connection pool for optimizing database operations
 */
export class ConnectionPool {
  private connections: PooledConnection[] = [];
  private waitingQueue: Array<{
    resolve: (connection: PooledConnection) => void;
    reject: (error: Error) => void;
    timestamp: number;
  }> = [];
  private config: ConnectionConfig = {
    maxConnections: 10,
    minConnections: 2,
    connectionTimeout: 5000,
    idleTimeout: 300000, // 5 minutes
    retryAttempts: 3,
    retryDelay: 1000,
  };
  private stats: ConnectionStats = {
    active: 0,
    idle: 0,
    total: 0,
    waiting: 0,
    errors: 0,
    avgResponseTime: 0,
  };
  private cleanupInterval: NodeJS.Timeout | null = null;
  private isInitialized = false;

  static getInstance(): ConnectionPool {
    // Create new instance each time to avoid circular dependencies
    return new ConnectionPool();
  }

  constructor() {
    // Delay initialization to avoid circular dependencies
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        if (!this.isInitialized) {
          this.initializePool();
          this.startCleanup();
          this.isInitialized = true;
        }
      }, 100);
    }
  }

  /**
   * Initialize the connection pool
   */
  private initializePool(): void {
    // Create minimum connections
    for (let i = 0; i < this.config.minConnections; i++) {
      this.createConnection();
    }
  }

  /**
   * Create a new connection
   */
  private createConnection(): PooledConnection {
    const connection: PooledConnection = {
      id: `conn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      isActive: false,
      responseTime: 0,
      errorCount: 0,
    };

    this.connections.push(connection);
    this.stats.total = this.connections.length;
    this.stats.idle++;

    return connection;
  }

  /**
   * Get a connection from the pool
   */
  async getConnection(): Promise<PooledConnection> {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();

      // Check for available connections
      const availableConnection = this.connections.find(conn => !conn.isActive);
      
      if (availableConnection) {
        this.activateConnection(availableConnection);
        resolve(availableConnection);
        return;
      }

      // Create new connection if under limit
      if (this.connections.length < this.config.maxConnections) {
        const newConnection = this.createConnection();
        this.activateConnection(newConnection);
        resolve(newConnection);
        return;
      }

      // Add to waiting queue
      this.waitingQueue.push({
        resolve,
        reject,
        timestamp: startTime,
      });
      this.stats.waiting++;

      // Set timeout
      setTimeout(() => {
        const index = this.waitingQueue.findIndex(item => item.resolve === resolve);
        if (index !== -1) {
          this.waitingQueue.splice(index, 1);
          this.stats.waiting--;
          reject(new Error('Connection timeout'));
        }
      }, this.config.connectionTimeout);
    });
  }

  /**
   * Release a connection back to the pool
   */
  releaseConnection(connection: PooledConnection): void {
    const conn = this.connections.find(c => c.id === connection.id);
    if (!conn) return;

    conn.isActive = false;
    conn.lastUsed = Date.now();
    this.stats.active--;
    this.stats.idle++;

    // Process waiting queue
    this.processWaitingQueue();
  }

  /**
   * Activate a connection
   */
  private activateConnection(connection: PooledConnection): void {
    connection.isActive = true;
    connection.lastUsed = Date.now();
    this.stats.idle--;
    this.stats.active++;
  }

  /**
   * Process waiting queue
   */
  private processWaitingQueue(): void {
    if (this.waitingQueue.length === 0) return;

    const availableConnection = this.connections.find(conn => !conn.isActive);
    if (!availableConnection) return;

    const { resolve } = this.waitingQueue.shift()!;
    this.stats.waiting--;
    this.activateConnection(availableConnection);
    resolve(availableConnection);
  }

  /**
   * Execute a database operation with connection pooling
   */
  async executeWithPool<T>(
    operation: (connection: PooledConnection) => Promise<T>
  ): Promise<T> {
    const connection = await this.getConnection();
    const startTime = performance.now();

    try {
      const result = await operation(connection);
      
      // Update connection stats
      const responseTime = performance.now() - startTime;
      connection.responseTime = (connection.responseTime + responseTime) / 2;
      this.updateAvgResponseTime(responseTime);

      return result;
    } catch (error) {
      connection.errorCount++;
      this.stats.errors++;
      throw error;
    } finally {
      this.releaseConnection(connection);
    }
  }

  /**
   * Execute a Supabase operation with connection pooling
   */
  async executeSupabaseOperation<T>(
    operation: () => Promise<{ data: T | null; error: any }>
  ): Promise<{ data: T | null; error: any }> {
    return this.executeWithPool(async (connection) => {
      const startTime = performance.now();
      
      try {
        const result = await operation();
        
        // Update connection response time
        const responseTime = performance.now() - startTime;
        connection.responseTime = (connection.responseTime + responseTime) / 2;
        this.updateAvgResponseTime(responseTime);

        return result;
      } catch (error) {
        connection.errorCount++;
        this.stats.errors++;
        throw error;
      }
    });
  }

  /**
   * Update average response time
   */
  private updateAvgResponseTime(responseTime: number): void {
    if (this.stats.avgResponseTime === 0) {
      this.stats.avgResponseTime = responseTime;
    } else {
      this.stats.avgResponseTime = (this.stats.avgResponseTime + responseTime) / 2;
    }
  }

  /**
   * Start cleanup process for idle connections
   */
  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupIdleConnections();
    }, 60000); // Check every minute
  }

  /**
   * Clean up idle connections
   */
  private cleanupIdleConnections(): void {
    const now = Date.now();
    const connectionsToRemove: string[] = [];

    for (const connection of this.connections) {
      if (
        !connection.isActive &&
        now - connection.lastUsed > this.config.idleTimeout &&
        this.connections.length > this.config.minConnections
      ) {
        connectionsToRemove.push(connection.id);
      }
    }

    // Remove idle connections
    for (const id of connectionsToRemove) {
      const index = this.connections.findIndex(conn => conn.id === id);
      if (index !== -1) {
        this.connections.splice(index, 1);
        this.stats.total--;
        this.stats.idle--;
      }
    }
  }

  /**
   * Get connection pool statistics
   */
  getStats(): ConnectionStats {
    return { ...this.stats };
  }

  /**
   * Get detailed connection information
   */
  getConnections(): PooledConnection[] {
    return [...this.connections];
  }

  /**
   * Update pool configuration
   */
  updateConfig(newConfig: Partial<ConnectionConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Force cleanup of all connections
   */
  async cleanup(): Promise<void> {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    // Reject all waiting requests
    for (const { reject } of this.waitingQueue) {
      reject(new Error('Pool cleanup'));
    }
    this.waitingQueue = [];

    // Clear all connections
    this.connections = [];
    this.stats = {
      active: 0,
      idle: 0,
      total: 0,
      waiting: 0,
      errors: 0,
      avgResponseTime: 0,
    };
  }

  /**
   * Health check for the connection pool
   */
  async healthCheck(): Promise<{
    healthy: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];
    
    // Check if we have minimum connections
    if (this.connections.length < this.config.minConnections) {
      issues.push('Below minimum connection count');
    }

    // Check error rate
    const errorRate = this.stats.errors / Math.max(1, this.stats.total);
    if (errorRate > 0.1) { // 10% error rate
      issues.push('High error rate detected');
    }

    // Check response time
    if (this.stats.avgResponseTime > 1000) { // 1 second
      issues.push('High average response time');
    }

    // Check waiting queue
    if (this.stats.waiting > this.config.maxConnections) {
      issues.push('Excessive waiting queue length');
    }

    return {
      healthy: issues.length === 0,
      issues,
    };
  }
}

