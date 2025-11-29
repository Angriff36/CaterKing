import { supabase } from '@react-monorepo/supabase';

export interface DataLeakageEvent {
  id: string;
  timestamp: string;
  eventType: 'unauthorized_access' | 'cross_company_query' | 'missing_company_id' | 'suspicious_activity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  companyId?: string;
  attemptedCompanyId?: string;
  query?: string;
  tableName?: string;
  details: string;
  ipAddress?: string;
  userAgent?: string;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface MonitoringConfig {
  enableRealTimeAlerts: boolean;
  alertThresholds: {
    unauthorizedAccess: number; // alerts per minute
    crossCompanyQueries: number;
    missingCompanyId: number;
  };
  retentionDays: number;
  enableAuditLogging: boolean;
}

class DataLeakageMonitorService {
  private static instance: DataLeakageMonitorService;
  private config: MonitoringConfig;
  private eventBuffer: DataLeakageEvent[] = [];
  private alertCallbacks: ((event: DataLeakageEvent) => void)[] = [];
  private isMonitoring = false;

  private constructor() {
    this.config = {
      enableRealTimeAlerts: true,
      alertThresholds: {
        unauthorizedAccess: 5, // 5 unauthorized access attempts per minute
        crossCompanyQueries: 3, // 3 cross-company queries per minute
        missingCompanyId: 10, // 10 queries missing company_id per minute
      },
      retentionDays: 90,
      enableAuditLogging: true,
    };
  }

  static getInstance(): DataLeakageMonitorService {
    if (!DataLeakageMonitorService.instance) {
      DataLeakageMonitorService.instance = new DataLeakageMonitorService();
    }
    return DataLeakageMonitorService.instance;
  }

  // Start monitoring for data leakage
  startMonitoring(): void {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    console.log('[DataLeakageMonitor] Started monitoring for data leakage events');
    
    // Process buffered events every 30 seconds
    setInterval(() => {
      this.processBufferedEvents();
    }, 30000);
  }

  // Stop monitoring
  stopMonitoring(): void {
    this.isMonitoring = false;
    console.log('[DataLeakageMonitor] Stopped monitoring');
  }

  // Log a data leakage event
  async logEvent(event: Omit<DataLeakageEvent, 'id' | 'timestamp' | 'resolved'>): Promise<void> {
    const fullEvent: DataLeakageEvent = {
      ...event,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      resolved: false,
    };

    // Add to buffer for batch processing
    this.eventBuffer.push(fullEvent);

    // Immediate alert for critical events
    if (event.severity === 'critical') {
      await this.sendImmediateAlert(fullEvent);
    }

    // Log to console in development
    if (import.meta.env.DEV) {
      console.warn('[DataLeakageMonitor] Event detected:', fullEvent);
    }
  }

  // Monitor database query for potential data leakage
  async monitorQuery(
    query: string,
    tableName: string,
    companyId: string | null,
    userId?: string
  ): Promise<void> {
    const issues: string[] = [];

    // Check for missing company_id in queries
    if (!companyId && this.requiresCompanyId(tableName)) {
      issues.push('Query missing company_id filter');
      await this.logEvent({
        eventType: 'missing_company_id',
        severity: 'high',
        userId,
        tableName,
        query,
        details: `Query on ${tableName} missing company_id filter`,
      });
    }

    // Check for potential cross-company data access
    if (this.detectCrossCompanyQuery(query, companyId)) {
      issues.push('Potential cross-company data access detected');
      await this.logEvent({
        eventType: 'cross_company_query',
        severity: 'critical',
        userId,
        companyId: companyId || undefined,
        tableName,
        query,
        details: `Query may access data from other companies: ${query}`,
      });
    }

    // Check for suspicious patterns
    if (this.detectSuspiciousPatterns(query)) {
      issues.push('Suspicious query pattern detected');
      await this.logEvent({
        eventType: 'suspicious_activity',
        severity: 'medium',
        userId,
        companyId: companyId || undefined,
        tableName,
        query,
        details: `Suspicious query pattern: ${query}`,
      });
    }

    if (issues.length > 0 && import.meta.env.DEV) {
      console.warn('[DataLeakageMonitor] Query issues detected:', issues);
    }
  }

  // Monitor API request for data leakage
  async monitorApiRequest(
    endpoint: string,
    method: string,
    companyId: string | null,
    userId?: string,
    requestData?: any
  ): Promise<void> {
    // Check if API endpoint requires company context
    if (this.requiresCompanyContext(endpoint) && !companyId) {
      await this.logEvent({
        eventType: 'unauthorized_access',
        severity: 'high',
        userId,
        details: `API request to ${endpoint} missing company context`,
      });
    }

    // Check for company_id in request data that doesn't match current context
    if (requestData && companyId && requestData.company_id && requestData.company_id !== companyId) {
      await this.logEvent({
        eventType: 'unauthorized_access',
        severity: 'critical',
        userId,
        companyId,
        attemptedCompanyId: requestData.company_id,
        details: `API request attempted to access different company data`,
      });
    }
  }

  // Check if table requires company_id filtering
  private requiresCompanyId(tableName: string): boolean {
    const companyScopedTables = [
      'prep_lists',
      'events',
      'recipes',
      'methods',
      'containers',
      'prep_tasks',
      'task_assignments',
      'company_employees',
    ];
    return companyScopedTables.includes(tableName);
  }

