import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';
import { errorHandler, AppError } from '@react-monorepo/shared/utils';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: any;
  isRetrying: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  private retryCount = 0;
  private maxRetries = 3;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      isRetrying: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    // Log error with context
    errorHandler.logError(error, {
      componentStack: errorInfo.componentStack,
      errorBoundary: true,
      retryCount: this.retryCount,
    });

    this.setState({ errorInfo });

    // Call parent error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleRetry = () => {
    if (this.retryCount < this.maxRetries) {
      this.setState({ isRetrying: true });
      this.retryCount++;

      // Reset error state after a brief delay
      setTimeout(() => {
        this.setState({
          hasError: false,
          error: null,
          errorInfo: null,
          isRetrying: false,
        });
      }, 1000);
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  renderErrorDetails = () => {
    if (!this.state.error) return null;

    const isProduction = process.env.NODE_ENV === 'production';

    if (isProduction) {
      return (
        <details className="mt-4 p-4 bg-gray-50 rounded-lg">
          <summary className="cursor-pointer text-sm font-medium text-gray-700 flex items-center gap-2">
            <Bug className="w-4 h-4" />
            Technical Details
          </summary>
          <div className="mt-2 text-sm text-gray-600">
            <p>
              <strong>Error:</strong> {this.state.error.message}
            </p>
            <p>
              <strong>Time:</strong> {new Date().toLocaleString()}
            </p>
            <p>
              <strong>Error ID:</strong> {Date.now()}
            </p>
          </div>
        </details>
      );
    }

    // Development mode - show full error details
    return (
      <details className="mt-4 p-4 bg-red-50 rounded-lg border border-red-200">
        <summary className="cursor-pointer text-sm font-medium text-red-700 flex items-center gap-2">
          <Bug className="w-4 h-4" />
          Development Error Details
        </summary>
        <div className="mt-2 text-xs text-red-600 font-mono">
          <p>
            <strong>Error:</strong> {this.state.error.message}
          </p>
          {this.state.error.stack && (
            <pre className="mt-2 whitespace-pre-wrap overflow-x-auto">
              {this.state.error.stack}
            </pre>
          )}
          {this.state.errorInfo?.componentStack && (
            <div className="mt-2">
              <strong>Component Stack:</strong>
              <pre className="whitespace-pre-wrap">
                {this.state.errorInfo.componentStack}
              </pre>
            </div>
          )}
        </div>
      </details>
    );
  };

  render() {
    if (this.state.hasError) {
      // Show custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Show loading state while retrying
      if (this.state.isRetrying) {
        return (
          <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                Retrying...
              </h2>
              <p className="text-gray-600">
                Please wait while we attempt to recover
              </p>
            </div>
          </div>
        );
      }

      // Show error UI
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
            <div className="text-center mb-6">
              <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h1 className="text-xl font-bold text-gray-800 mb-2">
                Something went wrong
              </h1>
              <p className="text-gray-600">
                We encountered an unexpected error. Don't worry, this has been
                reported and we're working to fix it.
              </p>
            </div>

            <div className="space-y-3">
              {this.retryCount < this.maxRetries && (
                <button
                  onClick={this.handleRetry}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Try Again ({this.maxRetries - this.retryCount} attempts left)
                </button>
              )}

              <button
                onClick={this.handleReload}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Page
              </button>

              <button
                onClick={this.handleGoHome}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Home className="w-4 h-4" />
                Go to Home
              </button>
            </div>

            {this.renderErrorDetails()}

            <div className="mt-6 p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
              <strong>💡 What you can do:</strong>
              <ul className="mt-1 list-disc list-inside space-y-1">
                <li>Try refreshing the page</li>
                <li>Check your internet connection</li>
                <li>Clear your browser cache</li>
                <li>Contact support if the problem persists</li>
              </ul>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Higher-order component for easy error boundary wrapping
export function withErrorBoundary<P extends {}>(
  Component: React.ComponentType<P>,
  errorFallback?: ReactNode
) {
  return function WrappedComponent(props: P) {
    return (
      <ErrorBoundary fallback={errorFallback}>
        <Component {...props} />
      </ErrorBoundary>
    );
  };
}
