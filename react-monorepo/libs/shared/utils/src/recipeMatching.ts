import { Recipe } from '@react-monorepo/shared/types';

/**
 * Calculate similarity between two strings using a combination of methods
 */
function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  // Exact match
  if (s1 === s2) return 1.0;

  // Contains match (one string contains the other)
  if (s1.includes(s2) || s2.includes(s1)) {
    return 0.8;
  }

  // Word overlap match
  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);
  const commonWords = words1.filter(word =>
    words2.some(w2 => w2.includes(word) || word.includes(w2))
  );

  if (commonWords.length > 0) {
    const overlap = commonWords.length / Math.max(words1.length, words2.length);
    return Math.min(0.7, overlap * 0.8);
  }

  // Levenshtein distance for character similarity
  const levenshtein = getLevenshteinDistance(s1, s2);
  const maxLength = Math.max(s1.length, s2.length);
  const similarity = 1 - levenshtein / maxLength;

  return Math.max(0, similarity);
}

/**
 * Calculate Levenshtein distance between two strings
 */
function getLevenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1)
    .fill(null)
    .map(() => Array(str1.length + 1).fill(null));

  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + cost // substitution
      );
    }
  }

  return matrix[str2.length][str1.length];
}

/**
 * Clean ingredient name for better matching
 */
function cleanIngredientName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, '') // Remove parentheses and contents
    .replace(/[,;]/g, ' ') // Replace commas and semicolons with spaces
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

/**
 * Find the best matching recipe for an ingredient/dish name
 */
export function findBestRecipeMatch(
  ingredientName: string,
  recipes: Recipe[],
  threshold: number = 0.3
): Recipe | null {
  if (!ingredientName || !recipes.length) return null;

  const cleanIngredient = cleanIngredientName(ingredientName);
  let bestMatch: Recipe | null = null;
  let bestScore = 0;

  for (const recipe of recipes) {
    // Check recipe name match
    const nameScore = calculateSimilarity(cleanIngredient, recipe.name);

    // Check if ingredient appears in recipe ingredients
    const ingredientMatch = recipe.ingredients.some(
      ing =>
        calculateSimilarity(cleanIngredient, cleanIngredientName(ing.name)) >
        0.6
    );

    // Check recipe description for mentions
    const descriptionScore = recipe.description
      ? calculateSimilarity(cleanIngredient, recipe.description) * 0.5
      : 0;

    // Check recipe tags
    const tagScore = recipe.tags
      ? recipe.tags.some(tag => calculateSimilarity(cleanIngredient, tag) > 0.5)
        ? 0.6
        : 0
      : 0;

    // Calculate final score with weighted components
    let finalScore = Math.max(nameScore, descriptionScore, tagScore);

    // Boost score if ingredient is used in recipe
    if (ingredientMatch) {
      finalScore = Math.max(finalScore, 0.7);
    }

    if (finalScore > bestScore && finalScore >= threshold) {
      bestScore = finalScore;
      bestMatch = recipe;
    }
  }

  return bestMatch;
}

/**
 * Find multiple potential recipe matches (useful for suggestions)
 */
export function findRecipeMatches(
  ingredientName: string,
  recipes: Recipe[],
  threshold: number = 0.2,
  maxResults: number = 5
): Array<{ recipe: Recipe; score: number }> {
  if (!ingredientName || !recipes.length) return [];

  const cleanIngredient = cleanIngredientName(ingredientName);
  const matches: Array<{ recipe: Recipe; score: number }> = [];

  for (const recipe of recipes) {
    const nameScore = calculateSimilarity(cleanIngredient, recipe.name);
    const descriptionScore = recipe.description
      ? calculateSimilarity(cleanIngredient, recipe.description) * 0.5
      : 0;
    const tagScore = recipe.tags
      ? recipe.tags.some(tag => calculateSimilarity(cleanIngredient, tag) > 0.5)
        ? 0.6
        : 0
      : 0;

    const ingredientMatch = recipe.ingredients.some(
      ing =>
        calculateSimilarity(cleanIngredient, cleanIngredientName(ing.name)) >
        0.6
    );

    let finalScore = Math.max(nameScore, descriptionScore, tagScore);
    if (ingredientMatch) {
      finalScore = Math.max(finalScore, 0.7);
    }

    if (finalScore >= threshold) {
      matches.push({ recipe, score: finalScore });
    }
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, maxResults);
}

/**
 * Check if an ingredient name likely refers to a complete dish vs. an ingredient
 */
export function isLikelyDish(name: string): boolean {
  const cleanName = name.toLowerCase();

  // Common dish indicators
  const dishKeywords = [
    'soup',
    'salad',
    'sauce',
    'dressing',
    'marinade',
    'glaze',
    'puree',
    'reduction',
    'jus',
    'stock',
    'broth',
    'confit',
    'terrine',
    'pate',
    'mousse',
    'foam',
    'gel',
    'powder',
    'mix',
    'blend',
    'compound',
    'preparation',
  ];

  // Cooking method indicators
  const cookingMethods = [
    'roasted',
    'grilled',
    'braised',
    'seared',
    'poached',
    'steamed',
    'fried',
    'baked',
    'blanched',
    'pickled',
    'cured',
    'smoked',
    'caramelized',
    'reduced',
  ];

  return (
    dishKeywords.some(keyword => cleanName.includes(keyword)) ||
    cookingMethods.some(method => cleanName.includes(method)) ||
    cleanName.includes(' with ') || // "chicken with herbs"
    cleanName.includes(' in ') || // "vegetables in sauce"
    cleanName.length > 30
  ); // Long names are often dish descriptions
}

/**
 * Extract base ingredient from a dish name
 */
export function extractBaseIngredient(dishName: string): string {
  const cleanName = dishName.toLowerCase().trim();

  // Remove common cooking methods and descriptors
  const toRemove = [
    /\b(roasted|grilled|braised|seared|poached|steamed|fried|baked|blanched|pickled|cured|smoked|caramelized|reduced)\b/g,
    /\b(with|in|and|&)\s+.*/g, // Remove everything after "with", "in", "and", "&"
    /\s*\([^)]*\)/g, // Remove parentheses
    /\s*,.*$/g, // Remove everything after first comma
  ];

  let result = cleanName;
  toRemove.forEach(regex => {
    result = result.replace(regex, '');
  });

  return result.trim();
}
