/**
 * useAnalytics Hook
 * 
 * Purpose: Provide analytics data to dashboard components
 * Created: October 13, 2025
 * Task: #7.4 - Design and Implement Dashboard User Interface
 */

import { useState, useEffect, useCallback } from 'react';
import { 
  AnalyticsService,
  type EmployeePerformance,
  type TaskAnalytics,
  type WorkloadDistribution,
  type AnalyticsSnapshot
} from '../services/AnalyticsService';
import { useCompany } from '../contexts/CompanyContext';

export interface DateRange {
  start: Date;
  end: Date;
}

export interface AnalyticsData {
  employeePerformance: EmployeePerformance[];
  taskAnalytics: TaskAnalytics[];
  workloadDistribution: WorkloadDistribution[];
  companySnapshot: AnalyticsSnapshot | null;
  isLoading: boolean;
  error: Error | null;
}

export function useAnalytics(dateRange?: DateRange) {
  const { currentCompany } = useCompany();
  const [data, setData] = useState<AnalyticsData>({
    employeePerformance: [],
    taskAnalytics: [],
    workloadDistribution: [],
    companySnapshot: null,
    isLoading: true,
    error: null
  });
  
  const [refreshKey, setRefreshKey] = useState(0);
  
  const loadAnalytics = useCallback(async () => {
    if (!currentCompany?.id) {
      setData(prev => ({ ...prev, isLoading: false }));
      return;
    }
    
    try {
      setData(prev => ({ ...prev, isLoading: true, error: null }));
      
      // Load all analytics data in parallel
      const [
        employeePerformance,
        taskAnalytics,
        workloadDistribution,
        companySnapshot
      ] = await Promise.all([
        AnalyticsService.getEmployeePerformance(currentCompany.id, dateRange),
        AnalyticsService.getTaskAnalytics(currentCompany.id),
        AnalyticsService.getWorkloadDistribution(currentCompany.id),
        AnalyticsService.getCompanySnapshot(currentCompany.id, 'daily')
      ]);
      
      setData({
        employeePerformance,
        taskAnalytics,
        workloadDistribution,
        companySnapshot,
        isLoading: false,
        error: null
      });
    } catch (error) {
      console.error('[useAnalytics] Error loading analytics:', error);
      setData(prev => ({
        ...prev,
        isLoading: false,
        error: error as Error
      }));
    }
  }, [currentCompany?.id, dateRange, refreshKey]);
  
  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);
  
  const refresh = useCallback(() => {
    setRefreshKey(prev => prev + 1);
  }, []);
  
  return {
    ...data,
    refresh,
    companyId: currentCompany?.id || null
  };
}

export function useEmployeePerformance(dateRange?: DateRange) {
  const { currentCompany } = useCompany();
  const [performance, setPerformance] = useState<EmployeePerformance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    if (!currentCompany?.id) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    AnalyticsService.getEmployeePerformance(currentCompany.id, dateRange)
      .then(data => {
        setPerformance(data);
        setIsLoading(false);
      })
      .catch(err => {
        setError(err);
        setIsLoading(false);
      });
  }, [currentCompany?.id, dateRange]);
  
  return { performance, isLoading, error };
}

export function useWorkloadDistribution() {
  const { currentCompany } = useCompany();
  const [workload, setWorkload] = useState<WorkloadDistribution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    if (!currentCompany?.id) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    AnalyticsService.getWorkloadDistribution(currentCompany.id)
      .then(data => {
        setWorkload(data);
        setIsLoading(false);
      })
      .catch(err => {
        setError(err);
        setIsLoading(false);
      });
  }, [currentCompany?.id]);
  
  const refresh = useCallback(() => {
    if (!currentCompany?.id) return;
    
    AnalyticsService.getWorkloadDistribution(currentCompany.id)
      .then(data => setWorkload(data))
      .catch(err => setError(err));
  }, [currentCompany?.id]);
  
  return { workload, isLoading, error, refresh };
}

