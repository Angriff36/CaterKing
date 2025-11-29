/**
 * Safe Area Utilities for Kitchen Tablet Environments
 * Provides CSS-in-JS and utility classes for safe area handling
 */

import { CSSProperties } from 'react';

export interface SafeAreaConfig {
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
  fallback?: {
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  };
}

/**
 * Default safe area configuration for kitchen tablets
 */
export const DEFAULT_SAFE_AREA_CONFIG: SafeAreaConfig = {
  top: true,
  bottom: true,
  left: true,
  right: true,
  fallback: {
    top: 44, // iOS status bar height
    bottom: 34, // iOS home indicator height
    left: 0,
    right: 0,
  },
};

/**
 * Kitchen tablet specific safe area configurations
 */
export const KITCHEN_SAFE_AREA_CONFIGS = {
  portrait: {
    top: true,
    bottom: true,
    left: false,
    right: false,
    fallback: { top: 44, bottom: 34, left: 16, right: 16 },
  },
  landscape: {
    top: false,
    bottom: false,
    left: true,
    right: true,
    fallback: { top: 16, bottom: 16, left: 44, right: 44 },
  },
  fullScreen: {
    top: true,
    bottom: true,
    left: true,
    right: true,
    fallback: { top: 44, bottom: 34, left: 44, right: 44 },
  },
};

/**
 * Generate CSS styles for safe area insets
 */
export function generateSafeAreaStyles(
  config: SafeAreaConfig = DEFAULT_SAFE_AREA_CONFIG
): CSSProperties {
  const styles: CSSProperties = {};

  if (config.top) {
    styles.paddingTop = `max(${config.fallback?.top || 0}px, env(safe-area-inset-top))`;
  }

  if (config.bottom) {
    styles.paddingBottom = `max(${config.fallback?.bottom || 0}px, env(safe-area-inset-bottom))`;
  }

  if (config.left) {
    styles.paddingLeft = `max(${config.fallback?.left || 0}px, env(safe-area-inset-left))`;
  }

  if (config.right) {
    styles.paddingRight = `max(${config.fallback?.right || 0}px, env(safe-area-inset-right))`;
  }

  return styles;
}

/**
 * Generate CSS margin styles for safe area insets
 */
export function generateSafeAreaMarginStyles(
  config: SafeAreaConfig = DEFAULT_SAFE_AREA_CONFIG
): CSSProperties {
  const styles: CSSProperties = {};

  if (config.top) {
    styles.marginTop = `max(${config.fallback?.top || 0}px, env(safe-area-inset-top))`;
  }

  if (config.bottom) {
    styles.marginBottom = `max(${config.fallback?.bottom || 0}px, env(safe-area-inset-bottom))`;
  }

  if (config.left) {
    styles.marginLeft = `max(${config.fallback?.left || 0}px, env(safe-area-inset-left))`;
  }

  if (config.right) {
    styles.marginRight = `max(${config.fallback?.right || 0}px, env(safe-area-inset-right))`;
  }

  return styles;
}

/**
 * Generate Tailwind-compatible class names for safe area support
 */
export function generateSafeAreaClasses(
  config: SafeAreaConfig = DEFAULT_SAFE_AREA_CONFIG
): string[] {
  const classes: string[] = [];

  if (config.top) {
    classes.push('pt-safe');
  }

  if (config.bottom) {
    classes.push('pb-safe');
  }

  if (config.left) {
    classes.push('pl-safe');
  }

  if (config.right) {
    classes.push('pr-safe');
  }

  return classes;
}

/**
 * Kitchen tablet viewport utilities
 */
export const KITCHEN_VIEWPORT_SIZES = {
  'ipad-9.7': { width: 768, height: 1024 },
  'ipad-10.2': { width: 810, height: 1080 },
  'ipad-10.9': { width: 820, height: 1180 },
  'ipad-11': { width: 834, height: 1194 },
  'ipad-12.9': { width: 1024, height: 1366 },
  'android-10': { width: 800, height: 1280 },
  'android-11': { width: 900, height: 1440 },
  'android-12': { width: 1000, height: 1600 },
};

/**
 * Detect current kitchen tablet configuration
 */
export function detectKitchenTabletConfig():
  | keyof typeof KITCHEN_SAFE_AREA_CONFIGS
  | null {
  if (typeof window === 'undefined') return null;

  const { innerWidth, innerHeight } = window;
  const orientation = innerWidth > innerHeight ? 'landscape' : 'portrait';

  // Check for iPad specific features
  const isIPad =
    /iPad/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // Check for Android tablet
  const isAndroidTablet =
    /Android/.test(navigator.userAgent) && !/Mobile/.test(navigator.userAgent);

  // Check if running in fullscreen/standalone mode (PWA)
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true;

  if (isStandalone) {
    return 'fullScreen';
  }

  if (isIPad || isAndroidTablet) {
    return orientation;
  }

  return null;
}

