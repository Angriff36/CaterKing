import { supabase } from '@react-monorepo/supabase';
import { Method, Recipe } from '@react-monorepo/shared/types';

export interface LinkMatch {
  text: string;
  methodId: string;
  methodName: string;
  videoUrl?: string;
  startIndex: number;
  endIndex: number;
  confidence: number;
}

export interface HyperlinkResult {
  originalText: string;
  linkedText: string;
  matches: LinkMatch[];
}

class RecipeAutoLinkingService {
  private methodsCache: Map<string, Method[]> = new Map();
  private keywordIndex: Map<string, string[]> = new Map(); // keyword -> methodIds[]

  /**
   * Initialize the service with methods for a company
   */
  async initialize(companyId: string): Promise<void> {
    const { data: methods, error } = await supabase
      .from('methods')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true);

    if (error) throw error;

    this.methodsCache.set(companyId, methods || []);
    this.buildKeywordIndex(companyId);
  }

  /**
   * Build keyword index for fast lookup
   */
  private buildKeywordIndex(companyId: string): void {
    const methods = this.methodsCache.get(companyId) || [];
    const keywordMap = new Map<string, Set<string>>();

    methods.forEach(method => {
      // Extract keywords from name
      const nameKeywords = this.extractKeywords(method.name);
      
      // Extract keywords from tags
      const tagKeywords = method.tags.flatMap(tag => this.extractKeywords(tag));
      
      // Extract keywords from description
      const descKeywords = this.extractKeywords(method.description);
      
      // Combine all keywords
      const allKeywords = [...nameKeywords, ...tagKeywords, ...descKeywords];
      
      allKeywords.forEach(keyword => {
        if (!keywordMap.has(keyword)) {
          keywordMap.set(keyword, new Set());
        }
        keywordMap.get(keyword)!.add(method.id);
      });
    });

    // Convert sets to arrays
    keywordMap.forEach((methodIds, keyword) => {
      this.keywordIndex.set(keyword, Array.from(methodIds));
    });
  }

  /**
   * Extract meaningful keywords from text
   */
  private extractKeywords(text: string): string[] {
    // Remove special characters and convert to lowercase
    const cleaned = text.toLowerCase().replace(/[^\w\s]/g, ' ');
    
    // Split into words
    const words = cleaned.split(/\s+/).filter(word => word.length > 2);
    
    // Remove common stop words
    const stopWords = new Set([
      'the', 'and', 'for', 'are', 'but', 'not', 'with', 'this', 'that', 
      'from', 'they', 'will', 'would', 'there', 'their', 'what', 'about',
      'which', 'when', 'make', 'like', 'time', 'just', 'know', 'take',
      'people', 'into', 'year', 'your', 'some', 'could', 'them', 'than',
      'other', 'then', 'look', 'only', 'come', 'over', 'also', 'back',
      'after', 'work', 'good', 'well', 'very', 'more', 'such', 'been'
    ]);
    
    return words.filter(word => !stopWords.has(word));
  }

  /**
   * Find methods that match text
   */
  private findMatchingMethods(text: string, companyId: string): Map<string, number> {
    const keywords = this.extractKeywords(text);
    const methodScores = new Map<string, number>();

    keywords.forEach(keyword => {
      const matchingMethodIds = this.keywordIndex.get(keyword) || [];
      matchingMethodIds.forEach(methodId => {
        const currentScore = methodScores.get(methodId) || 0;
        methodScores.set(methodId, currentScore + 1);
      });
    });

    return methodScores;
  }

  /**
   * Find the best method match for a text segment
   */
  private findBestMatch(text: string, companyId: string): { method: Method; confidence: number } | null {
    const methodScores = this.findMatchingMethods(text, companyId);
    
    if (methodScores.size === 0) return null;

    const methods = this.methodsCache.get(companyId) || [];
    const keywords = this.extractKeywords(text);
    
    let bestMethod: Method | null = null;
    let bestScore = 0;

    methodScores.forEach((score, methodId) => {
      const method = methods.find(m => m.id === methodId);
      if (!method) return;

      // Calculate confidence based on:
      // 1. Number of matching keywords
      // 2. Method name match
      // 3. Tag matches
      const methodKeywords = this.extractKeywords(method.name + ' ' + method.tags.join(' '));
      const matchCount = keywords.filter(k => methodKeywords.includes(k)).length;
      const confidence = matchCount / Math.max(keywords.length, methodKeywords.length);

      // Boost confidence if method name is directly in text
      const nameInText = text.toLowerCase().includes(method.name.toLowerCase());
      const finalConfidence = nameInText ? Math.min(confidence * 1.5, 1) : confidence;

      if (finalConfidence > bestScore) {
        bestScore = finalConfidence;
        bestMethod = method;
      }
    });

    return bestMethod && bestScore > 0.3 ? { method: bestMethod, confidence: bestScore } : null;
  }

  /**
   * Auto-link recipe instructions
   */
  async autolinkInstructions(
    instructions: string[],
    companyId: string
  ): Promise<HyperlinkResult[]> {
    if (!this.methodsCache.has(companyId)) {
      await this.initialize(companyId);
    }

    return instructions.map(instruction => {
      return this.autolinkText(instruction, companyId);
    });
  }

  /**
   * Auto-link a single text segment
   */
  autolinkText(text: string, companyId: string): HyperlinkResult {
    const matches: LinkMatch[] = [];
    const methods = this.methodsCache.get(companyId) || [];
    
    // Find method names in text
    methods.forEach(method => {
      const methodNameLower = method.name.toLowerCase();
      const textLower = text.toLowerCase();
      
      let startIndex = 0;
      while ((startIndex = textLower.indexOf(methodNameLower, startIndex)) !== -1) {
        // Check if it's a whole word match
        const before = startIndex === 0 || /\W/.test(text[startIndex - 1]);
        const after = startIndex + methodNameLower.length >= text.length || 
                     /\W/.test(text[startIndex + methodNameLower.length]);
        
        if (before && after) {
          matches.push({
            text: text.substring(startIndex, startIndex + methodNameLower.length),
            methodId: method.id,
            methodName: method.name,
            videoUrl: method.videoUrl,
            startIndex,
            endIndex: startIndex + methodNameLower.length,
            confidence: 1.0
          });
        }
        
        startIndex += methodNameLower.length;
      }
    });

    // Sort matches by start index
    matches.sort((a, b) => a.startIndex - b.startIndex);

    // Remove overlapping matches, keeping higher confidence ones
    const filteredMatches: LinkMatch[] = [];
    let lastEnd = -1;
    
    matches.forEach(match => {
      if (match.startIndex >= lastEnd) {
        filteredMatches.push(match);
        lastEnd = match.endIndex;
      }
    });

    // Build linked text
    let linkedText = '';
    let currentIndex = 0;

    filteredMatches.forEach(match => {
      // Add text before match
      linkedText += text.substring(currentIndex, match.startIndex);
      
      // Add hyperlink
      linkedText += `<a href="#method-${match.methodId}" 
        class="text-blue-600 hover:text-blue-800 underline font-medium" 
        data-method-id="${match.methodId}"
        data-video-url="${match.videoUrl || ''}"
        title="View ${match.methodName} method">${match.text}</a>`;
      
      currentIndex = match.endIndex;
    });

    // Add remaining text
    linkedText += text.substring(currentIndex);

    return {
      originalText: text,
      linkedText,
      matches: filteredMatches
    };
  }

  /**
   * Auto-link recipe ingredients
   */
  async autolinkIngredients(
    ingredients: string[],
    companyId: string
  ): Promise<HyperlinkResult[]> {
    if (!this.methodsCache.has(companyId)) {
      await this.initialize(companyId);
    }

    return ingredients.map(ingredient => {
      // Try to find preparation methods in ingredient description
      // e.g., "2 cups diced onions" -> link "diced"
      const match = this.findBestMatch(ingredient, companyId);
      
      if (match && match.confidence > 0.5) {
        return this.autolinkText(ingredient, companyId);
      }

      return {
        originalText: ingredient,
        linkedText: ingredient,
        matches: []
      };
    });
  }

  /**
   * Get method by ID
   */
  getMethod(methodId: string, companyId: string): Method | null {
    const methods = this.methodsCache.get(companyId) || [];
    return methods.find(m => m.id === methodId) || null;
  }

  /**
   * Save auto-linked associations to database
   */
  async saveAutoLinks(
    recipeId: string,
    matches: LinkMatch[],
    companyId: string
  ): Promise<void> {
    // Save to recipe_methods table
    const recipeMethodsData = matches.map((match, index) => ({
      recipe_id: recipeId,
      method_id: match.methodId,
      step_number: index + 1,
      is_primary: match.confidence > 0.8,
      company_id: companyId,
      created_at: new Date().toISOString()
    }));

    if (recipeMethodsData.length === 0) return;

    const { error } = await supabase
      .from('recipe_methods')
      .upsert(recipeMethodsData, {
        onConflict: 'recipe_id,method_id',
        ignoreDuplicates: false
      });

    if (error) throw error;
  }

  /**
   * Get auto-linked methods for a recipe
   */
  async getAutoLinkedMethods(recipeId: string): Promise<Method[]> {
    const { data, error } = await supabase
      .from('recipe_methods')
      .select(`
        method_id,
        methods (*)
      `)
      .eq('recipe_id', recipeId)
      .order('step_number');

    if (error) throw error;

    return data?.map((item: any) => item.methods) || [];
  }

  /**
   * Clear cache for a company
   */
  clearCache(companyId: string): void {
    this.methodsCache.delete(companyId);
  }

  /**
   * Refresh cache for a company
   */
  async refreshCache(companyId: string): Promise<void> {
    this.clearCache(companyId);
    await this.initialize(companyId);
  }

  /**
   * Analyze recipe for potential methods
   */
  async analyzeRecipe(recipe: Recipe, companyId: string): Promise<{
    instructions: HyperlinkResult[];
    ingredients: HyperlinkResult[];
    suggestedMethods: Method[];
    confidence: number;
  }> {
    if (!this.methodsCache.has(companyId)) {
      await this.initialize(companyId);
    }

    // Autolink instructions and ingredients
    const instructionResults = await this.autolinkInstructions(
      recipe.instructions || [],
      companyId
    );
    
    const ingredientResults = await this.autolinkIngredients(
      recipe.ingredients || [],
      companyId
    );

    // Collect all matched methods
    const allMatches = [
      ...instructionResults.flatMap(r => r.matches),
      ...ingredientResults.flatMap(r => r.matches)
    ];

    const uniqueMethodIds = new Set(allMatches.map(m => m.methodId));
    const suggestedMethods = Array.from(uniqueMethodIds)
      .map(id => this.getMethod(id, companyId))
      .filter((m): m is Method => m !== null);

    // Calculate overall confidence
    const avgConfidence = allMatches.length > 0
      ? allMatches.reduce((sum, m) => sum + m.confidence, 0) / allMatches.length
      : 0;

    return {
      instructions: instructionResults,
      ingredients: ingredientResults,
      suggestedMethods,
      confidence: avgConfidence
    };
  }
}

export const recipeAutoLinkingService = new RecipeAutoLinkingService();
export default recipeAutoLinkingService;


