// Comprehensive Error Handling Utilities

export interface AppError {
  code: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  context?: Record<string, any>;
  timestamp: number;
  userAction?: string;
  recoverable: boolean;
}

export class ErrorHandler {
  private static instance: ErrorHandler;
  private errorLog: AppError[] = [];
  private maxLogSize = 100;
  private retryAttempts = 3;

  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  // Log errors with context
  logError(error: Error | AppError, context?: Record<string, any>): void {
    const appError: AppError = this.normalizeError(error, context);

    // Add to local log
    this.errorLog.unshift(appError);
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(0, this.maxLogSize);
    }

    // Store in localStorage for persistence
    try {
      localStorage.setItem(
        'app_error_log',
        JSON.stringify(this.errorLog.slice(0, 20))
      );
    } catch (e) {
      console.warn('Could not save error log to localStorage');
    }

    // Console logging for development
    if (process.env.NODE_ENV === 'development') {
      console.error('App Error:', appError);
    }

    // Send to external service (if online)
    this.sendToErrorService(appError);
  }

  private normalizeError(
    error: Error | AppError,
    context?: Record<string, any>
  ): AppError {
    if ('code' in error && 'severity' in error) {
      return error as AppError;
    }

    // Convert regular Error to AppError
    const normalizedError: AppError = {
      code: this.getErrorCode(error),
      message: error.message || 'Unknown error occurred',
      severity: this.determineSeverity(error),
      context: { ...context, stack: error.stack },
      timestamp: Date.now(),
      recoverable: this.isRecoverable(error),
    };

    return normalizedError;
  }

  private getErrorCode(error: Error): string {
    if (error.name === 'NetworkError') return 'NETWORK_ERROR';
    if (error.name === 'ValidationError') return 'VALIDATION_ERROR';
    if (error.message.includes('fetch')) return 'API_ERROR';
    if (error.message.includes('localStorage')) return 'STORAGE_ERROR';
    return 'UNKNOWN_ERROR';
  }

  private determineSeverity(
    error: Error
  ): 'low' | 'medium' | 'high' | 'critical' {
    if (error.message.includes('critical') || error.name === 'SecurityError')
      return 'critical';
    if (error.name === 'NetworkError' || error.message.includes('API'))
      return 'high';
    if (error.name === 'ValidationError') return 'medium';
    return 'low';
  }

  private isRecoverable(error: Error): boolean {
    const recoverableErrors = [
      'NetworkError',
      'TimeoutError',
      'ValidationError',
    ];
    return (
      recoverableErrors.includes(error.name) || error.message.includes('retry')
    );
  }

  // Send errors to external logging service
  private async sendToErrorService(error: AppError): Promise<void> {
    if (!navigator.onLine) return; // Skip if offline

    // Skip remote posting in local development to avoid 404 spam when no error endpoint exists
    try {
      const hostname =
        window.location && (window.location.hostname as string | undefined);
      const nodeEnv = (process.env as any).NODE_ENV as string | undefined;
      if (
        nodeEnv === 'development' ||
        /localhost|127\.0\.0\.1/.test(hostname || '')
      ) {
        // In development, we keep errors in local log and skip remote POST
        return;
      }
    } catch (e) {
      // ignore and proceed
    }

    try {
      // In a real app, replace with your error logging service
      const response = await fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(error),
      });

      if (!response.ok) {
        throw new Error('Failed to send error to service');
      }
    } catch (e) {
      // Silently fail - don't create infinite error loops
      console.warn('Could not send error to logging service:', e);
    }
  }

  // Retry mechanism for recoverable errors
  async withRetry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = this.retryAttempts,
    backoffMs: number = 1000
  ): Promise<T> {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        const appError = this.normalizeError(error as Error);

        if (attempt === maxAttempts || !appError.recoverable) {
          this.logError(appError, { attemptNumber: attempt });
          throw error;
        }

        // Wait before retrying with exponential backoff
        await new Promise(resolve => setTimeout(resolve, backoffMs * attempt));
      }
    }

    throw new Error('Maximum retry attempts exceeded');
  }

  // Get recent errors for debugging
  getRecentErrors(count: number = 10): AppError[] {
    return this.errorLog.slice(0, count);
  }

  // Clear error log
  clearErrors(): void {
    this.errorLog = [];
    localStorage.removeItem('app_error_log');
  }
}

// Network error handling
export class NetworkError extends Error {
  constructor(
    message: string,
    public status?: number,
    public url?: string
  ) {
    super(message);
    this.name = 'NetworkError';
  }
}

// Validation error handling
export class ValidationError extends Error {
  constructor(
    message: string,
    public field?: string,
    public value?: any
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// API error handling
export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public endpoint?: string,
    public response?: any
  ) {
    super(message);
    this.name = 'APIError';
  }
}

// Storage error handling
export class StorageError extends Error {
  constructor(
    message: string,
    public operation?: string,
    public key?: string
  ) {
    super(message);
    this.name = 'StorageError';
  }
}

export const errorHandler = ErrorHandler.getInstance();
