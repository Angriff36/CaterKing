import React, { useState } from 'react';
import {
  CompanyRegistrationService,
  CompanyRegistrationData,
} from '../../services/companyRegistration';

interface CompanyRegistrationFormProps {
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
}

export const CompanyRegistrationForm: React.FC<
  CompanyRegistrationFormProps
> = ({ onSuccess, onError }) => {
  const [formData, setFormData] = useState<CompanyRegistrationData>({
    companyName: '',
    companySlug: '',
    contactEmail: '',
    contactPhone: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'US',
    },
    adminName: '',
    adminEmail: '',
    adminPassword: '',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [slugChecking, setSlugChecking] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const registrationService = CompanyRegistrationService.getInstance();

  const handleInputChange = (
    field: keyof CompanyRegistrationData,
    value: any
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));

    // Clear errors when user starts typing
    if (errors.length > 0) {
      setErrors([]);
    }

    // Auto-generate slug from company name
    if (field === 'companyName') {
      const slug = value
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      setFormData(prev => ({
        ...prev,
        companySlug: slug,
      }));
      setSlugAvailable(null);
    }
  };

  const handleAddressChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      address: {
        ...prev.address,
        [field]: value,
      },
    }));
  };

  const checkSlugAvailability = async () => {
    if (!formData.companySlug.trim()) return;

    setSlugChecking(true);
    try {
      const result = await registrationService.checkSlugAvailability(
        formData.companySlug
      );
      setSlugAvailable(result.available);
      if (!result.available && result.error) {
        setErrors([result.error]);
      }
    } catch (error) {
      console.error('Error checking slug availability:', error);
      setErrors(['Failed to check slug availability']);
    } finally {
      setSlugChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors([]);

    // Validate form data
    const validationErrors =
      registrationService.validateRegistrationData(formData);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }

    // Check slug availability if not already checked
    if (slugAvailable === null) {
      const slugCheck = await registrationService.checkSlugAvailability(
        formData.companySlug
      );
      if (!slugCheck.available) {
        setErrors([
          'Company slug is already taken. Please choose a different one.',
        ]);
        setIsLoading(false);
        return;
      }
    }

    try {
      const result = await registrationService.registerCompany(formData);

      if (result.success) {
        onSuccess?.(result);
      } else {
        setErrors([result.error || 'Registration failed']);
        onError?.(result.error || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      const errorMessage = 'Registration failed. Please try again.';
      setErrors([errorMessage]);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Register Your Company
        </h1>
        <p className="text-gray-600">
          Create your company account to start managing your kitchen operations
          with PrepChef.
        </p>
      </div>

      {errors.length > 0 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-red-400"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Please fix the following errors:
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <ul className="list-disc pl-5 space-y-1">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Company Information */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Company Information
          </h2>

          <div>
            <label
              htmlFor="companyName"
              className="block text-sm font-medium text-gray-700"
            >
              Company Name *
            </label>
            <input
              type="text"
              id="companyName"
              value={formData.companyName}
              onChange={e => handleInputChange('companyName', e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter your company name"
              required
            />
          </div>

          <div>
            <label
              htmlFor="companySlug"
              className="block text-sm font-medium text-gray-700"
            >
              Company URL Slug *
            </label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                prepchef.com/
              </span>
              <input
                type="text"
                id="companySlug"
                value={formData.companySlug}
                onChange={e => handleInputChange('companySlug', e.target.value)}
                onBlur={checkSlugAvailability}
                className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="your-company"
                required
              />
              <button
                type="button"
                onClick={checkSlugAvailability}
                disabled={slugChecking || !formData.companySlug.trim()}
                className="inline-flex items-center px-3 py-2 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
              >
                {slugChecking ? 'Checking...' : 'Check'}
              </button>
            </div>
            {slugAvailable !== null && (
              <p
                className={`mt-1 text-sm ${slugAvailable ? 'text-green-600' : 'text-red-600'}`}
              >
                {slugAvailable ? '✓ Available' : '✗ Not available'}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contactEmail"
              className="block text-sm font-medium text-gray-700"
            >
              Contact Email *
            </label>
            <input
              type="email"
              id="contactEmail"
              value={formData.contactEmail}
              onChange={e => handleInputChange('contactEmail', e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="contact@yourcompany.com"
              required
            />
          </div>

          <div>
            <label
              htmlFor="contactPhone"
              className="block text-sm font-medium text-gray-700"
            >
              Contact Phone
            </label>
            <input
              type="tel"
              id="contactPhone"
              value={formData.contactPhone}
              onChange={e => handleInputChange('contactPhone', e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="(555) 123-4567"
            />
          </div>
        </div>

        {/* Address Information */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Address Information
          </h2>

          <div>
            <label
              htmlFor="street"
              className="block text-sm font-medium text-gray-700"
            >
              Street Address
            </label>
            <input
              type="text"
              id="street"
              value={formData.address?.street || ''}
              onChange={e => handleAddressChange('street', e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="123 Main Street"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="city"
                className="block text-sm font-medium text-gray-700"
              >
                City
              </label>
              <input
                type="text"
                id="city"
                value={formData.address?.city || ''}
                onChange={e => handleAddressChange('city', e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="New York"
              />
            </div>

            <div>
              <label
                htmlFor="state"
                className="block text-sm font-medium text-gray-700"
              >
                State
              </label>
              <input
                type="text"
                id="state"
                value={formData.address?.state || ''}
                onChange={e => handleAddressChange('state', e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="NY"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="zipCode"
                className="block text-sm font-medium text-gray-700"
              >
                ZIP Code
              </label>
              <input
                type="text"
                id="zipCode"
                value={formData.address?.zipCode || ''}
                onChange={e => handleAddressChange('zipCode', e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="10001"
              />
            </div>

            <div>
              <label
                htmlFor="country"
                className="block text-sm font-medium text-gray-700"
              >
                Country
              </label>
              <select
                id="country"
                value={formData.address?.country || 'US'}
                onChange={e => handleAddressChange('country', e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="US">United States</option>
                <option value="CA">Canada</option>
                <option value="UK">United Kingdom</option>
                <option value="AU">Australia</option>
              </select>
            </div>
          </div>
        </div>

        {/* Admin Information */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Admin Account</h2>

          <div>
            <label
              htmlFor="adminName"
              className="block text-sm font-medium text-gray-700"
            >
              Admin Name *
            </label>
            <input
              type="text"
              id="adminName"
              value={formData.adminName}
              onChange={e => handleInputChange('adminName', e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter admin name"
              required
            />
          </div>

          <div>
            <label
              htmlFor="adminEmail"
              className="block text-sm font-medium text-gray-700"
            >
              Admin Email *
            </label>
            <input
              type="email"
              id="adminEmail"
              value={formData.adminEmail}
              onChange={e => handleInputChange('adminEmail', e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="admin@yourcompany.com"
              required
            />
          </div>

          <div>
            <label
              htmlFor="adminPassword"
              className="block text-sm font-medium text-gray-700"
            >
              Admin Password *
            </label>
            <input
              type="password"
              id="adminPassword"
              value={formData.adminPassword}
              onChange={e => handleInputChange('adminPassword', e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter password (min 6 characters)"
              required
              minLength={6}
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-6">
          <button
            type="submit"
            disabled={isLoading || slugAvailable === false}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Registering Company...' : 'Register Company'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CompanyRegistrationForm;
