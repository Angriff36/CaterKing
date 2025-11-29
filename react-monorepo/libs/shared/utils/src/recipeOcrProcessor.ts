import { extractTextFromImage } from './ocrProcessor';

/**
 * Generate a unique ID
 */
function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export interface ParsedRecipe {
  name: string;
  yield: string;
  ingredients: Array<{
    name: string;
    quantity?: number;
    unit?: string;
  }>;
  instructions: Array<{
    step_number: number;
    instruction: string;
  }>;
  prepTime?: string;
  cookTime?: string;
  notes?: string[];
}

/**
 * Parse OCR text into a structured recipe
 */
export function parseRecipeFromOCRText(text: string): ParsedRecipe {
  const lines = text
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);
  
  console.log('[parseRecipeFromOCRText] Total lines:', lines.length);
  console.log('[parseRecipeFromOCRText] First 10 lines:', lines.slice(0, 10));

  let recipeName = '';
  let recipeYield = '';
  const ingredients: ParsedRecipe['ingredients'] = [];
  const instructions: ParsedRecipe['instructions'] = [];
  const notes: string[] = [];
  let prepTime: string | undefined;
  let cookTime: string | undefined;

  let currentSection: 'header' | 'ingredients' | 'instructions' | 'notes' = 'header';
  let stepNumber = 1;
  let foundIngredientsSection = false;
  let foundInstructionsSection = false;
  let headerLinesProcessed = 0;

  // Helper to detect if a line looks like an ingredient (has quantity + unit pattern)
  const looksLikeIngredient = (line: string): boolean => {
    // Clean line first - remove OCR artifacts like bullet points, special chars at start
    // More aggressive cleaning - remove any leading non-word chars including dashes
    const cleaned = line.replace(/^[^\w\d]*[\s-]*/, '').trim(); // Remove leading non-alphanumeric and dashes/spaces
    
    if (!cleaned || cleaned.length < 3) return false;
    
    // Patterns: "2 QUARTS WATER", "1/4 CUP SUGAR", "2 TABLESPOON SALT"
    // Also handle: "1Qtwater", "Half Package", "1 cup flavoring"
    const patterns = [
      /^\d+\.?\d*\s+[A-Z]+\s+[A-Z]/i, // "2 QUARTS WATER"
      /^\d+\/\d+\s+[A-Z]+\s+[A-Z]/i, // "1/4 CUP SUGAR"
      /^\d+\.?\d*\s+(QUART|QUARTS|CUP|CUPS|TABLESPOON|TABLESPOONS|TEASPOON|TEASPOONS|POUND|POUNDS|OZ|OUNCE|OUNCES|GALLON|GALLONS|LB|LBS|GRAM|GRAMS|KG|CAN|CANS|QT|QTS|BAG|BAGS|PACKAGE|PACKAGES)/i, // "2 CUPS"
      /^\d+[A-Z]+\w+/i, // "1Qtwater" pattern
      /^(HALF|QUARTER|THIRD|WHOLE)\s+(PACKAGE|CUP|CAN|BAG|POUND|LB|CUPS|CANS|BAGS)/i, // "Half Package"
      /^\d+\s+(CUP|CUPS|QT|QTS|BAG|BAGS|PACKAGE|PACKAGES|TABLESPOON|TEASPOON|TBSP|TSP)/i, // "1 cup", "1 Bag"
    ];
    
    const matches = patterns.some(pattern => pattern.test(cleaned));
    if (matches) {
      console.log('[looksLikeIngredient] TRUE for:', { original: line, cleaned });
    }
    return matches;
  };

  // Action words list - shared across functions
  const actionWords = ['BRING', 'ADD', 'MIX', 'STIR', 'HEAT', 'COOK', 'BAKE', 'FRY', 'BOIL', 'SIMMER',
    'POUR', 'BLEND', 'WHISK', 'COMBINE', 'SEASON', 'BROWN', 'SAUTE', 'SWEAT',
    'REMOVE', 'PLACE', 'PREHEAT', 'CUT', 'SLICE', 'DICE', 'CHOP', 'MINCE',
    'PEEL', 'DRAIN', 'SERVE', 'GARNISH', 'CHILL', 'REFRIGERATE', 'FREEZE',
    'SET', 'SUBMERGE', 'LET', 'ALLOW', 'KEEP', 'INCORPORATE', 'INCORPORATED', 'MELT', 'EMULSIFY'];

  // Helper to detect if a line looks like an instruction (action verb at start)
  const looksLikeInstruction = (line: string): boolean => {
    // Remove leading numbers and spaces (e.g., "1 SET OUT" -> "SET OUT", "5 MIX" -> "MIX")
    const cleanedLine = line.replace(/^\d+[\s\.\-]*/, '').trim();
    const upperLine = cleanedLine.toUpperCase();
    
    // Check if it starts with an action word (after removing leading numbers)
    if (actionWords.some(word => upperLine.startsWith(word))) {
      return true;
    }
    
    // Also check if it's a numbered step with action words (e.g., "1 SET OUT", "5 MIX")
    if (/^\d+[\s\.\-]+/.test(line)) {
      return actionWords.some(word => upperLine.includes(' ' + word + ' ') || upperLine.startsWith(word));
    }
    
    return false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const upperLine = line.toUpperCase();

    // Extract recipe name (usually the first all-caps line, but skip very short ones)
    if (!recipeName && /^[A-Z\s-]{3,}$/.test(line) && line.length > 5 && 
        !line.includes('YIELD') && !line.includes('INGREDIENT') && !line.includes('INSTRUCTION') &&
        !line.match(/^\d/) && !line.startsWith('|') && !line.startsWith('(')) {
      recipeName = line.replace(/^Eo\s*-\s*/i, '').trim(); // Remove OCR artifacts like "Eo -"
      headerLinesProcessed++;
      continue;
    }

    // Extract yield information
    if (upperLine.includes('YIELD')) {
      const yieldMatch = line.match(/YIELDS?\s+(.+)/i);
      if (yieldMatch) {
        recipeYield = yieldMatch[1].trim();
      }
      headerLinesProcessed++;
      continue;
    }

    // Extract prep/cook times
    if (upperLine.includes('PREP TIME')) {
      const timeMatch = line.match(/PREP TIME[:\s]+(.+)/i);
      if (timeMatch) prepTime = timeMatch[1].trim();
      headerLinesProcessed++;
      continue;
    }

    if (upperLine.includes('COOK TIME')) {
      const timeMatch = line.match(/COOK TIME[:\s]+(.+)/i);
      if (timeMatch) cookTime = timeMatch[1].trim();
      headerLinesProcessed++;
      continue;
    }

    // Skip header lines (OCR artifacts, special chars)
    if (line.startsWith('|') || line.startsWith('(') || line.match(/^[^A-Z0-9]/)) {
      headerLinesProcessed++;
      continue;
    }

    // Detect section changes - be more aggressive about finding sections
    if (upperLine.includes('INGREDIENT') || upperLine === 'INGREDIENTS:' || upperLine === 'INGREDIENTS') {
      currentSection = 'ingredients';
      foundIngredientsSection = true;
      continue;
    }

    if (
      upperLine.includes('INSTRUCTION') ||
      upperLine.includes('DIRECTION') ||
      upperLine === 'INSTRUCTIONS:' ||
      upperLine === 'DIRECTIONS:' ||
      upperLine === 'INSTRUCTIONS' ||
      upperLine === 'DIRECTIONS'
    ) {
      currentSection = 'instructions';
      foundInstructionsSection = true;
      continue;
    }

    // Smart section detection: if we've processed header and see ingredient-like lines, switch to ingredients
    // Be more aggressive - if we see ingredient patterns, switch immediately
    if (currentSection === 'header' && headerLinesProcessed >= 1 && looksLikeIngredient(line)) {
      currentSection = 'ingredients';
      foundIngredientsSection = true;
      console.log('[parseRecipeFromOCRText] Switching to ingredients section based on line:', line);
    }

    // If we see numbered steps or instruction-like lines and have ingredients, switch to instructions
    // Be more aggressive: if we see numbered lines with action words, they're instructions
    if (foundIngredientsSection && !foundInstructionsSection) {
      // Check for numbered steps (e.g., "1 SET OUT", "5 MIX")
      // Remove leading number to check for action words
      const cleanedForCheck = line.replace(/^\d+[\s\.\-]+/, '').trim().toUpperCase();
      const hasActionAfterNumber = actionWords.some(word => 
        cleanedForCheck.startsWith(word) || cleanedForCheck.includes(' ' + word + ' ')
      );
      
      if (/^\d+[\s\.\-]+/.test(line) && (hasActionAfterNumber || looksLikeInstruction(line))) {
        currentSection = 'instructions';
        foundInstructionsSection = true;
        console.log('[parseRecipeFromOCRText] Switching to instructions based on numbered step:', line);
      } else if (looksLikeInstruction(line) && ingredients.length > 0) {
        // If we have ingredients and see instruction-like text, switch
        currentSection = 'instructions';
        foundInstructionsSection = true;
        console.log('[parseRecipeFromOCRText] Switching to instructions based on action word:', line);
      }
    }

    // Parse based on current section
    if (currentSection === 'ingredients') {
      // First check if this is actually an instruction (numbered step with action word)
      if (/^\d+[\s\.\-]+/.test(line) && looksLikeInstruction(line)) {
        // This is a numbered instruction, not an ingredient
        currentSection = 'instructions';
        foundInstructionsSection = true;
        console.log('[parseRecipeFromOCRText] Detected instruction in ingredients section:', line);
        i--; // Reprocess this line as instruction
        continue;
      }
      
      const ingredient = parseIngredientLine(line);
      if (ingredient) {
        ingredients.push(ingredient);
        console.log('[parseRecipeFromOCRText] Parsed ingredient:', ingredient);
      } else if ((line.match(/^\d+\./) || looksLikeInstruction(line)) && foundIngredientsSection && ingredients.length > 0) {
        // Looks like we've hit instructions (only switch if we've found some ingredients)
        currentSection = 'instructions';
        foundInstructionsSection = true;
        i--; // Reprocess this line
      } else if (ingredients.length === 0 && i > 5) {
        // If we're in ingredients section but haven't found any, try harder
        console.log('[parseRecipeFromOCRText] In ingredients section but no ingredient found for line:', line);
      }
    }
    
    // ALWAYS try to parse ingredients if line looks like one, regardless of section
    // BUT: Don't treat numbered instructions as ingredients
    // This is a fallback to catch ingredients that weren't detected by section switching
    if (looksLikeIngredient(line) && !foundInstructionsSection) {
      // Skip if this looks like a numbered instruction (e.g., "1 SET OUT", "5 MIX")
      if (/^\d+[\s\.\-]+/.test(line) && looksLikeInstruction(line)) {
        // This is an instruction, not an ingredient
        if (!foundInstructionsSection) {
          currentSection = 'instructions';
          foundInstructionsSection = true;
          console.log('[parseRecipeFromOCRText] Detected instruction (skipping ingredient parse):', line);
        }
      } else {
        const ingredient = parseIngredientLine(line);
        if (ingredient) {
          // Switch to ingredients section if not already there
          if (currentSection !== 'ingredients') {
            currentSection = 'ingredients';
            foundIngredientsSection = true;
            console.log('[parseRecipeFromOCRText] Switching to ingredients and parsing:', line);
          }
          // Only add if not already added (avoid duplicates)
          if (!ingredients.some(ing => ing.name === ingredient.name && ing.quantity === ingredient.quantity)) {
            ingredients.push(ingredient);
            console.log('[parseRecipeFromOCRText] Found ingredient:', ingredient);
          }
        } else {
          console.log('[parseRecipeFromOCRText] looksLikeIngredient=true but parseIngredientLine=null for:', line);
        }
      }
    }

    if (currentSection === 'instructions') {
      const instruction = parseInstructionLine(line, stepNumber);
      if (instruction) {
        instructions.push(instruction);
        stepNumber++;
        console.log('[parseRecipeFromOCRText] Parsed instruction:', instruction);
      } else {
        // If we're in instructions section but can't parse, check if it's continuation of previous instruction
        // (e.g., "INCORPORATED INCORPORATED" is continuation of "MIX... UNTIL FULLY INCORPORATED")
        if (instructions.length > 0 && line.length > 5 && !looksLikeIngredient(line)) {
          // Append to last instruction
          const lastInstruction = instructions[instructions.length - 1];
          lastInstruction.instruction += ' ' + line.trim();
          console.log('[parseRecipeFromOCRText] Appended to last instruction:', lastInstruction.instruction);
        }
      }
    }

    // Catch notes at the bottom
    if (
      i > lines.length - 5 &&
      !ingredients.some(ing => ing.name === line) &&
      !instructions.some(inst => inst.instruction === line)
    ) {
      if (line.length > 10 && !line.match(/^\d+/)) {
        notes.push(line);
      }
    }
  }

  return {
    name: recipeName || 'Untitled Recipe',
    yield: recipeYield || '1 serving',
    ingredients,
    instructions,
    prepTime,
    cookTime,
    notes: notes.length > 0 ? notes : undefined,
  };
}

