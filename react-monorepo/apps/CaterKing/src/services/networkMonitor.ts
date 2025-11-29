/**
 * Network Monitoring Utilities for Task 1.5 - Step 2
 * Advanced network detection and quality assessment for offline-capable applications
 * Integrates with Enhanced Sync Queue for intelligent sync decisions
 */

export interface NetworkInfo {
  isOnline: boolean;
  connectionType: 'wifi' | 'cellular' | 'ethernet' | 'bluetooth' | 'unknown';
  effectiveType: '2g' | '3g' | '4g' | 'slow-2g' | 'unknown';
  downlink: number; // Mbps
  rtt: number; // Round trip time in ms
  saveData: boolean; // Data saver mode
}

export interface NetworkMetrics {
  latency: number;
  bandwidth: number;
  packetLoss: number;
  jitter: number;
  isStable: boolean;
  quality: 'excellent' | 'good' | 'poor' | 'offline';
  timestamp: number;
}

export interface ConnectionQualityConfig {
  latencyThresholds: {
    excellent: number;
    good: number;
    poor: number;
  };
  bandwidthThresholds: {
    excellent: number;
    good: number;
    poor: number;
  };
  packetLossThresholds: {
    excellent: number;
    good: number;
    poor: number;
  };
  stabilityWindow: number; // Number of samples for stability check
}

/**
 * Advanced network monitoring service
 */
export class NetworkMonitor {
  private config: ConnectionQualityConfig;
  private listeners: Map<string, (info: NetworkInfo) => void> = new Map();
  private metricsHistory: NetworkMetrics[] = [];
  private monitoringInterval: NodeJS.Timeout | null = null;
  private isMonitoring = false;
  private lastKnownNetworkInfo: NetworkInfo | null = null;

  constructor(config: Partial<ConnectionQualityConfig> = {}) {
    this.config = {
      latencyThresholds: {
        excellent: 100,
        good: 300,
        poor: 1000,
      },
      bandwidthThresholds: {
        excellent: 10,
        good: 1,
        poor: 0.1,
      },
      packetLossThresholds: {
        excellent: 0.001,
        good: 0.01,
        poor: 0.05,
      },
      stabilityWindow: 10,
      ...config,
    };

    this.setupEventListeners();
  }

