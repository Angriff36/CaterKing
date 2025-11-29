// src/services/enhancedCompanyAuth.ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
const getSupabase = (): SupabaseClient => {
  try {
    // Prefer a globally shared client if present (set in core)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = globalThis as any;
    if (w && w.__SUPABASE_CLIENT__) {
      console.log('EnhancedCompanyAuth: Using global Supabase client');
      return w.__SUPABASE_CLIENT__ as SupabaseClient;
    }
  } catch {
    // ignore
  }

  console.log('EnhancedCompanyAuth: Creating own Supabase client');

  // Fallback: check both Vite env and global fallback for headless testing
  const viteEnv = (import.meta as unknown as { env?: { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string } }).env;
  const globalEnv = typeof window !== 'undefined' ? (window as any).__VITE_ENV__ : null;

  const url = viteEnv?.VITE_SUPABASE_URL || globalEnv?.VITE_SUPABASE_URL || '';
  const key = viteEnv?.VITE_SUPABASE_ANON_KEY || globalEnv?.VITE_SUPABASE_ANON_KEY || '';

  console.log('EnhancedCompanyAuth: Client config - URL:', url ? 'SET' : 'MISSING', 'Key:', key ? 'SET' : 'MISSING');

  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
};

export interface LoginCredentials {
  companySlug: string;
  email: string;
  password: string;
}

import type { Company, CompanyEmployee } from '@react-monorepo/shared/types';

export interface AuthResult {
  success: boolean;
  error?: string;
  data?: {
    employee: CompanyEmployee;
    company: Company;
    sessionToken: string;
  };
}

export interface AuthState {
  isAuthenticated: boolean;
  employee: CompanyEmployee;
  company: Company;
  sessionToken: string;
}

export class EnhancedCompanyAuthService {
  private static instance: EnhancedCompanyAuthService;
  private _supabaseClient: SupabaseClient | null = null;

  public static getInstance(): EnhancedCompanyAuthService {
    // Always create a new instance in headless/test environment to ensure fresh Supabase client
    if (typeof window !== 'undefined' && (window as any).__VITE_ENV__) {
      console.log('EnhancedCompanyAuth: Creating fresh instance for headless testing');
      EnhancedCompanyAuthService.instance = new EnhancedCompanyAuthService();
    }

    if (!EnhancedCompanyAuthService.instance) {
      EnhancedCompanyAuthService.instance = new EnhancedCompanyAuthService();
    }
    return EnhancedCompanyAuthService.instance;
  }

  // Public getter for the Supabase client (what CompanyContext expects)
  public get supabase(): SupabaseClient {
    if (!this._supabaseClient) {
      this._supabaseClient = getSupabase();
    }
    return this._supabaseClient;
  }

  async initialize(): Promise<void> {
    console.log('��� Initializing EnhancedCompanyAuthService...');
    
    // Check for existing session
    const sessionData = localStorage.getItem('prepchef_session');
    if (sessionData) {
      console.log('ℹ️ Found saved session in localStorage');
      try {
        const session = JSON.parse(sessionData);
        const now = Date.now();
        const sessionAge = now - session.timestamp;
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours
        
        if (sessionAge >= maxAge) {
          localStorage.removeItem('prepchef_session');
          console.log('ℹ️ Session expired, removed from localStorage');
        }
      } catch {
        localStorage.removeItem('prepchef_session');
        console.log('ℹ️ Invalid session data, removed from localStorage');
      }
    } else {
      console.log('ℹ️ No saved session found in localStorage');
    }
    
    console.log('ℹ️ No saved session found');
    console.log('✅ Auth service initialization complete');
  }

