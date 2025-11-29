import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  Eye,
  Play,
  Plus,
  Save,
  Trash2,
  Edit3,
  FileText,
  Upload,
} from 'lucide-react';
import { useCompany } from '../contexts/CompanyContext';
import { usePrepListManagerContext } from '../contexts/PrepListManagerContext';
import type { PrepList } from '../features/prep-lists/types';
import { Badge } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';
import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@react-monorepo/ui';
import { Input } from '@react-monorepo/ui';
import { Textarea } from '@react-monorepo/ui';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@react-monorepo/ui';
import { findRecipeLinks, formatInstructionWithRecipeLink } from '@react-monorepo/shared/utils';

interface DatabasePrepListManagerProps {
  onDataUpdate?: (data: unknown) => void;
  recipes?: any[];
  onRecipeClick?: (recipeId: string) => void;
  prepListItems?: any[];
}

export function DatabasePrepListManager({
  onDataUpdate,
  recipes = [],
  onRecipeClick,
  prepListItems = [],
}: DatabasePrepListManagerProps) {
  const { currentCompany, isAuthenticated, currentEmployee } = useCompany();
  const {
    activePrepLists,
    isLoading,
    isProcessingFiles,
    isRunningFullTest,
    testResults,
    importFiles,
    createPrepList,
    deletePrepList,
    runFullTestStack,
    loadPrepLists,
  } = usePrepListManagerContext();

  const visiblePrepLists = activePrepLists;

  // Reload prep lists when user logs in (even if companyId hasn't changed)
  // This ensures prep lists are fresh after login, not just when companyId changes
  const prevEmployeeIdRef = React.useRef<string | undefined>();
  React.useEffect(() => {
    const currentEmployeeId = currentEmployee?.id;
    const prevEmployeeId = prevEmployeeIdRef.current;
    
    // Only reload if user just logged in (employeeId changed from undefined/null to a value)
    if (isAuthenticated && currentCompany?.id && currentEmployeeId && currentEmployeeId !== prevEmployeeId) {
      console.log('[DatabasePrepListManager] User authenticated, reloading prep lists...');
      if (loadPrepLists && typeof loadPrepLists === 'function') {
        loadPrepLists();
      }
    }
    
    prevEmployeeIdRef.current = currentEmployeeId;
  }, [isAuthenticated, currentEmployee?.id, currentCompany?.id, loadPrepLists]);

  const [newListName, setNewListName] = useState('');
  const [selectedList, setSelectedList] = useState<PrepList | null>(null);

  // Clear selectedList if it's no longer in prepLists
  React.useEffect(() => {
    if (selectedList && !visiblePrepLists.find(list => list.id === selectedList.id)) {
      setSelectedList(null);
    }
  }, [visiblePrepLists, selectedList]);
  const [isProcessingMarkdown, setIsProcessingMarkdown] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [editableMarkdown, setEditableMarkdown] = useState<string>('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Helper function to get item count for a prep list from prepListItems
  const getPrepListItemCount = (prepListId: string) => {
    return prepListItems.filter(item => item.prep_list_id === prepListId).length;
  };

  const totalItems = visiblePrepLists.reduce(
    (sum, list) => sum + getPrepListItemCount(list.id),
    0,
  );

  const summary = testResults?.finalResults?.summary;
  const categoryBreakdown = testResults?.finalResults?.categoryBreakdown ?? [];

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const { files } = event.target;
    if (!files?.length) return;

    await importFiles(Array.from(files));
    event.target.value = '';
  };

  const handleMarkdownUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = event.target.files;
    if (!files?.length) return;

    try {
      setIsProcessingMarkdown(true);
      console.log('[DatabasePrepListManager] Processing document with Docling...');

      // Get Supabase client for auth and URL
      const { supabase } = await import('@react-monorepo/supabase');
      
      // Get the session for auth token
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      
      // Get Supabase URL and anon key from environment
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      
      if (!supabaseUrl || !anonKey) {
        throw new Error('Supabase configuration missing. Please check environment variables.');
      }

      // Prepare FormData with file
      const formData = new FormData();
      formData.append('file', files[0]);

      // Use direct fetch instead of supabase.functions.invoke() for FormData support
      // supabase.functions.invoke() doesn't properly handle FormData
      const functionUrl = `${supabaseUrl}/functions/v1/process-prep-document`;
      
      // Important: Don't set Content-Type header manually - browser sets it automatically with boundary for FormData
      // Include both Authorization and apikey headers for Supabase Edge Functions
      const headers: HeadersInit = {
        'Authorization': `Bearer ${accessToken || anonKey}`,
        'apikey': anonKey,
      };

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: headers,
        body: formData,
        // Don't set credentials: 'include' as it can cause CORS issues
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Docling processing failed';
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.error || errorJson.message || errorMessage;
        } catch {
          errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (!data) {
        throw new Error('No data returned from Docling service');
      }

      // Handle different possible response formats from Docling service
      // The response might have markdown in different fields or be the markdown string itself
      let markdown: string;
      if (typeof data === 'string') {
        // Response is directly the markdown string
        markdown = data;
      } else if (data.markdown) {
        // Response has markdown field
        markdown = data.markdown;
      } else if (data.content) {
        // Response has content field
        markdown = data.content;
      } else if (data.text) {
        // Response has text field
        markdown = data.text;
      } else {
        // Try to extract markdown from any string field in the response
        const stringFields = Object.values(data).filter(v => typeof v === 'string') as string[];
        if (stringFields.length > 0) {
          markdown = stringFields[0];
        } else {
          throw new Error('No markdown content found in Docling response. Response structure: ' + JSON.stringify(data).substring(0, 200));
        }
      }

      if (!markdown || markdown.trim().length === 0) {
        throw new Error('Markdown content is empty');
      }

      // Log the markdown for debugging (first 1000 chars)
      if (import.meta.env.DEV) {
        console.log('[DatabasePrepListManager] Docling markdown (first 1000 chars):', markdown.substring(0, 1000));
        console.log('[DatabasePrepListManager] Markdown length:', markdown.length);
        console.log('[DatabasePrepListManager] Markdown lines:', markdown.split('\n').length);
      }

      // TODO: Migrate PrepSheetImportService from @prep-chef/data
      // For now, using placeholder - this functionality needs to be migrated
      console.warn('PrepSheetImportService not yet migrated from @prep-chef/data');
      throw new Error('Prep sheet import functionality not yet migrated. Please use manual entry.');
      // const { PrepSheetImportService } = await import('@prep-chef/data');

      if (!currentCompany?.id) {
        throw new Error('No company selected');
      }

      const result = await PrepSheetImportService.parseAndImport(markdown, {
        companyId: currentCompany.id,
      });

      console.log('[DatabasePrepListManager] Import result:', result);

      if (result.success) {
        // Show success message and offer to review/edit
        const shouldReview = confirm(
          `✅ Imported ${result.summary.dishesCreated} dishes with ${result.summary.tasksCreated} tasks!\n\nWould you like to review and edit the imported prep list?`
        );
        
        if (shouldReview) {
          // Store markdown for review modal
          setEditableMarkdown(markdown);
          setShowReviewModal(true);
        }
        
        // Trigger reload
        onDataUpdate?.(result);
      } else {
        throw new Error(result.errors.join(', '));
      }
    } catch (error: any) {
      console.error('[DatabasePrepListManager] Document import failed:', error);
      alert(`❌ Document import failed: ${error.message}`);
    } finally {
      setIsProcessingMarkdown(false);
      event.target.value = '';
    }
  };

  const handleCreateList = async () => {
    const trimmed = newListName.trim();
    if (!trimmed) return;

    try {
      await createPrepList(trimmed);
      setNewListName('');
    } catch (error) {
      console.error('[DatabasePrepListManager] Failed to create list:', error);
    }
  };

  const handleApproveEdit = async () => {
    if (!editableMarkdown.trim() || !currentCompany?.id) return;

    try {
      setIsSavingEdit(true);
      console.log('[DatabasePrepListManager] Re-importing edited markdown...');

      // TODO: Migrate data module from @prep-chef/data
      console.warn('Data module not yet migrated from @prep-chef/data');
      throw new Error('Prep sheet parsing functionality not yet migrated.');
      // const dataModule = await import('@prep-chef/data');
      // const { PrepSheetImportService } = dataModule;
      // const PrepSheetDoclingParser = (
      //   dataModule as Record<string, any>
      // ).PrepSheetDoclingParser;
      if (!PrepSheetDoclingParser) {
        throw new Error('Docling parser is not available in data module.');
      }
      const parsedSheet = PrepSheetDoclingParser.parse(editableMarkdown);
      
      // Check for existing prep list with same name/invoice
      const { supabase } = await import('@react-monorepo/supabase');
      let existingPrepListId: string | null = null;
      
      if (parsedSheet.eventMetadata.invoice) {
        console.log('[DatabasePrepListManager] Checking for existing prep list by invoice:', parsedSheet.eventMetadata.invoice);
        let query = supabase
          .from('prep_lists')
          .select('id, name, invoice')
          .eq('company_id', currentCompany.id)
          .eq('invoice', parsedSheet.eventMetadata.invoice)
          .is('deleted_at', null);

        // Exclude the currently selected prep list if we're editing
        if (selectedList?.id) {
          query = query.neq('id', selectedList.id);
        }

        const { data: existingByInvoice, error: invoiceError } = await query
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (invoiceError && invoiceError.code !== 'PGRST116') {
          console.warn('[DatabasePrepListManager] Error checking for existing prep list by invoice:', invoiceError);
        } else if (existingByInvoice) {
          console.log('[DatabasePrepListManager] Found existing prep list by invoice:', existingByInvoice);
          existingPrepListId = existingByInvoice.id;
        }
      }
      
      // If no match by invoice, check by name
      if (!existingPrepListId) {
        let listName = 'Imported Prep List';
        if (parsedSheet.eventMetadata.name) {
          listName = parsedSheet.eventMetadata.name;
        } else if (parsedSheet.eventMetadata.invoice) {
          listName = `Invoice ${parsedSheet.eventMetadata.invoice}`;
        } else if (parsedSheet.eventMetadata.client) {
          listName = `${parsedSheet.eventMetadata.client} Event`;
        }
        
        let query = supabase
          .from('prep_lists')
          .select('id, name')
          .eq('company_id', currentCompany.id)
          .eq('name', listName)
          .is('deleted_at', null);

        // Exclude the currently selected prep list if we're editing
        if (selectedList?.id) {
          query = query.neq('id', selectedList.id);
        }

        const { data: existingByName } = await query
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
        
        if (existingByName) {
          existingPrepListId = existingByName.id;
        }
      }
      
      // Warn user if duplicate found
      if (existingPrepListId) {
        const shouldContinue = confirm(
          `⚠️ A prep list with the same name/invoice already exists.\n\nThis will create a duplicate prep list.\n\nDo you want to continue?`
        );
        if (!shouldContinue) {
          setIsSavingEdit(false);
          return;
        }
      }

      // Re-parse and import the edited markdown
      const result = await PrepSheetImportService.parseAndImport(editableMarkdown, {
        companyId: currentCompany.id,
      });

      if (result.success) {
        // Close modal and show success
        setShowReviewModal(false);
        setEditableMarkdown('');
        const duplicateWarning = existingPrepListId ? '\n\n⚠️ Note: This created a duplicate prep list.' : '';
        alert(
          `✅ Successfully imported edited prep list!\n\n- ${result.summary.dishesCreated} dishes\n- ${result.summary.tasksCreated} tasks${duplicateWarning}`
        );
        onDataUpdate?.(result);
        loadPrepLists(); // Reload to show new data
      } else {
        throw new Error(result.errors.join(', '));
      }
    } catch (error: any) {
      console.error('[DatabasePrepListManager] Failed to import edited markdown:', error);
      alert(`❌ Failed to import edited prep list: ${error.message}`);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCancelEdit = () => {
    setShowReviewModal(false);
    setEditableMarkdown('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Database Prep List Manager</h1>
        <p className="text-muted-foreground">
          Manage prep lists stored in the database
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New Prep List
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-4">
              {/* Improved File Upload Buttons */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label
                    htmlFor="csv-file-upload"
                    className="block text-sm font-semibold text-gray-700"
                  >
                    📁 Upload CSV or PDF Files
                  </label>
                  <div className="relative">
                    <label
                      htmlFor="csv-file-upload"
                      className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors bg-white"
                    >
                      <Upload className="h-5 w-5 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">
                        Choose Files
                      </span>
                    </label>
                    <Input
                      id="csv-file-upload"
                      type="file"
                      accept=".csv,.pdf"
                      multiple
                      onChange={handleFileUpload}
                      disabled={isProcessingFiles}
                      className="hidden"
                    />
                  </div>
                  {isProcessingFiles && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="flex h-4 w-4 animate-spin items-center justify-center">
                        <span className="h-3 w-3 rounded-full border-b-2 border-primary" />
                      </span>
                      Processing files...
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="markdown-upload"
                    className="block text-sm font-semibold text-gray-700"
                  >
                    📄 Import Prep List (Markdown/Docling)
                  </label>
                  <div className="relative">
                    <label
                      htmlFor="markdown-upload"
                      className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-blue-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors bg-blue-50"
                    >
                      <FileText className="h-5 w-5 text-blue-600" />
                      <span className="text-sm font-medium text-blue-700">
                        Choose Markdown File
                      </span>
                    </label>
                    <Input
                      id="markdown-upload"
                      type="file"
                      accept=".md,.txt,.pdf,.jpg,.jpeg,.png"
                      onChange={handleMarkdownUpload}
                      disabled={isProcessingMarkdown}
                      className="hidden"
                    />
                  </div>
                  {isProcessingMarkdown && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="flex h-4 w-4 animate-spin items-center justify-center">
                        ⏳
                      </span>
                      Processing document with Docling...
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    Supports markdown files or images/PDFs (processed with Docling OCR)
                  </p>
                </div>
              </div>
            </div>

            {/* Improved Create New Prep List Section */}
            <div className="border-t pt-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Or Create New Prep List Manually
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter prep list name..."
                  value={newListName}
                  onChange={event => setNewListName(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === 'Enter') {
                      handleCreateList();
                    }
                  }}
                  className="flex-1"
                />
                <Button
                  onClick={handleCreateList}
                  disabled={!newListName.trim()}
                  className="px-6 font-semibold"
                >
                  <Save className="mr-2 h-4 w-4" />
                  Create
                </Button>
              </div>
            </div>

            {/* Full Test Stack Button */}
            <div className="border-t pt-4">
              <Button
                onClick={runFullTestStack}
                disabled={isRunningFullTest || isLoading}
                className="bg-green-600 text-white hover:bg-green-700 w-full"
              >
                {isRunningFullTest ? (
                  <>
                    <span className="mr-2 flex h-4 w-4 animate-spin items-center justify-center">
                      <span className="h-3 w-3 rounded-full border-b-2 border-white" />
                    </span>
                    Running Full Test...
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    Run Full Test Stack
                  </>
                )}
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                Note: Sample file loading has been moved to the Dev Testing tab.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Lists</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{visiblePrepLists.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItems}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Database Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span>Connected</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Prep Lists</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8">
              <span className="flex h-8 w-8 animate-spin items-center justify-center">
                <span className="h-6 w-6 rounded-full border-b-2 border-primary" />
              </span>
              Loading prep lists...
            </div>
          ) : visiblePrepLists.length === 0 ? (
            <div className="space-y-4 py-8 text-center text-muted-foreground">
              <p>No prep lists found.</p>
              <p className="text-sm">
                Create a new prep list above, or click &ldquo;Load Sample
                Files&rdquo; to import demo data.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visiblePrepLists.map(list => (
                  <TableRow key={list.id}>
                    <TableCell className="font-medium">{list.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {list.items?.length ?? 0}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {list.created_at
                        ? new Date(list.created_at).toLocaleDateString()
                        : 'Unknown'}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedList(list)}
                            >
                              <Eye className="mr-1 h-3 w-3" />
                              View
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl">
                            <DialogHeader>
                              <DialogTitle>{selectedList?.name}</DialogTitle>
                              <DialogDescription>
                                View details and items for this prep list
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <h4 className="mb-2 font-semibold">
                                  Items ({selectedList ? getPrepListItemCount(selectedList.id) : 0})
                                </h4>
                                <div className="max-h-60 space-y-1 overflow-y-auto">
                                  {!selectedList ? (
                                    <div className="text-muted-foreground">
                                      No prep list selected
                                    </div>
                                  ) : getPrepListItemCount(selectedList.id) === 0 ? (
                                    <div className="text-muted-foreground">
                                      No items in this list
                                    </div>
                                  ) : (
                                    prepListItems.filter(item => item.prep_list_id === selectedList.id).map(
                                      (item, index) => (
                                        <div
                                          key={`${selectedList?.id}-${index}`}
                                          className="rounded bg-gray-50 p-2 text-sm"
                                        >
                                          <div className="font-medium">
                                            {(item as { dish_name?: string }).dish_name || // FIXED: Changed from name to dish_name
                                              (item as Record<string, string>)[
                                                'Dish Name'
                                              ] ||
                                              (item as Record<string, string>)[
                                                'dish_name' // FIXED: Changed from item_name to dish_name
                                              ] ||
                                              (item as Record<string, string>)[
                                                'item_name' // Legacy fallback
                                              ] ||
                                              'Unknown Item'}
                                          </div>
                                          <div className="text-muted-foreground">
                                            {(() => {
                                              const instructions = (item as { special_instructions?: string }).special_instructions || // FIXED: Changed from notes to special_instructions
                                                (item as Record<string, string>)[
                                                  'Special Instructions'
                                                ] ||
                                                (item as Record<string, string>)[
                                                  'special_instructions' // FIXED: Changed from notes to special_instructions
                                                ] ||
                                                (item as Record<string, string>)[
                                                  'notes' // Legacy fallback
                                                ] ||
                                                'No notes';
                                              
                                              // Check for recipe links in instructions
                                              if (instructions && recipes.length > 0) {
                                                const recipeLink = findRecipeLinks(instructions, recipes);
                                                if (recipeLink.hasRecipe && recipeLink.recipeId) {
                                                  const recipe = recipes.find(r => r.id === recipeLink.recipeId);
                                                  return formatInstructionWithRecipeLink(
                                                    instructions,
                                                    recipeLink.recipeId,
                                                    recipe?.name,
                                                    onRecipeClick
                                                  );
                                                }
                                              }
                                              
                                              return instructions;
                                            })()}
                                          </div>
                                        </div>
                                      ),
                                    )
                                  )}
                                </div>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deletePrepList(list.id)}
                        >
                          <Trash2 className="mr-1 h-3 w-3" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {testResults && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {testResults.success ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-500" />
              )}
              Full Test Stack Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            {testResults.success && summary ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {testResults.prepListsCount}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Prep Lists
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {testResults.eventsCount}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Events Created
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {summary.totalItems}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Total Items
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {summary.totalBulkOpportunities}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Bulk Opportunities
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="mb-3 font-semibold">Optimization Summary</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Efficiency Gain:</span>{' '}
                      {summary.efficiencyGain} tasks
                    </div>
                    <div>
                      <span className="font-medium">Time Saved:</span>{' '}
                      {summary.timeSaved}
                    </div>
                    <div>
                      <span className="font-medium">Optimization Score:</span>{' '}
                      {testResults.finalResults?.optimizationScore ?? 0}/100
                    </div>
                    <div>
                      <span className="font-medium">Processing Time:</span>{' '}
                      {testResults.finalResults?.processingTime ?? '—'}
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="mb-3 font-semibold">Category Breakdown</h4>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {categoryBreakdown.map(category => (
                      <div
                        key={category.category}
                        className="rounded bg-gray-50 p-3"
                      >
                        <div className="font-medium">{category.category}</div>
                        <div className="text-sm text-muted-foreground">
                          {category.items} items • {category.bulkOpportunities}{' '}
                          bulk ops
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="mb-3 font-semibold">AI Recommendations</h4>
                  <ul className="space-y-2">
                    {(testResults.finalResults?.recommendations ?? []).map(
                      recommendation => (
                        <li
                          key={recommendation}
                          className="flex items-start gap-2 text-sm"
                        >
                          <span className="mt-1 text-green-600">•</span>
                          {recommendation}
                        </li>
                      ),
                    )}
                  </ul>
                </div>

                <div className="border-t pt-4 text-xs text-muted-foreground">
                  Test completed at{' '}
                  {new Date(testResults.timestamp).toLocaleString()}
                </div>
              </div>
            ) : (
              <div className="text-sm text-red-600">
                <AlertCircle className="mr-2 inline h-4 w-4" />
                Test failed: {testResults.error}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Review/Edit Modal */}
      <Dialog open={showReviewModal} onOpenChange={setShowReviewModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit3 className="h-5 w-5" />
              Review and Edit Imported Prep List
            </DialogTitle>
            <DialogDescription>
              Review the imported markdown below. You can edit it before approving the import.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-hidden flex flex-col space-y-4">
            <div className="flex-1 overflow-auto">
              <Textarea
                value={editableMarkdown}
                onChange={(e) => setEditableMarkdown(e.target.value)}
                className="min-h-[400px] font-mono text-sm"
                placeholder="Markdown content will appear here..."
              />
            </div>
            <div className="flex items-center justify-between border-t pt-4">
              <div className="text-sm text-muted-foreground">
                {editableMarkdown.split('\n').length} lines • {editableMarkdown.length} characters
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleCancelEdit}
                  disabled={isSavingEdit}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleApproveEdit}
                  disabled={isSavingEdit || !editableMarkdown.trim()}
                >
                  {isSavingEdit ? (
                    <>
                      <span className="mr-2 flex h-4 w-4 animate-spin items-center justify-center">
                        <span className="h-3 w-3 rounded-full border-b-2 border-white" />
                      </span>
                      Importing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Approve & Import
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
