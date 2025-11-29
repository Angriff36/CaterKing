import React, { useState } from 'react';
import CompanyRegistrationForm from './CompanyRegistrationForm';
import RegistrationSuccess from './RegistrationSuccess';

interface RegistrationResult {
  registrationId: string;
  verificationToken?: string;
}

export const CompanyRegistrationPage: React.FC = () => {
  const [registrationResult, setRegistrationResult] =
    useState<RegistrationResult | null>(null);
  const [showLogin, setShowLogin] = useState(false);

  const handleRegistrationSuccess = (result: any) => {
    setRegistrationResult({
      registrationId: result.registrationId,
      verificationToken: result.verificationToken,
    });
  };

  const handleLoginClick = () => {
    setShowLogin(true);
    // In a real app, this would navigate to the login page
    // For now, we'll just show a message
    alert('Login functionality will be implemented in the next subtask!');
  };

  if (showLogin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
              Login functionality coming soon!
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              This will be implemented in the next subtask.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (registrationResult) {
    // Use the actual registration data
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <RegistrationSuccess
          companyName="Your Company" // We'll update this when we have company data
          companySlug="your-company" // We'll update this when we have company data
          adminEmail="admin@yourcompany.com" // We'll update this when we have company data
          registrationId={registrationResult.registrationId}
          verificationToken={registrationResult.verificationToken}
          onLoginClick={handleLoginClick}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <CompanyRegistrationForm
        onSuccess={handleRegistrationSuccess}
        onError={error => {
          console.error('Registration error:', error);
        }}
      />
    </div>
  );
};

export default CompanyRegistrationPage;
