import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import EnhancedCompanyAuthService from '../services/enhancedCompanyAuth';
import { Company, CompanyEmployee } from '@react-monorepo/shared/types';

interface CompanyContextType {
  // Current company state
  currentCompany: Company | null;
  currentEmployee: CompanyEmployee | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Authentication actions
  login: (companySlug: string, email: string, password: string) => Promise<{ company: Company; employee: CompanyEmployee }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  
  // Employee management
  getEmployees: () => Promise<CompanyEmployee[]>;
  addEmployee: (employeeData: { email: string }) => Promise<CompanyEmployee>;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

interface CompanyProviderProps {
  children: ReactNode;
}

export function CompanyProvider({ children }: CompanyProviderProps) {
  const [currentCompany, setCurrentCompany] = useState<Company | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<CompanyEmployee | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Debug state changes
  useEffect(() => {
    console.log('🔄 CompanyContext state changed:', {
      isAuthenticated,
      currentCompany: currentCompany?.name,
      currentEmployee: currentEmployee?.email,
      isLoading
    });
  }, [isAuthenticated, currentCompany, currentEmployee, isLoading]);

  const authService = EnhancedCompanyAuthService.getInstance();

  // Initialize company context on mount
  useEffect(() => {
    initializeCompanyContext();
  }, []);

  const initializeCompanyContext = async () => {
    try {
      setIsLoading(true);

      // Initialize the auth service first
      await authService.initialize();

      // Check for saved session in localStorage first (for development persistence)
      const savedSession = localStorage.getItem('prepchef_session');
      if (savedSession) {
        try {
          const sessionData = JSON.parse(savedSession);
          console.log('🔍 Found saved session data:', {
            hasEmployee: !!sessionData.employee,
            hasCompany: !!sessionData.company,
            employeeId: sessionData.employee?.id,
            companyId: sessionData.company?.id,
            timestamp: sessionData.timestamp,
            sessionDataKeys: Object.keys(sessionData)
          });

          const now = Date.now();
          const sessionAge = now - sessionData.timestamp;
          const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days for development

          console.log('🔍 Session age check:', {
            sessionAge: sessionAge / 1000 / 60 / 60 + ' hours',
            maxAge: maxAge / 1000 / 60 / 60 / 24 + ' days',
            isValidAge: sessionAge < maxAge
          });

          if (sessionAge < maxAge && sessionData.employee && sessionData.company) {                                                                             
            console.log('🔄 Restoring saved development session:', {
              company: sessionData.company.name,
              employee: sessionData.employee.email,
              age: Math.round(sessionAge / (1000 * 60 * 60)) + ' hours'
            });

            // Check if Supabase has a persisted auth session
            const { data: { session: supabaseSession }, error: sessionError } = await authService.supabase.auth.getSession();
            
            if (supabaseSession && !sessionError) {
              console.log('✅ Found Supabase auth session, restoring...');
              // Supabase session exists, use it
              setCurrentCompany(sessionData.company);
              setCurrentEmployee(sessionData.employee);
              setIsAuthenticated(true);

              // Load available companies for this employee
              await loadAvailableCompanies(sessionData.employee.id);
              setIsLoading(false);
              return;
            } else {
              console.warn('⚠️ No Supabase auth session found, clearing saved session');
              // No valid Supabase session, clear the saved session
              localStorage.removeItem('prepchef_session');
              // Continue to normal auth flow below
            }
          } else {
            console.log('🗑️ Saved session expired, removing');
            localStorage.removeItem('prepchef_session');
          }
        } catch (error) {
          console.warn('Invalid saved session data, removing');
          localStorage.removeItem('prepchef_session');
        }
      }

      // Fallback to auth service state
      const authState = await authService.getAuthState();
      console.log('🔍 Auth service state:', {
        authState: authState,
        isAuthenticated: authState?.isAuthenticated,
        hasCompany: !!authState?.company,
        hasEmployee: !!authState?.employee,
        employeeId: authState?.employee?.id,
        companyId: authState?.company?.id
      });

      if (authState && authState.isAuthenticated && authState.company && authState.employee) {
        setCurrentCompany(authState.company);
        setCurrentEmployee(authState.employee);
        setIsAuthenticated(true);

        // Load available companies for this employee
        await loadAvailableCompanies(authState.employee.id);
      } else {
        // No valid session, clear state
        clearCompanyState();
      }
    } catch (error) {
      console.error('Failed to initialize company context:', error);
      clearCompanyState();
    } finally {
      setIsLoading(false);
    }
  };

  const loadAvailableCompanies = async (employeeId: string) => {
    try {
      console.log('🔍 loadAvailableCompanies called with employeeId:', employeeId);
      console.log('🔍 authService.supabase exists:', !!authService.supabase);

      // Simplified query to avoid 400 errors - just get company_id first
      const { data: employeeData, error } = await authService.supabase
        .from('company_employees')
        .select('company_id')
        .eq('id', employeeId)
        .eq('is_active', true)
        .single();

      if (error || !employeeData) {
        console.error('Failed to load employee data:', error);
        return;
      }
    } catch (error) {
      console.error('Failed to load employee data:', error);
    }
  };

  const clearCompanyState = () => {
    setCurrentCompany(null);
    setCurrentEmployee(null);
    setIsAuthenticated(false);
  };

  const login = async (companySlug: string, email: string, password: string) => {
    try {
      setIsLoading(true);

      const result = await authService.loginCompany({
        companySlug,
        email,
        password
      });

      if (result.success && result.data?.company && result.data?.employee) {
        console.log('🎉 Login successful in CompanyContext, setting state...');

        // Set the access granted flag for database access BEFORE setting company context
        localStorage.setItem('prepchef:access_granted', '1');

        // Store session data for persistence (extended to 7 days for development)
        const sessionData = {
          employee: result.data.employee,
          company: result.data.company,
          sessionToken: result.data.sessionToken,
          timestamp: Date.now(),
          // Mark as development session for extended persistence
          isDevelopment: true,
          expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
        };
        localStorage.setItem('prepchef_session', JSON.stringify(sessionData));
        localStorage.setItem('company_auth', JSON.stringify({
          company: result.data.company,
          employee: result.data.employee,
        }));

        setCurrentCompany(result.data.company);
        setCurrentEmployee(result.data.employee);
        setIsAuthenticated(true);

        console.log('✅ State set - Company:', result.data.company.name, 'Employee:', result.data.employee.email);
        console.log('💾 Session saved for 7 days (development mode)');

        // Load available companies for this employee
        await loadAvailableCompanies(result.data.employee.id);

        console.log('🎯 Login complete, returning data');
        return { company: result.data.company, employee: result.data.employee };
      } else {
        console.error('❌ Login failed:', result.error);
        throw new Error(result.error || 'Login failed');
      }
    } catch (error) {
      clearCompanyState();
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
      clearCompanyState();
      // Clear the access granted flag on logout
      localStorage.removeItem('prepchef:access_granted');
    } catch (error) {
      console.error('Failed to logout:', error);
      // Clear state even if logout fails
      clearCompanyState();
      // Still clear access flag
      localStorage.removeItem('prepchef:access_granted');
    }
  };


  const clearAllCachedData = async () => {
    // Clear all localStorage data related to the previous company
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (
        key.startsWith('prep_') ||
        key.startsWith('event_') ||
        key.startsWith('recipe_') ||
        key.startsWith('method_') ||
        key.startsWith('container_') ||
        key.startsWith('task_') ||
        key.startsWith('employee_') ||
        key.startsWith('company_') ||
        key.startsWith('kitchen_')
      )) {
        keysToRemove.push(key);
      }
    }
    