/**
 * Parse an ingredient line into structured data
 * Handles various formats including OCR errors (missing spaces, etc.)
 */
function parseIngredientLine(line: string): ParsedRecipe['ingredients'][0] | null {
  // Skip empty lines and section headers
  if (!line || line.toUpperCase() === 'INGREDIENTS') return null;

  // Preprocess: Fix common OCR errors (missing spaces between numbers and words)
  // Example: "1POUNDBUTTER" -> "1 POUND BUTTER", "1Qtwater" -> "1 Qt water"
  // Also remove OCR artifacts like bullet points, special chars at start
  let processedLine = line
    // Remove leading OCR artifacts: "e ", "¢ ", "| ", "- ", "* ", "-- ", "_- ", etc.
    .replace(/^[^\w\d]*[\s-]*/, '') // Remove any non-alphanumeric chars and dashes/spaces at start
    // Add space between number and letter: "1POUND" -> "1 POUND", "1Qt" -> "1 Qt"
    .replace(/(\d+)([A-Z])/gi, '$1 $2')
    // Add space between letter and number: "POUND1" -> "POUND 1"
    .replace(/([A-Z])(\d+)/gi, '$1 $2')
    // Fix unit abbreviations: "1Qt" -> "1 Qt", "1Bag" -> "1 Bag"
    .replace(/(\d+)(Qt|Qts|Bag|Bags|Cup|Cups|Lb|Lbs|Oz|Tbsp|Tsp|Package|Packages)/gi, '$1 $2')
    // Fix fractions: "7/2" -> "7/2" (keep as is)
    .replace(/\s*\/\s*/g, '/')
    // Normalize multiple spaces
    .replace(/\s+/g, ' ')
    .trim();
  
  // Debug: log if we're trying to parse a line that looks ingredient-like
  if (processedLine.length > 0 && /^\d+|^(HALF|QUARTER|THIRD|WHOLE)/i.test(processedLine)) {
    console.log('[parseIngredientLine] Processing line:', { original: line, processed: processedLine });
  }

  // Try to extract quantity, unit, and name
  // Pattern: "NUMBER UNIT NAME" or "NUMBER NAME" or just "NAME"
  const patterns = [
    // "Half Package lemonade" or "Half CUP sugar"
    /^(HALF|QUARTER|THIRD|WHOLE)\s+(PACKAGE|CUP|CUPS|CAN|CANS|BAG|BAGS|POUND|POUNDS|LB|LBS|OZ|OUNCE|OUNCES)\s+(.+)$/i,
    // "2 CUPS FLOUR" or "2 CUP FLOUR"
    /^(\d+\.?\d*)\s+([A-Z]+[A-Z\s]*?)\s+(.+)$/i,
    // "2.5 POUNDS BUTTER"
    /^(\d+\.?\d*)\s+([A-Z]+)\s+(.+)$/i,
    // "1/2 CUP SUGAR" or "7/2 CUP GARLIC"
    /^(\d+\/\d+)\s+([A-Z]+)\s+(.+)$/i,
    // "1 Qt water" or "1 Bag Tea" (abbreviated units)
    /^(\d+)\s+(QT|QTS|BAG|BAGS|CUP|CUPS|LB|LBS|OZ|TABLESPOON|TEASPOON|TBSP|TSP|PACKAGE|PACKAGES)\s+(.+)$/i,
    // "2 EGGS" or "1 cup flavoring"
    /^(\d+\.?\d*)\s+(.+)$/i,
    // Handle cases like "1 POUND BUTTER" (with space)
    /^(\d+)\s+(POUND|POUNDS|LB|LBS|CUP|CUPS|OZ|OUNCE|OUNCES|GALLON|GALLONS|QUART|QUARTS|PINT|PINTS|TABLESPOON|TABLESPOONS|TBSP|TBS|TSP|TEASPOON|TEASPOONS|CAN|CANS|GRAM|GRAMS|KG)\s+(.+)$/i,
  ];

  for (const pattern of patterns) {
    const match = processedLine.match(pattern);
    if (match) {
      const [, quantityStr, ...rest] = match;
      
      // Determine if we have a unit or not
      let quantity: number;
      let unit: string | undefined;
      let name: string;

      // Handle text quantities like "Half", "Quarter"
      if (quantityStr.toUpperCase() === 'HALF') {
        quantity = 0.5;
      } else if (quantityStr.toUpperCase() === 'QUARTER') {
        quantity = 0.25;
      } else if (quantityStr.toUpperCase() === 'THIRD') {
        quantity = 1/3;
      } else if (quantityStr.toUpperCase() === 'WHOLE') {
        quantity = 1;
      } else if (quantityStr.includes('/')) {
        // Handle fractions
        const [num, denom] = quantityStr.split('/').map(Number);
        quantity = num / denom;
      } else {
        quantity = parseFloat(quantityStr);
      }

      if (rest.length === 2) {
        // We have quantity, unit, and name
        [unit, name] = rest;
        
        // Check if "unit" is actually part of the name (e.g., "2 WHOLE EGGS")
        const commonUnits = ['CUP', 'CUPS', 'POUND', 'POUNDS', 'LB', 'LBS', 'OZ', 'OUNCE', 
                            'OUNCES', 'GALLON', 'GALLONS', 'QUART', 'QUARTS', 'QT', 'QTS',
                            'PINT', 'PINTS', 'TABLESPOON', 'TABLESPOONS', 'TBSP', 'TBS', 'TSP', 
                            'TEASPOON', 'TEASPOONS', 'CAN', 'CANS', 'BAG', 'BAGS', 'PACKAGE', 'PACKAGES',
                            'EACH', 'GRAM', 'GRAMS', 'KG'];
        
        const unitBase = unit.toUpperCase().replace(/S$/, '');
        if (!commonUnits.includes(unitBase) && !commonUnits.includes(unit.toUpperCase())) {
          // This is not a real unit, combine it with the name
          name = `${unit} ${name}`;
          unit = 'each';
        }
      } else {
        // We only have quantity and name
        [name] = rest;
        unit = 'each';
      }

      return {
        name: name.trim(),
        quantity,
        unit: unit?.toLowerCase().trim(),
      };
    }
  }

  // If no quantity pattern matched, treat the whole line as an ingredient name
  if (processedLine.length > 2 && !processedLine.match(/^\d+\./)) {
    return {
      name: processedLine.trim(),
      quantity: undefined,
      unit: undefined,
    };
  }

  return null;
}

