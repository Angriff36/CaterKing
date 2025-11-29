import { PrepItem, ParsedLine } from '@react-monorepo/shared/types';

// Common patterns for parsing prep list lines
const patterns = [
  // "2 cups diced tomatoes"
  /^(\d+(?:\.\d+)?)\s+(\w+)\s+(.+)$/,
  // "1/2 lb ground beef"
  /^(\d+\/\d+)\s+(\w+)\s+(.+)$/,
  // "3.5 lbs chicken breast"
  /^(\d+\.\d+)\s+(\w+)\s+(.+)$/,
  // "2 large onions, diced"
  /^(\d+(?:\.\d+)?)\s+(\w+)\s+([^,]+)(?:,\s*(.+))?$/,
  // "1 can (14 oz) tomatoes"
  /^(\d+(?:\.\d+)?)\s+(\w+)\s*\([^)]+\)\s*(.+)$/,
  // "Tomatoes - 2 lbs"
  /^(.+?)\s*-\s*(\d+(?:\.\d+)?)\s+(\w+)$/,
  // Just item name (assumes 1 piece)
  /^([a-zA-Z].+)$/,
];

function parseFraction(fraction: string): number {
  if (fraction.includes('/')) {
    const [numerator, denominator] = fraction.split('/').map(Number);
    return numerator / denominator;
  }
  return parseFloat(fraction);
}

function extractQuantityAndUnit(text: string): {
  quantity: number;
  unit: string;
  remaining: string;
} {
  // Look for quantity patterns at the beginning
  const quantityPatterns = [
    /^(\d+(?:\.\d+)?)\s+(\w+)\s+(.+)$/,
    /^(\d+\/\d+)\s+(\w+)\s+(.+)$/,
  ];

  for (const pattern of quantityPatterns) {
    const match = text.match(pattern);
    if (match) {
      const quantity = parseFraction(match[1]);
      const unit = match[2];
      const remaining = match[3];
      return { quantity, unit, remaining };
    }
  }

  // Look for quantity at the end
  const endPattern = /^(.+?)\s*-\s*(\d+(?:\.\d+)?)\s+(\w+)$/;
  const endMatch = text.match(endPattern);
  if (endMatch) {
    return {
      quantity: parseFloat(endMatch[2]),
      unit: endMatch[3],
      remaining: endMatch[1],
    };
  }

  // Default to 1 piece if no quantity found
  return { quantity: 1, unit: 'piece', remaining: text };
}

export function parsePreppListLine(line: string): PrepItem | null {
  const trimmed = line.trim();

  // Skip empty lines and comments
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) {
    return null;
  }

  const { quantity, unit, remaining } = extractQuantityAndUnit(trimmed);

  // Split remaining into item name and notes
  let itemName = remaining;
  let notes = '';

  // Check for notes in parentheses, after comma, or after dash
  const notesPatterns = [
    /^([^(]+)\s*\(([^)]+)\).*$/,
    /^([^,]+),\s*(.+)$/,
    /^([^-]+)\s*-\s*(.+)$/,
  ];

  for (const pattern of notesPatterns) {
    const match = remaining.match(pattern);
    if (match) {
      itemName = match[1].trim();
      notes = match[2].trim();
      break;
    }
  }

  // Clean up common instruction words from item names
  itemName = itemName.replace(/^(make|portion)\s+/i, '');
  itemName = itemName.replace(/\s+(concentrate|kit)$/i, '');

  return {
    name: itemName.trim(),
    quantity,
    unit: unit.toLowerCase(),
    notes: notes || undefined,
  };
}

export function parsePrepList(text: string): PrepItem[] {
  const lines = text.split('\n');
  const items: PrepItem[] = [];

  for (const line of lines) {
    const item = parsePreppListLine(line);
    if (item) {
      items.push(item);
    }
  }

  return items;
}

// Sample prep list for testing
export const samplePrepLists = {
  'Soup Prep': `2 lbs carrots, diced
3 cups celery, chopped
1 large onion, diced
4 cloves garlic, minced
2 cans (14 oz) diced tomatoes
8 cups chicken stock
1 lb ground beef
2 tbsp olive oil
Salt and pepper to taste`,

  'Salad Station': `3 heads romaine lettuce
2 cups cherry tomatoes
1 red onion, thinly sliced
1 lb carrots, julienned
2 cucumbers, sliced
1 bottle (16 oz) ranch dressing
1/2 cup croutons
1 bag (5 oz) mixed greens`,

  'Protein Prep': `5 lbs chicken breast
2 lbs ground beef
1 lb salmon fillets
3 dozen eggs
2 lbs bacon
1 lb ground turkey
Salt and pepper
2 tbsp olive oil`,
};
