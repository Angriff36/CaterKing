/**
 * Conflict Prevention and Early Detection Service
 * Monitors user activity and provides warnings before conflicts occur
 */

export interface ActiveUserSession {
  userId: string;
  userName: string;
  taskId: string;
  eventId: string;
  recordType: 'task' | 'prep_list' | 'event' | 'recipe';
  recordId: string;
  lastActivity: number;
  activityType: 'viewing' | 'editing' | 'saving';
}

export interface ConflictWarning {
  id: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  suggestedAction: string;
  activeUsers: string[];
  timestamp: number;
}

type WarningCallback = (warning: ConflictWarning) => void;

export class ConflictPreventionService {
  private static instance: ConflictPreventionService;
  private activeSessions: Map<string, ActiveUserSession[]> = new Map();
  private warningCallbacks: Set<WarningCallback> = new Set();
  private readonly SESSION_TIMEOUT = 30000; // 30 seconds
  private readonly WARNING_THRESHOLD = 2; // Show warning if 2+ users on same record
  private cleanupInterval: NodeJS.Timeout | null = null;

  static getInstance(): ConflictPreventionService {
    if (!ConflictPreventionService.instance) {
      ConflictPreventionService.instance = new ConflictPreventionService();
    }
    return ConflictPreventionService.instance;
  }

