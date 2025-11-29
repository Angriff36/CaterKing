import React, { useState, useCallback, useRef } from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress, Alert, AlertDescription, Badge, Tabs, TabsContent, TabsList, TabsTrigger, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Checkbox } from '@react-monorepo/ui';
import { 
  Upload, 
  Download, 
  FileText, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Database,
  Settings,
  Play,
  Pause,
  RotateCcw,
  BarChart3
} from 'lucide-react';
import { AdvancedDataMigrationService, MigrationConfig, DataMapping, BatchProgress } from '../services/advancedDataMigrationService';
import { useCompany } from '../contexts/CompanyContext';
import { createClient } from '@supabase/supabase-js';

interface MigrationHistory {
  id: string;
  timestamp: string;
  status: 'completed' | 'failed' | 'in-progress';
  totalRecords: number;
  processedRecords: number;
  failedRecords: number;
  executionTime: number;
}

export function AdvancedDataMigrationManager() {
  const { currentCompany, currentEmployee } = useCompany();
  const [activeTab, setActiveTab] = useState<'import' | 'export' | 'history' | 'settings'>('import');
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [migrationConfig, setMigrationConfig] = useState<MigrationConfig>({
    companyId: currentCompany?.id || '',
    userId: currentEmployee?.id || '',
    batchSize: 100,
    enableValidation: true,
    enableRollback: true,
    autoMapColumns: true,
    preserveOriginalData: true,
  });
  const [dataMapping, setDataMapping] = useState<DataMapping[]>([
    { sourceField: 'Dish Name', targetField: 'name', required: true },
    { sourceField: 'Quantity/Unit', targetField: 'quantity', required: true },
    { sourceField: 'Special Instructions', targetField: 'instructions', required: false },
    { sourceField: 'Finished At', targetField: 'finish_location', required: false },
    { sourceField: 'Prep By (if specified)', targetField: 'prep_by', required: false },
  ]);
  const [progress, setProgress] = useState<BatchProgress | null>(null);
  const [migrationHistory, setMigrationHistory] = useState<MigrationHistory[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [exportFormat, setExportFormat] = useState<'csv' | 'xlsx' | 'json'>('csv');
  const [exportTable, setExportTable] = useState('prep_lists');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize Supabase client
  const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL || '',
    import.meta.env.VITE_SUPABASE_ANON_KEY || ''
  );

  const migrationService = new AdvancedDataMigrationService(supabase, migrationConfig);

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setSelectedFiles(files);
    setErrors([]);
    setWarnings([]);
  }, []);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    setSelectedFiles(files);
    setErrors([]);
    setWarnings([]);
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  const startMigration = async () => {
    if (selectedFiles.length === 0) {
      setErrors(['Please select at least one file to import']);
      return;
    }

    setIsProcessing(true);
    setProgress(null);
    setErrors([]);
    setWarnings([]);

    try {
      const result = await migrationService.migrateData(
        selectedFiles,
        'prep_lists',
        dataMapping,
        (progressUpdate) => {
          setProgress(progressUpdate);
        }
      );

      // Add to migration history
      const historyEntry: MigrationHistory = {
        id: `migration_${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: result.success ? 'completed' : 'failed',
        totalRecords: result.totalRecords,
        processedRecords: result.processedRecords,
        failedRecords: result.failedRecords,
        executionTime: result.executionTime,
      };

      setMigrationHistory(prev => [historyEntry, ...prev]);
      setWarnings(result.warnings);
      
      if (result.errors.length > 0) {
        setErrors(result.errors.map(e => `${e.field}: ${e.error}`));
      }

      if (result.success) {
        setSelectedFiles([]);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }

    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'Migration failed']);
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleExport = async () => {
    try {
      setIsProcessing(true);
      const blob = await migrationService.exportData(exportTable, {}, exportFormat);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `export_${exportTable}_${new Date().toISOString().split('T')[0]}.${exportFormat}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'Export failed']);
    } finally {
      setIsProcessing(false);
    }
  };

  const addDataMapping = () => {
    setDataMapping(prev => [...prev, { sourceField: '', targetField: '', required: false }]);
  };

  const updateDataMapping = (index: number, field: keyof DataMapping, value: string | boolean) => {
    setDataMapping(prev => prev.map((mapping, i) => 
      i === index ? { ...mapping, [field]: value } : mapping
    ));
  };

  const removeDataMapping = (index: number) => {
    setDataMapping(prev => prev.filter((_, i) => i !== index));
  };

  const getProgressPercentage = () => {
    if (!progress) return 0;
    return Math.round((progress.processedRecords / progress.totalRecords) * 100);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'in-progress':
        return <Clock className="h-4 w-4 text-blue-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Advanced Data Migration</h2>
          <p className="text-muted-foreground">
            Import and export data with advanced validation and automation
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="flex items-center space-x-1">
            <Database className="h-3 w-3" />
            <span>{currentCompany?.name || 'No Company'}</span>
          </Badge>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'import' | 'export' | 'history' | 'settings')}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="import" className="flex items-center space-x-2">
            <Upload className="h-4 w-4" />
            <span>Import</span>
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center space-x-2">
            <Download className="h-4 w-4" />
            <span>Export</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center space-x-2">
            <BarChart3 className="h-4 w-4" />
            <span>History</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="import" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Data Import</CardTitle>
              <CardDescription>
                Upload CSV, XLSX, or JSON files to import data into your prep lists
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* File Upload Area */}
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
              >
                <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-lg font-medium mb-2">Drop files here or click to browse</p>
                <p className="text-sm text-gray-500 mb-4">
                  Supports CSV, XLSX, and JSON formats
                </p>
                <Input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".csv,.xlsx,.xls,.json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                >
                  Select Files
                </Button>
              </div>

              {/* Selected Files */}
              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <Label>Selected Files ({selectedFiles.length})</Label>
                  <div className="grid gap-2">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                        <FileText className="h-4 w-4 text-gray-500" />
                        <span className="text-sm">{file.name}</span>
                        <Badge variant="secondary" className="text-xs">
                          {(file.size / 1024).toFixed(1)} KB
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Data Mapping Configuration */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-medium">Data Mapping</Label>
                  <Button onClick={addDataMapping} variant="outline" size="sm">
                    Add Mapping
                  </Button>
                </div>
                <div className="space-y-2">
                  {dataMapping.map((mapping, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-4">
                        <Input
                          placeholder="Source Field"
                          value={mapping.sourceField}
                          onChange={(e) => updateDataMapping(index, 'sourceField', e.target.value)}
                        />
                      </div>
                      <div className="col-span-4">
                        <Input
                          placeholder="Target Field"
                          value={mapping.targetField}
                          onChange={(e) => updateDataMapping(index, 'targetField', e.target.value)}
                        />
                      </div>
                      <div className="col-span-2">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`required-${index}`}
                            checked={mapping.required}
                            onCheckedChange={(checked) => updateDataMapping(index, 'required', checked)}
                          />
                          <Label htmlFor={`required-${index}`} className="text-xs">Required</Label>
                        </div>
                      </div>
                      <div className="col-span-2">
                        <Button
                          onClick={() => removeDataMapping(index)}
                          variant="outline"
                          size="sm"
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Progress Bar */}
              {progress && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Migration Progress</Label>
                    <span className="text-sm text-gray-500">
                      {progress.processedRecords} / {progress.totalRecords} records
                    </span>
                  </div>
                  <Progress value={getProgressPercentage()} className="w-full" />
                  <div className="text-sm text-gray-500">
                    Batch {progress.batchNumber} of {progress.totalBatches}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex space-x-2">
                <Button
                  onClick={startMigration}
                  disabled={isProcessing || selectedFiles.length === 0}
                  className="flex items-center space-x-2"
                >
                  {isProcessing ? (
                    <>
                      <Pause className="h-4 w-4" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>Start Migration</span>
                    </>
                  )}
                </Button>
                {isProcessing && (
                  <Button variant="outline" disabled>
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="export" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Data Export</CardTitle>
              <CardDescription>
                Export your data in various formats for backup or analysis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Export Table</Label>
                  <Select value={exportTable} onValueChange={setExportTable}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="prep_lists">Prep Lists</SelectItem>
                      <SelectItem value="events">Events</SelectItem>
                      <SelectItem value="staff">Staff</SelectItem>
                      <SelectItem value="recipes">Recipes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Export Format</Label>
                  <Select value={exportFormat} onValueChange={(value: 'csv' | 'xlsx' | 'json') => setExportFormat(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="csv">CSV</SelectItem>
                      <SelectItem value="xlsx">Excel (XLSX)</SelectItem>
                      <SelectItem value="json">JSON</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={handleExport}
                disabled={isProcessing}
                className="flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Export Data</span>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Migration History</CardTitle>
              <CardDescription>
                View past migration operations and their results
              </CardDescription>
            </CardHeader>
            <CardContent>
              {migrationHistory.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Database className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No migration history available</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {migrationHistory.map((migration) => (
                    <div key={migration.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        {getStatusIcon(migration.status)}
                        <div>
                          <div className="font-medium">
                            Migration {migration.id.split('_')[1]}
                          </div>
                          <div className="text-sm text-gray-500">
                            {new Date(migration.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {migration.processedRecords} / {migration.totalRecords} records
                        </div>
                        <div className="text-sm text-gray-500">
                          {(migration.executionTime / 1000).toFixed(1)}s
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Migration Settings</CardTitle>
              <CardDescription>
                Configure migration behavior and validation rules
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Batch Size</Label>
                  <Input
                    type="number"
                    value={migrationConfig.batchSize}
                    onChange={(e) => setMigrationConfig(prev => ({
                      ...prev,
                      batchSize: parseInt(e.target.value) || 100
                    }))}
                  />
                </div>
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="enableValidation"
                      checked={migrationConfig.enableValidation}
                      onCheckedChange={(checked) => setMigrationConfig(prev => ({
                        ...prev,
                        enableValidation: !!checked
                      }))}
                    />
                    <Label htmlFor="enableValidation">Enable Data Validation</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="enableRollback"
                      checked={migrationConfig.enableRollback}
                      onCheckedChange={(checked) => setMigrationConfig(prev => ({
                        ...prev,
                        enableRollback: !!checked
                      }))}
                    />
                    <Label htmlFor="enableRollback">Enable Rollback</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="autoMapColumns"
                      checked={migrationConfig.autoMapColumns}
                      onCheckedChange={(checked) => setMigrationConfig(prev => ({
                        ...prev,
                        autoMapColumns: !!checked
                      }))}
                    />
                    <Label htmlFor="autoMapColumns">Auto-map Columns</Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Error and Warning Messages */}
      {errors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {errors.map((error, index) => (
                <div key={index}>{error}</div>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {warnings.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {warnings.map((warning, index) => (
                <div key={index}>{warning}</div>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

export default AdvancedDataMigrationManager;
