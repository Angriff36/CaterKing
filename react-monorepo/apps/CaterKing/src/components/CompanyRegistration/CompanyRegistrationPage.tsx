import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@react-monorepo/ui';

interface RegistrationResult {
  registrationId: string;
  verificationToken?: string;
}

export const CompanyRegistrationPage: React.FC = () => {
  const [registrationResult, setRegistrationResult] =
    useState<RegistrationResult | null>(null);

  const handleRegistrationSuccess = (result: any) => {
    setRegistrationResult({
      registrationId: result.registrationId || 'pending',
      verificationToken: result.verificationToken,
    });
  };

  if (registrationResult) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Registration Submitted</CardTitle>
            <CardDescription>
              Your company registration has been submitted. Please check your email for verification.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Registration ID: {registrationResult.registrationId}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle>Company Registration</CardTitle>
          <CardDescription>
            Register your company to get started with CaterKing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 text-center">
            Registration form will be implemented here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CompanyRegistrationPage;