  /**
   * Setup network event listeners
   */
  private setupEventListeners(): void {
    // Basic online/offline events
    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));

    // Connection change events (if supported)
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      if (connection) {
        connection.addEventListener(
          'change',
          this.handleConnectionChange.bind(this)
        );
      }
    }
  }

  /**
   * Handle online event
   */
  private handleOnline(): void {
    console.log('[NetworkMonitor] Network connection restored');
    this.notifyListeners(this.getCurrentNetworkInfo());

    // Start quality assessment
    this.assessNetworkQuality();
  }

  /**
   * Handle offline event
   */
  private handleOffline(): void {
    console.log('[NetworkMonitor] Network connection lost');

    const offlineInfo: NetworkInfo = {
      isOnline: false,
      connectionType: 'unknown',
      effectiveType: 'unknown',
      downlink: 0,
      rtt: 0,
      saveData: false,
    };

    this.lastKnownNetworkInfo = offlineInfo;
    this.notifyListeners(offlineInfo);
  }

  /**
   * Handle connection change
   */
  private handleConnectionChange(): void {
    console.log('[NetworkMonitor] Network connection properties changed');

    const networkInfo = this.getCurrentNetworkInfo();
    this.lastKnownNetworkInfo = networkInfo;
    this.notifyListeners(networkInfo);

    // Reassess quality on change
    this.assessNetworkQuality();
  }

  /**
   * Get current network information
   */
  public getCurrentNetworkInfo(): NetworkInfo {
    const defaultInfo: NetworkInfo = {
      isOnline: navigator.onLine,
      connectionType: 'unknown',
      effectiveType: 'unknown',
      downlink: 0,
      rtt: 0,
      saveData: false,
    };

    if (!navigator.onLine) {
      return defaultInfo;
    }

    // Try to get advanced network information
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      if (connection) {
        return {
          isOnline: navigator.onLine,
          connectionType: connection.type || 'unknown',
          effectiveType: connection.effectiveType || 'unknown',
          downlink: connection.downlink || 0,
          rtt: connection.rtt || 0,
          saveData: connection.saveData || false,
        };
      }
    }

    return defaultInfo;
  }

  /**
   * Assess network quality through active testing
   */
  public async assessNetworkQuality(): Promise<NetworkMetrics> {
    if (!navigator.onLine) {
      const offlineMetrics: NetworkMetrics = {
        latency: Infinity,
        bandwidth: 0,
        packetLoss: 1,
        jitter: 0,
        isStable: false,
        quality: 'offline',
        timestamp: Date.now(),
      };

      this.addMetrics(offlineMetrics);
      return offlineMetrics;
    }

    try {
      const metrics = await this.runNetworkTests();
      this.addMetrics(metrics);
      return metrics;
    } catch (error) {
      console.error(
        '[NetworkMonitor] Failed to assess network quality:',
        error
      );

      const errorMetrics: NetworkMetrics = {
        latency: 5000,
        bandwidth: 0,
        packetLoss: 0.5,
        jitter: 1000,
        isStable: false,
        quality: 'poor',
        timestamp: Date.now(),
      };

      this.addMetrics(errorMetrics);
      return errorMetrics;
    }
  }

  /**
   * Run network performance tests
   */
  private async runNetworkTests(): Promise<NetworkMetrics> {
    const tests = await Promise.allSettled([
      this.measureLatency(),
      this.measureBandwidth(),
      this.measurePacketLoss(),
    ]);

    const latency = tests[0].status === 'fulfilled' ? tests[0].value : 5000;
    const bandwidth = tests[1].status === 'fulfilled' ? tests[1].value : 0;
    const packetLoss = tests[2].status === 'fulfilled' ? tests[2].value : 0.5;

    // Calculate jitter from recent latency measurements
    const jitter = this.calculateJitter();

    // Determine overall quality
    const quality = this.determineQuality(latency, bandwidth, packetLoss);

    // Check stability
    const isStable = this.isConnectionStable();

    return {
      latency,
      bandwidth,
      packetLoss,
      jitter,
      isStable,
      quality,
      timestamp: Date.now(),
    };
  }

  /**
   * Measure network latency
   */
  private async measureLatency(): Promise<number> {
    const tests = [];
    const testUrl = '/api/ping';

    // Run multiple latency tests
    for (let i = 0; i < 3; i++) {
      const startTime = performance.now();

      try {
        await fetch(testUrl, {
          method: 'HEAD',
          cache: 'no-cache',
          signal: AbortSignal.timeout(5000),
        });

        const endTime = performance.now();
        tests.push(endTime - startTime);
      } catch (error) {
        tests.push(5000); // Timeout value
      }
    }

    // Return median latency
    tests.sort((a, b) => a - b);
    return tests[Math.floor(tests.length / 2)];
  }

  /**
   * Measure bandwidth using small download test
   */
  private async measureBandwidth(): Promise<number> {
    const testSize = 1024 * 50; // 50KB test file
    const testUrl = `/api/speed-test?size=${testSize}`;

    try {
      const startTime = performance.now();

      const response = await fetch(testUrl, {
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      await response.blob();
      const endTime = performance.now();

      const timeInSeconds = (endTime - startTime) / 1000;
      const bytesPerSecond = testSize / timeInSeconds;
      const mbps = (bytesPerSecond * 8) / (1024 * 1024);

      return mbps;
    } catch (error) {
      console.warn('[NetworkMonitor] Bandwidth test failed:', error);
      return 0;
    }
  }

  /**
   * Measure packet loss through multiple requests
   */
  private async measurePacketLoss(): Promise<number> {
    const testCount = 10;
    const testUrl = '/api/ping';
    let successful = 0;

    const promises = Array.from({ length: testCount }, async () => {
      try {
        const response = await fetch(testUrl, {
          method: 'HEAD',
          signal: AbortSignal.timeout(3000),
        });

        if (response.ok) {
          successful++;
        }
      } catch (error) {
        // Request failed
      }
    });

    await Promise.allSettled(promises);

    const lossRate = (testCount - successful) / testCount;
    return Math.max(0, Math.min(1, lossRate));
  }

  /**
   * Calculate jitter from recent measurements
   */
  private calculateJitter(): number {
    if (this.metricsHistory.length < 2) return 0;

    const recentMetrics = this.metricsHistory.slice(-5);
    const latencies = recentMetrics.map(m => m.latency);

    if (latencies.length < 2) return 0;

    let totalVariation = 0;
    for (let i = 1; i < latencies.length; i++) {
      totalVariation += Math.abs(latencies[i] - latencies[i - 1]);
    }

    return totalVariation / (latencies.length - 1);
  }

  /**
   * Determine overall connection quality
   */
  private determineQuality(
    latency: number,
    bandwidth: number,
    packetLoss: number
  ): 'excellent' | 'good' | 'poor' | 'offline' {
    if (latency === Infinity || bandwidth === 0) {
      return 'offline';
    }

    // Score each metric (0-1, higher is better)
    const latencyScore =
      latency <= this.config.latencyThresholds.excellent
        ? 1
        : latency <= this.config.latencyThresholds.good
          ? 0.7
          : latency <= this.config.latencyThresholds.poor
            ? 0.3
            : 0;

    const bandwidthScore =
      bandwidth >= this.config.bandwidthThresholds.excellent
        ? 1
        : bandwidth >= this.config.bandwidthThresholds.good
          ? 0.7
          : bandwidth >= this.config.bandwidthThresholds.poor
            ? 0.3
            : 0;

    const packetLossScore =
      packetLoss <= this.config.packetLossThresholds.excellent
        ? 1
        : packetLoss <= this.config.packetLossThresholds.good
          ? 0.7
          : packetLoss <= this.config.packetLossThresholds.poor
            ? 0.3
            : 0;

    // Weighted average (latency is most important for real-time apps)
    const overallScore =
      latencyScore * 0.5 + bandwidthScore * 0.3 + packetLossScore * 0.2;

    if (overallScore >= 0.8) return 'excellent';
    if (overallScore >= 0.6) return 'good';
    return 'poor';
  }

  /**
   * Check if connection is stable
   */
  private isConnectionStable(): boolean {
    if (this.metricsHistory.length < this.config.stabilityWindow) {
      return false;
    }

    const recentMetrics = this.metricsHistory.slice(
      -this.config.stabilityWindow
    );

    // Check for consistent quality
    const qualities = recentMetrics.map(m => m.quality);
    const uniqueQualities = new Set(qualities);

    // Stable if quality hasn't changed much
    if (uniqueQualities.size > 2) {
      return false;
    }

    // Check latency stability (coefficient of variation < 0.3)
    const latencies = recentMetrics
      .map(m => m.latency)
      .filter(l => l !== Infinity);
    if (latencies.length === 0) return false;

    const mean = latencies.reduce((a, b) => a + b, 0) / latencies.length;
    const variance =
      latencies.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) /
      latencies.length;
    const stdDev = Math.sqrt(variance);
    const coeffOfVariation = stdDev / mean;

    return coeffOfVariation < 0.3;
  }

  /**
   * Add metrics to history
   */
  private addMetrics(metrics: NetworkMetrics): void {
    this.metricsHistory.push(metrics);

    // Keep only recent history
    const maxHistory = this.config.stabilityWindow * 2;
    if (this.metricsHistory.length > maxHistory) {
      this.metricsHistory = this.metricsHistory.slice(-maxHistory);
    }
  }

  /**
   * Start continuous monitoring
   */
  public startMonitoring(intervalMs: number = 30000): void {
    if (this.isMonitoring) return;

    this.isMonitoring = true;
    console.log(`[NetworkMonitor] Starting monitoring every ${intervalMs}ms`);

    this.monitoringInterval = setInterval(() => {
      this.assessNetworkQuality().catch(error => {
        console.error('[NetworkMonitor] Monitoring assessment failed:', error);
      });
    }, intervalMs);
  }

  /**
   * Stop monitoring
   */
  public stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    this.isMonitoring = false;
    console.log('[NetworkMonitor] Stopped monitoring');
  }

  /**
   * Add network change listener
   */
  public addListener(id: string, callback: (info: NetworkInfo) => void): void {
    this.listeners.set(id, callback);
  }

  /**
   * Remove network change listener
   */
  public removeListener(id: string): void {
    this.listeners.delete(id);
  }

  /**
   * Notify all listeners
   */
  private notifyListeners(networkInfo: NetworkInfo): void {
    this.listeners.forEach(callback => {
      try {
        callback(networkInfo);
      } catch (error) {
        console.error('[NetworkMonitor] Listener callback failed:', error);
      }
    });
  }

  /**
   * Get recent metrics
   */
  public getRecentMetrics(count: number = 10): NetworkMetrics[] {
    return this.metricsHistory.slice(-count);
  }

  /**
   * Get current quality assessment
   */
  public getCurrentQuality(): NetworkMetrics | null {
    return this.metricsHistory.length > 0
      ? this.metricsHistory[this.metricsHistory.length - 1]
      : null;
  }

  /**
   * Get recommendations based on current network state
   */
  public getRecommendations(): {
    shouldSync: boolean;
    shouldWait: boolean;
    message: string;
    priority: 'high' | 'medium' | 'low';
  } {
    const currentQuality = this.getCurrentQuality();
    const networkInfo =
      this.lastKnownNetworkInfo || this.getCurrentNetworkInfo();

    if (!networkInfo.isOnline) {
      return {
        shouldSync: false,
        shouldWait: true,
        message: 'Device is offline. Operations will be queued for later sync.',
        priority: 'high',
      };
    }

    if (!currentQuality) {
      return {
        shouldSync: true,
        shouldWait: false,
        message: 'Network quality unknown. Proceeding with sync.',
        priority: 'medium',
      };
    }

    switch (currentQuality.quality) {
      case 'excellent':
        return {
          shouldSync: true,
          shouldWait: false,
          message: 'Excellent connection. Perfect time for sync operations.',
          priority: 'low',
        };

      case 'good':
        return {
          shouldSync: true,
          shouldWait: false,
          message: 'Good connection. Sync operations will proceed normally.',
          priority: 'low',
        };

      case 'poor':
        return {
          shouldSync: false,
          shouldWait: true,
          message:
            'Poor connection. Consider waiting for better network quality.',
          priority: 'medium',
        };

      default:
        return {
          shouldSync: false,
          shouldWait: true,
          message: 'Network issues detected. Operations will be queued.',
          priority: 'high',
        };
    }
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    this.stopMonitoring();
    this.listeners.clear();
    this.metricsHistory = [];

    // Remove event listeners
    window.removeEventListener('online', this.handleOnline.bind(this));
    window.removeEventListener('offline', this.handleOffline.bind(this));
  }
}

// Global network monitor instance
let globalNetworkMonitor: NetworkMonitor | null = null;

export function createNetworkMonitor(
  config?: Partial<ConnectionQualityConfig>
): NetworkMonitor {
  globalNetworkMonitor = new NetworkMonitor(config);
  return globalNetworkMonitor;
}

export function getNetworkMonitor(): NetworkMonitor | null {
  return globalNetworkMonitor;
}

/**
 * React hook for network monitoring
 */
export function useNetworkMonitor() {
  const monitor = getNetworkMonitor();

  return {
    monitor,
    getCurrentNetworkInfo: monitor?.getCurrentNetworkInfo.bind(monitor),
    assessNetworkQuality: monitor?.assessNetworkQuality.bind(monitor),
    getRecommendations: monitor?.getRecommendations.bind(monitor),
    getCurrentQuality: monitor?.getCurrentQuality.bind(monitor),
    isMonitoring: monitor ? monitor['isMonitoring'] : false,
  };
}
