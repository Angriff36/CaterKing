import { useState, useEffect } from 'react';
import { errorHandler } from '@react-monorepo/shared/utils';

export interface NetworkStatus {
  isOnline: boolean;
  wasOffline: boolean;
  connectionType?: string;
  effectiveType?: string;
}

export const useNetworkStatus = () => {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>(() => ({
    isOnline: true, // Default to online to avoid false offline warnings
    wasOffline: false,
  }));

  // Test actual connectivity instead of just relying on navigator.onLine
  const testConnectivity = async (): Promise<boolean> => {
    try {
      const response = await fetch('/manifest.json', {
        method: 'HEAD',
        cache: 'no-cache',
        signal: AbortSignal.timeout(5000), // 5 second timeout
      });
      return response.ok;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    const updateNetworkStatus = async () => {
      const wasOffline = !networkStatus.isOnline;

      // Use both navigator.onLine and actual connectivity test
      let isOnline = navigator.onLine;

      // If navigator says we're online, verify with a test request
      if (isOnline) {
        isOnline = await testConnectivity();
      }

      // Get connection info if available (Chrome/Edge)
      const connection =
        (navigator as any).connection ||
        (navigator as any).mozConnection ||
        (navigator as any).webkitConnection;

      setNetworkStatus({
        isOnline,
        wasOffline: wasOffline && isOnline, // Just came back online
        connectionType: connection?.type,
        effectiveType: connection?.effectiveType,
      });

      // Log network changes
      if (wasOffline && isOnline) {
        errorHandler.logError(new Error('Network connection restored'), {
          severity: 'low',
          networkEvent: true,
          connectionType: connection?.type,
          effectiveType: connection?.effectiveType,
        });
      } else if (!wasOffline && !isOnline) {
        errorHandler.logError(new Error('Network connection lost'), {
          networkEvent: true,
          severity: 'low',
        });
      }
    };

    // Initial connectivity check
    testConnectivity().then(isOnline => {
      setNetworkStatus(prev => ({ ...prev, isOnline }));
    });

    // Listen for online/offline events
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);

    // Listen for connection changes (if supported)
    const connection =
      (navigator as any).connection ||
      (navigator as any).mozConnection ||
      (navigator as any).webkitConnection;
    if (connection) {
      connection.addEventListener('change', updateNetworkStatus);
    }

    return () => {
      window.removeEventListener('online', updateNetworkStatus);
      window.removeEventListener('offline', updateNetworkStatus);
      if (connection) {
        connection.removeEventListener('change', updateNetworkStatus);
      }
    };
  }, [networkStatus.isOnline]);

  return networkStatus;
};

// Hook for offline data management
export const useOfflineStorage = <T>(key: string, initialValue: T) => {
  const [data, setData] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      errorHandler.logError(error as Error, {
        context: 'useOfflineStorage',
        key,
        operation: 'read',
      });
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(data) : value;
      setData(valueToStore);
      localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      errorHandler.logError(error as Error, {
        context: 'useOfflineStorage',
        key,
        operation: 'write',
      });
    }
  };

  return [data, setValue] as const;
};

// Hook for offline queue management
export const useOfflineQueue = (queueName: string) => {
  const [queue, setQueue] = useOfflineStorage<any[]>(
    `offline_queue_${queueName}`,
    []
  );
  const { isOnline } = useNetworkStatus();

  const addToQueue = (item: any) => {
    setQueue(prev => [...prev, { ...item, timestamp: Date.now() }]);
  };

  const processQueue = async (processor: (item: any) => Promise<void>) => {
    if (!isOnline || queue.length === 0) return;

    const itemsToProcess = [...queue];
    setQueue([]); // Clear queue optimistically

    const failedItems: any[] = [];

    for (const item of itemsToProcess) {
      try {
        await processor(item);
      } catch (error) {
        failedItems.push(item);
        errorHandler.logError(error as Error, {
          context: 'offline_queue_processing',
          queueName,
          item,
        });
      }
    }

    // Re-add failed items to queue
    if (failedItems.length > 0) {
      setQueue(prev => [...failedItems, ...prev]);
    }
  };

  const clearQueue = () => {
    setQueue([]);
  };

  return {
    queue,
    addToQueue,
    processQueue,
    clearQueue,
    queueSize: queue.length,
  };
};