/**
 * Parse an instruction line
 */
function parseInstructionLine(
  line: string,
  currentStep: number
): ParsedRecipe['instructions'][0] | null {
  // Skip empty lines
  if (!line) return null;

  // Remove leading numbers, periods, dashes, and spaces (e.g., "1 SET OUT", "5 MIX", "1. SET OUT")
  const cleanedLine = line.replace(/^\d+[\s\.\-]*/, '').trim();

  // Skip if it's too short (but allow shorter lines if they have action words)
  if (cleanedLine.length < 5) return null;

  // Check if line is actually an instruction (contains action words)
  const actionWords = [
    'ADD', 'MIX', 'STIR', 'HEAT', 'COOK', 'BAKE', 'FRY', 'BOIL', 'SIMMER',
    'POUR', 'BLEND', 'WHISK', 'COMBINE', 'SEASON', 'BROWN', 'SAUTE', 'SWEAT',
    'REMOVE', 'PLACE', 'PREHEAT', 'CUT', 'SLICE', 'DICE', 'CHOP', 'MINCE',
    'PEEL', 'DRAIN', 'SERVE', 'GARNISH', 'CHILL', 'REFRIGERATE', 'FREEZE',
    'BRING', 'SUBMERGE', 'POUR', 'COMBINE', 'LET', 'ALLOW', 'SET', 'KEEP',
    'INCORPORATE', 'INCORPORATED',
  ];

  const upperLine = cleanedLine.toUpperCase();
  const hasActionWord = actionWords.some(word => 
    upperLine.startsWith(word) || upperLine.includes(' ' + word + ' ')
  );

  // Also check if it starts with a number (numbered step) or looks like an instruction
  const isNumberedStep = /^\d+[\s\.\-]+/.test(line);
  
  // Don't treat ingredient patterns as instructions
  // Ingredients typically have: number + unit + ingredient name (e.g., "1/2 GALLON HEAVY WHIP")
  // Instructions typically have: number + action verb (e.g., "1 SET OUT", "5 MIX")
  const isIngredientPattern = /^\d+[\s\.\-]*(\d+\/\d+[\s\.\-]*)?[A-Z]+\s+[A-Z]/.test(line) && 
    !hasActionWord; // But if it has action words, it's an instruction
  
  // Check if it's a fraction followed by a unit (definitely an ingredient)
  const isFractionWithUnit = /^\d+\/\d+\s+(GALLON|GALLONS|CUP|CUPS|POUND|POUNDS|LB|LBS|OZ|OUNCE|OUNCES|QUART|QUARTS|QT|QTS|PINT|PINTS|TABLESPOON|TEASPOON|TBSP|TSP)/i.test(line);
  
  const looksLikeInstruction = hasActionWord || (isNumberedStep && !isIngredientPattern && !isFractionWithUnit) || 
    (cleanedLine.length >= 10 && !isIngredientPattern && !isFractionWithUnit); // Not an ingredient pattern

  if (looksLikeInstruction) {
    console.log('[parseInstructionLine] Parsed instruction:', { original: line, cleaned: cleanedLine, step: currentStep });
    return {
      step_number: currentStep,
      instruction: cleanedLine,
    };
  }

  return null;
}

