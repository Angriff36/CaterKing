import { Recipe } from '@react-monorepo/shared/types';

export interface ScalingFactor {
  from: number;
  to: number;
  multiplier: number;
}

export interface ScaledIngredient {
  original: string;
  scaled: string;
  originalQuantity: number;
  scaledQuantity: number;
  unit: string;
  name: string;
  notes?: string;
}

export interface ScaledRecipe {
  recipe: Recipe;
  scalingFactor: ScalingFactor;
  scaledIngredients: ScaledIngredient[];
  scaledYield: number;
  warnings: string[];
}

export interface UnitConversion {
  from: string;
  to: string;
  multiplier: number;
}

class RecipeScalingService {
  // Unit conversion tables
  private weightConversions: Map<string, Map<string, number>> = new Map();
  private volumeConversions: Map<string, Map<string, number>> = new Map();
  
  // Standard units
  private weightUnits = ['g', 'kg', 'oz', 'lb', 'lbs', 'gram', 'grams', 'kilogram', 'kilograms', 'ounce', 'ounces', 'pound', 'pounds'];
  private volumeUnits = ['ml', 'l', 'cup', 'cups', 'tbsp', 'tsp', 'tablespoon', 'tablespoons', 'teaspoon', 'teaspoons', 'fl oz', 'gallon', 'gallons', 'quart', 'quarts', 'pint', 'pints'];
  private countUnits = ['piece', 'pieces', 'each', 'whole', 'item', 'items', 'unit', 'units'];

  constructor() {
    this.initializeConversions();
  }

  /**
   * Initialize unit conversion tables
   */
  private initializeConversions(): void {
    // Weight conversions (all to grams as base)
    this.weightConversions.set('g', new Map([
      ['g', 1],
      ['kg', 0.001],
      ['oz', 0.035274],
      ['lb', 0.00220462],
    ]));
    
    this.weightConversions.set('kg', new Map([
      ['g', 1000],
      ['kg', 1],
      ['oz', 35.274],
      ['lb', 2.20462],
    ]));
    
    this.weightConversions.set('oz', new Map([
      ['g', 28.3495],
      ['kg', 0.0283495],
      ['oz', 1],
      ['lb', 0.0625],
    ]));
    
    this.weightConversions.set('lb', new Map([
      ['g', 453.592],
      ['kg', 0.453592],
      ['oz', 16],
      ['lb', 1],
    ]));

    // Volume conversions (all to ml as base)
    this.volumeConversions.set('ml', new Map([
      ['ml', 1],
      ['l', 0.001],
      ['cup', 0.00422675],
      ['tbsp', 0.067628],
      ['tsp', 0.202884],
      ['fl oz', 0.033814],
      ['gallon', 0.000264172],
      ['quart', 0.00105669],
      ['pint', 0.00211338],
    ]));
    
    this.volumeConversions.set('l', new Map([
      ['ml', 1000],
      ['l', 1],
      ['cup', 4.22675],
      ['tbsp', 67.628],
      ['tsp', 202.884],
      ['fl oz', 33.814],
      ['gallon', 0.264172],
      ['quart', 1.05669],
      ['pint', 2.11338],
    ]));
    
    this.volumeConversions.set('cup', new Map([
      ['ml', 236.588],
      ['l', 0.236588],
      ['cup', 1],
      ['tbsp', 16],
      ['tsp', 48],
      ['fl oz', 8],
      ['gallon', 0.0625],
      ['quart', 0.25],
      ['pint', 0.5],
    ]));
    
    this.volumeConversions.set('tbsp', new Map([
      ['ml', 14.7868],
      ['l', 0.0147868],
      ['cup', 0.0625],
      ['tbsp', 1],
      ['tsp', 3],
      ['fl oz', 0.5],
    ]));
    
    this.volumeConversions.set('tsp', new Map([
      ['ml', 4.92892],
      ['l', 0.00492892],
      ['cup', 0.0208333],
      ['tbsp', 0.333333],
      ['tsp', 1],
      ['fl oz', 0.166667],
    ]));
  }

