/**
 * Extract dish name from a prep item using standardized fallback chain
 * Ensures consistent dish name extraction across the codebase
 * @param prepItem - The prep item to extract dish name from
 * @returns Extracted dish name or 'Unknown Dish' as fallback
 */
export function extractDishName(prepItem: any): string {
  return prepItem?.dish_name || 
         prepItem?.name || 
         prepItem?.item_name || 
         prepItem?.ingredients?.[0]?.name ||
         'Unknown Dish';
}

