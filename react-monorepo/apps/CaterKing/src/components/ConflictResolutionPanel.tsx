import React, { useState, useEffect } from 'react';
import { TaskAssignment } from '../types/PrepList';
import { ConflictResolutionService, ConflictDetectionResult } from '../services/conflictResolutionService';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Alert, AlertDescription, Tabs, TabsContent, TabsList, TabsTrigger } from '@react-monorepo/ui';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  User, 
  Activity,
  Merge,
  ArrowRight,
  Info
} from 'lucide-react';

interface ConflictResolutionPanelProps {
  taskId: string;
  eventId: string;
  userId: string;
  localTask: TaskAssignment;
  remoteTask: TaskAssignment;
  onConflictResolved: (resolvedTask: TaskAssignment) => void;
  onCancel: () => void;
}

export function ConflictResolutionPanel({
  taskId,
  eventId,
  userId,
  localTask,
  remoteTask,
  onConflictResolved,
  onCancel,
}: ConflictResolutionPanelProps) {
  const [conflict, setConflict] = useState<ConflictDetectionResult | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [resolutionResult, setResolutionResult] = useState<string | null>(null);
  const [selectedStrategy, setSelectedStrategy] = useState<'accept_local' | 'accept_remote' | 'merge' | null>(null);

  const conflictService = ConflictResolutionService.getInstance();

  useEffect(() => {
    // Detect conflicts when component mounts
    const localTimestamp = new Date(localTask.lastSyncTimestamp || 0).getTime();
    const remoteTimestamp = new Date(remoteTask.lastSyncTimestamp || 0).getTime();
    
    const detectedConflict = conflictService.detectConflict(
      localTask,
      remoteTask,
      localTimestamp,
      remoteTimestamp
    );
    
    setConflict(detectedConflict);
    setSelectedStrategy(detectedConflict.resolution.strategy as any);
  }, [localTask, remoteTask, conflictService]);

  const handleResolveConflict = async (strategy: 'accept_local' | 'accept_remote' | 'merge') => {
    if (!conflict) return;

    setIsResolving(true);
    setResolutionResult(null);

    try {
      const result = await conflictService.resolveConflict(
        conflict,
        taskId,
        eventId,
        userId,
        strategy
      );

      if (result.success) {
        setResolutionResult(result.message);
        
        // Create resolved task by merging the selected data
        const resolvedTask: TaskAssignment = {
          ...localTask,
          ...result.resolvedData,
          conflictResolution: 'resolved',
          lastModifiedBy: userId,
          lastSyncTimestamp: new Date().toISOString(),
        };

        onConflictResolved(resolvedTask);
      } else {
        setResolutionResult(`Resolution failed: ${result.message}`);
      }
    } catch (error) {
      setResolutionResult(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsResolving(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'secondary';
    }
  };

  const getConflictTypeIcon = (type: string) => {
    switch (type) {
      case 'status_conflict': return <Activity className="w-4 h-4" />;
      case 'assignment_conflict': return <User className="w-4 h-4" />;
      case 'progress_conflict': return <Clock className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
    }
  };

  if (!conflict) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <div className="flex items-center justify-center space-x-2 text-gray-500">
            <Clock className="w-4 h-4" />
            <span>Analyzing conflicts...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Conflict Header */}
      <Card className="border-orange-200 bg-orange-50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2 text-orange-800">
              <AlertTriangle className="w-5 h-5" />
              <span>Conflict Detected</span>
            </CardTitle>
            <Badge variant={getSeverityColor(conflict.severity)}>
              {conflict.severity.toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              {getConflictTypeIcon(conflict.conflictType)}
              <span className="font-medium capitalize">
                {conflict.conflictType.replace('_', ' ')}
              </span>
            </div>
            <p className="text-sm text-gray-600">
              {conflict.conflictingFields.length} field(s) in conflict: {conflict.conflictingFields.join(', ')}
            </p>
            <p className="text-sm text-gray-600">
              Confidence: {Math.round(conflict.resolution.confidence * 100)}% - {conflict.resolution.reasoning}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Conflict Details */}
      <Tabs defaultValue="comparison" className="space-y-4">
        <TabsList>
          <TabsTrigger value="comparison">Field Comparison</TabsTrigger>
          <TabsTrigger value="resolution">Resolution Options</TabsTrigger>
          <TabsTrigger value="history">Conflict History</TabsTrigger>
        </TabsList>

        <TabsContent value="comparison" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Local Data */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-blue-600">Your Changes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {conflict.conflictingFields.map((field) => (
                  <div key={field} className="flex justify-between items-center p-2 bg-blue-50 rounded">
                    <span className="text-sm font-medium capitalize">
                      {field.replace(/([A-Z])/g, ' $1').trim()}:
                    </span>
                    <span className="text-sm">
                      {String((conflict.localData as any)[field] || 'N/A')}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Remote Data */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-red-600">Remote Changes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {conflict.conflictingFields.map((field) => (
                  <div key={field} className="flex justify-between items-center p-2 bg-red-50 rounded">
                    <span className="text-sm font-medium capitalize">
                      {field.replace(/([A-Z])/g, ' $1').trim()}:
                    </span>
                    <span className="text-sm">
                      {String((conflict.remoteData as any)[field] || 'N/A')}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="resolution" className="space-y-4">
          <div className="space-y-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Choose how to resolve this conflict. The system recommends: <strong>{conflict.resolution.strategy}</strong>
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card 
                className={`cursor-pointer transition-colors ${
                  selectedStrategy === 'accept_local' ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                }`}
                onClick={() => setSelectedStrategy('accept_local')}
              >
                <CardContent className="p-4 text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                    <span className="font-medium">Keep Your Changes</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Accept your local changes and discard remote changes
                  </p>
                </CardContent>
              </Card>

              <Card 
                className={`cursor-pointer transition-colors ${
                  selectedStrategy === 'accept_remote' ? 'ring-2 ring-red-500 bg-red-50' : 'hover:bg-gray-50'
                }`}
                onClick={() => setSelectedStrategy('accept_remote')}
              >
                <CardContent className="p-4 text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <ArrowRight className="w-5 h-5 text-red-600" />
                    <span className="font-medium">Accept Remote</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Accept remote changes and discard your local changes
                  </p>
                </CardContent>
              </Card>

              <Card 
                className={`cursor-pointer transition-colors ${
                  selectedStrategy === 'merge' ? 'ring-2 ring-green-500 bg-green-50' : 'hover:bg-gray-50'
                }`}
                onClick={() => setSelectedStrategy('merge')}
              >
                <CardContent className="p-4 text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <Merge className="w-5 h-5 text-green-600" />
                    <span className="font-medium">Merge Changes</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Intelligently merge both sets of changes
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="flex space-x-2">
              <Button
                onClick={() => selectedStrategy && handleResolveConflict(selectedStrategy)}
                disabled={!selectedStrategy || isResolving}
                className="flex-1"
              >
                {isResolving ? 'Resolving...' : 'Resolve Conflict'}
              </Button>
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            </div>

            {resolutionResult && (
              <Alert className={resolutionResult.includes('failed') || resolutionResult.includes('Error') ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}>
                <AlertDescription>
                  {resolutionResult}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Conflict History</CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const history = conflictService.getConflictHistory(taskId, eventId);
                if (history.length === 0) {
                  return <p className="text-sm text-gray-500">No previous conflicts for this task</p>;
                }
                
                return (
                  <div className="space-y-2">
                    {history.map((conflict, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center space-x-2">
                          {getConflictTypeIcon(conflict.conflictType)}
                          <span className="text-sm font-medium">
                            {conflict.conflictType.replace('_', ' ')}
                          </span>
                          <Badge variant={getSeverityColor(conflict.severity)} size="sm">
                            {conflict.severity}
                          </Badge>
                        </div>
                        <span className="text-xs text-gray-500">
                          {conflict.conflictingFields.length} fields
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
