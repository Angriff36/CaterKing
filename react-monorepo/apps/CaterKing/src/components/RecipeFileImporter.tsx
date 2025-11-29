import React, { useState } from 'react';
import { X, Upload, FileText } from 'lucide-react';
import { Recipe } from '@react-monorepo/shared/types';

interface RecipeFileImporterProps {
  onRecipeCreated: (recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onCancel: () => void;
}

export function RecipeFileImporter({ onRecipeCreated, onCancel }: RecipeFileImporterProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setError(null);

    try {
      // Minimal implementation - just read file as text
      const text = await file.text();
      
      // Create a basic recipe from file name
      const recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'> = {
        name: file.name.replace(/\.[^/.]+$/, '') || 'Imported Recipe',
        description: `Imported from ${file.name}`,
        ingredients: [],
        instructions: [],
        yield: '1 batch',
        difficulty: 'medium',
        tags: [],
        companyId: '', // Will be set by the service
        baseServings: 1,
        servingSize: '1 serving',
        difficultyLevel: 'medium',
        isActive: true,
      };

      await onRecipeCreated(recipe);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import recipe file');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-gray-900">Import Recipe from File</h3>
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-4">
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-sm text-gray-600 mb-4">
            Upload a recipe file (PDF, DOCX, TXT, or image)
          </p>
          <input
            type="file"
            accept=".pdf,.docx,.txt,.doc,image/*"
            onChange={handleFileUpload}
            disabled={isProcessing}
            className="hidden"
            id="recipe-file-upload"
          />
          <label
            htmlFor="recipe-file-upload"
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {isProcessing ? 'Processing...' : 'Choose File'}
          </label>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

