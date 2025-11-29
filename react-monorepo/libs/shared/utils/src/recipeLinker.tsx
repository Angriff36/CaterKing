// Enhanced recipe linking with creation options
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
  // Extract everything after "MAKE" and clean it up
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
