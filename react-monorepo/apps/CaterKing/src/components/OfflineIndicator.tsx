/**
 * Offline Indicator - Persistent banner showing offline/online status
 * Displays network quality, sync status, and provides manual sync control
 */

import { WifiOff, Wifi, Cloud, CloudOff, AlertTriangle, RefreshCw } from 'lucide-react';
import { useOffline } from '../contexts/OfflineContext';
import { Button } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { cn } from '@react-monorepo/shared/utils';

export function OfflineIndicator() {
  const {
    isOnline,
    wasOffline,
    networkQuality,
    offlineMode,
    syncStatus,
    cacheStats,
    triggerManualSync
  } = useOffline();

  // Don't show anything if online and no pending operations
  if (isOnline && !wasOffline && syncStatus.queueSize === 0 && !syncStatus.isSyncing) {
    return null;
  }

  // Determine indicator color and message
  const getIndicatorStyle = () => {
    if (!isOnline || offlineMode) {
      return {
        bg: 'bg-red-100 dark:bg-red-900/20',
        border: 'border-red-300 dark:border-red-700',
        text: 'text-red-900 dark:text-red-200',
        icon: <WifiOff className="w-5 h-5" />,
        message: 'You are offline',
        description: 'Changes will be saved and synced when you reconnect'
      };
    }

    if (syncStatus.isSyncing) {
      return {
        bg: 'bg-blue-100 dark:bg-blue-900/20',
        border: 'border-blue-300 dark:border-blue-700',
        text: 'text-blue-900 dark:text-blue-200',
        icon: <RefreshCw className="w-5 h-5 animate-spin" />,
        message: 'Syncing...',
        description: `${syncStatus.syncProgress}% complete`
      };
    }

    if (wasOffline && syncStatus.queueSize > 0) {
      return {
        bg: 'bg-amber-100 dark:bg-amber-900/20',
        border: 'border-amber-300 dark:border-amber-700',
        text: 'text-amber-900 dark:text-amber-200',
        icon: <Cloud className="w-5 h-5" />,
        message: 'Back online',
        description: `${syncStatus.queueSize} changes pending sync`
      };
    }

    if (networkQuality === 'poor') {
      return {
        bg: 'bg-yellow-100 dark:bg-yellow-900/20',
        border: 'border-yellow-300 dark:border-yellow-700',
        text: 'text-yellow-900 dark:text-yellow-200',
        icon: <AlertTriangle className="w-5 h-5" />,
        message: 'Poor connection',
        description: 'Some features may be slow'
      };
    }

    return null;
  };

  const indicatorStyle = getIndicatorStyle();
  if (!indicatorStyle) return null;

  return (
    <div
      className={cn(
        'fixed top-16 left-0 right-0 z-40 border-b transition-all duration-300',
        indicatorStyle.bg,
        indicatorStyle.border
      )}
    >
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={indicatorStyle.text}>
              {indicatorStyle.icon}
            </div>
            <div>
              <p className={cn('font-medium', indicatorStyle.text)}>
                {indicatorStyle.message}
              </p>
              <p className={cn('text-sm opacity-80', indicatorStyle.text)}>
                {indicatorStyle.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Network quality badge */}
            {isOnline && (
              <NetworkQualityBadge quality={networkQuality} />
            )}

            {/* Sync button */}
            {isOnline && syncStatus.queueSize > 0 && !syncStatus.isSyncing && (
              <Button
                variant="outline"
                size="sm"
                onClick={triggerManualSync}
                className={cn(
                  'gap-2',
                  indicatorStyle.text,
                  'border-current hover:bg-black/5 dark:hover:bg-white/5'
                )}
              >
                <RefreshCw className="w-4 h-4" />
                Sync Now
              </Button>
            )}

            {/* Storage info */}
            {cacheStats.pendingOperations > 0 && (
              <Badge variant="secondary" className="gap-1">
                <CloudOff className="w-3 h-3" />
                {cacheStats.pendingOperations} queued
              </Badge>
            )}
          </div>
        </div>

        {/* Sync progress bar */}
        {syncStatus.isSyncing && (
          <div className="mt-2">
            <div className="h-1 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${syncStatus.syncProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Network Quality Badge Component
 */
function NetworkQualityBadge({ quality }: { quality: string }) {
  const getQualityStyle = () => {
    switch (quality) {
      case 'excellent':
        return {
          color: 'bg-green-500',
          label: 'Excellent',
          bars: 4
        };
      case 'good':
        return {
          color: 'bg-blue-500',
          label: 'Good',
          bars: 3
        };
      case 'poor':
        return {
          color: 'bg-yellow-500',
          label: 'Poor',
          bars: 1
        };
      case 'offline':
        return {
          color: 'bg-red-500',
          label: 'Offline',
          bars: 0
        };
      default:
        return {
          color: 'bg-gray-400',
          label: 'Unknown',
          bars: 2
        };
    }
  };

  const style = getQualityStyle();

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-end gap-0.5 h-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className={cn(
              'w-1 rounded-sm transition-all',
              i < style.bars ? style.color : 'bg-gray-300 dark:bg-gray-600'
            )}
            style={{
              height: `${(i + 1) * 25}%`
            }}
          />
        ))}
      </div>
      <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
        {style.label}
      </span>
    </div>
  );
}


