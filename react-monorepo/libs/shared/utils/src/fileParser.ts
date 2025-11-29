import { PrepItem } from '@react-monorepo/shared/types';
import { parsePreppListLine } from './textParser';

export interface ParsedFileResult {
  items: PrepItem[];
  fileName: string;
  fileType: 'text' | 'csv' | 'excel';
  errors: string[];
}

export async function parseUploadedFile(file: File): Promise<ParsedFileResult> {
  const fileName = file.name.replace(/\.[^/.]+$/, '');
  const extension = file.name.split('.').pop()?.toLowerCase();
  const errors: string[] = [];

  try {
    if (extension === 'csv') {
      return await parseCSVFile(file, fileName);
    } else if (extension === 'xlsx' || extension === 'xls') {
      return await parseExcelFile(file, fileName);
    } else {
      return await parseTextFile(file, fileName);
    }
  } catch (error) {
    errors.push(
      `Failed to parse file: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
    return {
      items: [],
      fileName,
      fileType: 'text',
      errors,
    };
  }
}

async function parseTextFile(
  file: File,
  fileName: string
): Promise<ParsedFileResult> {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      const lines = content.split('\n');
      const items: PrepItem[] = [];
      const errors: string[] = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line.startsWith('#') || line.startsWith('//')) continue;

        try {
          const item = parsePreppListLine(line);
          if (item) {
            items.push(item);
          }
        } catch (error) {
          errors.push(
            `Line ${i + 1}: ${error instanceof Error ? error.message : 'Parse error'}`
          );
        }
      }

      resolve({
        items,
        fileName,
        fileType: 'text',
        errors,
      });
    };
    reader.readAsText(file);
  });
}

async function parseCSVFile(
  file: File,
  fileName: string
): Promise<ParsedFileResult> {
  // TODO: Migrate CSV parsing from @prep-chef/features-ocr
  // CSV parsing doesn't actually need OCR - using simple text parsing instead
  return new Promise(resolve => {
    // Simple CSV parsing without OCR dependency
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n').filter(line => line.trim());
      if (lines.length === 0) {
        resolve({ items: [], fileName, fileType: 'csv', errors: ['Empty CSV file'] });
        return;
      }
      
      const headers = lines[0].split(',').map(h => h.trim());
      const data = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim());
        const obj: any = {};
        headers.forEach((header, i) => {
          obj[header] = values[i] || '';
        });
        return obj;
      });
      
      // Process CSV data
      const items: PrepItem[] = [];
      const errors: string[] = [];

      data.forEach((row: any, index: number) => {
        try {
          const item = parseCSVRow(row, index);
          if (item) {
            items.push(item);
          }
        } catch (error) {
          errors.push(
            `Row ${index + 1}: ${error instanceof Error ? error.message : 'Parse error'}`
          );
        }
      });

      resolve({
        items,
        fileName,
        fileType: 'csv',
        errors,
      });
    };
    reader.onerror = () => {
      resolve({
        items: [],
        fileName,
        fileType: 'csv',
        errors: ['Failed to read CSV file'],
      });
    };
    reader.readAsText(file);
  });
}

async function parseExcelFile(
  file: File,
  fileName: string
): Promise<ParsedFileResult> {
  // TODO: Migrate Excel parsing from @prep-chef/features-ocr
  // Excel parsing needs xlsx library (e.g., npm install xlsx)
  return new Promise(resolve => {
    // Stub implementation - Excel parsing not yet migrated
    resolve({
      items: [],
      fileName,
      fileType: 'excel',
      errors: ['Excel parsing not yet migrated. Please use CSV format for now.'],
    });
  });
  
  // TODO: Future implementation using xlsx library:
  // const XLSX = await import('xlsx');
  // const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  // const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
  // Process jsonData...
}

function parseCSVRow(row: any, index: number): PrepItem | null {
  // Try to map common CSV column names to our fields
  const possibleNameFields = [
    'name',
    'item',
    'ingredient',
    'product',
    'description',
    'item_name',
  ];
  const possibleQuantityFields = ['quantity', 'amount', 'qty', 'count'];
  const possibleUnitFields = ['unit', 'units', 'measurement', 'measure'];
  const possibleNotesFields = ['notes', 'note', 'comments', 'instructions'];

  const name = findFieldValue(row, possibleNameFields);
  const quantityStr = findFieldValue(row, possibleQuantityFields);
  const unit = findFieldValue(row, possibleUnitFields);
  const notes = findFieldValue(row, possibleNotesFields);

  if (!name) {
    // Try to parse the first column as a full prep line
    const firstValue = Object.values(row)[0] as string;
    if (firstValue && typeof firstValue === 'string') {
      return parsePreppListLine(firstValue);
    }
    return null;
  }

  const quantity = quantityStr ? parseFloat(quantityStr) : 1;

  return {
    name: name.trim(),
    quantity: isNaN(quantity) ? 1 : quantity,
    unit: unit?.trim() || 'piece',
    notes: notes?.trim() || undefined,
  };
}

function parseCorporatePrepListRow(row: any): PrepItem | null {
  const listName = row.list_name?.toString().trim();
  const itemName = row.item_name?.toString().trim();
  const quantity = parseFloat(row.quantity?.toString() || '1');
  const unit = row.unit?.toString().trim() || 'piece';
  const notes = row.notes?.toString().trim();
  const recipeName = row.recipe_name?.toString().trim();
  const finishLocation = row.finish_location?.toString().trim();

  if (!itemName) return null;

  // Build comprehensive notes
  const notesParts = [
    notes ? notes : '',
    recipeName && recipeName !== itemName ? `Recipe: ${recipeName}` : '',
    finishLocation ? `Finish: ${finishLocation}` : '',
  ].filter(Boolean);

  return {
    name: itemName,
    quantity: isNaN(quantity) ? 1 : quantity,
    unit: unit,
    notes: notesParts.join(' | ') || undefined,
    sourceList: listName || undefined,
  };
}

function parseNewStructuredPrepSheetRow(row: any): PrepItem | null {
  const dishName = row['Dish Name']?.toString().trim();
  const finishedAt = row['Finished At']?.toString().trim();
  const servingsBatch = row['Servings/Batch']?.toString().trim();
  const quantityUnit = row['Quantity/Unit']?.toString().trim();
  const instructions = row['Special Instructions']?.toString().trim();
  const category = row['Source Category Label']?.toString().trim();

  if (!dishName || !quantityUnit || !instructions) return null;

  // Extract serving count from "P: 55 Serving" format
  const servingMatch = servingsBatch?.match(/P:\s*(\d+)\s*Serving/i);
  const servings = servingMatch ? parseInt(servingMatch[1]) : 1;

  // Parse the quantity and unit from "20.63 pounds" format
  const quantityMatch = quantityUnit.match(
    /(\d+\.?\d*)\s*(pounds?|gallon|each|quarts?|ounces?|gram|pint|batch|melon|cups?|oz|serving)/i
  );
  let quantity = 1;
  let unit = 'batch';

  if (quantityMatch) {
    quantity = parseFloat(quantityMatch[1]);
    unit = quantityMatch[2].toLowerCase().replace(/s$/, ''); // Remove plural 's'
  }

  // Determine finish location
  const finishLocation = finishedAt?.toLowerCase().includes('event')
    ? 'event'
    : finishedAt?.toLowerCase().includes('drop')
      ? 'drop-off'
      : 'kitchen';

  // Check if this is a beverage
  const isBeverage =
    finishedAt?.toLowerCase().includes('bev') ||
    category?.toLowerCase().includes('bev');

  // Create comprehensive notes
  const notesParts = [
    `Servings: ${servings}`,
    `Finish at ${finishLocation === 'event' ? 'Event' : 'Kitchen'}`,
    isBeverage ? 'Beverage' : '',
    category && category !== finishedAt ? `Category: ${category}` : '',
  ].filter(Boolean);

  return {
    name: `${dishName} - ${instructions}`,
    quantity,
    unit,
    notes: notesParts.join(' | '),
    sourceList: `${dishName} (${servings} servings)`,
  };
}

function parseStructuredPrepSheetRow(row: any): PrepItem | null {
  const location = row.Location?.toString().trim();
  const portion = row.Portion?.toString().trim();
  const item = row.Item?.toString().trim();
  const quantity = row.Quantity?.toString().trim();
  const instructions = row.Instructions?.toString().trim();

  if (!item) return null;

  // Extract serving count from portion (e.g., "P: 55 Serving" -> 55)
  const servingMatch = portion?.match(/P:\s*(\d+)\s*Serving/i);
  const servings = servingMatch ? parseInt(servingMatch[1]) : 1;

  // Parse the primary quantity from the Quantity column
  const primaryQuantity = parsePrimaryQuantity(quantity || '');

  // Determine finish location
  const finishLocation = location?.toLowerCase().includes('event')
    ? 'event'
    : 'kitchen';
  const isBeverage = location?.toLowerCase().includes('bev');

  // Clean item name
  let fullName = item;
  if (isBeverage) {
    fullName = `${item} (Beverage)`;
  }

  // Create notes with serving info and instructions
  const notes = [
    `Servings: ${servings}`,
    `Finish at: ${finishLocation}`,
    instructions ? `Instructions: ${instructions}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  return {
    name: fullName,
    quantity: primaryQuantity.quantity,
    unit: primaryQuantity.unit,
    notes,
    sourceList: `${location} - ${portion}`,
  };
}

function parsePrimaryQuantity(quantityText: string): {
  quantity: number;
  unit: string;
} {
  if (!quantityText) return { quantity: 1, unit: 'batch' };

  // Take the first quantity from the string (before any "/")
  const firstPart = quantityText.split('/')[0].trim();

  const match = firstPart.match(
    /(\d+\.?\d*)\s*(pounds?|gallon|each|quarts?|ounces?|gram|pint|batch|melon)/i
  );
  if (match) {
    return {
      quantity: parseFloat(match[1]),
      unit: match[2].toLowerCase().replace(/s$/, ''), // Remove plural 's'
    };
  }

  return { quantity: 1, unit: 'batch' };
}

/**
 * Detects if the Excel file is a production worksheet format
 * Production worksheets have:
 * - Header rows with "Site:", "Client:", "Invoice #:"
 * - A "Category" header row
 * - Structured prep list data
 */
function detectProductionWorksheetFormat(jsonData: any[][]): boolean {
  if (!jsonData || jsonData.length < 5) return false;

  // Check for production worksheet header indicators
  let hasSite = false;
  let hasClient = false;
  let hasCategoryHeader = false;

  for (let i = 0; i < Math.min(20, jsonData.length); i++) {
    const row = jsonData[i];
    if (!row) continue;

    const rowText = row.join(' ').toLowerCase();
    
    if (rowText.includes('site:') && rowText.includes('client:')) {
      hasSite = true;
      hasClient = true;
    }
    
    if (rowText.includes('category') && 
        (rowText.includes('quantity/unit') || rowText.includes('quantity'))) {
      hasCategoryHeader = true;
    }
  }

  return hasSite && hasClient && hasCategoryHeader;
}

/**
 * Parses a production worksheet XLSX file
 * Handles both standard prep list format and event review format
 * 
 * Structure:
 * - Header rows: Site, Client, Date, Invoice #
 * - Notes section
 * - Column header: Category | Quantity/Unit | Item | Special, Production Notes, Container
 * - Data rows:
 *   - Category row: Category text | "P: X Serving" | Dish Name | Notes
 *   - Ingredient rows: (empty) | (empty) | Quantity | (empty) | Unit | (empty) | Item Name
 */
function parseProductionWorksheet(
  jsonData: any[][],
  fileName: string
): ParsedFileResult {
  const items: PrepItem[] = [];
  const errors: string[] = [];

  // Find the "Category" header row
  let headerRowIndex = -1;
  for (let i = 0; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row) continue;
    
    // Handle both array and object row formats
    const rowText = Array.isArray(row) 
      ? row.join(' ').toLowerCase()
      : Object.values(row).join(' ').toLowerCase();
      
    if (rowText.includes('category') && 
        (rowText.includes('quantity/unit') || rowText.includes('quantity'))) {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) {
    errors.push('Could not find Category header row in production worksheet');
    return { items, fileName, fileType: 'excel', errors };
  }

  // Helper function to get value from row (handles both array and object formats)
  const getRowValue = (row: any, index: number | string): string => {
    if (Array.isArray(row)) {
      return (row[index as number] || '').toString().trim();
    } else {
      // Object format with __EMPTY keys
      if (typeof index === 'number') {
        const keys = Object.keys(row);
        if (index < keys.length) {
          return (row[keys[index]] || '').toString().trim();
        }
      } else {
        return (row[index] || '').toString().trim();
      }
    }
    return '';
  };

  // Parse prep list items starting after the header row
  let currentCategory = '';
  let currentDishName = '';
  let currentQuantity = '';
  let currentNotes = '';

  for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row) continue;

    // Get values from row (handles both array and object formats)
    const category = getRowValue(row, 0); // __EMPTY or row[0]
    const quantityUnit = getRowValue(row, 3); // __EMPTY_3 or row[3]
    const item = getRowValue(row, 5) || getRowValue(row, 7); // __EMPTY_5/7 or row[5/7]
    // FIXED: Extract "Special, Production Notes, Container" from column index 8 (not 'On:' column)
    const specialInstructions = getRowValue(row, 8); // Column index 8: "Special, Production Notes, Container"

    // Check if this is a category/dish header row
    // Category rows have text in first column and "P: X Serving" in quantity column
    if (category && quantityUnit.match(/P:\s*\d+\s*Serving/i)) {
      currentCategory = category;
      currentDishName = item;
      currentQuantity = quantityUnit;
      // FIXED: Store special instructions from column index 8
      currentNotes = specialInstructions;
      continue;
    }

    // Check if this is an ingredient breakdown row
    // Ingredient rows have empty category, numeric quantity, unit, and item name
    const quantityValue = getRowValue(row, 2); // __EMPTY_2 or row[2]
    const unitValue = getRowValue(row, 4); // __EMPTY_4 or row[4]
    const ingredientName = getRowValue(row, 7) || getRowValue(row, 5); // __EMPTY_7/5 or row[7/5]

    if (!category && quantityValue && unitValue && ingredientName) {
      // This is an ingredient row
      const quantity = parseFloat(quantityValue);
      if (isNaN(quantity)) continue;

      // Clean ingredient name (remove "PORTION", "MAKE", etc.)
      const cleanName = ingredientName
        .replace(/^(PORTION|MAKE|ROLL|LINE|BAKE|GRILL)\s+/i, '')
        .trim();

      // Build notes from dish context if available
      const notesParts: string[] = [];
      if (currentDishName) {
        notesParts.push(`Dish: ${currentDishName}`);
      }
      if (currentQuantity) {
        const servingMatch = currentQuantity.match(/P:\s*(\d+)\s*Serving/i);
        if (servingMatch) {
          notesParts.push(`Servings: ${servingMatch[1]}`);
        }
      }
      if (currentCategory) {
        const finishLocation = currentCategory.toLowerCase().includes('event')
          ? 'Event'
          : currentCategory.toLowerCase().includes('kitchen')
            ? 'Kitchen'
            : '';
        if (finishLocation) {
          notesParts.push(`Finish at: ${finishLocation}`);
        }
      }
      if (currentNotes) {
        notesParts.push(currentNotes);
      }

      items.push({
        name: cleanName,
        quantity,
        unit: unitValue.toLowerCase().replace(/s$/, ''), // Remove plural 's'
        notes: notesParts.length > 0 ? notesParts.join(' | ') : undefined,
        sourceList: currentDishName || fileName,
      });
    }
  }

  return { items, fileName, fileType: 'excel', errors };
}

