import React, { useState, useEffect } from 'react';
import {
  CompanyRegistrationService,
} from '../../services/companyRegistration';

interface VerificationState {
  status: 'loading' | 'success' | 'error' | 'expired';
  message: string;
  companySlug?: string;
}

interface EmailVerificationProps {
  onNavigateToLogin?: (companySlug?: string) => void;
  onNavigateToRegister?: () => void;
}

export const EmailVerification: React.FC<EmailVerificationProps> = ({
  onNavigateToLogin,
  onNavigateToRegister
}) => {
  const [verificationState, setVerificationState] = useState<VerificationState>({
    status: 'loading',
    message: 'Verifying your email address...'
  });

  const registrationService = CompanyRegistrationService.getInstance();

  useEffect(() => {
    const verifyEmail = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');
      const registrationId = urlParams.get('id');

      if (!token || !registrationId) {
        setVerificationState({
          status: 'error',
          message: 'Invalid verification link. Please check the link in your email and try again.'
        });
        return;
      }

      try {
        const result = await registrationService.completeRegistration(
          registrationId,
          token
        );

        if (result.success) {
          setVerificationState({
            status: 'success',
            message: 'Your email has been verified successfully! Your company account is now active.',
            companySlug: result.companySlug
          });
        } else {
          setVerificationState({
            status: 'error',
            message: result.error || 'Verification failed. The link may have expired or is invalid.'
          });
        }
      } catch (error) {
        console.error('Verification error:', error);
        setVerificationState({
          status: 'error',
          message: 'An error occurred during verification. Please try again later.'
        });
      }
    };

    verifyEmail();
  }, []);

  const handleLogin = () => {
    if (onNavigateToLogin) {
      onNavigateToLogin(verificationState.companySlug);
    } else {
      // Fallback: show login modal or navigate to auth page
      alert('Please use the login functionality from the main app.');
    }
  };

  const handleResendEmail = () => {
    // In a real app, we'd implement resend functionality
    alert('Resend functionality will be implemented in the next update.');
  };

  const handleBackToRegister = () => {
    if (onNavigateToRegister) {
      onNavigateToRegister();
    } else {
      alert('Please use the registration functionality from the main app.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          {/* Status Icon */}
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-6">
            {verificationState.status === 'loading' && (
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            )}
            {verificationState.status === 'success' && (
              <div className="rounded-full bg-green-100 p-3">
                <svg
                  className="h-8 w-8 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            )}
            {verificationState.status === 'error' && (
              <div className="rounded-full bg-red-100 p-3">
                <svg
                  className="h-8 w-8 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* Title */}
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            {verificationState.status === 'loading' && 'Verifying Email'}
            {verificationState.status === 'success' && 'Email Verified!'}
            {verificationState.status === 'error' && 'Verification Failed'}
            {verificationState.status === 'expired' && 'Link Expired'}
          </h2>

          {/* Message */}
          <p className="mt-2 text-sm text-gray-600">
            {verificationState.message}
          </p>

          {/* Actions */}
          <div className="mt-8 space-y-4">
            {verificationState.status === 'success' && (
              <>
                {verificationState.companySlug && (
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
                    <p className="text-sm text-blue-800">
                      Your company URL: <strong>prepchef.com/{verificationState.companySlug}</strong>
                    </p>
                  </div>
                )}
                <button
                  onClick={handleLogin}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Continue to Login
                </button>
              </>
            )}

            {verificationState.status === 'error' && (
              <div className="space-y-3">
                <button
                  onClick={handleResendEmail}
                  className="w-full flex justify-center py-3 px-4 border border-blue-600 rounded-md shadow-sm text-sm font-medium text-blue-600 bg-white hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Resend Verification Email
                </button>
                <button
                  onClick={handleBackToRegister}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Back to Registration
                </button>
              </div>
            )}

            {verificationState.status === 'expired' && (
              <div className="space-y-3">
                <button
                  onClick={handleResendEmail}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Send New Verification Email
                </button>
                <button
                  onClick={handleBackToRegister}
                  className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Register New Account
                </button>
              </div>
            )}
          </div>

          {/* Help Text */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-500">
              Need help? Contact our support team at{' '}
              <a
                href="mailto:support@prepchef.com"
                className="font-medium text-blue-600 hover:text-blue-500"
              >
                support@prepchef.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification;
