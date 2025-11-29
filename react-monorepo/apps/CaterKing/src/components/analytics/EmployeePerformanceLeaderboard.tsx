/**
 * Employee Performance Leaderboard Component
 * 
 * Purpose: Display employee rankings by efficiency score
 * Created: October 13, 2025
 * Task: #7.4 - Dashboard UI Implementation
 */

import React from 'react';
import { Award, TrendingUp, TrendingDown, Minus, Users } from 'lucide-react';
import type { EmployeePerformance } from '../../services/AnalyticsService';
import { Card } from '@react-monorepo/ui';

interface EmployeePerformanceLeaderboardProps {
  performance: EmployeePerformance[];
  isLoading?: boolean;
}

const EmployeePerformanceLeaderboard: React.FC<EmployeePerformanceLeaderboardProps> = ({ 
  performance, 
  isLoading = false 
}) => {
  if (isLoading) {
    return (
      <Card className="p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Employee Performance</h2>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-16 bg-gray-100 animate-pulse rounded"></div>
          ))}
        </div>
      </Card>
    );
  }
  
  const getScoreBadge = (score: number) => {
    if (score >= 80) return { label: 'Gold', color: 'bg-yellow-100 text-yellow-800 border-yellow-300', icon: '🥇' };
    if (score >= 60) return { label: 'Silver', color: 'bg-gray-100 text-gray-800 border-gray-300', icon: '🥈' };
    return { label: 'Bronze', color: 'bg-orange-100 text-orange-800 border-orange-300', icon: '🥉' };
  };
  
  const getPerformanceIndicator = (level: EmployeePerformance['performanceLevel']) => {
    if (level === 'above_average') return <TrendingUp className="w-4 h-4 text-green-600" />;
    if (level === 'below_average') return <TrendingDown className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-gray-400" />;
  };
  
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Employee Performance Leaderboard</h2>
          <p className="text-sm text-gray-600">Top performers based on efficiency score</p>
        </div>
        <Award className="w-6 h-6 text-yellow-500" />
      </div>
      
      <div className="space-y-3">
        {performance.slice(0, 10).map((emp, index) => {
          const badge = getScoreBadge(emp.efficiencyScore);
          const rank = index + 1;
          
          return (
            <div 
              key={emp.employeeId}
              className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {/* Rank */}
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-200 text-gray-700 font-bold text-sm">
                {rank}
              </div>
              
              {/* Medal for top 3 */}
              {rank <= 3 && (
                <span className="text-2xl">{badge.icon}</span>
              )}
              
              {/* Employee Info */}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">{emp.employeeName}</span>
                  <span className="text-sm text-gray-500">({emp.employeeRole})</span>
                  {getPerformanceIndicator(emp.performanceLevel)}
                </div>
                <div className="flex items-center gap-4 mt-1 text-xs text-gray-600">
                  <span>Avg Time: {Math.round(emp.avgCompletionMinutes)} min</span>
                  <span>Tasks: {emp.tasksCompleted30d}</span>
                  <span>Active: {emp.activeTasks}</span>
                </div>
              </div>
              
              {/* Score Badge */}
              <div className="flex items-center gap-3">
                <div className={`px-3 py-1 rounded-full border text-xs font-semibold ${badge.color}`}>
                  {badge.label}
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-900">{Math.round(emp.efficiencyScore)}</div>
                  <div className="text-xs text-gray-500">Score</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {performance.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No performance data available</p>
          <p className="text-sm">Employees will appear here once tasks are completed</p>
        </div>
      )}
      
      {performance.length > 10 && (
        <div className="mt-4 text-center">
          <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            View All {performance.length} Employees →
          </button>
        </div>
      )}
    </Card>
  );
};

export default EmployeePerformanceLeaderboard;

