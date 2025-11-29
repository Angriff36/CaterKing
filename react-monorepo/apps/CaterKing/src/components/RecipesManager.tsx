import React, { useState, useEffect, useCallback } from 'react';
import {
  ChefHat,
  Plus,
  Search,
  Clock,
  Star,
  Award,
  Upload,
  Edit3,
  Trash2,
  Save,
  X,
  Image,
  FileText,
} from 'lucide-react';
import { SmartInput, SmartTextarea, SmartSelect } from './FormField';
import { SmartForm, FormSteps } from './SmartForm';
import { useFormValidation, formValidators } from '../hooks/useFormValidation';
import { Recipe, RecipeIngredient, RecipeStep } from '@react-monorepo/shared/types';
import { RecipeImageUploader } from './RecipeImageUploader';
import { RecipeFileImporter } from './RecipeFileImporter';

interface RecipesManagerProps {
  recipes: Recipe[];
  selectedRecipeId?: string | null;
  onCreateRecipe: (
    recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>
  ) => void;
  onUpdateRecipe: (id: string, updates: Partial<Recipe>) => void;
  onDeleteRecipe: (id: string) => void;
  onClearSelection?: () => void;
}

const formatIngredient = (ingredient: RecipeIngredient | string) => {
  if (typeof ingredient === 'string') return ingredient;
  const parts = [
    ingredient.quantity,
    ingredient.unit,
    ingredient.name,
    ingredient.notes ? `(${ingredient.notes})` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return parts.trim();
};

const formatIngredientsList = (
  ingredients: RecipeIngredient[] | string[] | undefined,
) => {
  if (!ingredients || ingredients.length === 0) return '';
  return ingredients.map(formatIngredient).join('\n');
};

const formatInstructionsList = (
  instructions: Recipe['instructions'] | string | undefined,
) => {
  if (!instructions) return '';
  if (typeof instructions === 'string') {
    return instructions
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .join('\n');
  }
  if (Array.isArray(instructions)) {
    return instructions
      .map(step => {
        if (typeof step === 'string') return step;
        return step?.instruction || step?.step || '';
      })
      .filter(Boolean)
      .join('\n');
  }
  return '';
};

const parseMultiline = (value: string) =>
  value
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

const RecipesManager: React.FC<RecipesManagerProps> = ({
  recipes,
  selectedRecipeId,
  onCreateRecipe,
  onUpdateRecipe,
  onDeleteRecipe,
  onClearSelection,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showImageUploader, setShowImageUploader] = useState(false);
  const [showFileImporter, setShowFileImporter] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isEditingSelectedRecipe, setIsEditingSelectedRecipe] = useState(false);
  const [isSavingRecipeEdit, setIsSavingRecipeEdit] = useState(false);
  const [recipeEditForm, setRecipeEditForm] = useState({
    name: '',
    description: '',
    yieldAmount: '',
    difficulty: 'medium',
    tags: '',
    ingredientsText: '',
    instructionsText: '',
    image: '',
  });
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [fullSizeImage, setFullSizeImage] = useState<string | null>(null);

  // Auto-select recipe when selectedRecipeId prop changes
  useEffect(() => {
    if (selectedRecipeId && recipes && Array.isArray(recipes)) {
      const recipe = recipes.find(r => r.id === selectedRecipeId);
      if (recipe) {
        setSelectedRecipe(recipe);
        onClearSelection?.(); // Clear the selection after opening
      }
    }
  }, [selectedRecipeId, recipes, onClearSelection]);

  // New recipe form state
  const [newRecipe, setNewRecipe] = useState({
    name: '',
    description: '',
    yield: '',
    tags: '',
  });

  const buildRecipeEditForm = useCallback((recipe: Recipe) => ({
    name: recipe.name || '',
    description: recipe.description || '',
    yieldAmount: recipe.yield || (recipe as any).servings || '',
    difficulty: recipe.difficulty || 'medium',
    tags: recipe.tags?.join(', ') || '',
    ingredientsText: formatIngredientsList(recipe.ingredients as any),
    instructionsText: formatInstructionsList(
      recipe.instructions || (recipe as any).special_instructions,
    ),
    image: recipe.image || '',
  }), []);

  useEffect(() => {
    if (!selectedRecipe) return;

    setRecipeEditForm(buildRecipeEditForm(selectedRecipe));
    setIsEditingSelectedRecipe(false);
    setIsSavingRecipeEdit(false);
    setImageUploadError(null);
  }, [selectedRecipe, buildRecipeEditForm]);

  const filteredRecipes = (recipes && Array.isArray(recipes)) ? recipes.filter(
    recipe =>
      recipe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.tags?.some(tag =>
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      )
  ) : [];

  const handleCreateRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecipe.name.trim()) return;

    const recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'> = {
      name: newRecipe.name.trim(),
      description: newRecipe.description.trim(),
      ingredients: [],
      instructions: [],
      yield: newRecipe.yield.trim() || '1 batch',
      difficulty: 'medium',
      tags: newRecipe.tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0),
      notes: undefined,
    };

    onCreateRecipe(recipe);
    resetRecipeForm();
    setShowCreateForm(false);
  };

  const handleRecipeEditChange = (
    field: keyof typeof recipeEditForm,
    value: string,
  ) => {
    setRecipeEditForm(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleRecipeImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageUploadError('Please select an image file.');
      return;
    }
    setImageUploadError(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      setRecipeEditForm(prev => ({
        ...prev,
        image: reader.result as string,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveRecipeEdit = async () => {
    if (!selectedRecipe || !onUpdateRecipe) return;

    const tags = recipeEditForm.tags
      .split(',')
      .map(tag => tag.trim())
      .filter(Boolean);

    const ingredients = parseMultiline(recipeEditForm.ingredientsText);
    const instructions = parseMultiline(recipeEditForm.instructionsText);

    const updates: Partial<Recipe> = {
      name: recipeEditForm.name.trim(),
      description: recipeEditForm.description.trim(),
      yield: String(recipeEditForm.yieldAmount || '').trim(),
      difficulty: recipeEditForm.difficulty as Recipe['difficulty'],
      tags,
      ingredients,
      instructions,
      image: recipeEditForm.image || undefined,
      // Clear original file references if a new image was uploaded
      ...(recipeEditForm.image ? {
        original_file_url: null,
        original_file_name: null,
        file_format: null,
      } : {}),
    };

    setIsSavingRecipeEdit(true);
    try {
      await Promise.resolve(onUpdateRecipe(selectedRecipe.id, updates));
      setSelectedRecipe(prev =>
        prev ? ({ ...prev, ...updates } as Recipe) : prev,
      );
      setIsEditingSelectedRecipe(false);
    } catch (error) {
      console.error('[RecipesManager] Failed to save recipe:', error);
      alert('Failed to save recipe changes. Please try again.');
    } finally {
      setIsSavingRecipeEdit(false);
    }
  };

  const resetRecipeForm = () => {
    setNewRecipe({
      name: '',
      description: '',
      yield: '',
      tags: '',
    });
  };

  return (
    <div className="space-y-8">
      {/* Header and Search */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Recipe Collection
          </h2>
          <p className="text-gray-600">Manage your kitchen's recipe library</p>
        </div>
        <div className="flex gap-3 flex-wrap w-full md:w-auto items-center">
          <button
            type="button"
            onClick={() => {
              console.log('[RecipesManager] Import Recipe button clicked');
              setShowFileImporter(true);
            }}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl hover:shadow-xl transform hover:scale-105 transition-all font-bold text-base whitespace-nowrap shadow-md"
            style={{ 
              minWidth: '160px', 
              minHeight: '48px',
            }}
          >
            <Upload className="w-5 h-5 flex-shrink-0" />
            <span>Import Recipe</span>
          </button>
          <button
            type="button"
            onClick={() => setShowImageUploader(true)}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-xl hover:shadow-lg transform hover:scale-105 transition-all font-medium whitespace-nowrap"
            style={{ minWidth: '140px' }}
          >
            <Image className="w-4 h-4" />
            <span>Import from Image</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transform hover:scale-105 transition-all font-medium whitespace-nowrap"
            style={{ minWidth: '140px' }}
          >
            <Plus className="w-4 h-4" />
            <span>Create Recipe</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search recipes by name, description, or tags..."
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Import Recipe from File Modal (Multi-format) */}
      {showFileImporter && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <RecipeFileImporter
              onRecipeCreated={async (recipe) => {
                try {
                  await onCreateRecipe(recipe);
                  setShowFileImporter(false);
                } catch (error) {
                  console.error('Failed to save recipe:', error);
                  // Error is already handled by RecipeFileImporter
                }
              }}
              onCancel={() => setShowFileImporter(false)}
            />
          </div>
        </div>
      )}

      {/* Import Recipe from Image Modal */}
      {showImageUploader && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <RecipeImageUploader
              onRecipeCreated={async (recipe) => {
                try {
                  await onCreateRecipe(recipe);
                  setShowImageUploader(false);
                } catch (error) {
                  console.error('Failed to save recipe:', error);
                  // Error is already handled by RecipeImageUploader
                }
              }}
              onCancel={() => setShowImageUploader(false)}
            />
          </div>
        </div>
      )}

      {/* Create Recipe Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-6">
              Create New Recipe
            </h3>
            <form onSubmit={handleCreateRecipe} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  📋 Recipe Name
                </label>
                <input
                  type="text"
                  value={newRecipe.name}
                  onChange={e =>
                    setNewRecipe(prev => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., BBQ Sauce, Caesar Dressing"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  📝 Description
                </label>
                <textarea
                  value={newRecipe.description}
                  onChange={e =>
                    setNewRecipe(prev => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Brief description..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  🏷️ Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={newRecipe.tags}
                  onChange={e =>
                    setNewRecipe(prev => ({ ...prev, tags: e.target.value }))
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., sauce, summer, make-ahead"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    resetRecipeForm();
                  }}
                  className="flex-1 px-4 py-3 text-gray-700 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newRecipe.name.trim()}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  Create Recipe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                {isEditingSelectedRecipe ? (
                  <input
                    value={recipeEditForm.name}
                    onChange={e => handleRecipeEditChange('name', e.target.value)}
                    className="flex-1 text-2xl font-semibold text-gray-900 border-b border-gray-200 focus:border-blue-500 focus:outline-none pb-1"
                    placeholder="Recipe name"
                  />
                ) : (
                  <h3 className="text-2xl font-bold text-gray-900">
                    {selectedRecipe.name}
                  </h3>
                )}
                <div className="flex items-center gap-2">
                  {isEditingSelectedRecipe ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedRecipe) {
                            setRecipeEditForm(buildRecipeEditForm(selectedRecipe));
                          }
                          setIsEditingSelectedRecipe(false);
                          setImageUploadError(null);
                        }}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveRecipeEdit}
                        disabled={
                          isSavingRecipeEdit || !recipeEditForm.name.trim()
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                      >
                        <Save className="w-4 h-4" />
                        {isSavingRecipeEdit ? 'Saving...' : 'Save'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedRecipe) {
                          setRecipeEditForm(buildRecipeEditForm(selectedRecipe));
                        }
                        setIsEditingSelectedRecipe(true);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSelectedRecipe(null);
                      setIsEditingSelectedRecipe(false);
                      setImageUploadError(null);
                    }}
                    className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                    aria-label="Close recipe details"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              {!isEditingSelectedRecipe && selectedRecipe.description && (
                <p className="text-gray-600">{selectedRecipe.description}</p>
              )}
            </div>

            <div className="p-6 overflow-y-auto max-h-[70vh] space-y-6">
              {isEditingSelectedRecipe ? (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-[200px,1fr]">
                    <div className="space-y-2">
                      <span className="text-sm font-medium text-gray-700">
                        Recipe Image
                      </span>
                      {recipeEditForm.image ? (
                        <img
                          src={recipeEditForm.image}
                          alt={recipeEditForm.name}
                          className="w-full h-40 object-cover rounded-xl border"
                        />
                      ) : (
                        <div className="w-full h-40 border-2 border-dashed border-gray-300 rounded-xl flex items-center justify-center text-gray-400 text-sm">
                          No image selected
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Recipe Image
                      </label>
                      <div className="flex flex-col gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleRecipeImageChange}
                          className="hidden"
                          id="recipe-image-upload"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const input = document.getElementById('recipe-image-upload') as HTMLInputElement;
                            input?.click();
                          }}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                          <Image className="w-4 h-4" />
                          {recipeEditForm.image ? 'Change Image' : 'Upload Image'}
                        </button>
                        {recipeEditForm.image && (
                          <button
                            type="button"
                            onClick={() =>
                              setRecipeEditForm(prev => ({
                                ...prev,
                                image: '',
                              }))
                            }
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-red-300 rounded-lg text-red-600 hover:bg-red-50 transition-colors text-sm"
                          >
                            <X className="w-4 h-4" />
                            Remove Image
                          </button>
                        )}
                        {imageUploadError && (
                          <p className="text-sm text-red-600">
                            {imageUploadError}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Yield
                      </label>
                      <input
                        value={recipeEditForm.yieldAmount}
                        onChange={e =>
                          handleRecipeEditChange('yieldAmount', e.target.value)
                        }
                        className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., 1 batch"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Difficulty
                      </label>
                      <select
                        value={recipeEditForm.difficulty}
                        onChange={e =>
                          handleRecipeEditChange('difficulty', e.target.value)
                        }
                        className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Tags (comma separated)
                    </label>
                    <input
                      value={recipeEditForm.tags}
                      onChange={e =>
                        handleRecipeEditChange('tags', e.target.value)
                      }
                      className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="sauce, prep-ahead"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Description
                    </label>
                    <textarea
                      value={recipeEditForm.description}
                      onChange={e =>
                        handleRecipeEditChange('description', e.target.value)
                      }
                      rows={3}
                      className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Brief description"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Ingredients (one per line)
                    </label>
                    <textarea
                      value={recipeEditForm.ingredientsText}
                      onChange={e =>
                        handleRecipeEditChange(
                          'ingredientsText',
                          e.target.value,
                        )
                      }
                      rows={6}
                      className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="1 cup butter&#10;2 tbsp honey"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Instructions (one step per line)
                    </label>
                    <textarea
                      value={recipeEditForm.instructionsText}
                      onChange={e =>
                        handleRecipeEditChange(
                          'instructionsText',
                          e.target.value,
                        )
                      }
                      rows={8}
                      className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Step 1...&#10;Step 2..."
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {selectedRecipe.image && (
                    <div className="relative">
                      <img
                        src={selectedRecipe.image}
                        alt={selectedRecipe.name}
                        className="w-full max-h-64 object-contain rounded-2xl border cursor-pointer hover:opacity-90 transition-opacity bg-gray-50"
                        onClick={() => setFullSizeImage(selectedRecipe.image || null)}
                      />
                      <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                        Click to view full size
                      </div>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    {selectedRecipe.yield && (
                      <div>
                        <span className="text-sm font-medium text-gray-700">
                          Yield:
                        </span>
                        <span className="ml-2 text-gray-900">
                          {selectedRecipe.yield}
                        </span>
                      </div>
                    )}
                    {selectedRecipe.difficulty && (
                      <div>
                        <span className="text-sm font-medium text-gray-700">
                          Difficulty:
                        </span>
                        <span className="ml-2 text-gray-900 capitalize">
                          {selectedRecipe.difficulty}
                        </span>
                      </div>
                    )}
                  </div>

                  {selectedRecipe.tags && selectedRecipe.tags.length > 0 && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">
                        Tags:
                      </span>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {selectedRecipe.tags.map(tag => (
                          <span
                            key={tag}
                            className="px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedRecipe.ingredients &&
                    selectedRecipe.ingredients.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-3">
                          Ingredients ({selectedRecipe.ingredients.length})
                        </h4>
                        <div className="space-y-2 max-h-64 overflow-y-auto border rounded-md p-4 bg-gray-50">
                          {selectedRecipe.ingredients.map((ing, idx) => (
                            <div key={idx} className="text-sm text-gray-700">
                              {formatIngredient(ing)}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {selectedRecipe.instructions && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 mb-3">
                        Instructions
                      </h4>
                      <div className="space-y-2 max-h-64 overflow-y-auto border rounded-md p-4 bg-gray-50">
                        {parseMultiline(
                          formatInstructionsList(
                            selectedRecipe.instructions ||
                              (selectedRecipe as any).special_instructions,
                          ),
                        ).map((step, idx) => (
                          <div key={idx} className="text-sm text-gray-700">
                            <span className="font-medium">{idx + 1}. </span>
                            {step}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(selectedRecipe as any).original_file_url && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">
                        Original File:
                      </span>
                      <div className="mt-1">
                        <a
                          href={(selectedRecipe as any).original_file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-2"
                          onClick={e => e.stopPropagation()}
                        >
                          <FileText className="w-4 h-4" />
                          {(selectedRecipe as any).original_file_name ||
                            'View Original File'}
                          {(selectedRecipe as any).file_format && (
                            <span className="text-xs text-gray-500">
                              (
                              {(selectedRecipe as any).file_format.toUpperCase()}
                              )
                            </span>
                          )}
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recipes Grid */}
      {filteredRecipes.length === 0 ? (
        <div className="text-center py-16">
          <ChefHat className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-xl font-semibold text-gray-600 mb-2">
            No recipes yet
          </h3>
          <p className="text-gray-500 mb-6">
            {searchQuery
              ? 'No recipes match your search'
              : 'Create your first recipe to get started'}
          </p>
          {!searchQuery && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create Your First Recipe
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecipes.map(recipe => (
            <div
              key={recipe.id}
              className="bg-white rounded-2xl p-6 border border-gray-200 hover:shadow-lg transition-all cursor-pointer"
              onClick={() => setSelectedRecipe(recipe)}
            >
              {recipe.image && (
                <img
                  src={recipe.image}
                  alt={recipe.name}
                  className="w-full h-40 object-cover rounded-xl mb-4"
                />
              )}
              <h3 className="font-semibold text-gray-900 mb-2">
                {recipe.name}
              </h3>
              {recipe.description && (
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                  {recipe.description}
                </p>
              )}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <span>{recipe.yield || '1 batch'}</span>
                  {recipe.difficulty && (
                    <>
                      <span>•</span>
                      <span className="capitalize">{recipe.difficulty}</span>
                    </>
                  )}
                </div>
                <button
                  onClick={e => {
                    e.stopPropagation();
                    if (confirm(`Delete "${recipe.name}"?`)) {
                      onDeleteRecipe(recipe.id);
                    }
                  }}
                  className="text-red-500 hover:text-red-700 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Size Image Modal */}
      {fullSizeImage && (
        <div 
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[60] p-4"
          onClick={() => setFullSizeImage(null)}
        >
          <div className="relative max-w-[95vw] max-h-[95vh]">
            <button
              onClick={() => setFullSizeImage(null)}
              className="absolute top-4 right-4 text-white hover:text-gray-300 z-10 bg-black/50 rounded-full p-2"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={fullSizeImage}
              alt="Full size recipe image"
              className="max-w-full max-h-[95vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default RecipesManager;
