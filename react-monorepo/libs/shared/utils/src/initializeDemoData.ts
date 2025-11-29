import type { Recipe } from '../../packages/core/src/types/PrepList';

export const initializeDemoRecipes = () => {
  const existingRecipes = JSON.parse(localStorage.getItem('recipes') || '[]');

  // Only add demo recipes if none exist
  if (existingRecipes.length > 0) {
    return;
  }

  const demoRecipes: Recipe[] = [
    {
      id: 'demo-recipe-1',
      name: 'Herb-Crusted Salmon',
      description:
        'Pan-seared salmon with a crispy herb crust, perfect for upscale dining',
      company_id: 'demo-company',
      ingredients: [
        '4 salmon fillets',
        '1/4 cup fresh parsley, chopped',
        '2 tablespoons fresh dill, chopped',
        '1/2 cup panko breadcrumbs',
        '3 tablespoons butter',
        '1 lemon, juiced and zested',
        '2 cloves garlic, minced',
        '2 tablespoons olive oil',
      ],
      instructions: `Step 1: Mix herbs, panko, and garlic in a bowl (5 min)
Step 2: Season salmon with salt and pepper (2 min)
Step 3: Brush salmon with olive oil and press herb mixture on top (3 min)
Step 4: Pan sear salmon herb-side down for 4-5 minutes until golden (5 min)
Step 5: Flip and cook until done (internal temp 145°F) (6 min)
Step 6: Drizzle with lemon juice and serve immediately (1 min)`,
      prep_time: 15,
      cook_time: 20,
      servings: 4,
      difficulty: 'medium',
      category: 'Seafood',
    },
    {
      id: 'demo-recipe-2',
      name: 'Roasted Vegetable Medley',
      description: 'Colorful seasonal vegetables, perfect for any meal',
      company_id: 'demo-company',
      ingredients: [
        '2 pounds root vegetables, cut into chunks',
        '1 pound Brussels sprouts, halved',
        '2 bell peppers, mixed colors, chopped',
        '8 ounces cherry tomatoes, quartered',
        '3 tablespoons olive oil',
        '2 sprigs fresh thyme',
        '3 cloves garlic, smashed',
        '1 teaspoon salt',
        '1/2 teaspoon black pepper',
      ],
      instructions: `Step 1: Preheat oven to 425°F (220°C) (5 min)
Step 2: Toss all vegetables with olive oil, herbs, and seasoning (10 min)
Step 3: Spread in a single layer on a baking sheet (5 min)
Step 4: Roast for 35-40 minutes, stirring halfway through (40 min)
Step 5: Remove when vegetables are tender and caramelized (2 min)`,
      prep_time: 20,
      cook_time: 40,
      servings: 6,
      difficulty: 'easy',
      category: 'Vegetables',
    },
    {
      id: 'demo-recipe-3',
      name: 'Classic Chicken Stock',
      description:
        'Rich, flavorful stock for soups and sauces - foundation of French cuisine',
      company_id: 'demo-company',
      ingredients: [
        '4 pounds chicken bones, roasted or raw',
        '2 onions, roughly chopped',
        '3 carrots, roughly chopped',
        '4 celery stalks, roughly chopped',
        '2 leeks, white and light green parts, halved',
        '1 head garlic, halved',
        '3 bay leaves',
        '4 sprigs fresh thyme',
        '1/2 cup parsley stems',
        '1 teaspoon peppercorns',
        '4 quarts water',
      ],
      instructions: `Step 1: Combine all ingredients in a large stockpot (10 min)
Step 2: Bring to a boil, then reduce to a gentle simmer (15 min)
Step 3: Skim any foam that rises to the surface (ongoing)
Step 4: Simmer uncovered for 3-4 hours, skimming occasionally (240 min)
Step 5: Strain through a fine-mesh sieve, discard solids (10 min)
Step 6: Cool quickly and refrigerate or freeze (varies)`,
      prep_time: 20,
      cook_time: 240,
      servings: 16,
      difficulty: 'easy',
      category: 'Stocks & Sauces',
    },
    {
      id: 'demo-recipe-4',
      name: 'Marinara Sauce',
      description:
        'Classic Italian tomato sauce, versatile and essential for any kitchen',
      company_id: 'demo-company',
      ingredients: [
        '2 cans (28 oz each) whole San Marzano tomatoes',
        '3 tablespoons olive oil',
        '4 cloves garlic, minced',
        '1 onion, diced',
        '2 tablespoons fresh basil, chopped',
        '1 teaspoon salt',
        '1/2 teaspoon black pepper',
        '1/2 teaspoon red pepper flakes, optional, to taste',
      ],
      instructions: `Step 1: Heat olive oil in a large saucepan over medium heat (2 min)
Step 2: Sauté garlic and onion until fragrant and translucent (5 min)
Step 3: Crush tomatoes by hand and add to the pan with their juices (5 min)
Step 4: Add basil, salt, pepper, and red pepper flakes (1 min)
Step 5: Simmer uncovered for 25-30 minutes, stirring occasionally (30 min)
Step 6: Adjust seasoning and use immediately or cool and store (2 min)`,
      prep_time: 10,
      cook_time: 35,
      servings: 8,
      difficulty: 'easy',
      category: 'Sauces',
    },
  ];

  localStorage.setItem('recipes', JSON.stringify(demoRecipes));
  console.log('Demo recipes initialized:', demoRecipes.length);
};
