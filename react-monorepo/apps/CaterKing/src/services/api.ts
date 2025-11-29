// API Service Layer for Advanced Prep List Organizer
// This file provides a centralized way to make API calls

import { apiClient } from '@react-monorepo/shared/utils';
import { errorHandler, APIError, NetworkError } from '@react-monorepo/shared/utils';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Array<{
      field: string;
      message: string;
    }>;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

interface ApiConfig {
  baseURL: string;
  token?: string;
}

class ApiClient {
  private config: ApiConfig;
  private retryDelay = 1000; // Base retry delay in ms

  constructor(config: ApiConfig) {
    this.config = config;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      // Use the enhanced API client
      const response = await apiClient.request<ApiResponse<T>>(endpoint, {
        ...options,
        headers: {
          ...options.headers,
          ...(this.config.token
            ? { Authorization: `Bearer ${this.config.token}` }
            : {}),
        },
      });

      return response;
    } catch (error) {
      // Transform errors to our API response format
      if (error instanceof APIError) {
        return {
          success: false,
          error: {
            code: `API_${error.status}`,
            message: error.message,
            details: error.response?.details,
          },
        };
      }

      if (error instanceof NetworkError) {
        return {
          success: false,
          error: {
            code: 'NETWORK_ERROR',
            message:
              'Network connection failed. Please check your internet connection.',
          },
        };
      }

      // Log unexpected errors
      errorHandler.logError(error as Error, {
        endpoint,
        method: options.method || 'GET',
        context: 'api_request',
      });

      return {
        success: false,
        error: {
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred. Please try again.',
        },
      };
    }
  }

  // Authentication
  async login(email: string, password: string) {
    const response = await this.request<{
      token: string;
      user: {
        id: string;
        email: string;
        name: string;
        role: string;
      };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    // Store token if login successful
    if (response.success && response.data?.token) {
      this.config.token = response.data.token;
    }

    return response;
  }

  async logout() {
    return this.request('/auth/logout', {
      method: 'POST',
    });
  }

  // Prep Lists
  async getPrepLists(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }) {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.search) searchParams.set('search', params.search);

    const query = searchParams.toString();
    return this.request<any[]>(`/prep-lists${query ? `?${query}` : ''}`);
  }

  async createPrepList(data: {
    name: string;
    items: Array<{
      name: string;
      quantity: number;
      unit: string;
      notes?: string;
    }>;
  }) {
    return this.request('/prep-lists', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPrepList(id: string) {
    return this.request(`/prep-lists/${id}`);
  }

  async updatePrepList(
    id: string,
    data: {
      name?: string;
      items?: Array<{
        name: string;
        quantity: number;
        unit: string;
        notes?: string;
      }>;
    }
  ) {
    return this.request(`/prep-lists/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePrepList(id: string) {
    return this.request(`/prep-lists/${id}`, {
      method: 'DELETE',
    });
  }

  // Events
  async getEvents(params?: {
    status?: 'planning' | 'in-progress' | 'completed' | 'archived';
    date_from?: string;
    date_to?: string;
  }) {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.date_from) searchParams.set('date_from', params.date_from);
    if (params?.date_to) searchParams.set('date_to', params.date_to);

    const query = searchParams.toString();
    return this.request<any[]>(`/events${query ? `?${query}` : ''}`);
  }

  async createEvent(data: {
    name: string;
    date: string;
    invoiceNumber: string;
    totalServings?: number;
  }) {
    return this.request('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEvent(id: string, data: any) {
    return this.request(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteEvent(id: string) {
    return this.request(`/events/${id}`, {
      method: 'DELETE',
    });
  }

  // Team Members
  async getTeamMembers() {
    return this.request<any[]>('/team-members');
  }

  async createTeamMember(data: {
    name: string;
    role: string;
    skills: string[];
    availability: 'available' | 'busy' | 'unavailable';
  }) {
    return this.request('/team-members', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Task Assignments
  async assignTask(data: {
    eventId: string;
    prepItemId: string;
    ingredientIndex: number;
    assignedTo: string;
    estimatedTime?: number;
    priority: 'low' | 'medium' | 'high';
    dueDate?: string;
  }) {
    return this.request('/tasks/assign', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTaskStatus(
    taskId: string,
    data: {
      status: 'pending' | 'in-progress' | 'completed';
      completedAt?: string;
    }
  ) {
    return this.request(`/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // Analytics
  async getDashboardStats() {
    return this.request<{
      totalEvents: number;
      upcomingEvents: number;
      totalTasks: number;
      completedTasks: number;
      teamMembers: number;
      availableMembers: number;
      overallProgress: number;
    }>('/analytics/dashboard');
  }

  async getWorkloadDistribution() {
    return this.request<
      Array<{
        memberId: string;
        memberName: string;
        assignedTasks: number;
        completedTasks: number;
        workloadPercentage: number;
      }>
    >('/analytics/workload');
  }

  // Utility method to set authentication token
  setToken(token: string) {
    this.config.token = token;
  }

  // Utility method to clear authentication token
  clearToken() {
    this.config.token = undefined;
  }

  // Get connection status
  isOnline(): boolean {
    return navigator.onLine;
  }

  // Get offline queue size
  getOfflineQueueSize(): number {
    // TODO: Implement offline queue size check
    return 0;
  }
}

// Create and export a default API client instance
const apiClientInstance = new ApiClient({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/v1',
});

export default apiClientInstance;
export { ApiClient };
export type { ApiResponse, ApiConfig };

