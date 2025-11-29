/**
 * Global Conflict Notification Service
 * Manages conflict notifications and integrates with the UI notification system
 */

import { ConflictDetectionResult } from './conflictResolutionService';
import { ConflictNotification as ConflictNotificationType } from './conflictResolver';

export interface ConflictUINotification {
  id: string;
  taskId: string;
  eventId: string;
  conflictType: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
  timestamp: number;
  autoResolved: boolean;
  requiresAction: boolean;
  conflictData: ConflictDetectionResult | null;
}

type ConflictNotificationCallback = (notification: ConflictUINotification) => void;

export class ConflictNotificationService {
  private static instance: ConflictNotificationService;
  private notifications: Map<string, ConflictUINotification> = new Map();
  private callbacks: Set<ConflictNotificationCallback> = new Set();
  private maxNotifications = 50;

  static getInstance(): ConflictNotificationService {
    if (!ConflictNotificationService.instance) {
      ConflictNotificationService.instance = new ConflictNotificationService();
    }
    return ConflictNotificationService.instance;
  }

  /**
   * Register callback for conflict notifications
   */
  subscribe(callback: ConflictNotificationCallback): () => void {
    this.callbacks.add(callback);
    return () => {
      this.callbacks.delete(callback);
    };
  }

  /**
   * Create and broadcast conflict notification
   */
  notify(params: {
    taskId: string;
    eventId: string;
    conflictType: string;
    severity: 'low' | 'medium' | 'high';
    conflictData?: ConflictDetectionResult;
    autoResolved?: boolean;
  }): string {
    const id = crypto.randomUUID();
    const notification: ConflictUINotification = {
      id,
      taskId: params.taskId,
      eventId: params.eventId,
      conflictType: params.conflictType,
      severity: params.severity,
      message: this.generateMessage(params.conflictType, params.severity, params.autoResolved),
      timestamp: Date.now(),
      autoResolved: params.autoResolved || false,
      requiresAction: !params.autoResolved,
      conflictData: params.conflictData || null,
    };

    // Add to notifications map
    this.notifications.set(id, notification);

    // Limit total notifications
    if (this.notifications.size > this.maxNotifications) {
      const oldest = Array.from(this.notifications.keys())[0];
      this.notifications.delete(oldest);
    }

    // Broadcast to all subscribers
    this.callbacks.forEach(callback => {
      try {
        callback(notification);
      } catch (error) {
        console.error('[ConflictNotificationService] Error in callback:', error);
      }
    });

    // Auto-dismiss auto-resolved notifications after 5 seconds
    if (notification.autoResolved) {
      setTimeout(() => {
        this.dismiss(id);
      }, 5000);
    }

    return id;
  }

  /**
   * Dismiss a notification
   */
  dismiss(notificationId: string): void {
    this.notifications.delete(notificationId);
  }

  /**
   * Dismiss all notifications for a task
   */
  dismissForTask(taskId: string, eventId: string): void {
    const toRemove: string[] = [];
    for (const [id, notification] of this.notifications) {
      if (notification.taskId === taskId && notification.eventId === eventId) {
        toRemove.push(id);
      }
    }
    toRemove.forEach(id => this.notifications.delete(id));
  }

  /**
   * Get all active notifications
   */
  getActiveNotifications(): ConflictUINotification[] {
    return Array.from(this.notifications.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * Get notifications requiring action
   */
  getActionRequired(): ConflictUINotification[] {
    return Array.from(this.notifications.values())
      .filter(n => n.requiresAction)
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * Mark notification as resolved
   */
  markResolved(notificationId: string): void {
    const notification = this.notifications.get(notificationId);
    if (notification) {
      notification.requiresAction = false;
      notification.autoResolved = true;
      setTimeout(() => this.dismiss(notificationId), 3000);
    }
  }

  /**
   * Generate human-readable conflict message
   */
  private generateMessage(
    conflictType: string,
    severity: 'low' | 'medium' | 'high',
    autoResolved?: boolean
  ): string {
    const severityText = severity === 'high' ? '⚠️' : severity === 'medium' ? '⚡' : 'ℹ️';
    const resolutionText = autoResolved ? ' (Auto-resolved)' : ' - Review Required';

    switch (conflictType) {
      case 'status_conflict':
        return `${severityText} Status conflict detected${resolutionText}`;
      case 'assignment_conflict':
        return `${severityText} Assignment conflict detected${resolutionText}`;
      case 'progress_conflict':
        return `${severityText} Progress conflict detected${resolutionText}`;
      case 'concurrent_edit':
        return `${severityText} Concurrent edit detected${resolutionText}`;
      case 'version_mismatch':
        return `${severityText} Version mismatch detected - Manual resolution required`;
      default:
        return `${severityText} Conflict detected${resolutionText}`;
    }
  }

  /**
   * Get conflict statistics
   */
  getStatistics(): {
    total: number;
    byType: Record<string, number>;
    bySeverity: Record<string, number>;
    autoResolved: number;
    actionRequired: number;
  } {
    const notifications = Array.from(this.notifications.values());
    const stats = {
      total: notifications.length,
      byType: {} as Record<string, number>,
      bySeverity: {} as Record<string, number>,
      autoResolved: 0,
      actionRequired: 0,
    };

    notifications.forEach(n => {
      // Count by type
      stats.byType[n.conflictType] = (stats.byType[n.conflictType] || 0) + 1;

      // Count by severity
      stats.bySeverity[n.severity] = (stats.bySeverity[n.severity] || 0) + 1;

      // Count resolution status
      if (n.autoResolved) stats.autoResolved++;
      if (n.requiresAction) stats.actionRequired++;
    });

    return stats;
  }

  /**
   * Clear all notifications
   */
  clearAll(): void {
    this.notifications.clear();
  }

  /**
   * Clear old notifications (older than 1 hour)
   */
  clearOld(): void {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    const toRemove: string[] = [];

    for (const [id, notification] of this.notifications) {
      if (notification.timestamp < oneHourAgo && notification.autoResolved) {
        toRemove.push(id);
      }
    }

    toRemove.forEach(id => this.notifications.delete(id));
  }
}

// Global instance
export const conflictNotificationService = ConflictNotificationService.getInstance();

