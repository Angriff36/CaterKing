/**
 * Event Helper Utilities
 * Simple utilities for event management and bulk combining operations
 */

export interface Event {
  id: string;
  name?: string;
  title?: string;
  date?: string;
  event_date?: string;
  invoiceNumber?: string;
  prepItems?: EventPrepItem[];
  status?: 'planning' | 'in-progress' | 'completed' | 'archived';
  totalServings?: number;
}

export interface EventPrepItem {
  id: string;
  name: string;
  servings: number;
  finishLocation: 'kitchen' | 'event';
  ingredients: EventIngredient[];
  specialInstructions: string;
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
  isCompleted?: boolean;
  prepListId: string;
}

export interface EventIngredient {
  name: string;
  quantity: number;
  unit: string;
  instructions: string;
  notes?: string;
  recipeId?: string;
  methodId?: string;
  containerId?: string;
  assignedTo?: string;
  estimatedTime?: number;
}

/**
 * Get all events with items that can be bulk combined, sorted by date
 * @param events - Array of events to filter and sort
 * @returns Events sorted by date (earliest first) that have prep items
 */
export function getEventsForBulkCombining(events: Event[]): Event[] {
  // Filter events that have prep items
  const eventsWithItems = events.filter(
    (event) => event.prepItems && event.prepItems.length > 0
  );

  // Sort by date (earliest first)
  return eventsWithItems.sort((a, b) => {
    const dateA = a.event_date || a.date || '';
    const dateB = b.event_date || b.date || '';
    return new Date(dateA).getTime() - new Date(dateB).getTime();
  });
}

/**
 * Get the display date for an event
 * @param event - The event to get the date from
 * @returns Formatted date string or 'No date set'
 */
export function getEventDate(event: Event): string {
  const date = event.event_date || event.date;
  if (!date) return 'No date set';
  
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Get the display name for an event
 * @param event - The event to get the name from
 * @returns Event name or title
 */
export function getEventName(event: Event): string {
  return event.title || event.name || 'Untitled Event';
}

/**
 * Count total ingredients across all prep items in an event
 * @param event - The event to count ingredients for
 * @returns Total number of ingredients
 */
export function countEventIngredients(event: Event): number {
  if (!event.prepItems) return 0;
  
  return event.prepItems.reduce(
    (total, item) => total + (item.ingredients?.length || 0),
    0
  );
}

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