  /**
   * Parse ingredient string to extract quantity, unit, and name
   */
  parseIngredient(ingredient: string): {
    quantity: number;
    unit: string;
    name: string;
    originalText: string;
  } {
    // Common patterns:
    // "2 cups flour"
    // "1/2 cup sugar"
    // "3 1/2 lbs chicken"
    // "250g butter"
    // "2-3 onions"
    
    const patterns = [
      // Fraction or decimal with unit
      /^(\d+\.?\d*|\d+\/\d+|\d+\s+\d+\/\d+)\s*([a-zA-Z]+)\s+(.+)$/,
      // Number with unit (no space)
      /^(\d+\.?\d*)([a-zA-Z]+)\s+(.+)$/,
      // Range (take average)
      /^(\d+)-(\d+)\s*([a-zA-Z]*)\s+(.+)$/,
      // Just number and name
      /^(\d+\.?\d*)\s+(.+)$/,
    ];

    for (const pattern of patterns) {
      const match = ingredient.match(pattern);
      if (match) {
        if (pattern.source.includes('-')) {
          // Range pattern
          const min = parseFloat(match[1]);
          const max = parseFloat(match[2]);
          const quantity = (min + max) / 2;
          const unit = match[3] || 'piece';
          const name = match[4];
          return { quantity, unit: this.normalizeUnit(unit), name, originalText: ingredient };
        } else if (match.length === 4) {
          // Standard pattern with unit
          const quantity = this.parseFraction(match[1]);
          const unit = this.normalizeUnit(match[2]);
          const name = match[3];
          return { quantity, unit, name, originalText: ingredient };
        } else if (match.length === 3) {
          // Number and name only
          const quantity = parseFloat(match[1]);
          const name = match[2];
          return { quantity, unit: 'piece', name, originalText: ingredient };
        }
      }
    }

    // Fallback: return as-is
    return {
      quantity: 1,
      unit: 'piece',
      name: ingredient,
      originalText: ingredient
    };
  }

  /**
   * Parse fraction string to decimal
   */
  private parseFraction(str: string): number {
    // Handle mixed fractions like "3 1/2"
    const mixedMatch = str.match(/^(\d+)\s+(\d+)\/(\d+)$/);
    if (mixedMatch) {
      const whole = parseInt(mixedMatch[1]);
      const numerator = parseInt(mixedMatch[2]);
      const denominator = parseInt(mixedMatch[3]);
      return whole + (numerator / denominator);
    }

    // Handle simple fractions like "1/2"
    const fractionMatch = str.match(/^(\d+)\/(\d+)$/);
    if (fractionMatch) {
      const numerator = parseInt(fractionMatch[1]);
      const denominator = parseInt(fractionMatch[2]);
      return numerator / denominator;
    }

    // Handle decimals
    return parseFloat(str);
  }

  /**
   * Normalize unit names
   */
  private normalizeUnit(unit: string): string {
    const normalized = unit.toLowerCase().trim();
    
    // Weight units
    if (['gram', 'grams'].includes(normalized)) return 'g';
    if (['kilogram', 'kilograms'].includes(normalized)) return 'kg';
    if (['ounce', 'ounces'].includes(normalized)) return 'oz';
    if (['pound', 'pounds', 'lbs', 'lb'].includes(normalized)) return 'lb';
    
    // Volume units
    if (['tablespoon', 'tablespoons'].includes(normalized)) return 'tbsp';
    if (['teaspoon', 'teaspoons'].includes(normalized)) return 'tsp';
    if (['liter', 'liters', 'litre', 'litres'].includes(normalized)) return 'l';
    if (['milliliter', 'milliliters', 'millilitre', 'millilitres'].includes(normalized)) return 'ml';
    if (['gallon', 'gallons', 'gal'].includes(normalized)) return 'gallon';
    if (['quart', 'quarts', 'qt'].includes(normalized)) return 'quart';
    if (['pint', 'pints', 'pt'].includes(normalized)) return 'pint';
    
    // Count units
    if (['piece', 'pieces', 'each', 'whole'].includes(normalized)) return 'piece';
    
    return normalized;
  }

