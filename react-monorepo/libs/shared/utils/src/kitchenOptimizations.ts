/**
 * Kitchen Environment Optimization Utilities
 * Provides helpers for kitchen-specific UI adaptations
 */

export interface KitchenEnvironmentOptions {
  kitchenMode: boolean;
  splashResistant: boolean;
  highContrast: boolean;
  urgentAction: boolean;
}

export interface TouchOptimizationOptions {
  minimumSize: number;
  touchTargetPadding: number;
  gestureSupport: boolean;
}

/**
 * Default kitchen environment settings for restaurant tablet use
 */
export const DEFAULT_KITCHEN_OPTIONS: KitchenEnvironmentOptions = {
  kitchenMode: false,
  splashResistant: false,
  highContrast: false,
  urgentAction: false,
};

/**
 * Touch optimization settings aligned with Task 2.1 standards
 */
export const TOUCH_OPTIMIZATION_STANDARDS: TouchOptimizationOptions = {
  minimumSize: 44, // iOS minimum touch target (Task 2.1 standard)
  touchTargetPadding: 8,
  gestureSupport: true,
};

/**
 * Kitchen lighting optimizations for bright environments
 */
export const KITCHEN_LIGHTING_CLASSES = {
  highContrast: {
    background: 'bg-white bg-opacity-98',
    text: 'text-black font-semibold',
    border: 'border-black border-2',
    shadow: 'shadow-2xl',
  },
  brightEnvironment: {
    background: 'bg-white bg-opacity-95',
    text: 'text-gray-900 font-medium drop-shadow-sm',
    border: 'border-gray-400 border-2',
    shadow: 'shadow-lg',
  },
  standard: {
    background: 'bg-white',
    text: 'text-gray-900',
    border: 'border-gray-300',
    shadow: 'shadow-md',
  },
};

/**
 * Splash resistance optimizations for kitchen durability
 */
export const SPLASH_RESISTANCE_CLASSES = {
  full: {
    backdrop: 'backdrop-blur-sm',
    opacity: 'bg-opacity-98',
    protection: 'shadow-xl border-2',
  },
  partial: {
    backdrop: 'backdrop-blur-xs',
    opacity: 'bg-opacity-95',
    protection: 'shadow-lg border',
  },
  minimal: {
    backdrop: '',
    opacity: 'bg-opacity-90',
    protection: 'shadow-md',
  },
};

/**
 * Workflow optimization classes for kitchen efficiency
 */
export const WORKFLOW_OPTIMIZATION_CLASSES = {
  quickEntry: {
    input: 'text-lg font-medium min-h-[48px]',
    button: 'min-h-[48px] px-6 text-lg font-semibold',
    spacing: 'gap-3',
  },
  criticalAction: {
    input: 'text-xl font-bold min-h-[52px] border-4',
    button: 'min-h-[52px] px-8 text-xl font-bold border-4',
    spacing: 'gap-4',
  },
  standard: {
    input: 'text-base min-h-[44px]',
    button: 'min-h-[44px] px-4 text-base',
    spacing: 'gap-2',
  },
};

/**
 * Generate kitchen-optimized class names based on environment options
 */
export function getKitchenOptimizedClasses(
  options: Partial<KitchenEnvironmentOptions> = {},
  component: 'button' | 'input' | 'modal' | 'container' = 'container'
): string[] {
  const opts = { ...DEFAULT_KITCHEN_OPTIONS, ...options };
  const classes: string[] = [];

  // Base kitchen mode enhancements
  if (opts.kitchenMode) {
    classes.push(...Object.values(KITCHEN_LIGHTING_CLASSES.brightEnvironment));
  }

  // High contrast for bright kitchen lighting
  if (opts.highContrast) {
    classes.push(...Object.values(KITCHEN_LIGHTING_CLASSES.highContrast));
  }

  // Splash resistance
  if (opts.splashResistant) {
    classes.push(...Object.values(SPLASH_RESISTANCE_CLASSES.full));
  }

  // Urgent action styling
  if (opts.urgentAction) {
    classes.push('border-red-500', 'shadow-red-200', 'bg-red-50');
  }

  // Component-specific optimizations
  switch (component) {
    case 'button':
      classes.push('touch-manipulation', 'active:scale-95');
      if (opts.kitchenMode || opts.urgentAction) {
        classes.push(
          ...Object.values(WORKFLOW_OPTIMIZATION_CLASSES.quickEntry).slice(1)
        );
      }
      break;
    case 'input':
      classes.push('text-base', 'touch-manipulation');
      if (opts.kitchenMode || opts.urgentAction) {
        classes.push(
          ...Object.values(WORKFLOW_OPTIMIZATION_CLASSES.quickEntry).slice(0, 1)
        );
      }
      break;
    case 'modal':
      if (opts.kitchenMode) {
        classes.push('animate-in', 'fade-in-0', 'zoom-in-95', 'duration-200');
      }
      break;
  }

  return classes;
}

/**
 * Check if current environment should use kitchen optimizations
 * Based on device type, time of day, and user preferences
 */
export function shouldUseKitchenMode(): boolean {
  // Check if device is likely a kitchen tablet
  const isTablet = window.innerWidth >= 768 && window.innerWidth <= 1024;
  const isTouchDevice = 'ontouchstart' in window;

  // Check time of day (kitchen environments typically busy during meal prep)
  const hour = new Date().getHours();
  const isMealPrepTime =
    (hour >= 6 && hour <= 11) || (hour >= 15 && hour <= 20);

  // Check user agent for restaurant/kitchen specific patterns
  const userAgent = navigator.userAgent.toLowerCase();
  const isRestaurantDevice =
    userAgent.includes('kitchen') || userAgent.includes('restaurant');

  return (isTablet && isTouchDevice) || isMealPrepTime || isRestaurantDevice;
}

/**
 * Touch gesture utilities for kitchen tablet optimization
 */
export const KITCHEN_GESTURES = {
  tap: {
    maxDuration: 200,
    maxMovement: 10,
  },
  doubleTap: {
    maxDelay: 300,
    maxDistance: 50,
  },
  longPress: {
    duration: 500,
    tolerance: 10,
  },
  swipe: {
    minDistance: 50,
    maxTime: 1000,
  },
};

/**
 * Accessibility enhancements for kitchen environments
 */
export function getKitchenAccessibilityProps(
  options: Partial<KitchenEnvironmentOptions> = {}
): Record<string, any> {
  const props: Record<string, any> = {};

  if (options.highContrast) {
    props['aria-label'] = 'High contrast mode enabled for kitchen visibility';
  }

  if (options.urgentAction) {
    props['aria-live'] = 'assertive';
    props['role'] = 'alert';
  }

  if (options.splashResistant) {
    props['data-splash-resistant'] = 'true';
  }

  return props;
}
