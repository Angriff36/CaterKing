import React, { useState, useEffect } from 'react';
import { 
  conflictNotificationService,
  ConflictUINotification 
} from '../services/ConflictNotificationService';
import { ConflictNotificationToast } from './ConflictNotificationToast';
import { ConflictResolutionPanel } from './ConflictResolutionPanel';
import { TaskAssignment } from '../types/PrepList';
import { RealTimeTaskDatabase } from '../services/realTimeTaskDatabase';
import { useCompany } from '../contexts/CompanyContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Button, Badge } from '@react-monorepo/ui';
import { Bell } from 'lucide-react';

export function GlobalConflictNotificationManager() {
  const [notifications, setNotifications] = useState<ConflictUINotification[]>([]);
  const [selectedConflict, setSelectedConflict] = useState<ConflictUINotification | null>(null);
  const [localTask, setLocalTask] = useState<TaskAssignment | null>(null);
  const [remoteTask, setRemoteTask] = useState<TaskAssignment | null>(null);
  const [isResolutionPanelOpen, setIsResolutionPanelOpen] = useState(false);
  const { currentCompany, currentEmployee } = useCompany();

  // Subscribe to conflict notifications
  useEffect(() => {
    const unsubscribe = conflictNotificationService.subscribe((notification) => {
      setNotifications(prev => [notification, ...prev]);
    });

    // Load existing notifications
    setNotifications(conflictNotificationService.getActiveNotifications());

    // Cleanup old notifications every 5 minutes
    const cleanupInterval = setInterval(() => {
      conflictNotificationService.clearOld();
      setNotifications(conflictNotificationService.getActiveNotifications());
    }, 5 * 60 * 1000);

    return () => {
      unsubscribe();
      clearInterval(cleanupInterval);
    };
  }, []);

  const handleResolveConflict = async (notificationId: string) => {
    const notification = notifications.find(n => n.id === notificationId);
    if (!notification || !notification.conflictData) return;

    try {
      // Fetch current task states
      const localTaskData = await RealTimeTaskDatabase.getTaskAssignment(
        notification.taskId,
        notification.eventId
      );

      const remoteTaskData = await RealTimeTaskDatabase.getTaskAssignment(
        notification.taskId,
        notification.eventId
      );

      if (localTaskData && remoteTaskData) {
        setLocalTask(localTaskData);
        setRemoteTask(remoteTaskData);
        setSelectedConflict(notification);
        setIsResolutionPanelOpen(true);
      }
    } catch (error) {
      console.error('[GlobalConflictNotificationManager] Error loading task data:', error);
    }
  };

  const handleDismissNotification = (notificationId: string) => {
    conflictNotificationService.dismiss(notificationId);
    setNotifications(conflictNotificationService.getActiveNotifications());
  };

  const handleConflictResolved = async (resolvedTask: TaskAssignment) => {
    if (selectedConflict) {
      // Mark notification as resolved
      conflictNotificationService.markResolved(selectedConflict.id);
      setNotifications(conflictNotificationService.getActiveNotifications());
    }

    // Close resolution panel
    setIsResolutionPanelOpen(false);
    setSelectedConflict(null);
    setLocalTask(null);
    setRemoteTask(null);
  };

  const handleCancelResolution = () => {
    setIsResolutionPanelOpen(false);
    setSelectedConflict(null);
    setLocalTask(null);
    setRemoteTask(null);
  };

  // Get action-required count
  const actionRequiredCount = notifications.filter(n => n.requiresAction).length;

  return (
    <>
      {/* Notification Toast Stack */}
      <div className="fixed top-4 right-4 z-50 space-y-2 max-w-md">
        {notifications.slice(0, 3).map((notification) => (
          <ConflictNotificationToast
            key={notification.id}
            notification={notification}
            onResolve={handleResolveConflict}
            onDismiss={handleDismissNotification}
          />
        ))}

        {/* Show count if more than 3 */}
        {notifications.length > 3 && (
          <div className="bg-gray-100 border border-gray-200 rounded-md p-2 text-center">
            <p className="text-sm text-gray-600">
              +{notifications.length - 3} more notification(s)
            </p>
          </div>
        )}
      </div>

      {/* Notification Bell Icon (optional - for global nav) */}
      {actionRequiredCount > 0 && (
        <div className="fixed top-4 left-4 z-40">
          <button
            className="relative p-2 bg-white rounded-full shadow-lg hover:shadow-xl transition-shadow"
            onClick={() => {
              // Could open a notification center here
              console.log('Notification center clicked');
            }}
          >
            <Bell className="w-5 h-5 text-gray-700" />
            {actionRequiredCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 text-xs"
              >
                {actionRequiredCount}
              </Badge>
            )}
          </button>
        </div>
      )}

      {/* Conflict Resolution Dialog */}
      <Dialog open={isResolutionPanelOpen} onOpenChange={setIsResolutionPanelOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Resolve Conflict</DialogTitle>
          </DialogHeader>

          {selectedConflict && localTask && remoteTask && currentEmployee && (
            <ConflictResolutionPanel
              taskId={selectedConflict.taskId}
              eventId={selectedConflict.eventId}
              userId={currentEmployee.id}
              localTask={localTask}
              remoteTask={remoteTask}
              onConflictResolved={handleConflictResolved}
              onCancel={handleCancelResolution}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

