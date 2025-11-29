import React, { useState, useEffect } from 'react';
import { conflictNotificationService } from '../services/ConflictNotificationService';
import { ConflictResolutionService } from '../services/conflictResolutionService';
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@react-monorepo/ui';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Users,
  Zap
} from 'lucide-react';

export function ConflictMetricsDashboard() {
  const [notificationStats, setNotificationStats] = useState<any>(null);
  const [conflictStats, setConflictStats] = useState<any>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    // Load stats on mount and refresh every 5 seconds
    loadStats();
    const interval = setInterval(() => {
      loadStats();
      setRefreshKey(prev => prev + 1);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const loadStats = () => {
    const notifStats = conflictNotificationService.getStatistics();
    const conflictService = ConflictResolutionService.getInstance();
    const confStats = conflictService.getConflictStatistics();

    setNotificationStats(notifStats);
    setConflictStats(confStats);
  };

  if (!notificationStats || !conflictStats) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">Loading conflict metrics...</p>
      </div>
    );
  }

  // Prepare chart data
  const conflictTypeData = Object.entries(notificationStats.byType).map(([type, count]) => ({
    name: type.replace('_', ' '),
    count: count as number,
  }));

  const severityData = Object.entries(notificationStats.bySeverity).map(([severity, count]) => ({
    name: severity,
    value: count as number,
  }));

  const resolutionData = [
    { name: 'Auto-Resolved', value: notificationStats.autoResolved },
    { name: 'Manual Required', value: notificationStats.actionRequired },
  ];

  const COLORS = ['#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Conflict Resolution Metrics</h1>
        <p className="text-gray-600 mt-1">Real-time monitoring of conflict detection and resolution</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Total Conflicts</CardTitle>
              <Activity className="w-4 h-4 text-gray-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conflictStats.totalConflicts}</div>
            <p className="text-xs text-gray-500 mt-1">All-time detected</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Auto-Resolved</CardTitle>
              <CheckCircle className="w-4 h-4 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{notificationStats.autoResolved}</div>
            <p className="text-xs text-gray-500 mt-1">
              {notificationStats.total > 0 
                ? Math.round((notificationStats.autoResolved / notificationStats.total) * 100)
                : 0}% resolution rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Action Required</CardTitle>
              <AlertTriangle className="w-4 h-4 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{notificationStats.actionRequired}</div>
            <p className="text-xs text-gray-500 mt-1">Pending manual resolution</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Avg Resolution Time</CardTitle>
              <Clock className="w-4 h-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {Math.round(conflictStats.averageResolutionTime)}ms
            </div>
            <p className="text-xs text-gray-500 mt-1">Per conflict</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Conflict Types */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Conflicts by Type</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={conflictTypeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Severity Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Severity Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Resolution Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Resolution Status</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={resolutionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#f59e0b" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Conflict Type Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Detailed Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(conflictStats.conflictsByType).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-gray-400" />
                    <span className="text-sm font-medium capitalize">
                      {type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline">{count as number}</Badge>
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${Math.min((count as number / conflictStats.totalConflicts) * 100, 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real-time Indicators */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center space-x-2">
            <Zap className="w-4 h-4" />
            <span>Real-time Status</span>
            <Badge variant="outline" className="ml-auto">
              Live
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm">System Active</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-gray-400" />
              <span className="text-sm">Monitoring all task updates</span>
            </div>
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span className="text-sm">
                {notificationStats.total > 0 
                  ? Math.round((notificationStats.autoResolved / notificationStats.total) * 100)
                  : 0}% auto-resolution rate
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      {notificationStats.actionRequired > 3 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="text-lg text-orange-800 flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5" />
              <span>Action Recommended</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-orange-700">
              {notificationStats.actionRequired} conflicts require manual resolution. 
              Consider reviewing team coordination and task assignment processes to reduce conflicts.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

