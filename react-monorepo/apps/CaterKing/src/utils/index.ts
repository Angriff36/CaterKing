// Utility functions for CaterKing app

/**
 * Extract dish name from a prep item using standardized fallback chain
 */
export function extractDishName(prepItem: any): string {
  return prepItem?.dish_name || 
         prepItem?.name || 
         prepItem?.item_name || 
         prepItem?.ingredients?.[0]?.name ||
         'Unknown Dish';
}

// Recipe linking utilities
export function findRecipeLinks(
  text: string,
  recipes: any[]
): {
  text: string;
  hasRecipe: boolean;
  recipeId?: string;
  suggestedRecipeName?: string;
  canCreate?: boolean;
} {
  // Look for patterns like "MAKE [recipe name]" or "make [recipe name]"
  const makePattern =
    /\b(make|prepare)\s+([a-zA-Z\s&-]+?)(?:\s*\(recipe\)|$|,|\.|!)/i;
  const match = text.match(makePattern);

  if (!match) {
    return { text, hasRecipe: false, canCreate: false };
  }

  let potentialRecipeName = match[2].trim().toLowerCase();

  // Clean up common words that aren't part of recipe names
  potentialRecipeName = potentialRecipeName
    .replace(/\s*(recipe|batch|fresh|the)\s*$/gi, '')
    .trim();

  // Try to find matching recipe
  const matchingRecipe = recipes.find(recipe => {
    const recipeName = recipe.name.toLowerCase();

    // Exact match
    if (recipeName === potentialRecipeName) return true;

    // Remove common words and try again
    const cleanRecipeName = recipeName
      .replace(/\s*(sauce|butter|dressing|marinade|mix|blend)\s*$/gi, '')
      .trim();
    const cleanPotentialName = potentialRecipeName
      .replace(/\s*(sauce|butter|dressing|marinade|mix|blend)\s*$/gi, '')
      .trim();

    if (cleanRecipeName === cleanPotentialName) return true;

    // Partial match (recipe name contains the instruction text)
    if (recipeName.includes(potentialRecipeName)) return true;

    // Reverse partial match (instruction text contains recipe name)
    if (potentialRecipeName.includes(recipeName)) return true;

    // Word-by-word similarity
    const recipeWords = recipeName.split(/\s+/);
    const instructionWords = potentialRecipeName.split(/\s+/);

    // Check if at least 60% of words match (more lenient)
    const matchingWords = instructionWords.filter(word =>
      recipeWords.some(
        recipeWord =>
          word.length > 2 &&
          (recipeWord.includes(word) || word.includes(recipeWord))
      )
    );

    return matchingWords.length / instructionWords.length >= 0.6;
  });

  if (matchingRecipe) {
    return {
      text,
      hasRecipe: true,
      recipeId: matchingRecipe.id,
      canCreate: false,
    };
  }

  // No recipe found, but we can suggest creating one
  const suggestedName = match[2]
    .trim()
    .replace(/\s*(recipe|batch|fresh|the)\s*$/gi, '')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return {
    text,
    hasRecipe: false,
    suggestedRecipeName: suggestedName,
    canCreate: true,
  };
}

export function formatInstructionWithRecipeLink(
  instruction: string,
  recipeId?: string,
  recipeName?: string,
  onRecipeClick?: (recipeId: string) => void
): React.ReactNode {
  if (!recipeId || !recipeName) {
    return instruction;
  }

  // Create a clickable link for the recipe reference
  const makePattern =
    /\b(make|prepare)\s+([a-zA-Z\s&-]+?)(?:\s*\(recipe\)|$|,|\.|!)/i;
  const parts = instruction.split(makePattern);

  if (parts.length >= 3) {
    return (
      <span>
        {parts[0]}
        {parts[1]}{' '}
        <button
          onClick={e => {
            e.stopPropagation();
            onRecipeClick?.(recipeId);
          }}
          className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium hover:bg-blue-200 transition-colors underline"
          title={`Click to view ${recipeName} recipe`}
        >
          📜 {recipeName}
        </button>
        {parts.length > 3 && parts.slice(3).join('')}
      </span>
    );
  }

  // Fallback - just add a recipe button at the end
  return (
    <span>
      {instruction}{' '}
      <button
        onClick={e => {
          e.stopPropagation();
          onRecipeClick?.(recipeId);
        }}
        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium hover:bg-blue-200 transition-colors"
        title={`Click to view ${recipeName} recipe`}
      >
        📜 Recipe
      </button>
    </span>
  );
}

// Bulk prep logic utilities
export interface PrepTask {
  id: string;
  dishName: string;
  instruction: string;
  quantity: number;
  unit: string;
  finishLocation: string;
  servings: number;
  sourceFile: string;
  originalItem: any;
}