  /**
   * Get unit type
   */
  private getUnitType(unit: string): 'weight' | 'volume' | 'count' | 'unknown' {
    const normalized = this.normalizeUnit(unit);
    
    if (this.weightUnits.some(u => this.normalizeUnit(u) === normalized)) {
      return 'weight';
    }
    if (this.volumeUnits.some(u => this.normalizeUnit(u) === normalized)) {
      return 'volume';
    }
    if (this.countUnits.some(u => this.normalizeUnit(u) === normalized)) {
      return 'count';
    }
    
    return 'unknown';
  }

  /**
   * Convert between units
   */
  convertUnit(quantity: number, fromUnit: string, toUnit: string): number | null {
    const from = this.normalizeUnit(fromUnit);
    const to = this.normalizeUnit(toUnit);
    
    if (from === to) return quantity;

    // Try weight conversion
    const weightConversion = this.weightConversions.get(from)?.get(to);
    if (weightConversion) {
      return quantity * weightConversion;
    }

    // Try volume conversion
    const volumeConversion = this.volumeConversions.get(from)?.get(to);
    if (volumeConversion) {
      return quantity * volumeConversion;
    }

    return null; // Cannot convert
  }

  /**
   * Format quantity with proper fractions
   */
  formatQuantity(quantity: number, unit: string): string {
    // For very small quantities, use fractions
    if (quantity < 1 && quantity > 0) {
      const fractions: [number, string][] = [
        [0.125, '⅛'],
        [0.25, '¼'],
        [0.333, '⅓'],
        [0.5, '½'],
        [0.666, '⅔'],
        [0.75, '¾'],
      ];

      for (const [value, symbol] of fractions) {
        if (Math.abs(quantity - value) < 0.01) {
          return symbol;
        }
      }

      // Check for mixed fractions
      const whole = Math.floor(quantity);
      const remainder = quantity - whole;
      for (const [value, symbol] of fractions) {
        if (Math.abs(remainder - value) < 0.01 && whole > 0) {
          return `${whole} ${symbol}`;
        }
      }
    }

    // For larger quantities, use appropriate precision
    if (quantity >= 100) {
      return Math.round(quantity).toString();
    } else if (quantity >= 10) {
      return quantity.toFixed(1);
    } else if (quantity >= 1) {
      return quantity.toFixed(2);
    } else {
      return quantity.toFixed(3);
    }
  }

  /**
   * Round quantity to reasonable values
   */
  private roundQuantity(quantity: number): number {
    if (quantity >= 1000) {
      return Math.round(quantity / 100) * 100; // Round to nearest 100
    } else if (quantity >= 100) {
      return Math.round(quantity / 10) * 10; // Round to nearest 10
    } else if (quantity >= 10) {
      return Math.round(quantity); // Round to nearest 1
    } else if (quantity >= 1) {
      return Math.round(quantity * 4) / 4; // Round to nearest 0.25
    } else {
      return Math.round(quantity * 8) / 8; // Round to nearest 0.125
    }
  }

  /**
   * Scale a single ingredient
   */
  scaleIngredient(
    ingredient: string,
    scalingFactor: number,
    preferredUnit?: string
  ): ScaledIngredient {
    const parsed = this.parseIngredient(ingredient);
    let scaledQuantity = parsed.quantity * scalingFactor;
    let finalUnit = parsed.unit;

    // Convert unit if preferred unit is specified and compatible
    if (preferredUnit) {
      const converted = this.convertUnit(scaledQuantity, parsed.unit, preferredUnit);
      if (converted !== null) {
        scaledQuantity = converted;
        finalUnit = preferredUnit;
      }
    }

    // Round to reasonable values
    scaledQuantity = this.roundQuantity(scaledQuantity);

    // Format the scaled ingredient string
    const formattedQuantity = this.formatQuantity(scaledQuantity, finalUnit);
    const scaledText = `${formattedQuantity} ${finalUnit} ${parsed.name}`;

    return {
      original: ingredient,
      scaled: scaledText,
      originalQuantity: parsed.quantity,
      scaledQuantity,
      unit: finalUnit,
      name: parsed.name,
    };
  }

