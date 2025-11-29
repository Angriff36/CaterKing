/**
 * Conflict Notification Component
 * Displays real-time conflict alerts and resolution options
 */

import { useState, useEffect } from 'react';
import {
  getConflictResolver,
  ConflictNotification,
} from '../services/conflictResolver';

interface ConflictNotificationProps {
  onConflictResolved?: (conflictId: string) => void;
}

export function ConflictNotificationComponent({
  onConflictResolved,
}: ConflictNotificationProps) {
  const [conflicts, setConflicts] = useState<ConflictNotification[]>([]);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const conflictResolver = getConflictResolver();
    if (!conflictResolver) return;

    // Subscribe to conflict notifications
    const unsubscribe = conflictResolver.onConflict(conflict => {
      setConflicts(prev => {
        // Avoid duplicates
        if (prev.find(c => c.id === conflict.id)) return prev;
        return [...prev, conflict];
      });
      setIsVisible(true);
    });

    return unsubscribe;
  }, []);

  const handleResolveConflict = (conflictId: string) => {
    const conflictResolver = getConflictResolver();
    if (conflictResolver) {
      conflictResolver.resolveConflict(conflictId);
      setConflicts(prev => prev.filter(c => c.id !== conflictId));
      onConflictResolved?.(conflictId);

      if (conflicts.length <= 1) {
        setIsVisible(false);
      }
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setConflicts([]);
  };

  if (!isVisible || conflicts.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md">
      {conflicts.map(conflict => (
        <div
          key={conflict.id}
          className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-2 rounded-r-md shadow-lg"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center">
                <svg
                  className="w-5 h-5 text-yellow-400 mr-2"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                <h3 className="text-sm font-medium text-yellow-800">
                  {conflict.autoResolved
                    ? 'Conflict Resolved'
                    : 'Sync Conflict Detected'}
                </h3>
              </div>

              <div className="mt-2 text-sm text-yellow-700">
                <p>
                  {conflict.conflictType === 'concurrent_edit' &&
                    'Multiple users edited the same item simultaneously.'}
                  {conflict.conflictType === 'version_mismatch' &&
                    'Data version mismatch detected.'}
                  {conflict.conflictType === 'user_collision' &&
                    `${conflict.users.join(', ')} are editing this item.`}
                </p>

                {conflict.autoResolved && (
                  <p className="mt-1 text-green-700 font-medium">
                    ✓ Automatically resolved using {conflict.strategy}
                  </p>
                )}

                <p className="mt-1 text-xs">
                  Table: {conflict.table} • Record: {conflict.recordId}
                </p>
              </div>
            </div>

            <div className="ml-4 flex-shrink-0 flex space-x-2">
              {!conflict.autoResolved && (
                <button
                  onClick={() => handleResolveConflict(conflict.id)}
                  className="bg-yellow-600 text-white px-3 py-1 rounded text-xs hover:bg-yellow-700 transition-colors"
                >
                  Resolve
                </button>
              )}

              <button
                onClick={handleDismiss}
                className="text-yellow-500 hover:text-yellow-700 transition-colors"
                aria-label="Dismiss"
              >
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Hook for accessing conflict notifications in components
 */
export function useConflictNotifications() {
  const [conflictCount, setConflictCount] = useState(0);
  const [hasUnresolvedConflicts, setHasUnresolvedConflicts] = useState(false);

  useEffect(() => {
    const conflictResolver = getConflictResolver();
    if (!conflictResolver) return;

    const unsubscribe = conflictResolver.onConflict(conflict => {
      if (!conflict.autoResolved) {
        setConflictCount(prev => prev + 1);
        setHasUnresolvedConflicts(true);
      }
    });

    return unsubscribe;
  }, []);

  const clearConflicts = () => {
    setConflictCount(0);
    setHasUnresolvedConflicts(false);
  };

  return {
    conflictCount,
    hasUnresolvedConflicts,
    clearConflicts,
  };
}