/**
 * Process an image file and extract recipe information using Docling
 */
export async function extractRecipeFromImage(file: File): Promise<ParsedRecipe> {
  console.log('Extracting text from recipe image using Docling...');
  
  try {
    // Use Supabase Edge Function to process with Docling (more accurate, avoids OOM)
      const { supabaseClient } = await import('@react-monorepo/supabase');
      const supabase = supabaseClient;
    
    const formData = new FormData();
    formData.append('file', file);

    const { data, error } = await supabase.functions.invoke('process-prep-document', {
      body: formData,
    });

    if (error) {
      throw new Error(error.message || 'Docling processing failed');
    }

    if (!data) {
      throw new Error('No data returned from Docling service');
    }

    // Handle different possible response formats from Docling service
    let markdown: string;
    if (typeof data === 'string') {
      markdown = data;
    } else if (data.markdown) {
      markdown = data.markdown;
    } else if (data.content) {
      markdown = data.content;
    } else if (data.text) {
      markdown = data.text;
    } else {
      // Try to extract markdown from any string field in the response
      const stringFields = Object.values(data).filter(v => typeof v === 'string') as string[];
      if (stringFields.length > 0) {
        markdown = stringFields[0];
      } else {
        throw new Error('No text content found in Docling response. Response structure: ' + JSON.stringify(data).substring(0, 200));
      }
    }

    console.log('Docling text extracted:', markdown.substring(0, 500) + '...');
    
    // Parse the extracted text into a structured recipe
    const recipe = parseRecipeFromOCRText(markdown);
    
    console.log('Parsed recipe:', {
      name: recipe.name,
      yield: recipe.yield,
      ingredientsCount: recipe.ingredients.length,
      instructionsCount: recipe.instructions.length,
      ingredients: recipe.ingredients.slice(0, 3).map(ing => `${ing.quantity || ''} ${ing.unit || ''} ${ing.name}`.trim()),
      instructions: recipe.instructions.slice(0, 3).map(inst => inst.instruction),
    });
    
    return recipe;
  } catch (error) {
    console.error('[extractRecipeFromImage] Docling processing failed, falling back to Tesseract:', error);
    
    // Fallback to Tesseract if Docling fails
    const ocrText = await extractTextFromImage(file);
    console.log('Tesseract OCR Text extracted:', ocrText.substring(0, 500) + '...');
    const recipe = parseRecipeFromOCRText(ocrText);
    console.log('Parsed recipe:', {
      name: recipe.name,
      yield: recipe.yield,
      ingredientsCount: recipe.ingredients.length,
      instructionsCount: recipe.instructions.length,
      ingredients: recipe.ingredients.slice(0, 3).map(ing => `${ing.quantity || ''} ${ing.unit || ''} ${ing.name}`.trim()),
      instructions: recipe.instructions.slice(0, 3).map(inst => inst.instruction),
    });
    return recipe;
  }
}

