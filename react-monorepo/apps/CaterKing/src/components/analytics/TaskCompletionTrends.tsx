/**
 * Task Completion Trends Component
 * 
 * Purpose: Display task completion analytics and trends
 * Created: October 13, 2025
 * Task: #7.4 - Dashboard UI Implementation
 */

import React, { useState } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { BarChart3, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import type { TaskAnalytics } from '../../services/AnalyticsService';
import { Card } from '@react-monorepo/ui';

interface TaskCompletionTrendsProps {
  taskAnalytics: TaskAnalytics[];
  isLoading?: boolean;
}

const TaskCompletionTrends: React.FC<TaskCompletionTrendsProps> = ({ 
  taskAnalytics, 
  isLoading = false 
}) => {
  const [viewMode, setViewMode] = useState<'scatter' | 'list'>('scatter');
  
  if (isLoading) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Task Completion Analytics</h3>
        <div className="h-80 bg-gray-100 animate-pulse rounded"></div>
      </Card>
    );
  }
  
  // Prepare data for scatter plot (frequency vs. avg time)
  const scatterData = taskAnalytics.map(t => ({
    name: t.taskName,
    x: t.timesCompleted,
    y: t.avgCompletionMinutes,
    variance: t.variancePercentage,
    accuracy: t.estimationAccuracy,
    priority: t.priority
  }));
  
  // Color by estimation accuracy
  const getAccuracyColor = (accuracy: TaskAnalytics['estimationAccuracy']) => {
    switch (accuracy) {
      case 'accurate': return '#10b981';  // green-500
      case 'acceptable': return '#f59e0b';  // amber-500
      case 'needs_adjustment': return '#ef4444';  // red-500
      default: return '#6b7280';  // gray-500
    }
  };
  
  // Identify problem tasks
  const problemTasks = taskAnalytics.filter(t => 
    t.estimationAccuracy === 'needs_adjustment' && t.timesCompleted >= 5
  );
  
  const accurateTasks = taskAnalytics.filter(t => t.estimationAccuracy === 'accurate').length;
  const needsAdjustment = taskAnalytics.filter(t => t.estimationAccuracy === 'needs_adjustment').length;
  
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Task Completion Analytics</h3>
          <p className="text-sm text-gray-600">Completion frequency vs. average time</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('scatter')}
            className={`px-3 py-1 text-sm rounded ${viewMode === 'scatter' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}
          >
            Chart
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1 text-sm rounded ${viewMode === 'list' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}
          >
            List
          </button>
        </div>
      </div>
      
      {/* Accuracy Summary */}
      <div className="flex gap-4 mb-4 text-sm">
        <div className="flex items-center gap-1">
          <CheckCircle className="w-4 h-4 text-green-600" />
          <span className="text-gray-600">Accurate: {accurateTasks}</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock className="w-4 h-4 text-amber-600" />
          <span className="text-gray-600">Acceptable: {taskAnalytics.filter(t => t.estimationAccuracy === 'acceptable').length}</span>
        </div>
        <div className="flex items-center gap-1">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span className="text-gray-600">Needs Adjustment: {needsAdjustment}</span>
        </div>
      </div>
      
      {/* Visualization */}
      {viewMode === 'scatter' && scatterData.length > 0 ? (
        <ResponsiveContainer width="100%" height={300}>
          <ScatterChart margin={{ top: 5, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              type="number" 
              dataKey="x" 
              name="Times Completed" 
              label={{ value: 'Completion Frequency', position: 'insideBottom', offset: -10 }}
            />
            <YAxis 
              type="number" 
              dataKey="y" 
              name="Avg Minutes" 
              label={{ value: 'Avg Completion Time (min)', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip 
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-white p-3 border rounded-lg shadow-lg">
                      <p className="font-semibold text-sm">{data.name}</p>
                      <div className="mt-2 space-y-1 text-xs">
                        <p>Completed: <span className="font-semibold">{data.x} times</span></p>
                        <p>Avg Time: <span className="font-semibold">{Math.round(data.y)} min</span></p>
                        {data.variance !== null && (
                          <p>Variance: <span className={`font-semibold ${Math.abs(data.variance) > 20 ? 'text-red-600' : 'text-green-600'}`}>
                            {data.variance > 0 ? '+' : ''}{Math.round(data.variance)}%
                          </span></p>
                        )}
                        <p className="capitalize">Priority: <span className="font-semibold">{data.priority}</span></p>
                        <p className="capitalize">Accuracy: <span className="font-semibold">{data.accuracy.replace('_', ' ')}</span></p>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Scatter data={scatterData}>
              {scatterData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getAccuracyColor(entry.accuracy)} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      ) : viewMode === 'list' ? (
        <div className="max-h-80 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="text-left p-2 font-semibold">Task Name</th>
                <th className="text-right p-2 font-semibold">Frequency</th>
                <th className="text-right p-2 font-semibold">Avg Time</th>
                <th className="text-right p-2 font-semibold">Variance</th>
                <th className="text-center p-2 font-semibold">Accuracy</th>
              </tr>
            </thead>
            <tbody>
              {taskAnalytics.map(task => (
                <tr key={task.taskId} className="border-t hover:bg-gray-50">
                  <td className="p-2">{task.taskName}</td>
                  <td className="p-2 text-right">{task.timesCompleted}</td>
                  <td className="p-2 text-right">{Math.round(task.avgCompletionMinutes)} min</td>
                  <td className={`p-2 text-right font-semibold ${
                    !task.variancePercentage ? 'text-gray-400' :
                    Math.abs(task.variancePercentage) > 20 ? 'text-red-600' : 'text-green-600'
                  }`}>
                    {task.variancePercentage ? `${task.variancePercentage > 0 ? '+' : ''}${Math.round(task.variancePercentage)}%` : 'N/A'}
                  </td>
                  <td className="p-2 text-center">
                    {task.estimationAccuracy === 'accurate' && <CheckCircle className="w-4 h-4 text-green-600 mx-auto" />}
                    {task.estimationAccuracy === 'acceptable' && <Clock className="w-4 h-4 text-amber-600 mx-auto" />}
                    {task.estimationAccuracy === 'needs_adjustment' && <AlertCircle className="w-4 h-4 text-red-600 mx-auto" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-80 flex items-center justify-center text-gray-500">
          <div className="text-center">
            <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No task data available</p>
          </div>
        </div>
      )}
      
      {/* Problem Tasks Alert */}
      {problemTasks.length > 0 && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-amber-900">
                {problemTasks.length} task(s) with estimation variance &gt; 20%
              </p>
              <p className="text-amber-700">
                Recommended: Update estimated times based on actual completion data
              </p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};

export default TaskCompletionTrends;

