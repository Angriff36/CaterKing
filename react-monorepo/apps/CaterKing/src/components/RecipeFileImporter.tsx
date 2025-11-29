import React, { useState } from 'react';
import { X, Upload, FileText, Image, FileSpreadsheet, File } from 'lucide-react';
import { useCompany } from '../contexts/CompanyContext';
import EnhancedCompanyAuthService from '../services/enhancedCompanyAuth';

interface RecipeFileImporterProps {
  onRecipeCreated?: (recipe: any) => void;
  onCancel?: () => void;
}

type SupportedFormat = 'pdf' | 'image' | 'csv' | 'markdown';

interface ParsedRecipeData {
  name: string;
  description?: string;
  ingredients: Array<{ name: string; quantity?: string; unit?: string }>;
  instructions: Array<{ step_number: number; instruction: string }>;
  yield?: string;
  prepTime?: string;
  cookTime?: string;
  notes?: string[];
}

export const RecipeFileImporter: React.FC<RecipeFileImporterProps> = ({
  onRecipeCreated,
  onCancel,
}) => {
  const { currentCompany } = useCompany();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileFormat, setFileFormat] = useState<SupportedFormat | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<string>('');
  const [parsedRecipe, setParsedRecipe] = useState<ParsedRecipeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [storedFileUrl, setStoredFileUrl] = useState<string | null>(null);

  const detectFileFormat = (file: File): SupportedFormat | null => {
    const extension = file.name.split('.').pop()?.toLowerCase();
    const mimeType = file.type;

    if (mimeType === 'application/pdf' || extension === 'pdf') {
      return 'pdf';
    }
    if (mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
      return 'image';
    }
    if (mimeType === 'text/csv' || extension === 'csv') {
      return 'csv';
    }
    if (mimeType === 'text/markdown' || extension === 'md' || extension === 'txt') {
      return 'markdown';
    }
    return null;
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const format = detectFileFormat(file);
    if (!format) {
      setError('Unsupported file format. Please select a PDF, image, CSV, or markdown file.');
      return;
    }

    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      setError('File is too large (max 50MB)');
      return;
    }

    setSelectedFile(file);
    setFileFormat(format);
    setError(null);
    setParsedRecipe(null);
    setStoredFileUrl(null);

    // Create preview for images
    if (format === 'image') {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl(null);
    }
  };

  const uploadFileToStorage = async (file: File): Promise<string> => {
    if (!currentCompany?.id) {
      throw new Error('Company ID is required');
    }

    setIsUploading(true);
    setProgress('Uploading file to storage...');

    try {
      const authService = EnhancedCompanyAuthService.getInstance();
      const supabase = authService.supabase;
      
      // Generate unique filename: companyId/recipes/timestamp_filename
      const timestamp = Date.now();
      const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const fileName = `${currentCompany.id}/recipes/${timestamp}_${sanitizedFileName}`;

      // Upload to Supabase Storage (recipe-files bucket)
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('recipe-files')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        console.error('[RecipeFileImporter] File upload error:', uploadError);
        throw uploadError;
      }

      const filePath = `recipe-files/${fileName}`;
      setProgress('File uploaded successfully!');
      return filePath;
    } catch (error) {
      console.error('[RecipeFileImporter] Failed to upload file:', error);
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  // Simple text parsing for markdown/txt files
  const parseTextFile = async (file: File): Promise<ParsedRecipeData> => {
    setProgress('Parsing text file...');
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const lines = content.split('\n').map(l => l.trim()).filter(l => l.length > 0);
          
          // Simple parsing - look for recipe name, ingredients, instructions
          let name = 'Imported Recipe';
          const ingredients: Array<{ name: string; quantity?: string; unit?: string }> = [];
          const instructions: Array<{ step_number: number; instruction: string }> = [];
          
          let inIngredients = false;
          let inInstructions = false;
          
          for (const line of lines) {
            if (line.toLowerCase().includes('recipe') && line.length < 50) {
              name = line.replace(/recipe:?/i, '').trim() || name;
            } else if (line.toLowerCase().includes('ingredient')) {
              inIngredients = true;
              inInstructions = false;
            } else if (line.toLowerCase().includes('instruction') || line.toLowerCase().includes('step')) {
              inIngredients = false;
              inInstructions = true;
            } else if (inIngredients && line.length > 0) {
              ingredients.push({ name: line });
            } else if (inInstructions && line.length > 0) {
              instructions.push({
                step_number: instructions.length + 1,
                instruction: line,
              });
            }
          }
          
          resolve({
            name,
            ingredients: ingredients.length > 0 ? ingredients : [{ name: 'See original file' }],
            instructions: instructions.length > 0 ? instructions : [{ step_number: 1, instruction: 'See original file for instructions' }],
          });
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  const parseImageFile = async (file: File): Promise<ParsedRecipeData> => {
    setProgress('Image processing not yet implemented. Please use a text or markdown file.');
    // TODO: Implement image OCR processing
    throw new Error('Image processing not yet implemented. Please use a text or markdown file.');
  };

  const parsePDFFile = async (file: File): Promise<ParsedRecipeData> => {
    setProgress('PDF processing not yet implemented. Please use a text or markdown file.');
    // TODO: Implement PDF parsing
    throw new Error('PDF processing not yet implemented. Please use a text or markdown file.');
  };

  const parseCSVFile = async (file: File): Promise<ParsedRecipeData> => {
    setProgress('CSV processing not yet implemented. Please use a text or markdown file.');
    // TODO: Implement CSV parsing with papaparse if needed
    throw new Error('CSV processing not yet implemented. Please use a text or markdown file.');
  };

  const handleProcessFile = async () => {
    if (!selectedFile || !fileFormat || !currentCompany) return;

    setIsProcessing(true);
    setError(null);
    setProgress('Processing file...');

    try {
      // First, upload the file to storage
      const fileUrl = await uploadFileToStorage(selectedFile);
      setStoredFileUrl(fileUrl);

      // Then parse the file based on format
      let parsed: ParsedRecipeData;

      switch (fileFormat) {
        case 'image':
          parsed = await parseImageFile(selectedFile);
          break;
        case 'pdf':
          parsed = await parsePDFFile(selectedFile);
          break;
        case 'csv':
          parsed = await parseCSVFile(selectedFile);
          break;
        case 'markdown':
          parsed = await parseTextFile(selectedFile);
          break;
        default:
          throw new Error('Unsupported file format');
      }

      setParsedRecipe(parsed);
      setProgress('Recipe extracted successfully!');
    } catch (err) {
      console.error('Failed to process file:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to process file'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveRecipe = async () => {
    if (!parsedRecipe || !currentCompany || !storedFileUrl) return;

    setIsSaving(true);
    setError(null);

    try {
      // Convert ingredients to string array format
      const ingredientsArray = parsedRecipe.ingredients.length > 0
        ? parsedRecipe.ingredients.map(ing => {
            const parts: string[] = [];
            if (ing.quantity) parts.push(ing.quantity.toString());
            if (ing.unit) parts.push(ing.unit);
            if (ing.name) parts.push(ing.name);
            return parts.join(' ').trim() || ing.name || '';
          }).filter(ing => ing.length > 0)
        : [];

      // Convert instructions to string format
      const instructionsString = parsedRecipe.instructions.length > 0
        ? parsedRecipe.instructions
            .map(inst => inst.instruction)
            .filter(inst => inst && inst.trim().length > 0)
            .join('\n')
        : '';

      // Convert to database format
      const recipeData: unknown = {
        name: parsedRecipe.name,
        description: parsedRecipe.description || '',
        ingredients: ingredientsArray,
        instructions: instructionsString,
        yield: parsedRecipe.yield || '1 batch',
        prepTime: parsedRecipe.prepTime,
        cookTime: parsedRecipe.cookTime,
        company_id: currentCompany.id,
        original_file_url: storedFileUrl,
        original_file_name: selectedFile?.name || 'unknown',
        file_format: fileFormat || null,
      };

      // Notify parent component to handle saving
      if (onRecipeCreated) {
        await onRecipeCreated(recipeData);
      }

      // Reset form
      setSelectedFile(null);
      setFileFormat(null);
      setPreviewUrl(null);
      setParsedRecipe(null);
      setStoredFileUrl(null);
      setProgress('');
    } catch (err) {
      console.error('Failed to prepare recipe:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to prepare recipe'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditField = (field: keyof ParsedRecipeData, value: any) => {
    if (!parsedRecipe) return;
    setParsedRecipe({
      ...parsedRecipe,
      [field]: value,
    });
  };

  const getFormatIcon = (format: SupportedFormat | null) => {
    switch (format) {
      case 'pdf':
        return <FileText className="w-5 h-5" />;
      case 'image':
        return <Image className="w-5 h-5" />;
      case 'csv':
        return <FileSpreadsheet className="w-5 h-5" />;
      case 'markdown':
        return <FileText className="w-5 h-5" />;
      default:
        return <File className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Import Recipe from File</h2>
        {onCancel && (
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* File Upload Section */}
      <div className="bg-white rounded-lg border p-6">
        <div className="space-y-4">
          <div>
            <label
              htmlFor="recipe-file"
              className="block text-sm font-medium mb-2"
            >
              Select a recipe file (Markdown/Text supported, PDF/Image/CSV coming soon)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="recipe-file"
                type="file"
                accept=".md,.txt"
                onChange={handleFileSelect}
                disabled={isProcessing || isUploading}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
              />
            </div>
            {selectedFile && (
              <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                {getFormatIcon(fileFormat)}
                <span>{selectedFile.name}</span>
                <span className="text-gray-400">
                  ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              </div>
            )}
          </div>

          {/* Process Button */}
          {selectedFile && !parsedRecipe && (
            <button
              onClick={handleProcessFile}
              disabled={isProcessing || isUploading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {isProcessing || isUploading ? 'Processing...' : `Process ${fileFormat?.toUpperCase()} File`}
            </button>
          )}

          {/* Progress Message */}
          {progress && (
            <div className="text-sm text-blue-600 bg-blue-50 p-3 rounded">
              {progress}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              <p>{error}</p>
            </div>
          )}
        </div>
      </div>

      {/* Parsed Recipe Preview */}
      {parsedRecipe && (
        <div className="bg-white rounded-lg border p-6">
          <h2 className="text-2xl font-bold mb-4">Review Recipe</h2>
          
          <div className="space-y-6">
            {/* Recipe Name */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Recipe Name *
              </label>
              <input
                type="text"
                value={parsedRecipe.name}
                onChange={(e) => handleEditField('name', e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>

            {/* Ingredients */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Ingredients ({parsedRecipe.ingredients.length})
              </label>
              <div className="space-y-2 max-h-64 overflow-y-auto border rounded-md p-4">
                {parsedRecipe.ingredients.map((ing, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm">
                    <span>{ing.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Instructions */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Instructions ({parsedRecipe.instructions.length} steps)
              </label>
              <div className="space-y-2 max-h-64 overflow-y-auto border rounded-md p-4">
                {parsedRecipe.instructions.map((inst, idx) => (
                  <div key={idx} className="text-sm">
                    <span className="font-medium">{inst.step_number}. </span>
                    {inst.instruction}
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={handleSaveRecipe}
                disabled={isSaving}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? 'Saving...' : 'Save Recipe'}
              </button>
              {onCancel && (
                <button
                  onClick={onCancel}
                  disabled={isSaving}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

