import { supabaseClient as supabase } from '@react-monorepo/supabase';
import { dataLeakageMonitor } from './dataLeakageMonitor';
import { useCompany } from '../contexts/CompanyContext';

// Original Supabase client methods
const originalFrom = supabase.from.bind(supabase);
const originalRpc = supabase.rpc.bind(supabase);

// Intercept database queries to monitor for data leakage
export function initializeQueryInterceptor() {
  // Override the from method to intercept table queries
  supabase.from = function(tableName: string) {
    const query = originalFrom(tableName);
    
    // Wrap the query methods to add monitoring
    const originalSelect = query.select.bind(query);
    const originalInsert = query.insert.bind(query);
    const originalUpdate = query.update.bind(query);
    const originalDelete = query.delete.bind(query);
    
    // Monitor SELECT queries - log synchronously, return original builder
    query.select = function(columns?: string) {
      const companyId = getCurrentCompanyId();
      monitorQuery('SELECT', tableName, companyId);
      return originalSelect(columns);
    };
    
    // Monitor INSERT queries - log synchronously, return original builder
    query.insert = function(values: any) {
      const companyId = getCurrentCompanyId();
      monitorQuery('INSERT', tableName, companyId);
      return originalInsert(values);
    };
    
    // Monitor UPDATE queries - log synchronously, return original builder
    query.update = function(values: any) {
      const companyId = getCurrentCompanyId();
      monitorQuery('UPDATE', tableName, companyId);
      return originalUpdate(values);
    };
    
    // Monitor DELETE queries - log synchronously, return original builder
    query.delete = function() {
      const companyId = getCurrentCompanyId();
      monitorQuery('DELETE', tableName, companyId);
      return originalDelete();
    };
    
    return query;
  };
  
  // Override RPC calls (async wrapper - no .then() monkey-patching)
  supabase.rpc = async function(functionName: string, args?: any) {
    const companyId = getCurrentCompanyId();
    monitorRpcCall(functionName, args, companyId);
    return await originalRpc(functionName, args);
  };
}

// Get current company ID from context
function getCurrentCompanyId(): string | null {
  try {
    // Try to get from localStorage first
    const stored = localStorage.getItem('company_auth');
    if (stored) {
      const { company } = JSON.parse(stored);
      return company?.id || null;
    }
    return null;
  } catch (error) {
    console.warn('[QueryInterceptor] Failed to get company ID:', error);
    return null;
  }
}

// Monitor database query
async function monitorQuery(operation: string, tableName: string, companyId: string | null) {
  try {
    // Check if this is a company-scoped table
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

    // Skip monitoring for connection test queries
    if (tableName === 'companies' && operation === 'SELECT') {
      return; // Connection test query
    }
    
    if (companyScopedTables.includes(tableName)) {
      // Check if company_id is missing
      if (!companyId) {
        await dataLeakageMonitor.logEvent({
          eventType: 'missing_company_id',
          severity: 'high',
          tableName,
          details: `${operation} query on ${tableName} missing company context`,
        });
      }
    }
  } catch (error) {
    console.error('[QueryInterceptor] Failed to monitor query:', error);
  }
}

// Monitor RPC calls
async function monitorRpcCall(functionName: string, args: any, companyId: string | null) {
  try {
    // Check for suspicious RPC calls
    const suspiciousFunctions = [
      'check_query_for_leakage',
      'monitor_rls_violation',
      'get_company_data_access_summary',
    ];
    
    if (suspiciousFunctions.includes(functionName)) {
      await dataLeakageMonitor.logEvent({
        eventType: 'suspicious_activity',
        severity: 'medium',
        details: `Suspicious RPC call: ${functionName}`,
      });
    }
  } catch (error) {
    console.error('[QueryInterceptor] Failed to monitor RPC call:', error);
  }
}

// Enhanced DatabaseService with monitoring
export class MonitoredDatabaseService {
  static async executeQuery(
    operation: string,
    tableName: string,
    queryFn: () => Promise<any>,
    companyId?: string
  ) {
    try {
      // Monitor the query before execution
      await dataLeakageMonitor.monitorQuery(
        operation,
        tableName,
        companyId || null
      );
      
      // Execute the query
      const result = await queryFn();
      
      return result;
    } catch (error) {
      // Log any errors as potential security issues
      await dataLeakageMonitor.logEvent({
        eventType: 'unauthorized_access',
        severity: 'medium',
        companyId: companyId || undefined,
        tableName,
        details: `Query error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
      
      throw error;
    }
  }
  
  static async executeApiRequest(
    endpoint: string,
    method: string,
    requestFn: () => Promise<any>,
    companyId?: string
  ) {
    try {
      // Monitor the API request
      await dataLeakageMonitor.monitorApiRequest(
        endpoint,
        method,
        companyId || null
      );
      
      // Execute the request
      const result = await requestFn();
      
      return result;
    } catch (error) {
      // Log any errors as potential security issues
      await dataLeakageMonitor.logEvent({
        eventType: 'unauthorized_access',
        severity: 'medium',
        companyId: companyId || undefined,
        details: `API request error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
      
      throw error;
    }
  }
}

// Initialize monitoring on app start
export function initializeDataLeakageMonitoring() {
  // Start the monitoring service
  dataLeakageMonitor.startMonitoring();
  
  // Initialize query interceptor
  initializeQueryInterceptor();
  
  console.log('[DataLeakageMonitor] Monitoring initialized');
}
