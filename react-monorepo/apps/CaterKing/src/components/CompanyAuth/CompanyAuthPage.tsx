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

  // If user is already authenticated (from CompanyContext), redirect to dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // If user is already authenticated (from EnhancedCompanyAuthService), show a simple dashboard placeholder
  if (authState?.isAuthenticated) {
    const { company, employee } = authState;
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <h1 className="text-xl font-semibold text-gray-900">
                  PrepChef - {company?.name}
                </h1>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-600">
                  Welcome, {employee?.name} ({employee?.role})
                </span>
                <Button
                  onClick={() =>
                    EnhancedCompanyAuthService.getInstance().logout()
                  }
                  variant="outline"
                  size="sm"
                >
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            <Card className="h-96 flex items-center justify-center">
              <CardContent className="text-center">
                <CardTitle className="text-2xl font-bold text-gray-900 mb-4">
                  Welcome to PrepChef
                </CardTitle>
                <CardDescription className="text-gray-600 mb-6">
                  Use the navigation menu to access different features.
                </CardDescription>
                <Alert>
                  <AlertDescription>
                    <div className="space-y-2 text-sm text-gray-500">
                      <p>
                        <strong>Company:</strong> {company?.name}
                      </p>
                      <p>
                        <strong>Employee:</strong> {employee?.name}
                      </p>
                      <p>
                        <strong>Role:</strong> {employee?.role}
                      </p>
                      <p>
                        <strong>Email:</strong> {employee?.email}
                      </p>
                    </div>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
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