function parseExcelRow(row: any[], index: number): PrepItem | null {
  if (row.length === 0) return null;

  // If only one column, treat as prep list line
  if (row.length === 1) {
    const line = row[0]?.toString().trim();
    return line ? parsePreppListLine(line) : null;
  }

  // Multiple columns - try to map them
  const [nameCol, quantityCol, unitCol, notesCol] = row;

  const name = nameCol?.toString().trim();
  if (!name) return null;

  const quantity = quantityCol ? parseFloat(quantityCol.toString()) : 1;
  const unit = unitCol?.toString().trim() || 'piece';
  const notes = notesCol?.toString().trim() || undefined;

  return {
    name,
    quantity: isNaN(quantity) ? 1 : quantity,
    unit,
    notes,
  };
}

function findFieldValue(row: any, possibleFields: string[]): string | null {
  for (const field of possibleFields) {
    // Try exact match first
    if (row[field]) {
      return row[field].toString();
    }

    // Try case-insensitive match
    const keys = Object.keys(row);
    const matchingKey = keys.find(
      key => key.toLowerCase() === field.toLowerCase()
    );

    if (matchingKey && row[matchingKey]) {
      return row[matchingKey].toString();
    }
  }

  return null;
}

// Export sample data for testing
export const sampleCSVContent = `name,quantity,unit,notes
Carrots,2,lbs,diced
Onions,3,cups,chopped
Garlic,4,cloves,minced
Tomatoes,2,cans,14 oz each
Chicken Stock,8,cups,
Ground Beef,1,lb,
Olive Oil,2,tbsp,
Salt,1,tsp,to taste
Black Pepper,1,tsp,to taste`;

export const sampleExcelData = [
  ['Item', 'Quantity', 'Unit', 'Notes'],
  ['Romaine Lettuce', 3, 'heads', ''],
  ['Cherry Tomatoes', 2, 'cups', ''],
  ['Red Onion', 1, 'piece', 'thinly sliced'],
  ['Carrots', 1, 'lb', 'julienned'],
  ['Cucumbers', 2, 'pieces', 'sliced'],
  ['Ranch Dressing', 1, 'bottle', '16 oz'],
  ['Croutons', 0.5, 'cup', ''],
  ['Mixed Greens', 1, 'bag', '5 oz'],
];