/**
 * Get optimal safe area configuration for kitchen environment
 */
export function getKitchenSafeAreaConfig(): SafeAreaConfig {
  const tabletConfig = detectKitchenTabletConfig();

  if (tabletConfig && KITCHEN_SAFE_AREA_CONFIGS[tabletConfig]) {
    return KITCHEN_SAFE_AREA_CONFIGS[tabletConfig];
  }

  return DEFAULT_SAFE_AREA_CONFIG;
}

/**
 * CSS custom properties for safe area support
 */
export const SAFE_AREA_CSS_VARS = `
  :root {
    --safe-area-inset-top: env(safe-area-inset-top, 0px);
    --safe-area-inset-bottom: env(safe-area-inset-bottom, 0px);
    --safe-area-inset-left: env(safe-area-inset-left, 0px);
    --safe-area-inset-right: env(safe-area-inset-right, 0px);
    
    /* Kitchen tablet fallbacks */
    --kitchen-safe-top: max(44px, var(--safe-area-inset-top));
    --kitchen-safe-bottom: max(34px, var(--safe-area-inset-bottom));
    --kitchen-safe-left: max(16px, var(--safe-area-inset-left));
    --kitchen-safe-right: max(16px, var(--safe-area-inset-right));
  }
  
  /* Kitchen-specific safe area classes */
  .kitchen-safe-area {
    padding-top: var(--kitchen-safe-top);
    padding-bottom: var(--kitchen-safe-bottom);
    padding-left: var(--kitchen-safe-left);
    padding-right: var(--kitchen-safe-right);
  }
  
  .kitchen-safe-area-top {
    padding-top: var(--kitchen-safe-top);
  }
  
  .kitchen-safe-area-bottom {
    padding-bottom: var(--kitchen-safe-bottom);
  }
  
  .kitchen-safe-area-horizontal {
    padding-left: var(--kitchen-safe-left);
    padding-right: var(--kitchen-safe-right);
  }
  
  /* Viewport utilities for kitchen tablets */
  .kitchen-viewport {
    width: 100vw;
    height: 100vh;
    /* Handle viewport changes on mobile browsers */
    height: 100dvh; /* Dynamic viewport height */
    min-height: -webkit-fill-available;
  }
  
  .kitchen-content-area {
    min-height: calc(100vh - var(--kitchen-safe-top) - var(--kitchen-safe-bottom));
    min-height: calc(100dvh - var(--kitchen-safe-top) - var(--kitchen-safe-bottom));
  }
`;

/**
 * React hook for safe area values
 */
export function useSafeArea() {
  if (typeof window === 'undefined') {
    return DEFAULT_SAFE_AREA_CONFIG.fallback;
  }

  const computedStyle = getComputedStyle(document.documentElement);

  return {
    top: parseInt(
      computedStyle.getPropertyValue('--safe-area-inset-top') || '0'
    ),
    bottom: parseInt(
      computedStyle.getPropertyValue('--safe-area-inset-bottom') || '0'
    ),
    left: parseInt(
      computedStyle.getPropertyValue('--safe-area-inset-left') || '0'
    ),
    right: parseInt(
      computedStyle.getPropertyValue('--safe-area-inset-right') || '0'
    ),
  };
}

/**
 * Breakpoint validation utilities for Task 2.1 integration
 */
export const TASK_2_1_BREAKPOINTS = {
  mobile: '(max-width: 640px)',
  tablet: '(max-width: 1024px) and (min-width: 641px)',
  desktop: '(min-width: 1025px)',
  // Kitchen-specific breakpoints
  kitchenTabletPortrait: '(max-width: 1024px) and (orientation: portrait)',
  kitchenTabletLandscape:
    '(min-width: 1025px) and (max-width: 1366px) and (orientation: landscape)',
  largeKitchenDisplay: '(min-width: 1367px)',
};

/**
 * Validate responsive behavior across Task 2.1 breakpoints
 */
export function validateBreakpointBehavior(
  element: HTMLElement
): Record<string, boolean> {
  const results: Record<string, boolean> = {};

  Object.entries(TASK_2_1_BREAKPOINTS).forEach(([name, query]) => {
    const mediaQuery = window.matchMedia(query);
    const computedStyle = getComputedStyle(element);

    // Check for minimum touch targets (44px standard from Task 2.1)
    const minHeight = parseInt(computedStyle.minHeight);
    const minWidth = parseInt(computedStyle.minWidth);
    const touchCompliant = minHeight >= 44 && minWidth >= 44;

    results[name] = mediaQuery.matches && touchCompliant;
  });

  return results;
}
