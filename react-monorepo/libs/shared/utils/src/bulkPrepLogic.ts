// Bulk Prep Optimization Logic
// Extracted from test-comprehensive-bulk-prep.js for use in React components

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

// Helper function to parse CSV files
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

// Function to extract prep tasks with detailed analysis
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

// Function to find ingredient-based bulk opportunities
export function findIngredientBulkOpportunities(
  tasks: PrepTask[]
): BulkOpportunity[] {
  const opportunities: { [key: string]: BulkOpportunity } = {};

  // Look for specific patterns that can be combined
  const patterns = [
    // Dicing/chopping same ingredients
    { pattern: /dice\s+([a-zA-Z\s]+)/gi, type: 'dice', description: 'Diced' },
    { pattern: /chop\s+([a-zA-Z\s]+)/gi, type: 'chop', description: 'Chopped' },
    {
      pattern: /slice\s+([a-zA-Z\s]+)/gi,
      type: 'slice',
      description: 'Sliced',
    },
    {
      pattern: /julienne\s+([a-zA-Z\s]+)/gi,
      type: 'julienne',
      description: 'Julienned',
    },
    {
      pattern: /mince\s+([a-zA-Z\s]+)/gi,
      type: 'mince',
      description: 'Minced',
    },
    {
      pattern: /grate\s+([a-zA-Z\s]+)/gi,
      type: 'grate',
      description: 'Grated',
    },
    {
      pattern: /shred\s+([a-zA-Z\s]+)/gi,
      type: 'shred',
      description: 'Shredded',
    },
    { pattern: /ball\s+([a-zA-Z\s]+)/gi, type: 'ball', description: 'Balled' },
    {
      pattern: /clean\s+([a-zA-Z\s]+)/gi,
      type: 'clean',
      description: 'Cleaned',
    },
    { pattern: /wash\s+([a-zA-Z\s]+)/gi, type: 'wash', description: 'Washed' },
    // Portioning same ingredients
    {
      pattern: /portion\s+([a-zA-Z\s]+)/gi,
      type: 'portion',
      description: 'Portioned',
    },
    // Making same recipes
    {
      pattern: /make\s+([a-zA-Z\s]+dressing)/gi,
      type: 'recipe',
      description: 'Make',
    },
    {
      pattern: /make\s+([a-zA-Z\s]+sauce)/gi,
      type: 'recipe',
      description: 'Make',
    },
    {
      pattern: /make\s+([a-zA-Z\s]+marinade)/gi,
      type: 'recipe',
      description: 'Make',
    },
    {
      pattern: /make\s+([a-zA-Z\s]+brine)/gi,
      type: 'recipe',
      description: 'Make',
    },
    {
      pattern: /make\s+([a-zA-Z\s]+butter)/gi,
      type: 'recipe',
      description: 'Make',
    },
    {
      pattern: /make\s+([a-zA-Z\s]+concentrate)/gi,
      type: 'recipe',
      description: 'Make',
    },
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

// Function to create example scenarios for demonstration
export function createExampleScenarios() {
  return [
    {
      scenario: 'Caesar Dressing Example',
      description:
        'Two events both need Caesar dressing - combine into one large batch',
      tasks: [
        {
          dish: 'Caesar Salad - Event 1',
          instruction: 'MAKE CAESAR DRESSING',
          quantity: 2,
          unit: 'quarts',
          event: 'Wedding',
        },
        {
          dish: 'Caesar Salad - Event 2',
          instruction: 'MAKE CAESAR DRESSING',
          quantity: 1.5,
          unit: 'quarts',
          event: 'Corporate',
        },
      ],
      optimization: {
        combined: 'MAKE CAESAR DRESSING - 3.5 quarts total',
        efficiency: '2 tasks → 1 task (50% reduction)',
        timeSaved: 'Set up once, make one large batch',
      },
    },
    {
      scenario: 'Diced Onions Example',
      description: 'Multiple dishes need diced onions - dice all at once',
      tasks: [
        {
          dish: 'Taco Bar - Event 1',
          instruction: 'DICE ONIONS',
          quantity: 2,
          unit: 'pounds',
          event: 'Taco Event',
        },
        {
          dish: 'Burger Station - Event 2',
          instruction: 'DICE ONIONS',
          quantity: 3,
          unit: 'pounds',
          event: 'Corporate',
        },
        {
          dish: 'Salad Prep - Event 3',
          instruction: 'DICE ONIONS',
          quantity: 1,
          unit: 'pounds',
          event: 'Wedding',
        },
      ],
      optimization: {
        combined: 'DICE ONIONS - 6 pounds total',
        efficiency: '3 tasks → 1 task (67% reduction)',
        timeSaved: 'One prep session, portion as needed',
      },
    },
    {
      scenario: 'Ice Portioning Example',
      description: 'Multiple beverages need ice - portion all at once',
      tasks: [
        {
          dish: 'Iced Tea',
          instruction: 'PORTION ICE FOR CONSUMPTION',
          quantity: 60,
          unit: 'pounds',
          event: 'Beverage Event',
        },
        {
          dish: 'Lemonade',
          instruction: 'PORTION ICE FOR CONSUMPTION',
          quantity: 200,
          unit: 'pounds',
          event: 'Corporate Event',
        },
        {
          dish: 'Infused Water',
          instruction: 'PORTION ICE FOR CONSUMPTION',
          quantity: 37.5,
          unit: 'pounds',
          event: 'Beverage Event',
        },
      ],
      optimization: {
        combined: 'PORTION ICE FOR CONSUMPTION - 297.5 pounds total',
        efficiency: '3 tasks → 1 task (67% reduction)',
        timeSaved: 'One ice portioning session, distribute to stations',
      },
    },
  ];
}
