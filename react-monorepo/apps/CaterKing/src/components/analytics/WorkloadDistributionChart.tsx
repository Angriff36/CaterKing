/**
 * Workload Distribution Chart Component
 * 
 * Purpose: Visualize current workload across team members
 * Created: October 13, 2025
 * Task: #7.4 - Dashboard UI Implementation
 */

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Users, AlertTriangle, CheckCircle } from 'lucide-react';
import type { WorkloadDistribution } from '../../services/AnalyticsService';
import { Card } from '@react-monorepo/ui';

interface WorkloadDistributionChartProps {
  workload: WorkloadDistribution[];
  isLoading?: boolean;
}

const WorkloadDistributionChart: React.FC<WorkloadDistributionChartProps> = ({ 
  workload, 
  isLoading = false 
}) => {
  if (isLoading) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Workload Distribution</h3>
        <div className="h-80 bg-gray-100 animate-pulse rounded"></div>
      </Card>
    );
  }
  
  // Prepare data for chart
  const chartData = workload
    .filter(w => w.availability === 'available')
    .map(w => ({
      name: w.employeeName.split(' ')[0],  // First name only for chart
      fullName: w.employeeName,
      role: w.employeeRole,
      'Active Tasks': w.activeTasks,
      'High Priority': w.highPriorityTasks,
      status: w.workloadStatus
    }))
    .slice(0, 15);  // Limit to top 15 for readability
  
  // Color mapping for workload status
  const getStatusColor = (status: WorkloadDistribution['workloadStatus']) => {
    switch (status) {
      case 'overloaded': return '#ef4444';  // red-500
      case 'busy': return '#f59e0b';  // amber-500
      case 'balanced': return '#10b981';  // green-500
      case 'underutilized': return '#6b7280';  // gray-500
      default: return '#9ca3af';  // gray-400
    }
  };
  
  // Workload summary
  const overloaded = workload.filter(w => w.workloadStatus === 'overloaded').length;
  const balanced = workload.filter(w => w.workloadStatus === 'balanced').length;
  const underutilized = workload.filter(w => w.workloadStatus === 'underutilized').length;
  
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Current Workload Distribution</h3>
          <p className="text-sm text-gray-600">Active tasks assigned to each team member</p>
        </div>
        <Users className="w-5 h-5 text-gray-400" />
      </div>
      
      {/* Status Summary */}
      <div className="flex gap-4 mb-4 text-sm">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span className="text-gray-600">Balanced: {balanced}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-amber-500"></div>
          <span className="text-gray-600">Busy: {workload.filter(w => w.workloadStatus === 'busy').length}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span className="text-gray-600">Overloaded: {overloaded}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-gray-500"></div>
          <span className="text-gray-600">Underutilized: {underutilized}</span>
        </div>
      </div>
      
      {/* Chart */}
      {chartData.length > 0 ? (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 80, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis dataKey="name" type="category" />
            <Tooltip 
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-white p-3 border rounded-lg shadow-lg">
                      <p className="font-semibold">{data.fullName}</p>
                      <p className="text-sm text-gray-600">{data.role}</p>
                      <div className="mt-2 space-y-1 text-sm">
                        <p>Active Tasks: <span className="font-semibold">{data['Active Tasks']}</span></p>
                        <p>High Priority: <span className="font-semibold text-red-600">{data['High Priority']}</span></p>
                        <p className="capitalize">Status: <span className="font-semibold">{data.status}</span></p>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend />
            <Bar dataKey="Active Tasks" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getStatusColor(entry.status)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-80 flex items-center justify-center text-gray-500">
          <div className="text-center">
            <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No active task assignments</p>
          </div>
        </div>
      )}
      
      {/* Alerts */}
      {overloaded > 0 && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-red-900">{overloaded} overloaded employee(s)</p>
            <p className="text-red-700">Consider redistributing tasks for better balance</p>
          </div>
        </div>
      )}
      
      {balanced === workload.length && workload.length > 0 && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-sm text-green-900">Perfect workload balance across all team members!</p>
        </div>
      )}
    </Card>
  );
};

export default WorkloadDistributionChart;