    keysToRemove.forEach(key => localStorage.removeItem(key));

    // Clear any in-memory caches
    if (authService.loginCache && typeof authService.loginCache.clear === 'function') {
      authService.loginCache.clear();
    }
    if (authService.employeeCache && typeof authService.employeeCache.clear === 'function') {
      authService.employeeCache.clear();
    }
  };

  const refreshSession = async () => {
    await initializeCompanyContext();
  };

  const getEmployees = async () => {
    if (!currentCompany) {
      throw new Error('No company selected');
    }
    // Functionality not implemented - returns empty array
    return [];
  };

  const addEmployee = async (employeeData: { email: string }) => {
    if (!currentCompany) {
      throw new Error('No company selected');
    }
    // Functionality not implemented
    throw new Error('Not implemented yet');
  };

  const value: CompanyContextType = {
    currentCompany,
    currentEmployee,
    isAuthenticated,
    isLoading,
    login,
    logout,
    refreshSession,
    getEmployees,
    addEmployee,
  };

  // Expose context to window for debugging
  if (typeof window !== 'undefined') {
    (window as any).__COMPANY_CONTEXT__ = {
      currentCompany,
      currentEmployee,
      isAuthenticated,
      isLoading,
    };
  }

  return (
    <CompanyContext.Provider value={value}>
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);
  if (context === undefined) {
    throw new Error('useCompany must be used within a CompanyProvider');
  }
  return context;
}

// Hook for getting the current company ID safely
export function useCompanyId(): string | null {
  const { currentCompany } = useCompany();
  return currentCompany?.id || null;
}

// Hook for development login persistence info
export function useLoginPersistence(): {
  hasSavedSession: boolean;
  sessionAge?: string;
  daysRemaining?: number;
} {
  const [sessionInfo, setSessionInfo] = useState<{
    hasSavedSession: boolean;
    sessionAge?: string;
    daysRemaining?: number;
  }>({ hasSavedSession: false });

  useEffect(() => {
    const checkSession = () => {
      const savedSession = localStorage.getItem('prepchef_session');
      if (savedSession) {
        try {
          const sessionData = JSON.parse(savedSession);
          const now = Date.now();
          const sessionAge = now - sessionData.timestamp;
          const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
          const remaining = maxAge - sessionAge;

          if (remaining > 0) {
            const daysRemaining = Math.ceil(remaining / (24 * 60 * 60 * 1000));
            const hoursAge = Math.floor(sessionAge / (60 * 60 * 1000));
            setSessionInfo({
              hasSavedSession: true,
              sessionAge: hoursAge > 24 ? `${Math.floor(hoursAge / 24)} days` : `${hoursAge} hours`,
              daysRemaining
            });
          } else {
            setSessionInfo({ hasSavedSession: false });
          }
        } catch {
          setSessionInfo({ hasSavedSession: false });
        }
      } else {
        setSessionInfo({ hasSavedSession: false });
      }
    };

    checkSession();
    const interval = setInterval(checkSession, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  return sessionInfo;
}