  /**
   * Scale an entire recipe
   */
  scaleRecipe(
    recipe: Recipe,
    targetServings: number,
    preferredUnits?: Record<string, string>
  ): ScaledRecipe {
    const originalServings = recipe.baseServings || recipe.servings || 1;
    const scalingFactor = targetServings / originalServings;
    
    const warnings: string[] = [];
    const scaledIngredients: ScaledIngredient[] = [];

    // Scale each ingredient
    (recipe.ingredients || []).forEach((ingredient, index) => {
      try {
        const parsed = this.parseIngredient(ingredient);
        const preferredUnit = preferredUnits?.[parsed.unit];
        
        const scaled = this.scaleIngredient(ingredient, scalingFactor, preferredUnit);
        scaledIngredients.push(scaled);

        // Add warnings for unusual scaling
        if (scalingFactor > 10) {
          warnings.push(`Scaling ${recipe.name} by ${scalingFactor.toFixed(1)}x may affect cooking times and results`);
        }
        
        if (scaled.scaledQuantity < 0.1 && scaled.originalQuantity > 0) {
          warnings.push(`${scaled.name}: Very small quantity (${scaled.scaledQuantity.toFixed(3)} ${scaled.unit}). Consider adjusting or omitting.`);
        }
      } catch (error) {
        warnings.push(`Could not scale ingredient: ${ingredient}`);
        scaledIngredients.push({
          original: ingredient,
          scaled: ingredient,
          originalQuantity: 0,
          scaledQuantity: 0,
          unit: '',
          name: ingredient,
          notes: 'Could not parse - please adjust manually'
        });
      }
    });

    return {
      recipe,
      scalingFactor: {
        from: originalServings,
        to: targetServings,
        multiplier: scalingFactor,
      },
      scaledIngredients,
      scaledYield: targetServings,
      warnings,
    };
  }

  /**
   * Calculate ideal batch size
   */
  calculateBatchSize(
    recipe: Recipe,
    targetQuantity: number,
    targetUnit: string
  ): {
    batchCount: number;
    servingsPerBatch: number;
    totalServings: number;
    scalingFactor: number;
  } {
    const originalServings = recipe.baseServings || recipe.servings || 1;
    const servingsNeeded = Math.ceil(targetQuantity);
    const batchCount = Math.ceil(servingsNeeded / originalServings);
    const totalServings = batchCount * originalServings;
    const scalingFactor = totalServings / originalServings;

    return {
      batchCount,
      servingsPerBatch: originalServings,
      totalServings,
      scalingFactor,
    };
  }

  /**
   * Suggest optimal serving sizes
   */
  suggestServingSizes(baseServings: number): number[] {
    const suggestions: number[] = [];
    
    // Add fractions of base
    if (baseServings >= 4) {
      suggestions.push(Math.round(baseServings / 2));
    }
    
    // Add base
    suggestions.push(baseServings);
    
    // Add multiples
    suggestions.push(baseServings * 2);
    suggestions.push(baseServings * 3);
    suggestions.push(baseServings * 4);
    
    // Add common serving counts
    const commonSizes = [2, 4, 6, 8, 10, 12, 20, 50, 100];
    commonSizes.forEach(size => {
      if (!suggestions.includes(size) && size > baseServings / 2) {
        suggestions.push(size);
      }
    });

    return [...new Set(suggestions)].sort((a, b) => a - b);
  }
}

export const recipeScalingService = new RecipeScalingService();
export default recipeScalingService;