  async login(credentials: LoginCredentials): Promise<AuthResult> {
    try {
      console.log('��� Starting enhanced login for:', {
        companySlug: credentials.companySlug,
        email: credentials.email,
      });

      const normalizedSlug = credentials.companySlug.toLowerCase().trim();
      const normalizedEmail = credentials.email.toLowerCase().trim();

      // Get company from database
      const { data: company, error: companyError } = await getSupabase()
        .from('companies')
        .select('*')
        .ilike('slug', normalizedSlug)
        .eq('is_active', true)
        .single();

      if (companyError || !company) {
        return {
          success: false,
          error: `Company '${credentials.companySlug}' not found or inactive`,
        };
      }

      // Perform real authentication with Supabase
      const { data: signInData, error: signInError } = await getSupabase().auth.signInWithPassword({
        email: normalizedEmail,
        password: credentials.password,
      });

      if (signInError) {
        console.warn('Supabase signIn failed:', signInError);
        return {
          success: false,
          error: signInError.message || 'Invalid email or password',
        };
      }

      // Verify the employee exists and is active in the specified company
      const { data: employee, error: employeeError } = await getSupabase()
        .from('company_employees')
        .select('*')
        .eq('company_id', company.id)
        .ilike('email', normalizedEmail)
        .eq('is_active', true)
        .single();

      if (employeeError || !employee) {
        // User authenticated but doesn't belong to the company or is inactive
        // Sign out to avoid leaving an authenticated session for the wrong tenant
        try { await getSupabase().auth.signOut(); } catch { /* no-op */ }
        return {
          success: false,
          error: `Employee '${credentials.email}' not found or inactive for this company`,
        };
      }

      // Optional: set RLS context for backend policies, if available
      try {
        await getSupabase().rpc('set_current_user_email', { email: normalizedEmail });
      } catch {
        // RLS context RPC not available in some environments; continue without blocking login
      }

      // Persist minimal session data for app context (Supabase persists its own session internally)
      const sessionToken = signInData?.session?.access_token || (await this.generateSessionToken(employee.id, company.id));
      const sessionData = {
        employee,
        company,
        sessionToken,
        timestamp: Date.now(),
      };
      localStorage.setItem('prepchef_session', JSON.stringify(sessionData));

      return {
        success: true,
        data: {
          employee,
          company,
          sessionToken,
        },
      };
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: 'Login failed due to an unexpected error',
      };
    }
  }

  // Alias for login method
  async loginCompany(credentials: LoginCredentials): Promise<AuthResult> {
    return this.login(credentials);
  }

  async getAuthState(): Promise<AuthState | null> {
    try {
      const sessionData = localStorage.getItem('prepchef_session');
      if (!sessionData) return null;

      const session = JSON.parse(sessionData);
      const now = Date.now();
      const sessionAge = now - session.timestamp;
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours

      if (sessionAge >= maxAge) {
        localStorage.removeItem('prepchef_session');
        return null;
      }

      return {
        isAuthenticated: true,
        employee: session.employee,
        company: session.company,
        sessionToken: session.sessionToken,
      };
    } catch (error) {
      console.error('Get auth state error:', error);
      return null;
    }
  }

  subscribe(callback: (authState: AuthState | null) => void): () => void {
    // Simple subscription that just calls the callback immediately with current state
    const checkAuth = () => {
      this.getAuthState().then(state => callback(state));
    };
    
    // Call immediately
    checkAuth();
    
    // Return unsubscribe function
    return () => {
      // No-op unsubscribe
    };
  }

  // Generate session token
  private async generateSessionToken(
    employeeId: string,
    companyId: string
  ): Promise<string> {
    const payload = {
      employeeId,
      companyId,
      timestamp: Date.now(),
    };
    return btoa(JSON.stringify(payload));
  }

  // Check if user is authenticated
  async isAuthenticated(): Promise<boolean> {
    try {
      const sessionData = localStorage.getItem('prepchef_session');
      if (!sessionData) return false;

      const session = JSON.parse(sessionData);
      const now = Date.now();
      const sessionAge = now - session.timestamp;
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours

      return sessionAge < maxAge;
    } catch (error) {
      console.error('Session check error:', error);
      return false;
    }
  }

  // Get current session
  async getCurrentSession(): Promise<{ employee: CompanyEmployee; company: Company; sessionToken: string; timestamp: number } | null> {
    try {
      const sessionData = localStorage.getItem('prepchef_session');
      if (!sessionData) return null;

      const session = JSON.parse(sessionData);
      const now = Date.now();
      const sessionAge = now - session.timestamp;
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours

      if (sessionAge >= maxAge) {
        localStorage.removeItem('prepchef_session');
        return null;
      }

      return session;
    } catch (error) {
      console.error('Get session error:', error);
      return null;
    }
  }

  // Logout
  async logout(): Promise<void> {
    try {
  await getSupabase().auth.signOut();
    } catch {
      // ignore signOut errors during cleanup
    } finally {
      localStorage.removeItem('prepchef_session');
      localStorage.removeItem('company_auth');
      localStorage.removeItem('prepchef:access_granted');
    }
  }
}

export const enhancedCompanyAuth = EnhancedCompanyAuthService.getInstance();

// Default export for backward compatibility
export default EnhancedCompanyAuthService;
