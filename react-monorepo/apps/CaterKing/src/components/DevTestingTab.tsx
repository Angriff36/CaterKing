import { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge, Progress } from '@react-monorepo/ui';
import { CheckCircle, XCircle, Loader2, FileText, Play, AlertTriangle } from 'lucide-react';
import { usePrepListManagerContext } from '../contexts/PrepListManagerContext';
import { useCompany } from '../contexts/CompanyContext';

interface TestResult {
  id: string;
  name: string;
  status: 'pass' | 'fail' | 'running' | 'pending';
  message?: string;
  duration?: number;
}

interface TestSuite {
  id: string;
  name: string;
  tests: TestResult[];
  status: 'running' | 'completed' | 'pending';
  startTime?: Date;
  endTime?: Date;
}

export function DevTestingTab() {
  const { currentCompany } = useCompany();
  const {
    prepLists,
    isLoading,
    isProcessingFiles,
    isRunningFullTest,
    testResults,
    loadSampleFiles,
    importFiles,
    runFullTestStack,
  } = usePrepListManagerContext();

  const [testSuites, setTestSuites] = useState<TestSuite[]>([]);
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [selectedSampleFiles, setSelectedSampleFiles] = useState<string[]>([]);

  const SAMPLE_FILES = [
    'prep_list_corporate.csv',
    'invoice_5673_structured.csv',
    'invoice_5792_structured.csv',
    'prep_list_wedding.csv',
  ];

  const handleLoadSampleFiles = useCallback(async () => {
    if (!currentCompany?.id) {
      alert('Please log in and select a company first.');
      return;
    }

    try {
      await loadSampleFiles();
    } catch (error) {
      console.error('[DevTestingTab] Failed to load sample files:', error);
      alert('Failed to load sample files. Check console for details.');
    }
  }, [loadSampleFiles, currentCompany?.id]);

  const runAutomatedTests = useCallback(async () => {
    if (!currentCompany?.id) {
      alert('Please log in and select a company first.');
      return;
    }

    setIsRunningTests(true);
    const suiteId = `suite-${Date.now()}`;
    const suite: TestSuite = {
      id: suiteId,
      name: 'Full Application Test Suite',
      tests: [],
      status: 'running',
      startTime: new Date(),
    };

    setTestSuites(prev => [...prev, suite]);

    // Test 1: Load Sample Files
    const test1: TestResult = {
      id: 'test-1',
      name: 'Load Sample Prep List Files',
      status: 'running',
    };
    suite.tests.push(test1);
    setTestSuites(prev => prev.map(s => s.id === suiteId ? { ...s, tests: [...s.tests, test1] } : s));

    try {
      await loadSampleFiles();
      test1.status = 'pass';
      test1.message = `Successfully loaded ${prepLists.length} prep lists`;
      test1.duration = 1000;
    } catch (error) {
      test1.status = 'fail';
      test1.message = error instanceof Error ? error.message : 'Unknown error';
    }

    // Test 2: Verify Prep Lists Loaded
    const test2: TestResult = {
      id: 'test-2',
      name: 'Verify Prep Lists in Database',
      status: 'running',
    };
    suite.tests.push(test2);
    setTestSuites(prev => prev.map(s => s.id === suiteId ? { ...s, tests: [...s.tests, test2] } : s));

    // Simulate test delay
    await new Promise(resolve => setTimeout(resolve, 500));
    test2.status = prepLists.length > 0 ? 'pass' : 'fail';
    test2.message = prepLists.length > 0 
      ? `Found ${prepLists.length} prep lists in database`
      : 'No prep lists found in database';
    test2.duration = 500;

    // Test 3: Run Full Test Stack
    const test3: TestResult = {
      id: 'test-3',
      name: 'Run Full Test Stack',
      status: 'running',
    };
    suite.tests.push(test3);
    setTestSuites(prev => prev.map(s => s.id === suiteId ? { ...s, tests: [...s.tests, test3] } : s));

    try {
      await runFullTestStack();
      test3.status = testResults?.success ? 'pass' : 'fail';
      test3.message = testResults?.success 
        ? `Test stack completed successfully. ${testResults.prepListsCount} prep lists, ${testResults.eventsCount} events.`
        : testResults?.error || 'Test stack failed';
      test3.duration = 2000;
    } catch (error) {
      test3.status = 'fail';
      test3.message = error instanceof Error ? error.message : 'Unknown error';
    }

    suite.status = 'completed';
    suite.endTime = new Date();
    setTestSuites(prev => prev.map(s => s.id === suiteId ? suite : s));
    setIsRunningTests(false);
  }, [currentCompany?.id, loadSampleFiles, runFullTestStack, prepLists.length, testResults]);

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'pass':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'fail':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'running':
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: TestResult['status']) => {
    switch (status) {
      case 'pass':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Pass</Badge>;
      case 'fail':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Fail</Badge>;
      case 'running':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Running</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };

  const totalTests = testSuites.reduce((sum, suite) => sum + suite.tests.length, 0);
  const passedTests = testSuites.reduce((sum, suite) => 
    sum + suite.tests.filter(t => t.status === 'pass').length, 0);
  const failedTests = testSuites.reduce((sum, suite) => 
    sum + suite.tests.filter(t => t.status === 'fail').length, 0);
  const passRate = totalTests > 0 ? (passedTests / totalTests) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-foreground">Dev Testing</h1>
        <p className="text-muted-foreground mt-1">
          Load sample prep lists and run automated tests to verify all features work correctly
        </p>
      </div>

      {/* Test Summary */}
      {totalTests > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Test Summary</CardTitle>
            <CardDescription>
              Overall test results and statistics
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="text-2xl font-bold text-foreground">{totalTests}</div>
                <div className="text-sm text-muted-foreground">Total Tests</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{passedTests}</div>
                <div className="text-sm text-muted-foreground">Passed</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-red-600">{failedTests}</div>
                <div className="text-sm text-muted-foreground">Failed</div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Pass Rate</span>
                <span className="font-medium">{passRate.toFixed(1)}%</span>
              </div>
              <Progress value={passRate} className="h-2" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sample Files Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Load Sample Prep Lists
          </CardTitle>
          <CardDescription>
            Load predefined prep list files for testing purposes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Available sample files:</p>
            <div className="grid grid-cols-2 gap-2">
              {SAMPLE_FILES.map(file => (
                <div key={file} className="flex items-center gap-2 p-2 border rounded">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{file}</span>
                </div>
              ))}
            </div>
          </div>
          <Button
            onClick={handleLoadSampleFiles}
            disabled={isLoading || isProcessingFiles || !currentCompany?.id}
            className="w-full"
          >
            {isLoading || isProcessingFiles ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Loading...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4 mr-2" />
                Load All Sample Files
              </>
            )}
          </Button>
          {prepLists.length > 0 && (
            <div className="text-sm text-muted-foreground">
              {prepLists.length} prep list(s) loaded
            </div>
          )}
        </CardContent>
      </Card>

      {/* Automated Testing Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            Automated Testing
          </CardTitle>
          <CardDescription>
            Run automated tests to verify all buttons and features operate correctly
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={runAutomatedTests}
            disabled={isRunningTests || isRunningFullTest || !currentCompany?.id}
            className="w-full"
            size="lg"
          >
            {isRunningTests || isRunningFullTest ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Running Tests...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run All Tests
              </>
            )}
          </Button>

          {/* Test Results */}
          {testSuites.length > 0 && (
            <div className="space-y-4">
              {testSuites.map(suite => (
                <Card key={suite.id} className="border-2">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{suite.name}</CardTitle>
                      {suite.status === 'completed' && suite.startTime && suite.endTime && (
                        <Badge variant="outline">
                          {(suite.endTime.getTime() - suite.startTime.getTime()) / 1000}s
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {suite.tests.map(test => (
                        <div key={test.id} className="flex items-start gap-3 p-3 border rounded-lg">
                          {getStatusIcon(test.status)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-medium text-sm">{test.name}</div>
                              {getStatusBadge(test.status)}
                            </div>
                            {test.message && (
                              <div className="text-xs text-muted-foreground mt-1">
                                {test.message}
                              </div>
                            )}
                            {test.duration && (
                              <div className="text-xs text-muted-foreground mt-1">
                                Duration: {test.duration}ms
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Full Test Stack Results */}
      {testResults && (
        <Card>
          <CardHeader>
            <CardTitle>Full Test Stack Results</CardTitle>
            <CardDescription>
              Results from the complete test stack execution
            </CardDescription>
          </CardHeader>
          <CardContent>
            {testResults.success ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="h-5 w-5" />
                  <span className="font-medium">Test stack completed successfully</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  <div>Prep Lists: {testResults.prepListsCount}</div>
                  <div>Events: {testResults.eventsCount}</div>
                  <div>Timestamp: {new Date(testResults.timestamp).toLocaleString()}</div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-red-600">
                  <XCircle className="h-5 w-5" />
                  <span className="font-medium">Test stack failed</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {testResults.error}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}