/**
 * Convert parsed recipe to database format
 */
export function convertToRecipeFormat(
  parsedRecipe: ParsedRecipe,
  companyId: string,
  userId?: string
): any {
  // Convert time strings to numbers (minutes)
  const parseTimeToMinutes = (timeStr?: string): number | undefined => {
    if (!timeStr) return undefined;
    // Try to extract number from strings like "30 min", "1 hour", "45 minutes"
    const match = timeStr.match(/(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      // If it says "hour", multiply by 60
      if (timeStr.toLowerCase().includes('hour')) {
        return num * 60;
      }
      return num;
    }
    return undefined;
  };

  // Convert ingredients array to string array format expected by database
  const ingredientsAsStrings = parsedRecipe.ingredients.map(ing => {
    const parts: string[] = [];
    if (ing.quantity) parts.push(ing.quantity.toString());
    if (ing.unit) parts.push(ing.unit);
    if (ing.name) parts.push(ing.name);
    return parts.join(' ');
  });

  // Convert instructions array to string format expected by database
  const instructionsAsString = parsedRecipe.instructions
    .map(inst => `${inst.step_number}. ${inst.instruction}`)
    .join('\n');

  // Extract servings from yield
  const servings = extractServingsFromYield(parsedRecipe.yield);

  return {
    id: generateId(),
    name: parsedRecipe.name,
    description: parsedRecipe.notes?.join(' ') || '',
    // Database expects ingredients as string array
    ingredients: ingredientsAsStrings,
    // Database expects special_instructions as string
    special_instructions: instructionsAsString,
    // Database expects prep_time and cook_time as numbers (minutes)
    prep_time: parseTimeToMinutes(parsedRecipe.prepTime),
    cook_time: parseTimeToMinutes(parsedRecipe.cookTime),
    // Database expects servings as number
    servings: servings || undefined,
    category: 'General',
    company_id: companyId,
    // Legacy fields for compatibility (if needed by UI)
    yield: parsedRecipe.yield,
    prepTime: parsedRecipe.prepTime,
    cookTime: parsedRecipe.cookTime,
    instructions: parsedRecipe.instructions,
    notes: parsedRecipe.notes?.join('\n'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Extract numeric servings from yield string
 */
function extractServingsFromYield(yieldStr: string): number {
  const match = yieldStr.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 1;
}

