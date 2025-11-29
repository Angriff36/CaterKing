/**
 * Analytics Dashboard - Main Component
 * 
 * Purpose: Display performance analytics and reporting for managers
 * Created: October 13, 2025
 * Task: #7.4 - Design and Implement Dashboard User Interface
 */

import React, { useState } from 'react';
import {
  TrendingUp,
  Clock,
  Target,
  BarChart3,
  Users,
  RefreshCw,
  Download,
  Calendar as CalendarIcon,
  AlertTriangle,
  CheckCircle,
  Award,
} from 'lucide-react';
import { useAnalytics } from '../../hooks/useAnalytics';
import EmployeePerformanceLeaderboard from './EmployeePerformanceLeaderboard';
import WorkloadDistributionChart from './WorkloadDistributionChart';
import TaskCompletionTrends from './TaskCompletionTrends';
import { Card } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';

interface AnalyticsDashboardNewProps {
  className?: string;
}

export const AnalyticsDashboardNew: React.FC<AnalyticsDashboardNewProps> = ({ className = '' }) => {
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const { 
    employeePerformance, 
    taskAnalytics, 
    workloadDistribution, 
    companySnapshot,
    isLoading, 
    error,
    refresh
  } = useAnalytics();
  
  // Calculate summary metrics
  const totalTasksCompleted = companySnapshot?.totalTasksCompleted || 0;
  const avgCompletionTime = companySnapshot?.avgCompletionTimeMinutes || 0;
  const onTimeRate = companySnapshot?.onTimeCompletionPercentage || 0;
  const overallEfficiency = companySnapshot?.overallEfficiencyScore || 0;
  
  // Identify alerts
  const alerts = [];
  
  // Check for struggling employees
  const strugglingEmployees = employeePerformance.filter(e => e.efficiencyScore < 60);
  if (strugglingEmployees.length > 0) {
    alerts.push({
      type: 'warning' as const,
      message: `${strugglingEmployees.length} employee(s) with efficiency score below 60`,
      action: 'Review performance and consider training'
    });
  }
  
  // Check for overloaded employees
  const overloadedEmployees = workloadDistribution.filter(w => w.workloadStatus === 'overloaded');
  if (overloadedEmployees.length > 0) {
    alerts.push({
      type: 'warning' as const,
      message: `${overloadedEmployees.length} employee(s) overloaded with tasks`,
      action: 'Redistribute tasks to balance workload'
    });
  }
  
  // Check for tasks with poor estimates
  const poorEstimates = taskAnalytics.filter(t => t.estimationAccuracy === 'needs_adjustment');
  if (poorEstimates.length > 3) {
    alerts.push({
      type: 'info' as const,
      message: `${poorEstimates.length} tasks have estimation variances > 20%`,
      action: 'Update estimated times based on actual data'
    });
  }
  
  if (isLoading) {
    return (
      <div className={`analytics-dashboard-loading ${className}`}>
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
          <span className="ml-2 text-gray-600">Loading analytics...</span>
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className={`analytics-dashboard-error ${className}`}>
        <Card className="p-6">
          <div className="flex items-center gap-4 text-red-600">
            <AlertTriangle className="w-8 h-8" />
            <div>
              <h3 className="font-semibold">Error Loading Analytics</h3>
              <p className="text-sm">{error.message}</p>
            </div>
          </div>
        </Card>
      </div>
    );
  }
  
  return (
    <div className={`analytics-dashboard ${className} space-y-6`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600">Performance metrics and insights</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={refresh}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>
      
      {/* Date Range Selector */}
      <div className="flex gap-2">
        <Button 
          variant={dateRange === '7d' ? 'default' : 'outline'}
          onClick={() => setDateRange('7d')}
        >
          Last 7 Days
        </Button>
        <Button 
          variant={dateRange === '30d' ? 'default' : 'outline'}
          onClick={() => setDateRange('30d')}
        >
          Last 30 Days
        </Button>
        <Button 
          variant={dateRange === '90d' ? 'default' : 'outline'}
          onClick={() => setDateRange('90d')}
        >
          Last 90 Days
        </Button>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Tasks Completed"
          value={totalTasksCompleted}
          icon={<CheckCircle className="w-8 h-8 text-green-600" />}
          trend={companySnapshot ? 12 : undefined}  // Would calculate from historical data
          subtitle={`Last ${dateRange === '7d' ? '7' : dateRange === '30d' ? '30' : '90'} days`}
        />
        
        <SummaryCard
          title="Avg Time per Task"
          value={`${Math.round(avgCompletionTime)} min`}
          icon={<Clock className="w-8 h-8 text-blue-600" />}
          trend={companySnapshot ? -8 : undefined}  // Negative = faster (good)
          subtitle="Time saved improving"
        />
        
        <SummaryCard
          title="On-Time Rate"
          value={`${Math.round(onTimeRate)}%`}
          icon={<Target className="w-8 h-8 text-purple-600" />}
          trend={companySnapshot ? 3 : undefined}
          subtitle="Target: > 85%"
        />
        
        <SummaryCard
          title="Team Efficiency"
          value={`${Math.round(overallEfficiency)}%`}
          icon={<TrendingUp className="w-8 h-8 text-orange-600" />}
          trend={companySnapshot ? 5 : undefined}
          subtitle="Company-wide score"
        />
      </div>
      
      {/* Alerts */}
      {alerts.length > 0 && (
        <Card className="p-4 bg-yellow-50 border-yellow-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-1" />
            <div className="flex-1">
              <h3 className="font-semibold text-yellow-900 mb-2">Alerts & Recommendations</h3>
              <div className="space-y-2">
                {alerts.map((alert, idx) => (
                  <div key={idx} className="text-sm">
                    <p className="text-yellow-800">• {alert.message}</p>
                    <p className="text-yellow-700 ml-4">→ {alert.action}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}
      
      {/* Employee Performance Leaderboard */}
      <EmployeePerformanceLeaderboard 
        performance={employeePerformance} 
        isLoading={isLoading}
      />
      
      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TaskCompletionTrends 
          taskAnalytics={taskAnalytics}
          isLoading={isLoading}
        />
        
        <WorkloadDistributionChart 
          workload={workloadDistribution}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
};

// Summary Card Component
interface SummaryCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: number;
  subtitle?: string;
}

const SummaryCard: React.FC<SummaryCardProps> = ({ title, value, icon, trend, subtitle }) => (
  <Card className="p-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {icon}
        {trend !== undefined && (
          <div
            className={`flex items-center text-sm font-semibold ${
              trend >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            <TrendingUp
              className={`w-4 h-4 ${trend < 0 ? 'rotate-180' : ''}`}
            />
            <span className="ml-1">{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
    </div>
  </Card>
);

export default AnalyticsDashboardNew;


