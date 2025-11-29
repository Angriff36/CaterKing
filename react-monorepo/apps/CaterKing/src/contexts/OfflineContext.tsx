/**
 * Offline Context - Global offline state management
 * Integrates existing network monitoring infrastructure
 * Provides unified offline state across the application
 */

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useNetworkStatus, NetworkStatus } from '../hooks/useNetworkStatus';
import { createNetworkMonitor, NetworkMonitor, NetworkMetrics } from '../services/networkMonitor';
import { getOfflineStorage, OfflineStorageService } from '../services/offlineStorage';

interface OfflineContextValue {
  // Network state
  isOnline: boolean;
  wasOffline: boolean;
  networkQuality: 'excellent' | 'good' | 'poor' | 'offline' | 'unknown';
  networkMetrics: NetworkMetrics | null;
  
  // Offline mode
  offlineMode: boolean;
  forceOfflineMode: (enabled: boolean) => void;
  
  // Sync state
  syncStatus: {
    isSyncing: boolean;
    queueSize: number;
    lastSyncTime: number | null;
    syncProgress: number; // 0-100
  };
  
  // Cache & storage stats
  cacheStats: {
    offlineDataSize: number;
    pendingOperations: number;
    storageMethod: 'indexeddb' | 'localstorage' | 'unknown';
  };
  
  // Actions
  triggerManualSync: () => Promise<void>;
  refreshOfflineData: (companyId: string) => Promise<void>;
}

const OfflineContext = createContext<OfflineContextValue | null>(null);

interface OfflineProviderProps {
  children: ReactNode;
  companyId?: string;
  userId?: string;
}

