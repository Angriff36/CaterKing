import { PrepItem, EventPrepItem, EventIngredient } from '@react-monorepo/shared/types';

export interface PrepSheetItem {
  finishLocation: 'kitchen' | 'event';
  servings: number;
  menuItem: string;
  quantities: string[];
  instructions: string[];
}

export function parsePrepSheetText(text: string): EventPrepItem[] {
  const lines = text
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);
  const items: EventPrepItem[] = [];

  let currentItem: Partial<PrepSheetItem> | null = null;
  const currentSection = '';

  for (const line of lines) {
    // Skip header lines
    if (
      line.includes('Location') ||
      line.includes('Portion,Item,Quantity,Instructions')
    ) {
      continue;
    }

    // Check for finish location
    if (line.startsWith('Finish at')) {
      if (currentItem) {
        // Process the previous item
        const processedItem = processCurrentItem(currentItem);
        if (processedItem) items.push(processedItem);
      }

      currentItem = {
        finishLocation: line.includes('Event') ? 'event' : 'kitchen',
        quantities: [],
        instructions: [],
      };
      continue;
    }

    // Check for serving count
    if (line.startsWith('P:') && line.includes('Serving')) {
      const servingMatch = line.match(/P:\s*(\d+)\s*Serving/);
      if (currentItem && servingMatch) {
        currentItem.servings = parseInt(servingMatch[1]);
      }
      continue;
    }

    // Check for menu item name (usually all caps or title case food items)
    if (isMenuItemLine(line) && currentItem && !currentItem.menuItem) {
      currentItem.menuItem = cleanMenuItemName(line);
      continue;
    }

    // Check for quantities (numbers with units)
    if (isQuantityLine(line) && currentItem) {
      currentItem.quantities = currentItem.quantities || [];
      currentItem.quantities.push(line);
      continue;
    }

    // Check for instructions (usually all caps instructions)
    if (isInstructionLine(line) && currentItem) {
      currentItem.instructions = currentItem.instructions || [];
      currentItem.instructions.push(line);
      continue;
    }
  }

  // Process the last item
  if (currentItem) {
    const processedItem = processCurrentItem(currentItem);
    if (processedItem) items.push(processedItem);
  }

  return items;
}

function isMenuItemLine(line: string): boolean {
  // Look for food item names - usually title case or all caps
  const foodKeywords = [
    'STEAK',
    'CHICKEN',
    'SALAD',
    'CORN',
    'ROLLS',
    'BUTTER',
    'LEMONADE',
    'WATER',
    'FRUIT',
    'POTATO',
    'STRAWBERRY',
    'SPINACH',
    'DINNER',
    'TRI TIP',
    'HUCKLEBERRY',
    'BBQ',
    'AIRLINE',
    'BREAST',
    'GRILLED',
    'FRESH',
    'BAKED',
    'GRAND MARNIER',
    'INFUSED',
  ];

  const upperLine = line.toUpperCase();
  return (
    foodKeywords.some(keyword => upperLine.includes(keyword)) &&
    !line.includes('pounds') &&
    !line.includes('gallon') &&
    !line.includes('each') &&
    !line.includes('MAKE') &&
    !line.includes('PORTION')
  );
}

function isQuantityLine(line: string): boolean {
  // Lines with numbers and units
  return (
    /\d+\.?\d*\s*(pounds?|gallon|each|quarts?|ounces?|gram|pint|batch|melon)/i.test(
      line
    ) &&
    !line.includes('P:') &&
    !line.includes('Serving')
  );
}

function isInstructionLine(line: string): boolean {
  // Lines with cooking instructions - usually start with action words
  const instructionWords = [
    'MAKE',
    'PORTION',
    'RUB',
    'BRINE',
    'REMOVE',
    'PAN',
    'CUT',
    'SLICE',
    'CLEAN',
    'CHUNK',
    'CHIFFONADE',
    'RINSE',
    'SNIP',
    'BALL',
    'CANDY',
    'PROOF',
    'BAKE',
    'DRIVE',
    'ASK',
    'MINIMUM',
  ];

  const upperLine = line.toUpperCase();
  return (
    instructionWords.some(word => upperLine.includes(word)) ||
    upperLine.includes('RECIPE') ||
    upperLine.includes('WEIGHT AFTER')
  );
}