  constructor() {
    // Auto-cleanup old sessions every 10 seconds
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldSessions();
    }, 10000);
  }

  /**
   * Register user activity on a record
   */
  registerActivity(session: Omit<ActiveUserSession, 'lastActivity'>): void {
    const key = this.getSessionKey(session.recordType, session.recordId);
    const now = Date.now();

    const activeSession: ActiveUserSession = {
      ...session,
      lastActivity: now,
    };

    // Get existing sessions for this record
    const sessions = this.activeSessions.get(key) || [];

    // Update or add session
    const existingIndex = sessions.findIndex(s => s.userId === session.userId);
    if (existingIndex >= 0) {
      sessions[existingIndex] = activeSession;
    } else {
      sessions.push(activeSession);
    }

    this.activeSessions.set(key, sessions);

    // Check if warning should be issued
    this.checkForPotentialConflicts(key, activeSession);
  }

  /**
   * Unregister user from a record (when they navigate away)
   */
  unregisterActivity(
    userId: string,
    recordType: string,
    recordId: string
  ): void {
    const key = this.getSessionKey(recordType, recordId);
    const sessions = this.activeSessions.get(key) || [];

    const filtered = sessions.filter(s => s.userId !== userId);
    if (filtered.length > 0) {
      this.activeSessions.set(key, filtered);
    } else {
      this.activeSessions.delete(key);
    }
  }

  /**
   * Get active users for a specific record
   */
  getActiveUsers(recordType: string, recordId: string): ActiveUserSession[] {
    const key = this.getSessionKey(recordType, recordId);
    const now = Date.now();

    const sessions = this.activeSessions.get(key) || [];

    // Filter out stale sessions
    return sessions.filter(s => now - s.lastActivity < this.SESSION_TIMEOUT);
  }

  /**
   * Check if editing would cause a conflict
   */
  wouldCauseConflict(
    userId: string,
    recordType: string,
    recordId: string
  ): { hasConflict: boolean; activeUsers: ActiveUserSession[] } {
    const activeUsers = this.getActiveUsers(recordType, recordId);
    const otherUsers = activeUsers.filter(
      u => u.userId !== userId && u.activityType === 'editing'
    );

    return {
      hasConflict: otherUsers.length > 0,
      activeUsers: otherUsers,
    };
  }

  /**
   * Subscribe to conflict warnings
   */
  onWarning(callback: WarningCallback): () => void {
    this.warningCallbacks.add(callback);
    return () => {
      this.warningCallbacks.delete(callback);
    };
  }

  /**
   * Check for potential conflicts and issue warnings
   */
  private checkForPotentialConflicts(key: string, currentSession: ActiveUserSession): void {
    const sessions = this.activeSessions.get(key) || [];
    const activeEditingSessions = sessions.filter(
      s => s.activityType === 'editing' && s.userId !== currentSession.userId
    );

    if (activeEditingSessions.length >= this.WARNING_THRESHOLD - 1) {
      // Multiple users editing same record
      const warning: ConflictWarning = {
        id: crypto.randomUUID(),
        message: this.generateWarningMessage(activeEditingSessions, currentSession),
        severity: activeEditingSessions.length >= 3 ? 'critical' : 'warning',
        suggestedAction: this.getSuggestedAction(activeEditingSessions.length),
        activeUsers: activeEditingSessions.map(s => s.userName),
        timestamp: Date.now(),
      };

      this.notifyWarning(warning);
    }
  }

  /**
   * Generate human-readable warning message
   */
  private generateWarningMessage(
    activeUsers: ActiveUserSession[],
    currentSession: ActiveUserSession
  ): string {
    const userNames = activeUsers.map(u => u.userName).join(', ');
    const recordType = currentSession.recordType.replace('_', ' ');

    if (activeUsers.length === 1) {
      return `${userNames} is currently editing this ${recordType}`;
    } else {
      return `${activeUsers.length} users (${userNames}) are editing this ${recordType}`;
    }
  }

  /**
   * Get suggested action based on number of active users
   */
  private getSuggestedAction(activeUserCount: number): string {
    if (activeUserCount === 1) {
      return 'Consider waiting for the other user to finish, or coordinate with them before making changes.';
    } else if (activeUserCount === 2) {
      return 'Multiple users are editing this record. Coordinate with your team to avoid conflicts.';
    } else {
      return 'High conflict risk! Please coordinate with your team immediately to avoid data loss.';
    }
  }

  /**
   * Notify all subscribers of a warning
   */
  private notifyWarning(warning: ConflictWarning): void {
    this.warningCallbacks.forEach(callback => {
      try {
        callback(warning);
      } catch (error) {
        console.error('[ConflictPreventionService] Error in warning callback:', error);
      }
    });
  }

  /**
   * Generate session key
   */
  private getSessionKey(recordType: string, recordId: string): string {
    return `${recordType}:${recordId}`;
  }

  /**
   * Cleanup old sessions
   */
  private cleanupOldSessions(): void {
    const now = Date.now();

    for (const [key, sessions] of this.activeSessions) {
      const activeSessions = sessions.filter(
        s => now - s.lastActivity < this.SESSION_TIMEOUT
      );

      if (activeSessions.length > 0) {
        this.activeSessions.set(key, activeSessions);
      } else {
        this.activeSessions.delete(key);
      }
    }
  }

  /**
   * Get all active sessions (for monitoring dashboard)
   */
  getAllActiveSessions(): Map<string, ActiveUserSession[]> {
    this.cleanupOldSessions();
    return new Map(this.activeSessions);
  }

  /**
   * Get statistics about active sessions
   */
  getStatistics(): {
    totalActiveSessions: number;
    recordsWithMultipleUsers: number;
    highRiskRecords: number; // 3+ users
    byRecordType: Record<string, number>;
  } {
    this.cleanupOldSessions();

    let totalSessions = 0;
    let recordsWithMultipleUsers = 0;
    let highRiskRecords = 0;
    const byRecordType: Record<string, number> = {};

    for (const [key, sessions] of this.activeSessions) {
      totalSessions += sessions.length;

      if (sessions.length > 1) {
        recordsWithMultipleUsers++;
      }

      if (sessions.length >= 3) {
        highRiskRecords++;
      }

      // Count by record type
      const recordType = key.split(':')[0];
      byRecordType[recordType] = (byRecordType[recordType] || 0) + 1;
    }

    return {
      totalActiveSessions: totalSessions,
      recordsWithMultipleUsers,
      highRiskRecords,
      byRecordType,
    };
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.activeSessions.clear();
    this.warningCallbacks.clear();
  }
}

// Global instance
export const conflictPreventionService = ConflictPreventionService.getInstance();