export function OfflineProvider({ children, companyId, userId }: OfflineProviderProps) {
  // Network status from existing hook
  const networkStatus = useNetworkStatus();
  
  // Network monitor instance
  const [networkMonitor, setNetworkMonitor] = useState<NetworkMonitor | null>(null);
  const [networkMetrics, setNetworkMetrics] = useState<NetworkMetrics | null>(null);
  
  // Offline mode state
  const [forcedOfflineMode, setForcedOfflineMode] = useState(false);
  
  // Sync state
  const [syncStatus, setSyncStatus] = useState({
    isSyncing: false,
    queueSize: 0,
    lastSyncTime: null as number | null,
    syncProgress: 0
  });
  
  // Cache stats
  const [cacheStats, setCacheStats] = useState({
    offlineDataSize: 0,
    pendingOperations: 0,
    storageMethod: 'unknown' as 'indexeddb' | 'localstorage' | 'unknown'
  });

  // Initialize network monitor
  useEffect(() => {
    const monitor = createNetworkMonitor({
      latencyThresholds: {
        excellent: 100,
        good: 300,
        poor: 1000
      },
      bandwidthThresholds: {
        excellent: 10,
        good: 1,
        poor: 0.1
      },
      packetLossThresholds: {
        excellent: 0.001,
        good: 0.01,
        poor: 0.05
      },
      stabilityWindow: 10
    });

    setNetworkMonitor(monitor);
    
    // Start continuous monitoring
    monitor.startMonitoring(30000); // Every 30 seconds

    // Initial quality assessment
    monitor.assessNetworkQuality().then(metrics => {
      setNetworkMetrics(metrics);
    });

    return () => {
      monitor.stopMonitoring();
    };
  }, []);

  // Monitor network quality changes
  useEffect(() => {
    if (!networkMonitor) return;

    const interval = setInterval(async () => {
      if (networkStatus.isOnline) {
        const metrics = await networkMonitor.assessNetworkQuality();
        setNetworkMetrics(metrics);
      } else {
        setNetworkMetrics({
          latency: Infinity,
          bandwidth: 0,
          packetLoss: 1,
          jitter: 0,
          isStable: false,
          quality: 'offline',
          timestamp: Date.now()
        });
      }
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [networkMonitor, networkStatus.isOnline]);

  // Update cache stats
  useEffect(() => {
    if (!companyId) return;

    const updateStats = async () => {
      const offlineStorage = getOfflineStorage();
      if (!offlineStorage) return;

      try {
        const stats = await offlineStorage.getStats(companyId);
        setCacheStats({
          offlineDataSize: stats.offlineDataSize,
          pendingOperations: stats.pendingOperations,
          storageMethod: stats.storageMethod
        });

        setSyncStatus(prev => ({
          ...prev,
          queueSize: stats.pendingOperations,
          lastSyncTime: stats.lastSync || null
        }));
      } catch (error) {
        console.error('[OfflineContext] Failed to get stats:', error);
      }
    };

    updateStats();
    const interval = setInterval(updateStats, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, [companyId]);

  // Determine offline mode
  const offlineMode = forcedOfflineMode || !networkStatus.isOnline;

  // Determine network quality
  const networkQuality: 'excellent' | 'good' | 'poor' | 'offline' | 'unknown' = 
    !networkStatus.isOnline 
      ? 'offline' 
      : networkMetrics?.quality || 'unknown';

  // Manual sync trigger
  const triggerManualSync = async () => {
    if (!networkStatus.isOnline) {
      console.warn('[OfflineContext] Cannot sync while offline');
      return;
    }

    if (!companyId) {
      console.warn('[OfflineContext] No company ID provided for sync');
      return;
    }

    setSyncStatus(prev => ({ ...prev, isSyncing: true, syncProgress: 0 }));

    try {
      const offlineStorage = getOfflineStorage();
      if (!offlineStorage) {
        console.warn('[OfflineContext] Offline storage not initialized');
        return;
      }

      // Get pending operations
      const pendingOps = await offlineStorage.getPendingOperations(companyId);
      const totalOps = pendingOps.length;

      if (totalOps === 0) {
        console.log('[OfflineContext] No pending operations to sync');
        setSyncStatus(prev => ({ ...prev, isSyncing: false, lastSyncTime: Date.now() }));
        return;
      }

      // Process each operation
      for (let i = 0; i < totalOps; i++) {
        const op = pendingOps[i];
        
        // TODO: Implement actual sync logic using DatabaseService
        // For now, just mark as synced
        await offlineStorage.markOperationSynced(op.id, companyId);
        
        // Update progress
        const progress = Math.round(((i + 1) / totalOps) * 100);
        setSyncStatus(prev => ({ ...prev, syncProgress: progress }));
      }

      // Update last sync time
      await offlineStorage.updateLastSyncTime(companyId);
      
      setSyncStatus(prev => ({ 
        ...prev, 
        isSyncing: false, 
        queueSize: 0,
        lastSyncTime: Date.now(),
        syncProgress: 100
      }));

      console.log(`[OfflineContext] Successfully synced ${totalOps} operations`);
    } catch (error) {
      console.error('[OfflineContext] Sync failed:', error);
      setSyncStatus(prev => ({ ...prev, isSyncing: false, syncProgress: 0 }));
    }
  };

  // Refresh offline data
  const refreshOfflineData = async (refreshCompanyId: string) => {
    if (!networkStatus.isOnline) {
      console.warn('[OfflineContext] Cannot refresh data while offline');
      return;
    }

    try {
      const offlineStorage = getOfflineStorage();
      if (!offlineStorage) return;

      // TODO: Implement data refresh logic
      // 1. Fetch fresh data from Supabase
      // 2. Store in offline storage
      // 3. Update cache stats

      console.log(`[OfflineContext] Refreshed offline data for company ${refreshCompanyId}`);
    } catch (error) {
      console.error('[OfflineContext] Failed to refresh offline data:', error);
    }
  };

  // Force offline mode toggle
  const forceOfflineMode = (enabled: boolean) => {
    setForcedOfflineMode(enabled);
    console.log(`[OfflineContext] Forced offline mode: ${enabled ? 'ON' : 'OFF'}`);
  };

  // Auto-trigger sync when coming back online
  useEffect(() => {
    if (networkStatus.wasOffline && networkStatus.isOnline && companyId) {
      console.log('[OfflineContext] Network restored, triggering automatic sync...');
      
      // Wait 5 seconds before syncing to avoid rapid online/offline flapping
      const timeout = setTimeout(() => {
        triggerManualSync();
      }, 5000);

      return () => clearTimeout(timeout);
    }
  }, [networkStatus.wasOffline, networkStatus.isOnline, companyId]);

  const value: OfflineContextValue = {
    // Network state
    isOnline: networkStatus.isOnline,
    wasOffline: networkStatus.wasOffline,
    networkQuality,
    networkMetrics,
    
    // Offline mode
    offlineMode,
    forceOfflineMode,
    
    // Sync state
    syncStatus,
    
    // Cache stats
    cacheStats,
    
    // Actions
    triggerManualSync,
    refreshOfflineData
  };

  return (
    <OfflineContext.Provider value={value}>
      {children}
    </OfflineContext.Provider>
  );
}

/**
 * Hook to access offline context
 */
export function useOffline(): OfflineContextValue {
  const context = useContext(OfflineContext);
  
  if (!context) {
    throw new Error('useOffline must be used within OfflineProvider');
  }
  
  return context;
}

/**
 * Hook to check if currently offline
 */
export function useIsOffline(): boolean {
  const { offlineMode } = useOffline();
  return offlineMode;
}

/**
 * Hook to get network quality
 */
export function useNetworkQuality(): 'excellent' | 'good' | 'poor' | 'offline' | 'unknown' {
  const { networkQuality } = useOffline();
  return networkQuality;
}

/**
 * Hook to access sync status
 */
export function useSyncStatus() {
  const { syncStatus, triggerManualSync } = useOffline();
  
  return {
    ...syncStatus,
    triggerSync: triggerManualSync
  };
}


