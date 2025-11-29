/**
 * Time Formatting Utilities
 * Centralized time formatting for consistent display across real-time components
 */

/**
 * Format seconds as mm:ss (e.g., "5:30", "12:05")
 * Used for: Timers, countdowns, short durations
 */
export const formatSecondsToTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Format minutes as human-readable duration (e.g., "2h 30m", "45m")
 * Used for: Task duration, elapsed time, estimates
 */
export const formatMinutesToDuration = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
};

/**
 * Format timestamp to locale string
 * Used for: Last updated displays, timestamp logging
 */
export const formatTimestamp = (timestamp: string | Date): string => {
  return new Date(timestamp).toLocaleString();
};

