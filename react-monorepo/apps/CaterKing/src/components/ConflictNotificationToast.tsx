import React from 'react';
import { ConflictUINotification } from '../services/ConflictNotificationService';
import { Alert, AlertDescription, Button, Badge } from '@react-monorepo/ui';
import { 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Info,
  X 
} from 'lucide-react';

interface ConflictNotificationToastProps {
  notification: ConflictUINotification;
  onResolve: (notificationId: string) => void;
  onDismiss: (notificationId: string) => void;
}

export function ConflictNotificationToast({
  notification,
  onResolve,
  onDismiss,
}: ConflictNotificationToastProps) {
  const getSeverityConfig = (severity: string) => {
    switch (severity) {
      case 'high':
        return {
          variant: 'destructive' as const,
          icon: <AlertTriangle className="w-4 h-4" />,
          bgClass: 'bg-red-50 border-red-200',
        };
      case 'medium':
        return {
          variant: 'default' as const,
          icon: <Info className="w-4 h-4" />,
          bgClass: 'bg-orange-50 border-orange-200',
        };
      default:
        return {
          variant: 'default' as const,
          icon: <Info className="w-4 h-4" />,
          bgClass: 'bg-blue-50 border-blue-200',
        };
    }
  };

  const config = getSeverityConfig(notification.severity);

  return (
    <Alert className={`relative ${config.bgClass} shadow-lg animate-in slide-in-from-top-2`}>
      <button
        onClick={() => onDismiss(notification.id)}
        className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex items-start space-x-3 pr-8">
        <div className="flex-shrink-0 mt-0.5">
          {notification.autoResolved ? (
            <CheckCircle className="w-4 h-4 text-green-600" />
          ) : (
            config.icon
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-1">
            <p className="text-sm font-medium">
              {notification.message}
            </p>
            <Badge
              variant={notification.autoResolved ? 'outline' : config.variant}
              className="text-xs"
            >
              {notification.severity.toUpperCase()}
            </Badge>
          </div>

          {notification.conflictData && (
            <p className="text-xs text-gray-600 mb-2">
              {notification.conflictData.conflictingFields.length} field(s) affected:{' '}
              {notification.conflictData.conflictingFields.join(', ')}
            </p>
          )}

          {notification.requiresAction && (
            <div className="flex space-x-2 mt-2">
              <Button
                size="sm"
                variant="outline"
                className="text-xs h-7"
                onClick={() => onResolve(notification.id)}
              >
                Resolve Conflict
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-xs h-7"
                onClick={() => onDismiss(notification.id)}
              >
                Dismiss
              </Button>
            </div>
          )}

          {notification.autoResolved && (
            <p className="text-xs text-green-600 mt-1">
              ✓ Auto-resolved using {notification.conflictData?.resolution.strategy || 'smart merge'}
            </p>
          )}
        </div>
      </div>
    </Alert>
  );
}

