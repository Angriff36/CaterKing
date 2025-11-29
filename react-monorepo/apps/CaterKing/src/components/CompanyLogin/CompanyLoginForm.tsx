import React, { useState } from 'react';
import { useCompany } from '../../contexts/CompanyContext';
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

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="text-3xl font-bold text-gray-900 mb-2">Company Login</CardTitle>
        <CardDescription className="text-gray-600">
          Sign in to your company account to access CaterKing.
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
                caterking.com/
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