  // Detect potential cross-company queries
  private detectCrossCompanyQuery(query: string, companyId: string | null): boolean {
    const suspiciousPatterns = [
      /WHERE\s+company_id\s*!=\s*['"]?[^'"]*['"]?/i, // company_id != something
      /WHERE\s+company_id\s*IS\s+NULL/i, // company_id IS NULL
      /WHERE\s+company_id\s*NOT\s+IN/i, // company_id NOT IN
      /SELECT\s+\*\s+FROM\s+\w+\s+WHERE\s+(?!.*company_id)/i, // SELECT * without company_id filter
      /UPDATE\s+\w+\s+SET.*WHERE\s+(?!.*company_id)/i, // UPDATE without company_id filter
      /DELETE\s+FROM\s+\w+\s+WHERE\s+(?!.*company_id)/i, // DELETE without company_id filter
    ];

    return suspiciousPatterns.some(pattern => pattern.test(query));
  }

  // Detect suspicious query patterns
  private detectSuspiciousPatterns(query: string): boolean {
    const suspiciousPatterns = [
      /UNION\s+SELECT/i, // SQL injection attempt
      /DROP\s+TABLE/i, // Table dropping
      /TRUNCATE\s+TABLE/i, // Table truncation
      /ALTER\s+TABLE/i, // Schema modification
      /CREATE\s+TABLE/i, // Table creation
      /INSERT\s+INTO\s+.*\s+SELECT/i, // Mass data insertion
    ];

    return suspiciousPatterns.some(pattern => pattern.test(query));
  }

  // Check if API endpoint requires company context
  private requiresCompanyContext(endpoint: string): boolean {
    const companyScopedEndpoints = [
      '/api/prep-lists',
      '/api/events',
      '/api/recipes',
      '/api/methods',
      '/api/containers',
      '/api/tasks',
      '/api/assignments',
    ];

    return companyScopedEndpoints.some(scope => endpoint.startsWith(scope));
  }

  // Process buffered events and send alerts
  private async processBufferedEvents(): Promise<void> {
    if (this.eventBuffer.length === 0) return;

    const events = [...this.eventBuffer];
    this.eventBuffer = [];

    // Store events in database
    if (this.config.enableAuditLogging) {
      await this.storeEvents(events);
    }

    // Check thresholds and send alerts
    await this.checkThresholdsAndAlert(events);
  }

  // Store events in database
  private async storeEvents(events: DataLeakageEvent[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('data_leakage_events')
        .insert(events);

      if (error) {
        console.error('[DataLeakageMonitor] Failed to store events:', error);
      }
    } catch (error) {
      console.error('[DataLeakageMonitor] Error storing events:', error);
    }
  }

  // Check thresholds and send alerts
  private async checkThresholdsAndAlert(events: DataLeakageEvent[]): Promise<void> {
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);

    // Count events by type in the last minute
    const recentEvents = events.filter(event => 
      new Date(event.timestamp) > oneMinuteAgo
    );

    const eventCounts = recentEvents.reduce((counts, event) => {
      counts[event.eventType] = (counts[event.eventType] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);

    // Check thresholds
    for (const [eventType, count] of Object.entries(eventCounts)) {
      const threshold = this.config.alertThresholds[eventType as keyof typeof this.config.alertThresholds];
      if (threshold && count >= threshold) {
        await this.sendThresholdAlert(eventType, count, threshold);
      }
    }

    // Send individual alerts for high/critical severity events
    for (const event of recentEvents) {
      if (event.severity === 'high' || event.severity === 'critical') {
        await this.sendImmediateAlert(event);
      }
    }
  }

  // Send immediate alert for critical events
  private async sendImmediateAlert(event: DataLeakageEvent): Promise<void> {
    if (!this.config.enableRealTimeAlerts) return;

    // Call registered alert callbacks
    this.alertCallbacks.forEach(callback => {
      try {
        callback(event);
      } catch (error) {
        console.error('[DataLeakageMonitor] Error in alert callback:', error);
      }
    });

    // Log to console
    console.error(`[DataLeakageMonitor] CRITICAL ALERT: ${event.eventType}`, event);
  }

  // Send threshold alert
  private async sendThresholdAlert(eventType: string, count: number, threshold: number): Promise<void> {
    if (!this.config.enableRealTimeAlerts) return;

    const alertEvent: DataLeakageEvent = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      eventType: eventType as any,
      severity: 'high',
      details: `Threshold exceeded: ${count} ${eventType} events in the last minute (threshold: ${threshold})`,
      resolved: false,
    };

    await this.sendImmediateAlert(alertEvent);
  }

  // Register alert callback
  onAlert(callback: (event: DataLeakageEvent) => void): void {
    this.alertCallbacks.push(callback);
  }

  // Remove alert callback
  offAlert(callback: (event: DataLeakageEvent) => void): void {
    const index = this.alertCallbacks.indexOf(callback);
    if (index > -1) {
      this.alertCallbacks.splice(index, 1);
    }
  }

  // Get recent events
  async getRecentEvents(limit = 100): Promise<DataLeakageEvent[]> {
    try {
      const { data, error } = await supabase
        .from('data_leakage_events')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('[DataLeakageMonitor] Failed to get recent events:', error);
      return [];
    }
  }

  // Get events by company
  async getEventsByCompany(companyId: string, limit = 100): Promise<DataLeakageEvent[]> {
    try {
      const { data, error } = await supabase
        .from('data_leakage_events')
        .select('*')
        .eq('company_id', companyId)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('[DataLeakageMonitor] Failed to get events by company:', error);
      return [];
    }
  }

  // Update configuration
  updateConfig(newConfig: Partial<MonitoringConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  // Get current configuration
  getConfig(): MonitoringConfig {
    return { ...this.config };
  }
}

export const dataLeakageMonitor = DataLeakageMonitorService.getInstance();

