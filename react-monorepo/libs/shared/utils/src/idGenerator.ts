/**
 * Generates a unique ID using timestamp and random string
 * @param prefix Optional prefix for the ID (e.g., 'prep-list', 'prep-item')
 * @returns A unique identifier string
 */
export function generateUniqueId(prefix?: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 9);
  return prefix ? `${prefix}-${timestamp}-${random}` : `${timestamp}-${random}`;
}


















