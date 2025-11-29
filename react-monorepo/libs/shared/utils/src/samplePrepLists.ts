import { PrepItem } from '@react-monorepo/shared/types';

export const samplePrepListsWithRecipeMatches: Array<{
  name: string;
  items: PrepItem[];
}> = [
  {
    name: 'Friday Dinner Service',
    items: [
      {
        name: 'salmon fillets',
        quantity: 8,
        unit: 'pieces',
        notes: '6oz portions',
      },
      {
        name: 'fresh herbs',
        quantity: 1,
        unit: 'bunch',
        notes: 'parsley and dill mix',
      },
      {
        name: 'carrots',
        quantity: 5,
        unit: 'lbs',
        notes: 'large, for roasting',
      },
      { name: 'zucchini', quantity: 3, unit: 'lbs', notes: 'medium sized' },
      { name: 'bell peppers', quantity: 2, unit: 'lbs', notes: 'mixed colors' },
      { name: 'chicken bones', quantity: 5, unit: 'lbs', notes: 'for stock' },
      { name: 'celery', quantity: 1, unit: 'bunch', notes: 'for stock' },
      {
        name: 'tomato sauce',
        quantity: 2,
        unit: 'quarts',
        notes: 'house-made',
      },
    ],
  },
  {
    name: 'Weekend Catering Event',
    items: [
      {
        name: 'roasted vegetables',
        quantity: 20,
        unit: 'servings',
        notes: 'seasonal mix',
      },
      { name: 'olive oil', quantity: 1, unit: 'bottle', notes: 'extra virgin' },
      { name: 'garlic', quantity: 2, unit: 'heads', notes: 'fresh' },
      { name: 'onions', quantity: 3, unit: 'lbs', notes: 'yellow' },
      {
        name: 'canned tomatoes',
        quantity: 6,
        unit: 'cans',
        notes: '28oz San Marzano',
      },
      {
        name: 'fresh basil',
        quantity: 1,
        unit: 'package',
        notes: 'living basil',
      },
    ],
  },
  {
    name: 'Monday Prep List',
    items: [
      {
        name: 'chicken stock',
        quantity: 2,
        unit: 'gallons',
        notes: 'for soups this week',
      },
      {
        name: 'herb crusted salmon',
        quantity: 12,
        unit: 'portions',
        notes: 'Tuesday special',
      },
      {
        name: 'simple tomato sauce',
        quantity: 1,
        unit: 'batch',
        notes: 'for pasta station',
      },
      {
        name: 'roasted vegetable medley',
        quantity: 30,
        unit: 'servings',
        notes: 'side dish',
      },
    ],
  },
];

export const initializeSamplePrepLists = () => {
  const existingLists = JSON.parse(localStorage.getItem('prepLists') || '[]');

  // Only add sample lists if none exist
  if (existingLists.length > 0) {
    return;
  }

  const prepListsData = samplePrepListsWithRecipeMatches.map((list, index) => ({
    id: `sample-list-${index + 1}`,
    name: list.name,
    items: list.items,
  }));

  localStorage.setItem('prepLists', JSON.stringify(prepListsData));
  console.log('Sample prep lists initialized:', prepListsData.length);
};
