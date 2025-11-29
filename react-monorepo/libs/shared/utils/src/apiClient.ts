import { errorHandler, NetworkError, APIError } from './errorHandler';

export interface ApiConfig {
  baseURL: string;
  timeout?: number;
  retries?: number;
  headers?: Record<string, string>;
}

export class ApiClient {
  private config: ApiConfig;
  private abortControllers: Map<string, AbortController> = new Map();

  constructor(config: ApiConfig) {
    this.config = {
      timeout: 10000,
      retries: 3,
      ...config,
    };
  }

  async request<T>(
    endpoint: string,
    options: RequestInit & { timeout?: number; retries?: number } = {}
  ): Promise<T> {
    const url = `${this.config.baseURL}${endpoint}`;
    const requestId = `${Date.now()}-${Math.random()}`;

    // Create abort controller for request cancellation
    const controller = new AbortController();
    this.abortControllers.set(requestId, controller);

    const {
      timeout = this.config.timeout,
      retries = this.config.retries,
      ...fetchOptions
    } = options;

    const requestOptions: RequestInit = {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...this.config.headers,
        ...fetchOptions.headers,
      },
    };

    try {
      return await errorHandler.withRetry(async () => {
        // Check if offline
        if (!navigator.onLine) {
          throw new NetworkError('No internet connection', 0, url);
        }

        // Set up timeout
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => {
            controller.abort();
            reject(
              new NetworkError(`Request timeout after ${timeout}ms`, 0, url)
            );
          }, timeout);
        });

        // Make the request
        const requestPromise = fetch(url, requestOptions);

        const response = await Promise.race([requestPromise, timeoutPromise]);

        // Clean up abort controller
        this.abortControllers.delete(requestId);

        // Handle HTTP errors
        if (!response.ok) {
          let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
          let responseData;

          try {
            responseData = await response.json();
            if (responseData.error?.message) {
              errorMessage = responseData.error.message;
            }
          } catch (e) {
            // Response is not JSON, use status text
          }

          throw new APIError(
            errorMessage,
            response.status,
            endpoint,
            responseData
          );
        }

        // Parse response
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          return data;
        } else {
          return response.text() as any;
        }
      }, retries);
    } catch (error) {
      this.abortControllers.delete(requestId);

      // Log error with request context
      errorHandler.logError(error as Error, {
        url,
        method: requestOptions.method || 'GET',
        requestId,
        timeout,
        retries,
      });

      throw error;
    }
  }

  // Convenience methods
  get<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  post<T>(endpoint: string, data?: any, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  put<T>(endpoint: string, data?: any, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  delete<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  patch<T>(endpoint: string, data?: any, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // Cancel all pending requests
  cancelAllRequests(): void {
    this.abortControllers.forEach(controller => {
      controller.abort();
    });
    this.abortControllers.clear();
  }

  // Cancel specific request
  cancelRequest(requestId: string): void {
    const controller = this.abortControllers.get(requestId);
    if (controller) {
      controller.abort();
      this.abortControllers.delete(requestId);
    }
  }
}

// Enhanced API client with offline support
export class OfflineApiClient extends ApiClient {
  private offlineQueue: any[] = [];
  private isProcessingQueue = false;

  constructor(config: ApiConfig) {
    super(config);
    this.loadOfflineQueue();
    this.setupOnlineHandler();
  }

  private loadOfflineQueue(): void {
    try {
      const saved = localStorage.getItem('api_offline_queue');
      if (saved) {
        this.offlineQueue = JSON.parse(saved);
      }
    } catch (error) {
      errorHandler.logError(error as Error, {
        context: 'loadOfflineQueue',
      });
    }
  }

  private saveOfflineQueue(): void {
    try {
      localStorage.setItem(
        'api_offline_queue',
        JSON.stringify(this.offlineQueue)
      );
    } catch (error) {
      errorHandler.logError(error as Error, {
        context: 'saveOfflineQueue',
      });
    }
  }

  private setupOnlineHandler(): void {
    window.addEventListener('online', () => {
      if (this.offlineQueue.length > 0) {
        this.processOfflineQueue();
      }
    });
  }

  async request<T>(
    endpoint: string,
    options: RequestInit & { offline?: boolean } = {}
  ): Promise<T> {
    try {
      return await super.request<T>(endpoint, options);
    } catch (error) {
      // If it's a network error and offline mode is enabled
      if (error instanceof NetworkError && options.offline !== false) {
        // Queue the request for later
        this.offlineQueue.push({
          endpoint,
          options: { ...options, offline: undefined }, // Remove offline flag
          timestamp: Date.now(),
        });
        this.saveOfflineQueue();

        // Return cached data if available
        const cachedData = this.getCachedResponse<T>(endpoint);
        if (cachedData) {
          return cachedData;
        }

        // If no cached data, throw offline error
        throw new NetworkError(
          'Request queued for when connection is restored',
          0,
          endpoint
        );
      }

      throw error;
    }
  }

  private getCachedResponse<T>(endpoint: string): T | null {
    try {
      const cached = localStorage.getItem(`api_cache_${endpoint}`);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        // Return cached data if less than 1 hour old
        if (Date.now() - timestamp < 3600000) {
          return data;
        }
      }
    } catch (error) {
      // Ignore cache errors
    }
    return null;
  }

  private async processOfflineQueue(): Promise<void> {
    if (this.isProcessingQueue || this.offlineQueue.length === 0) return;

    this.isProcessingQueue = true;
    const queue = [...this.offlineQueue];
    this.offlineQueue = [];

    for (const queuedRequest of queue) {
      try {
        await super.request(queuedRequest.endpoint, queuedRequest.options);
      } catch (error) {
        // Re-queue failed requests
        this.offlineQueue.push(queuedRequest);
        errorHandler.logError(error as Error, {
          context: 'processOfflineQueue',
          queuedRequest,
        });
      }
    }

    this.saveOfflineQueue();
    this.isProcessingQueue = false;
  }

  getQueueSize(): number {
    return this.offlineQueue.length;
  }

  clearQueue(): void {
    this.offlineQueue = [];
    this.saveOfflineQueue();
  }
}

// Create default API client instance
export const apiClient = new OfflineApiClient({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  retries: 3,
});
