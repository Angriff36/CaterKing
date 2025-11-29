import { supabase } from '@react-monorepo/supabase';

interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  isLoading: boolean;
}

class AuthService {
  private static instance: AuthService;
  private authState: AuthState = {
    isAuthenticated: false,
    userId: null,
    isLoading: false,
  };

  private listeners: ((state: AuthState) => void)[] = [];
  private authCache: { isAuthenticated: boolean; lastCheck: number } | null =
    null;
  private readonly CACHE_DURATION = 2 * 60 * 1000; // 2 minutes cache for auth checks

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // Subscribe to auth state changes
  subscribe(callback: (state: AuthState) => void) {
    this.listeners.push(callback);
    callback(this.authState); // Immediate call with current state

    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(callback => callback(this.authState));
  }

  // Check if user has passed site password protection
  private hasSiteAccess(): boolean {
    try {
      return localStorage.getItem('prepchef:access_granted') === '1';
    } catch {
      // Fallback to cookie if localStorage blocked
      const cookie = document.cookie.match(/prepchef:access_granted=([^;]+)/);
      return cookie?.[1] === '1';
    }
  }

  // Sign in anonymously after site password verification (with caching)
  async ensureAuthenticated(): Promise<boolean> {
    const now = Date.now();

    // Return cached auth state if still valid
    if (
      this.authCache &&
      now - this.authCache.lastCheck < this.CACHE_DURATION
    ) {
      return this.authCache.isAuthenticated;
    }

    // First check if user has passed site password
    if (!this.hasSiteAccess()) {
      console.debug('[AuthService] User has not passed site password check');
      this.authCache = { isAuthenticated: false, lastCheck: now };
      return false;
    }

    // For now, just grant access if site password is verified
    // We'll handle company-specific auth in the company auth service
    console.log('[AuthService] Site access granted, allowing authentication');
    this.authState = {
      isAuthenticated: true,
      userId: 'site-user',
      isLoading: false,
    };
    this.authCache = { isAuthenticated: true, lastCheck: now };
    this.notifyListeners();
    return true;
  }

  // Force refresh auth cache (call when site access changes)
  refreshAuthCache(): void {
    this.authCache = null;
  }

  // Sign out (when user loses site access or manually signs out)
  async signOut(): Promise<void> {
    await supabase.auth.signOut();
    this.authState = {
      isAuthenticated: false,
      userId: null,
      isLoading: false,
    };
    this.notifyListeners();
  }

  getAuthState(): AuthState {
    return this.authState;
  }

  // Check current session (alias for ensureAuthenticated)
  async checkSession(): Promise<boolean> {
    return this.ensureAuthenticated();
  }
}

export const authService = AuthService.getInstance();