function cleanMenuItemName(line: string): string {
  return line
    .replace(/[^\w\s&-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, l => l.toUpperCase());
}

function processCurrentItem(
  item: Partial<PrepSheetItem>
): EventPrepItem | null {
  if (!item.menuItem || !item.servings) return null;

  const ingredients: EventIngredient[] = [];

  // Process quantities and instructions together
  const quantities = item.quantities || [];
  const instructions = item.instructions || [];

  // Try to pair quantities with instructions
  let quantityIndex = 0;

  for (const instruction of instructions) {
    // Parse instruction for embedded quantities
    const embeddedQuantities = extractQuantitiesFromInstruction(instruction);

    if (embeddedQuantities.length > 0) {
      // Use embedded quantities
      embeddedQuantities.forEach(qty => {
        ingredients.push({
          name: instruction,
          quantity: qty.quantity,
          unit: qty.unit,
          instructions: instruction,
          recipeId: instruction.toUpperCase().includes('MAKE')
            ? generateRecipeId(instruction)
            : undefined,
        });
      });
    } else if (quantityIndex < quantities.length) {
      // Use next available quantity
      const qty = parseQuantityLine(quantities[quantityIndex]);
      if (qty) {
        ingredients.push({
          name: instruction,
          quantity: qty.quantity,
          unit: qty.unit,
          instructions: instruction,
          recipeId: instruction.toUpperCase().includes('MAKE')
            ? generateRecipeId(instruction)
            : undefined,
        });
        quantityIndex++;
      }
    } else {
      // No quantity available, default to 1 batch
      ingredients.push({
        name: instruction,
        quantity: 1,
        unit: 'batch',
        instructions: instruction,
        recipeId: instruction.toUpperCase().includes('MAKE')
          ? generateRecipeId(instruction)
          : undefined,
      });
    }
  }

  // Add any remaining quantities as generic ingredients
  for (let i = quantityIndex; i < quantities.length; i++) {
    const qty = parseQuantityLine(quantities[i]);
    if (qty) {
      ingredients.push({
        name: `${qty.quantity} ${qty.unit} ingredient`,
        quantity: qty.quantity,
        unit: qty.unit,
        instructions: `Prepare ${qty.quantity} ${qty.unit}`,
      });
    }
  }

  return {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    name: item.menuItem,
    servings: item.servings,
    finishLocation: item.finishLocation || 'kitchen',
    ingredients,
    specialInstructions: '',
    priority: 'medium',
  };
}

function extractQuantitiesFromInstruction(
  instruction: string
): { quantity: number; unit: string }[] {
  const quantities: { quantity: number; unit: string }[] = [];

  // Look for patterns like "20.63 pounds", "55.00 each", etc.
  const quantityRegex =
    /(\d+\.?\d*)\s*(pounds?|gallon|each|quarts?|ounces?|gram|pint|batch|melon)/gi;
  let match;

  while ((match = quantityRegex.exec(instruction)) !== null) {
    quantities.push({
      quantity: parseFloat(match[1]),
      unit: match[2].toLowerCase(),
    });
  }

  return quantities;
}

function parseQuantityLine(
  line: string
): { quantity: number; unit: string } | null {
  const match = line.match(
    /(\d+\.?\d*)\s*(pounds?|gallon|each|quarts?|ounces?|gram|pint|batch|melon)/i
  );
  if (match) {
    return {
      quantity: parseFloat(match[1]),
      unit: match[2].toLowerCase(),
    };
  }
  return null;
}

function generateRecipeId(instruction: string | null | undefined): string {
  if (!instruction || typeof instruction !== 'string') {
    return 'unknown-recipe';
  }

  return instruction
    .toLowerCase()
    .replace(/make\s+/i, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 30);
}

// Sample prep sheet text for testing
export const samplePrepSheetText = `Finish at Event
P: 55 Serving
TRI TIP STEAK
20.63 pounds
RUB TRI TIP
WEIGHT AFTER COOKED

Finish at Event
P: 55 Serving
GRILLED HUCKLEBERRY BBQ AIRLINE CHICKEN BREAST
55.00 each
3.44 quarts
BRINE AIRLINE CHICKEN
MAKE HUCKLEBERRY BBQ SAUCE

Finish at Kitchen
P: 100 Serving
BABY RED POTATO SALAD
25.00 pounds
MAKE BABY RED POTATO SALAD`;
