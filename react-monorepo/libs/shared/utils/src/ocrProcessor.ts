export interface OCRMenuItem {
  name: string;
  ingredients: string[];
  startLine: number;
  endLine: number;
}

export interface OCRResult {
  rawText: string;
  lines: string[];
  potentialMenuItems: string[];
  structuredItems: OCRMenuItem[];
}

export async function extractTextFromImage(file: File): Promise<string> {
  // TODO: Migrate OCR functionality from @prep-chef/features-ocr
  // For now, return empty string to prevent build errors
  // OCR functionality should be implemented using a browser OCR library (e.g., Tesseract.js)
  // or a Supabase Edge Function for server-side processing
  console.warn('OCR functionality not yet migrated. Returning empty string.');
  return '';
  
  // Future implementation:
  // const { createWorker } = await import('tesseract.js');
  // const worker = await createWorker();
  // const { data: { text } } = await worker.recognize(file);
  // await worker.terminate();
  // return text;
}

export async function processOCRForMenuSelection(
  ocrText: string
): Promise<OCRResult> {
  const lines = ocrText
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);

  const potentialMenuItems = identifyPotentialMenuItems(lines);
  const structuredItems = groupIngredientsUnderMenuItems(
    lines,
    potentialMenuItems
  );

  return {
    rawText: ocrText,
    lines,
    potentialMenuItems,
    structuredItems,
  };
}

function identifyPotentialMenuItems(lines: string[]): string[] {
  const menuItems: string[] = [];

  for (const line of lines) {
    const cleanLine = line.trim();

    // Look for lines that are likely menu items
    if (isLikelyMenuItem(cleanLine)) {
      const cleaned = cleanMenuItemName(cleanLine);
      if (cleaned && cleaned.length > 2) {
        menuItems.push(cleaned);
      }
    }
  }

  return menuItems;
}

function isLikelyMenuItem(line: string): boolean {
  // All caps food items
  if (/^[A-Z\s]{3,}$/.test(line) && containsFoodKeywords(line)) {
    return true;
  }

  // Lines that are clearly food products
  const foodKeywords = [
    'PICKLED',
    'PICKLES',
    'TEA',
    'LEMONADE',
    'WATER',
    'COBBLER',
    'STEAK',
    'CHICKEN',
    'SALAD',
    'CORN',
    'ROLLS',
    'BUTTER',
    'SAUCE',
    'DRESSING',
    'FRUIT',
    'PLACE SETTING',
  ];

  return foodKeywords.some(keyword => line.toUpperCase().includes(keyword));
}

function containsFoodKeywords(line: string): boolean {
  const foodWords = [
    'ONIONS',
    'PICKLES',
    'TEA',
    'LEMONADE',
    'WATER',
    'COBBLER',
    'STEAK',
    'CHICKEN',
    'SALAD',
    'CORN',
    'ROLLS',
    'BUTTER',
    'SAUCE',
    'DRESSING',
    'FRUIT',
    'BAMBOO',
    'PLACE',
  ];

  return foodWords.some(word => line.includes(word));
}

function cleanMenuItemName(line: string): string {
  return line
    .replace(/^[^A-Z]*/, '') // Remove leading non-caps
    .replace(/[^A-Z\s]/g, ' ') // Keep only caps and spaces
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, l => l.toUpperCase()); // Title case
}

function groupIngredientsUnderMenuItems(
  lines: string[],
  menuItems: string[]
): OCRMenuItem[] {
  const structured: OCRMenuItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const cleanedLine = cleanMenuItemName(line);

    // Check if this line matches any of our menu items
    const matchedMenuItem = menuItems.find(
      item =>
        item.toLowerCase() === cleanedLine.toLowerCase() ||
        cleanedLine.toLowerCase().includes(item.toLowerCase()) ||
        item.toLowerCase().includes(cleanedLine.toLowerCase())
    );

    if (matchedMenuItem) {
      // Find ingredients until next menu item
      const ingredients: string[] = [];
      let j = i + 1;

      while (j < lines.length) {
        const nextLine = lines[j];
        const nextCleaned = cleanMenuItemName(nextLine);

        // Stop if we hit another menu item
        if (
          menuItems.some(
            item =>
              item.toLowerCase() === nextCleaned.toLowerCase() ||
              nextCleaned.toLowerCase().includes(item.toLowerCase())
          )
        ) {
          break;
        }

        // Add as ingredient if it looks like one
        if (isLikelyIngredient(nextLine)) {
          ingredients.push(cleanIngredientLine(nextLine));
        }

        j++;
      }

      structured.push({
        name: matchedMenuItem,
        ingredients,
        startLine: i,
        endLine: j - 1,
      });
    }
  }

  return structured;
}

function isLikelyIngredient(line: string): boolean {
  // Skip empty lines and category headers
  if (!line.trim() || line.includes('Category') || line.includes('Finish at')) {
    return false;
  }

  // Lines with measurements or instructions
  if (
    /\d+/.test(line) ||
    line.toUpperCase().includes('MAKE') ||
    line.toUpperCase().includes('PORTION') ||
    line.toUpperCase().includes('SLICE') ||
    line.toUpperCase().includes('RECIPE')
  ) {
    return true;
  }

  return false;
}

function cleanIngredientLine(line: string): string {
  return line
    .replace(/^\s*[^\w]*/, '') // Remove leading non-word chars
    .replace(/\s+/g, ' ')
    .trim();
}
