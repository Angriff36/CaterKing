/**
 * Settings Storage Service
 * Simplified version for CaterKing app
 */

class SettingsStorageService {
  private cache = new Map<string, any>();

  /**
   * Clear the settings cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get a cached value
   */
  get(key: string): any {
    return this.cache.get(key);
  }

  /**
   * Set a cached value
   */
  set(key: string, value: any): void {
    this.cache.set(key, value);
  }

  /**
   * Remove a cached value
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Check if a key exists in cache
   */
  has(key: string): boolean {
    return this.cache.has(key);
  }

  /**
   * Cleanup all subscriptions and cache
   */
  cleanup(): void {
    this.cache.clear();
  }
}

export const settingsStorage = new SettingsStorageService();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    settingsStorage.cleanup();
  });
}