export interface BulkOpportunity {
  type: string;
  ingredient: string;
  description: string;
  finishLocation: string;
  tasks: PrepTask[];
  totalQuantity: number;
  combinedDishes: Set<string>;
  sourceFiles: Set<string>;
}

export function parseCSV(csvContent: string): any[] {
  const lines = csvContent.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const data = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    const row: any = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    data.push(row);
  }

  return data;
}

export function extractPrepTasks(items: any[]): PrepTask[] {
  const tasks: PrepTask[] = [];

  items.forEach((item, index) => {
    const dishName = item['Dish Name'] || item['item_name'] || 'Unknown Dish';
    const instruction = item['Special Instructions'] || item['notes'] || '';
    const quantity = parseFloat(
      item['Quantity/Unit'] || item['quantity'] || '0'
    );
    const unit = item['Quantity/Unit']
      ? item['Quantity/Unit'].split(' ').slice(1).join(' ')
      : '';
    const finishLocation =
      item['Finished At'] || item['finish_location'] || 'Kitchen';
    const servings = item['Servings/Batch'] || item['quantity'] || 0;
    const sourceFile = item.source_file || 'unknown';

    if (instruction) {
      tasks.push({
        id: `task-${sourceFile}-${index}`,
        dishName,
        instruction,
        quantity,
        unit,
        finishLocation,
        servings,
        sourceFile,
        originalItem: item,
      });
    }
  });

  return tasks;
}

export function findIngredientBulkOpportunities(
  tasks: PrepTask[]
): BulkOpportunity[] {
  const opportunities: { [key: string]: BulkOpportunity } = {};

  // Look for specific patterns that can be combined
  const patterns = [
    { pattern: /dice\s+([a-zA-Z\s]+)/gi, type: 'dice', description: 'Diced' },
    { pattern: /chop\s+([a-zA-Z\s]+)/gi, type: 'chop', description: 'Chopped' },
    { pattern: /slice\s+([a-zA-Z\s]+)/gi, type: 'slice', description: 'Sliced' },
    { pattern: /julienne\s+([a-zA-Z\s]+)/gi, type: 'julienne', description: 'Julienned' },
    { pattern: /mince\s+([a-zA-Z\s]+)/gi, type: 'mince', description: 'Minced' },
    { pattern: /grate\s+([a-zA-Z\s]+)/gi, type: 'grate', description: 'Grated' },
    { pattern: /shred\s+([a-zA-Z\s]+)/gi, type: 'shred', description: 'Shredded' },
    { pattern: /ball\s+([a-zA-Z\s]+)/gi, type: 'ball', description: 'Balled' },
    { pattern: /clean\s+([a-zA-Z\s]+)/gi, type: 'clean', description: 'Cleaned' },
    { pattern: /wash\s+([a-zA-Z\s]+)/gi, type: 'wash', description: 'Washed' },
    { pattern: /portion\s+([a-zA-Z\s]+)/gi, type: 'portion', description: 'Portioned' },
    { pattern: /make\s+([a-zA-Z\s]+dressing)/gi, type: 'recipe', description: 'Make' },
    { pattern: /make\s+([a-zA-Z\s]+sauce)/gi, type: 'recipe', description: 'Make' },
    { pattern: /make\s+([a-zA-Z\s]+marinade)/gi, type: 'recipe', description: 'Make' },
    { pattern: /make\s+([a-zA-Z\s]+brine)/gi, type: 'recipe', description: 'Make' },
    { pattern: /make\s+([a-zA-Z\s]+butter)/gi, type: 'recipe', description: 'Make' },
    { pattern: /make\s+([a-zA-Z\s]+concentrate)/gi, type: 'recipe', description: 'Make' },
  ];

  tasks.forEach(task => {
    patterns.forEach(({ pattern, type, description }) => {
      let match;
      while ((match = pattern.exec(task.instruction)) !== null) {
        const ingredient = match[1].trim().toLowerCase();
        const key = `${type}-${ingredient}-${task.finishLocation}`;

        if (!opportunities[key]) {
          opportunities[key] = {
            type,
            ingredient,
            description,
            finishLocation: task.finishLocation,
            tasks: [],
            totalQuantity: 0,
            combinedDishes: new Set(),
            sourceFiles: new Set(),
          };
        }

        opportunities[key].tasks.push(task);
        opportunities[key].totalQuantity += task.quantity || 0;
        opportunities[key].combinedDishes.add(task.dishName);
        opportunities[key].sourceFiles.add(task.sourceFile);
      }
    });
  });

  // Filter to only show opportunities with multiple dishes
  const bulkOpportunities = Object.values(opportunities)
    .filter(opp => opp.combinedDishes.size > 1)
    .sort((a, b) => b.combinedDishes.size - a.combinedDishes.size);

  return bulkOpportunities;
}

