import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import CompanyLoginForm from '../CompanyLogin/CompanyLoginForm';
import CompanyRegistrationPage from '../CompanyRegistration/CompanyRegistrationPage';
import EnhancedCompanyAuthService, {
  type AuthState,
} from '../../services/enhancedCompanyAuth';
import { useCompany } from '../../contexts/CompanyContext';
import { Button } from '@react-monorepo/ui';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Alert, AlertDescription } from '@react-monorepo/ui';

type AuthMode = 'login' | 'registration';

export const CompanyAuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useCompany();
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [isInitialized, setIsInitialized] = useState(false);
  const [authState, setAuthState] = useState<AuthState | null>(null);

  useEffect(() => {
    const authService = EnhancedCompanyAuthService.getInstance();
    let isMounted = true;

    // Initialize the auth service and load any existing session
    const initializeAuth = async () => {
      try {
        await authService.initialize();
        if (!isMounted) return;

        const currentState = await authService.getAuthState();
        if (!isMounted) return;

        setAuthState(currentState);
      } catch (error) {
        console.error('Error initializing auth service:', error);
      } finally {
        if (isMounted) {
          setIsInitialized(true);
        }
      }
    };

    void initializeAuth();

    // Subscribe to auth state changes
    const unsubscribe = authService.subscribe(newState => {
      if (!isMounted) return;
      setAuthState(newState);

      // If user is authenticated, redirect to dashboard
      if (newState?.isAuthenticated) {
        console.log('User authenticated, redirecting to dashboard...');
        navigate('/dashboard', { replace: true });
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // If user is already authenticated (from CompanyContext), redirect to dashboard
  // This MUST be called before any early returns to follow Rules of Hooks
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleLoginSuccess = (result: any) => {
    console.log('Login successful:', result);
    // Navigate to dashboard after successful login
    navigate('/dashboard', { replace: true });
  };

  const handleLoginError = (error: string) => {
    console.error('Login error:', error);
  };

  const handleRegistrationSuccess = (result: any) => {
    console.log('Registration successful:', result);
    // Switch to login mode after successful registration
    setAuthMode('login');
    alert('Registration successful! Please log in with your new credentials.');
  };

  const handleSwitchToRegistration = () => {
    setAuthMode('registration');
  };

  const handleSwitchToLogin = () => {
    setAuthMode('login');
  };

  // Show loading while initializing
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Initializing authentication...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If user is already authenticated (from EnhancedCompanyAuthService), redirect to dashboard
  // This is handled by the useEffect above, but we can also check here
  if (authState?.isAuthenticated || isAuthenticated) {
    // Redirect is handled by useEffect, just return null while redirecting
    return null;
  }

  // Show login or registration form
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      {authMode === 'login' ? (
        <CompanyLoginForm
          onSuccess={handleLoginSuccess}
          onError={handleLoginError}
          onSwitchToRegistration={handleSwitchToRegistration}
        />
      ) : (
        <div className="w-full max-w-2xl">
          <div className="mb-6 text-center">
            <Button
              onClick={handleSwitchToLogin}
              variant="link"
              className="text-sm text-blue-600 hover:text-blue-500 p-0 h-auto"
            >
              ← Back to Login
            </Button>
          </div>
          <CompanyRegistrationPage />
        </div>
      )}
    </div>
  );
};

export default CompanyAuthPage;
