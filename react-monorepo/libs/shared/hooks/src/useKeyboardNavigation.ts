import { useEffect, useRef, useCallback } from 'react';

export interface KeyboardNavigationConfig {
  // Navigation patterns
  enableArrowNavigation?: boolean;
  enableHomeEndNavigation?: boolean;
  enableTypeAhead?: boolean;
  enablePageUpDown?: boolean;

  // Grid/list specific
  orientation?: 'horizontal' | 'vertical' | 'grid';
  gridColumns?: number;
  wrapNavigation?: boolean;

  // Shortcuts
  shortcuts?: Record<string, () => void>;

  // Accessibility
  announceChanges?: boolean;
  focusOnMount?: boolean;
}

export const useKeyboardNavigation = (
  config: KeyboardNavigationConfig = {}
) => {
  const {
    enableArrowNavigation = true,
    enableHomeEndNavigation = true,
    enableTypeAhead = false,
    enablePageUpDown = false,
    orientation = 'vertical',
    gridColumns = 1,
    wrapNavigation = true,
    shortcuts = {},
    announceChanges = true,
    focusOnMount = false,
  } = config;

  const containerRef = useRef<HTMLElement>(null);
  const activeIndexRef = useRef(0);
  const typeAheadStringRef = useRef('');
  const typeAheadTimeoutRef = useRef<NodeJS.Timeout>();

  // Get all navigable elements
  const getNavigableElements = useCallback((): HTMLElement[] => {
    if (!containerRef.current) return [];

    const selector = [
      '[data-keyboard-nav]:not([disabled]):not([aria-hidden="true"])',
      'button:not([disabled]):not([aria-hidden="true"])',
      'input:not([disabled]):not([aria-hidden="true"])',
      'select:not([disabled]):not([aria-hidden="true"])',
      'textarea:not([disabled]):not([aria-hidden="true"])',
      'a[href]:not([aria-hidden="true"])',
      '[tabindex="0"]:not([aria-hidden="true"])',
    ].join(', ');

    return Array.from(containerRef.current.querySelectorAll(selector)).filter(
      element => {
        const htmlElement = element as HTMLElement;
        const style = getComputedStyle(htmlElement);
        return (
          htmlElement.offsetParent !== null &&
          style.visibility !== 'hidden' &&
          style.display !== 'none' &&
          parseFloat(style.opacity) > 0
        );
      }
    ) as HTMLElement[];
  }, []);

  // Update tab indexes for roving tabindex pattern
  const updateTabIndexes = useCallback(() => {
    const elements = getNavigableElements();
    elements.forEach((element, index) => {
      // Only manage tabindex for elements marked for keyboard navigation
      if (element.hasAttribute('data-keyboard-nav')) {
        element.tabIndex = index === activeIndexRef.current ? 0 : -1;
      }
    });
  }, [getNavigableElements]);

  // Move focus to specific element
  const moveFocus = useCallback(
    (
      direction:
        | 'next'
        | 'previous'
        | 'first'
        | 'last'
        | 'up'
        | 'down'
        | 'left'
        | 'right'
        | number
    ) => {
      const elements = getNavigableElements();
      if (elements.length === 0) return;

      let newIndex = activeIndexRef.current;

      if (typeof direction === 'number') {
        newIndex = Math.max(0, Math.min(direction, elements.length - 1));
      } else {
        switch (direction) {
          case 'next':
            newIndex = wrapNavigation
              ? (activeIndexRef.current + 1) % elements.length
              : Math.min(activeIndexRef.current + 1, elements.length - 1);
            break;

          case 'previous':
            newIndex = wrapNavigation
              ? activeIndexRef.current <= 0
                ? elements.length - 1
                : activeIndexRef.current - 1
              : Math.max(activeIndexRef.current - 1, 0);
            break;

          case 'first':
            newIndex = 0;
            break;

          case 'last':
            newIndex = elements.length - 1;
            break;

          // Grid navigation
          case 'up':
            if (orientation === 'grid') {
              const newRow =
                Math.floor(activeIndexRef.current / gridColumns) - 1;
              if (newRow >= 0) {
                newIndex =
                  newRow * gridColumns + (activeIndexRef.current % gridColumns);
              } else if (wrapNavigation) {
                const lastRow = Math.floor((elements.length - 1) / gridColumns);
                newIndex =
                  lastRow * gridColumns +
                  (activeIndexRef.current % gridColumns);
                if (newIndex >= elements.length) {
                  newIndex = elements.length - 1;
                }
              }
            }
            break;

          case 'down':
            if (orientation === 'grid') {
              const currentRow = Math.floor(
                activeIndexRef.current / gridColumns
              );
              const currentCol = activeIndexRef.current % gridColumns;
              const newRow = currentRow + 1;
              const maxRow = Math.floor((elements.length - 1) / gridColumns);

              if (newRow <= maxRow) {
                newIndex = newRow * gridColumns + currentCol;
                if (newIndex >= elements.length) {
                  newIndex = elements.length - 1;
                }
              } else if (wrapNavigation) {
                newIndex = currentCol;
              }
            }
            break;

          case 'left':
            if (orientation === 'horizontal' || orientation === 'grid') {
              newIndex = wrapNavigation
                ? activeIndexRef.current <= 0
                  ? elements.length - 1
                  : activeIndexRef.current - 1
                : Math.max(activeIndexRef.current - 1, 0);
            }
            break;

          case 'right':
            if (orientation === 'horizontal' || orientation === 'grid') {
              newIndex = wrapNavigation
                ? (activeIndexRef.current + 1) % elements.length
                : Math.min(activeIndexRef.current + 1, elements.length - 1);
            }
            break;
        }
      }

      activeIndexRef.current = newIndex;
      updateTabIndexes();
      elements[newIndex]?.focus();

      // Announce focus change
      if (announceChanges) {
        const element = elements[newIndex];
        const label =
          element.getAttribute('aria-label') ||
          element.textContent?.trim() ||
          element.tagName.toLowerCase();
        announceToScreenReader(
          `Focused on ${label}, item ${newIndex + 1} of ${elements.length}`
        );
      }
    },
    [
      getNavigableElements,
      orientation,
      gridColumns,
      wrapNavigation,
      updateTabIndexes,
      announceChanges,
    ]
  );

  // Handle keyboard events
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Handle shortcuts first
      const shortcutKey = getShortcutKey(event);
      if (shortcutKey && shortcuts[shortcutKey]) {
        event.preventDefault();
        shortcuts[shortcutKey]();
        return;
      }

      // Handle navigation
      let handled = false;

      if (enableArrowNavigation) {
        switch (event.key) {
          case 'ArrowDown':
            event.preventDefault();
            moveFocus(orientation === 'grid' ? 'down' : 'next');
            handled = true;
            break;

          case 'ArrowUp':
            event.preventDefault();
            moveFocus(orientation === 'grid' ? 'up' : 'previous');
            handled = true;
            break;

          case 'ArrowLeft':
            if (orientation === 'horizontal' || orientation === 'grid') {
              event.preventDefault();
              moveFocus('left');
              handled = true;
            }
            break;

          case 'ArrowRight':
            if (orientation === 'horizontal' || orientation === 'grid') {
              event.preventDefault();
              moveFocus('right');
              handled = true;
            }
            break;
        }
      }

      if (enableHomeEndNavigation && !handled) {
        switch (event.key) {
          case 'Home':
            event.preventDefault();
            moveFocus('first');
            handled = true;
            break;

          case 'End':
            event.preventDefault();
            moveFocus('last');
            handled = true;
            break;
        }
      }

      if (enablePageUpDown && !handled) {
        switch (event.key) {
          case 'PageUp':
            event.preventDefault();
            const pageUpIndex = Math.max(0, activeIndexRef.current - 10);
            moveFocus(pageUpIndex);
            handled = true;
            break;

          case 'PageDown':
            event.preventDefault();
            const pageDownIndex = Math.min(
              getNavigableElements().length - 1,
              activeIndexRef.current + 10
            );
            moveFocus(pageDownIndex);
            handled = true;
            break;
        }
      }

      // Type-ahead search
      if (
        enableTypeAhead &&
        event.key.length === 1 &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        handleTypeAhead(event.key);
        handled = true;
      }
    },
    [
      enableArrowNavigation,
      enableHomeEndNavigation,
      enablePageUpDown,
      enableTypeAhead,
      orientation,
      shortcuts,
      moveFocus,
      getNavigableElements,
    ]
  );

  // Handle type-ahead search
  const handleTypeAhead = useCallback(
    (char: string) => {
      typeAheadStringRef.current += char.toLowerCase();

      clearTimeout(typeAheadTimeoutRef.current);
      typeAheadTimeoutRef.current = setTimeout(() => {
        typeAheadStringRef.current = '';
      }, 500);

      const elements = getNavigableElements();
      const searchString = typeAheadStringRef.current;

      // Find next matching element starting from current position
      const startIndex = (activeIndexRef.current + 1) % elements.length;

      for (let i = 0; i < elements.length; i++) {
        const index = (startIndex + i) % elements.length;
        const element = elements[index];

        const searchText = (
          element.getAttribute('aria-label') ||
          element.textContent ||
          element.getAttribute('title') ||
          ''
        ).toLowerCase();

        if (searchText.startsWith(searchString)) {
          moveFocus(index);
          break;
        }
      }
    },
    [getNavigableElements, moveFocus]
  );

  // Handle focus events to update active index
  const handleFocus = useCallback(
    (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      const elements = getNavigableElements();
      const newIndex = elements.indexOf(target);

      if (newIndex >= 0) {
        activeIndexRef.current = newIndex;
        updateTabIndexes();
      }
    },
    [getNavigableElements, updateTabIndexes]
  );

  // Set up event listeners
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('keydown', handleKeyDown);
    container.addEventListener('focusin', handleFocus);

    // Initialize tab indexes
    updateTabIndexes();

    // Auto-focus first element if enabled
    if (focusOnMount) {
      const elements = getNavigableElements();
      if (elements.length > 0) {
        elements[0].focus();
      }
    }

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      container.removeEventListener('focusin', handleFocus);
      clearTimeout(typeAheadTimeoutRef.current);
    };
  }, [
    handleKeyDown,
    handleFocus,
    updateTabIndexes,
    focusOnMount,
    getNavigableElements,
  ]);

  return {
    containerRef,
    moveFocus,
    getNavigableElements,
    getCurrentIndex: () => activeIndexRef.current,
    setActiveIndex: (index: number) => moveFocus(index),
  };
};

