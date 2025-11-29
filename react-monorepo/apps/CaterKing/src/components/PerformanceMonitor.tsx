import React, { useState, useEffect } from 'react';
import { PerformanceOptimizer } from '../services/performanceOptimizer';
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Progress, Tabs, TabsContent, TabsList, TabsTrigger } from '@react-monorepo/ui';
import { 
  Activity, 
  Zap, 
  Database, 
  HardDrive, 
  Clock, 
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Settings,
  TrendingUp,
  TrendingDown
} from 'lucide-react';

interface PerformanceMonitorProps {
  showAdvanced?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export function PerformanceMonitor({ 
  showAdvanced = false, 
  autoRefresh = true,
  refreshInterval = 2000 
}: PerformanceMonitorProps) {
  const [metrics, setMetrics] = useState({
    responseTime: 0,
    throughput: 0,
    errorRate: 0,
    memoryUsage: 0,
    cacheHitRate: 0,
    connectionLatency: 0,
  });
  const [cacheStats, setCacheStats] = useState({
    size: 0,
    maxSize: 0,
    hitRate: 0,
    memoryUsage: 0,
  });
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const optimizer = PerformanceOptimizer.getInstance();

  useEffect(() => {
    const updateMetrics = () => {
      setMetrics(optimizer.getMetrics());
      setCacheStats(optimizer.getCacheStats());
      setLastUpdate(new Date());
    };

    updateMetrics();

    if (autoRefresh) {
      const interval = setInterval(updateMetrics, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, refreshInterval, optimizer]);

  const handleOptimize = async () => {
    setIsOptimizing(true);
    try {
      await optimizer.autoTune();
      await optimizer.optimizeDatabaseQueries();
      await optimizer.flushUpdates();
    } catch (error) {
      console.error('Optimization failed:', error);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleClearCache = () => {
    optimizer.clearCache();
    setCacheStats(optimizer.getCacheStats());
  };

  const getPerformanceColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value <= thresholds.good) return 'text-green-600';
    if (value <= thresholds.warning) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getPerformanceIcon = (value: number, thresholds: { good: number; warning: number }) => {
    if (value <= thresholds.good) return <CheckCircle className="w-4 h-4 text-green-600" />;
    if (value <= thresholds.warning) return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
    return <AlertTriangle className="w-4 h-4 text-red-600" />;
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatNumber = (num: number, decimals: number = 1) => {
    return num.toFixed(decimals);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Activity className="w-5 h-5" />
              <span>Real-time Performance Monitor</span>
            </CardTitle>
            <div className="flex items-center space-x-2">
              <Badge variant="outline">
                {lastUpdate.toLocaleTimeString()}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMetrics(optimizer.getMetrics());
                  setCacheStats(optimizer.getCacheStats());
                  setLastUpdate(new Date());
                }}
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="cache">Cache</TabsTrigger>
              <TabsTrigger value="optimization">Optimization</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              {/* Key Performance Indicators */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium">Response Time</span>
                      </div>
                      {getPerformanceIcon(metrics.responseTime, { good: 100, warning: 200 })}
                    </div>
                    <div className={`text-2xl font-bold ${getPerformanceColor(metrics.responseTime, { good: 100, warning: 200 })}`}>
                      {formatNumber(metrics.responseTime)}ms
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Target: &lt; 100ms
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Zap className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-medium">Throughput</span>
                      </div>
                      {getPerformanceIcon(100 - metrics.throughput, { good: 20, warning: 50 })}
                    </div>
                    <div className={`text-2xl font-bold ${getPerformanceColor(100 - metrics.throughput, { good: 20, warning: 50 })}`}>
                      {formatNumber(metrics.throughput)} ops/s
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Higher is better
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <span className="text-sm font-medium">Error Rate</span>
                      </div>
                      {getPerformanceIcon(metrics.errorRate * 100, { good: 1, warning: 5 })}
                    </div>
                    <div className={`text-2xl font-bold ${getPerformanceColor(metrics.errorRate * 100, { good: 1, warning: 5 })}`}>
                      {formatNumber(metrics.errorRate * 100, 2)}%
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Target: &lt; 1%
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Additional Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <HardDrive className="w-4 h-4 text-purple-600" />
                        <span className="text-sm font-medium">Memory Usage</span>
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-gray-900">
                      {formatBytes(metrics.memoryUsage)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Cache memory consumption
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Database className="w-4 h-4 text-orange-600" />
                        <span className="text-sm font-medium">Cache Hit Rate</span>
                      </div>
                      {getPerformanceIcon(metrics.cacheHitRate * 100, { good: 80, warning: 60 })}
                    </div>
                    <div className={`text-2xl font-bold ${getPerformanceColor(metrics.cacheHitRate * 100, { good: 80, warning: 60 })}`}>
                      {formatNumber(metrics.cacheHitRate * 100, 1)}%
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Target: &gt; 80%
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="cache" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Cache Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-gray-600">Cache Size</div>
                      <div className="text-lg font-semibold">
                        {cacheStats.size} / {cacheStats.maxSize}
                      </div>
                      <Progress 
                        value={(cacheStats.size / cacheStats.maxSize) * 100} 
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <div className="text-sm text-gray-600">Hit Rate</div>
                      <div className="text-lg font-semibold">
                        {formatNumber(cacheStats.hitRate * 100, 1)}%
                      </div>
                      <Progress 
                        value={cacheStats.hitRate * 100} 
                        className="mt-1"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-600">Memory Usage</div>
                    <div className="text-lg font-semibold">
                      {formatBytes(cacheStats.memoryUsage)}
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <Button variant="outline" onClick={handleClearCache}>
                      Clear Cache
                    </Button>
                    <Button variant="outline" onClick={() => {
                      setCacheStats(optimizer.getCacheStats());
                    }}>
                      Refresh Stats
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="optimization" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Performance Optimization</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded">
                      <div className="flex items-center space-x-2">
                        <Settings className="w-5 h-5 text-blue-600" />
                        <span className="font-medium">Auto-tuning</span>
                      </div>
                      <Button
                        onClick={handleOptimize}
                        disabled={isOptimizing}
                        size="sm"
                      >
                        {isOptimizing ? 'Optimizing...' : 'Run Optimization'}
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-green-50 rounded">
                      <div className="flex items-center space-x-2">
                        <TrendingUp className="w-5 h-5 text-green-600" />
                        <span className="font-medium">Database Queries</span>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => optimizer.optimizeDatabaseQueries()}
                        size="sm"
                      >
                        Optimize
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded">
                      <div className="flex items-center space-x-2">
                        <TrendingDown className="w-5 h-5 text-yellow-600" />
                        <span className="font-medium">Pending Updates</span>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => optimizer.flushUpdates()}
                        size="sm"
                      >
                        Flush Queue
                      </Button>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded">
                    <h4 className="font-medium mb-2">Optimization Features</h4>
                    <ul className="space-y-1 text-sm text-gray-600">
                      <li>• Intelligent caching with LRU eviction</li>
                      <li>• Batch processing for database operations</li>
                      <li>• Connection pooling and retry logic</li>
                      <li>• Automatic performance tuning</li>
                      <li>• Memory usage optimization</li>
                      <li>• Real-time metrics monitoring</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
