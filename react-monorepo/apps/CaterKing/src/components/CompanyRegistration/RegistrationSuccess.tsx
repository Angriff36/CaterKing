import React from 'react';

interface RegistrationSuccessProps {
  companyName: string;
  companySlug: string;
  adminEmail: string;
  onLoginClick: () => void;
  registrationId?: string;
  verificationToken?: string;
}

export const RegistrationSuccess: React.FC<RegistrationSuccessProps> = ({
  companyName,
  companySlug,
  adminEmail,
  onLoginClick,
  registrationId,
  verificationToken,
}) => {
  // Create verification URL if we have the data
  const verificationUrl = registrationId && verificationToken
    ? `${window.location.origin}${window.location.pathname}?token=${verificationToken}&id=${registrationId}`
    : null;
  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="text-center">
        {/* Success Icon */}
        <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-6">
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

        {/* Success Message */}
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Registration Successful!
        </h1>

        <p className="text-lg text-gray-600 mb-8">
          Your company <strong>{companyName}</strong> has been successfully
          registered.
        </p>

        {/* Company Details */}
        <div className="bg-gray-50 rounded-lg p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Company Details
          </h2>
          <div className="space-y-3 text-left">
            <div className="flex justify-between">
              <span className="text-gray-600">Company Name:</span>
              <span className="font-medium">{companyName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Company URL:</span>
              <span className="font-medium text-blue-600">
                prepchef.com/{companySlug}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Admin Email:</span>
              <span className="font-medium">{adminEmail}</span>
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="bg-blue-50 rounded-lg p-6 mb-8">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            Next Steps
          </h3>
          <ol className="text-left text-blue-800 space-y-2">
            <li className="flex items-start">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium mr-3 mt-0.5">
                1
              </span>
              <span>
                Check your email ({adminEmail}) for a verification link
              </span>
            </li>
            <li className="flex items-start">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium mr-3 mt-0.5">
                2
              </span>
              <span>
                Click the verification link to activate your company account
              </span>
            </li>
            <li className="flex items-start">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium mr-3 mt-0.5">
                3
              </span>
              <span>
                Log in with your admin credentials to start managing your
                kitchen
              </span>
            </li>
          </ol>
        </div>

        {/* Development Testing Section */}
        {verificationUrl && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
            <h3 className="text-lg font-semibold text-yellow-900 mb-3">
              🔧 Development Testing
            </h3>
            <p className="text-yellow-800 mb-3">
              For testing purposes, you can verify your email immediately using the link below:
            </p>
            <div className="bg-white p-3 rounded border text-sm font-mono text-gray-800 break-all mb-3">
              {verificationUrl}
            </div>
            <button
              onClick={() => window.open(verificationUrl, '_blank')}
              className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700 text-sm font-medium"
            >
              Test Verification Link
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-4">
          <button
            onClick={onLoginClick}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Go to Login
          </button>

          <p className="text-sm text-gray-500">
            Didn't receive the email? Check your spam folder or contact support.
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegistrationSuccess;
