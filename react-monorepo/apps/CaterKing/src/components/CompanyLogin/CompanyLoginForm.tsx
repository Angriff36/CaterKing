import React, { useState } from 'react';
import { useCompany } from '../../contexts/CompanyContext';
import { CompanyAuthService } from '../../services/companyAuth';
import { Button, Input, Label, Card, CardContent, CardDescription, CardHeader, CardTitle, Alert, AlertDescription } from '@react-monorepo/ui';
import { Eye, EyeOff } from 'lucide-react';

interface LoginCredentials {
  companySlug: string;
  email: string;
  password: string;
}

interface CompanyLoginFormProps {
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
  onSwitchToRegistration?: () => void;
}

export const CompanyLoginForm: React.FC<CompanyLoginFormProps> = ({
  onSuccess,
  onError,
  onSwitchToRegistration,
}) => {
  const [credentials, setCredentials] = useState<LoginCredentials>({
    companySlug: '',
    email: '',
    password: '',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useCompany();

  const handleInputChange = (field: keyof LoginCredentials, value: string) => {
    setCredentials(prev => ({
      ...prev,
      [field]: value,
    }));

    // Clear errors when user starts typing
    if (errors.length > 0) {
      setErrors([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors([]);

    // Basic validation
    const validationErrors: string[] = [];
    if (!credentials.companySlug.trim()) {
      validationErrors.push('Company slug is required');
    }
    if (!credentials.email.trim()) {
      validationErrors.push('Email is required');
    }
    if (!credentials.password.trim()) {
      validationErrors.push('Password is required');
    }

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }

    try {
      console.log('🚀 Calling CompanyContext login method...');
      const result = await login(credentials.companySlug, credentials.email, credentials.password);
      
      console.log('✅ CompanyContext login successful:', result);
      onSuccess?.(result);
    } catch (error) {
      console.error('❌ Login error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Login failed. Please try again.';
      setErrors([errorMessage]);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!credentials.companySlug.trim()) {
      setErrors(['Please enter your Company URL first']);
      return;
    }

    try {
      setIsLoading(true);
      setErrors([]);

      // Store company slug for the callback
      localStorage.setItem('oauth_company_slug', credentials.companySlug);

      const authService = CompanyAuthService.getInstance();
      const result = await authService.loginWithGoogle();

      if (!result.success) {
        setErrors([result.error || 'Failed to initiate Google login']);
        setIsLoading(false);
      }
      // If successful, user will be redirected to Google
    } catch (error) {
      console.error('❌ Google login error:', error);
      setErrors(['Failed to connect to Google. Please try again.']);
      setIsLoading(false);
    }
  };

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="text-3xl font-bold text-gray-900 mb-2">Company Login</CardTitle>
        <CardDescription className="text-gray-600">
          Sign in to your company account to access PrepChef.
        </CardDescription>
      </CardHeader>

      {errors.length > 0 && (
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>
              <h3 className="text-sm font-medium text-red-800">Login failed</h3>
              <div className="mt-2 text-sm text-red-700">
                <ul className="list-disc pl-5 space-y-1">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        </CardContent>
      )}

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Company Slug */}
          <div>
            <Label htmlFor="companySlug" className="block text-sm font-medium text-gray-700">
              Company URL
            </Label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                prepchef.com/
              </span>
              <Input
                type="text"
                id="companySlug"
                value={credentials.companySlug}
                onChange={e => handleInputChange('companySlug', e.target.value)}
                className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-r-md border-l-0"
                placeholder="your-company"
                autoComplete="organization"
                required
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <Label htmlFor="email" className="block text-sm font-medium text-gray-700">
              Email Address
            </Label>
            <Input
              type="email"
              id="email"
              value={credentials.email}
              onChange={e => handleInputChange('email', e.target.value)}
              className="mt-1"
              placeholder="your.email@company.com"
              autoComplete="email"
              required
            />
          </div>

          {/* Password */}
          <div>
            <Label htmlFor="password" className="block text-sm font-medium text-gray-700">
              Password
            </Label>
            <div className="mt-1 relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                id="password"
                value={credentials.password}
                onChange={e => handleInputChange('password', e.target.value)}
                className="pr-10"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute inset-y-0 right-0 pr-3 flex items-center h-full"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400" />
                )}
              </Button>
            </div>
          </div>

          {/* Forgot Password Link removed - functionality not implemented */}

          {/* Submit Button */}
          <div>
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-[44px] touch-manipulation"
              size="lg"
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </Button>
          </div>

          {/* Google Sign-In */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">Or continue with</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleGoogleLogin}
            disabled={isLoading || !credentials.companySlug}
            className="w-full min-h-[44px] touch-manipulation"
            size="lg"
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Sign in with Google
          </Button>
          {!credentials.companySlug && (
            <p className="text-xs text-amber-600 text-center -mt-2">
              Please enter your Company URL first
            </p>
          )}

          {/* Demo Credentials */}
          <Alert>
            <AlertDescription>
              <h3 className="text-sm font-medium text-gray-900 mb-2">
                Demo Credentials:
              </h3>
              <div className="text-xs text-gray-600 space-y-1">
                <div>
                  <strong>Company:</strong> demo-restaurant
                </div>
                <div>
                  <strong>Email:</strong> chef@demo-restaurant.com
                </div>
                <div>
                  <strong>Password:</strong> test123
                </div>
              </div>
            </AlertDescription>
          </Alert>

          {/* Switch to Registration */}
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Don't have a company account?{' '}
              <Button
                type="button"
                variant="link"
                onClick={onSwitchToRegistration}
                className="font-medium text-blue-600 hover:text-blue-500 p-2 h-10 min-h-[44px] touch-manipulation"
              >
                Register your company
              </Button>
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default CompanyLoginForm;