// Utility functions
const getShortcutKey = (event: KeyboardEvent): string => {
  const modifiers = [];
  if (event.ctrlKey) modifiers.push('ctrl');
  if (event.metaKey) modifiers.push('meta');
  if (event.altKey) modifiers.push('alt');
  if (event.shiftKey) modifiers.push('shift');

  return [...modifiers, event.key.toLowerCase()].join('+');
};

const announceToScreenReader = (
  message: string,
  priority: 'polite' | 'assertive' = 'polite'
) => {
  const announcement = document.createElement('div');
  announcement.setAttribute('aria-live', priority);
  announcement.setAttribute('aria-atomic', 'true');
  announcement.className = 'sr-only';
  announcement.textContent = message;

  document.body.appendChild(announcement);

  setTimeout(() => {
    document.body.removeChild(announcement);
  }, 1000);
};

// Hook for global keyboard shortcuts
export const useGlobalShortcuts = (shortcuts: Record<string, () => void>) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't interfere with form inputs
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }

      const shortcutKey = getShortcutKey(event);
      if (shortcuts[shortcutKey]) {
        event.preventDefault();
        shortcuts[shortcutKey]();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
};

// Hook for focus indicators
export const useFocusIndicators = () => {
  useEffect(() => {
    // Add focus-visible polyfill behavior
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        document.body.classList.add('keyboard-navigation');
      }
    };

    const handleMouseDown = () => {
      document.body.classList.remove('keyboard-navigation');
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);
};
