// Focus management utilities and helpers

export interface FocusableElement {
  element: HTMLElement;
  tabIndex: number;
  isVisible: boolean;
}

// Get all focusable elements in order
export const getFocusableElements = (
  container: HTMLElement | Document = document
): HTMLElement[] => {
  const focusableSelectors = [
    'button:not([disabled]):not([aria-hidden="true"])',
    'input:not([disabled]):not([type="hidden"]):not([aria-hidden="true"])',
    'select:not([disabled]):not([aria-hidden="true"])',
    'textarea:not([disabled]):not([aria-hidden="true"])',
    'a[href]:not([aria-hidden="true"])',
    '[tabindex]:not([tabindex="-1"]):not([aria-hidden="true"])',
    '[contenteditable="true"]:not([aria-hidden="true"])',
    'details:not([aria-hidden="true"])',
    'summary:not([aria-hidden="true"])',
  ].join(', ');

  return Array.from(container.querySelectorAll(focusableSelectors)).filter(
    element => {
      const htmlElement = element as HTMLElement;
      const style = getComputedStyle(htmlElement);

      return (
        htmlElement.offsetParent !== null && // Not hidden via display: none
        style.visibility !== 'hidden' && // Not hidden via visibility
        style.opacity !== '0' && // Not transparent
        !htmlElement.hasAttribute('inert') && // Not inert
        htmlElement.tabIndex >= 0 // Focusable tab index
      );
    }
  ) as HTMLElement[];
};

// Create a focus trap for modal dialogs
export class FocusTrap {
  private container: HTMLElement;
  private previousActiveElement: HTMLElement | null = null;
  private isActive = false;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  activate() {
    // Store the currently focused element
    this.previousActiveElement = document.activeElement as HTMLElement;

    this.isActive = true;

    // Focus the first focusable element
    const focusableElements = getFocusableElements(this.container);
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }

    // Set up event listeners
    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('focusin', this.handleFocusIn);
  }

  deactivate() {
    this.isActive = false;

    // Remove event listeners
    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('focusin', this.handleFocusIn);

    // Restore focus to previous element
    if (
      this.previousActiveElement &&
      document.contains(this.previousActiveElement)
    ) {
      this.previousActiveElement.focus();
    }
  }

  private handleKeyDown = (event: KeyboardEvent) => {
    if (!this.isActive) return;

    if (event.key === 'Tab') {
      this.handleTabKey(event);
    } else if (event.key === 'Escape') {
      this.handleEscapeKey();
    }
  };

  private handleTabKey(event: KeyboardEvent) {
    const focusableElements = getFocusableElements(this.container);

    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey) {
      // Shift + Tab (backward)
      if (document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      }
    } else {
      // Tab (forward)
      if (document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }
  }

  private handleEscapeKey() {
    // Look for close button or trigger custom close event
    const closeButton = this.container.querySelector(
      '[data-close-modal]'
    ) as HTMLElement;
    if (closeButton) {
      closeButton.click();
    } else {
      // Dispatch custom escape event
      this.container.dispatchEvent(new CustomEvent('escape-pressed'));
    }
  }

  private handleFocusIn = (event: FocusEvent) => {
    if (!this.isActive) return;

    const target = event.target as HTMLElement;

    // If focus moves outside the container, bring it back
    if (target && !this.container.contains(target)) {
      event.preventDefault();
      const focusableElements = getFocusableElements(this.container);
      if (focusableElements.length > 0) {
        focusableElements[0].focus();
      }
    }
  };
}

// Manage focus for dynamic content updates
export const manageDynamicFocus = (
  updateType: 'add' | 'remove' | 'edit' | 'save',
  context: {
    elementId?: string;
    itemName?: string;
    itemIndex?: number;
    totalItems?: number;
  }
) => {
  const { elementId, itemName, itemIndex, totalItems } = context;

  switch (updateType) {
    case 'add':
      return {
        focusTarget: elementId || `[data-item-index="${itemIndex}"] input`,
        announcement: `Added ${itemName || 'new item'}. ${totalItems ? `Total items: ${totalItems}` : ''}`,
      };

    case 'remove':
      return {
        focusTarget:
          elementId ||
          `[data-item-index="${Math.max(0, (itemIndex || 1) - 1)}"]`,
        announcement: `Removed ${itemName || 'item'}. ${totalItems ? `${totalItems} items remaining` : ''}`,
      };

    case 'edit':
      return {
        focusTarget: elementId || `[data-item-index="${itemIndex}"] input`,
        announcement: `Now editing ${itemName || 'item'}. Use Tab to navigate fields.`,
      };

    case 'save':
      return {
        focusTarget:
          elementId ||
          `[data-item-index="${itemIndex}"] button[aria-label*="Edit"]`,
        announcement: `Saved changes to ${itemName || 'item'}.`,
      };

    default:
      return {
        focusTarget: '',
        announcement: '',
      };
  }
};

// Announce changes to screen readers
export const announceToScreenReader = (
  message: string,
  priority: 'polite' | 'assertive' = 'polite',
  delay: number = 100
) => {
  setTimeout(() => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;

    document.body.appendChild(announcement);

    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }, delay);
};

// Ensure proper tab order for dynamically generated content
export const ensureTabOrder = (container: HTMLElement) => {
  const focusableElements = getFocusableElements(container);

  focusableElements.forEach((element, index) => {
    // Remove existing tabindex if it's not explicitly set
    if (!element.hasAttribute('data-original-tabindex')) {
      element.removeAttribute('tabindex');
    }

    // Ensure logical tab order
    if (element.hasAttribute('data-tab-priority')) {
      const priority = parseInt(
        element.getAttribute('data-tab-priority') || '0'
      );
      element.tabIndex = priority;
    }
  });
};

// Focus management for form fields
export const focusFirstErrorField = (formContainer: HTMLElement) => {
  const errorFields = Array.from(
    formContainer.querySelectorAll('[aria-invalid="true"]')
  ) as HTMLElement[];

  if (errorFields.length > 0) {
    const firstErrorField = errorFields[0];
    firstErrorField.focus();

    // Scroll into view if needed
    firstErrorField.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });

    // Announce the error
    const errorMessage = formContainer.querySelector(
      `#${firstErrorField.id}-error`
    )?.textContent;
    if (errorMessage) {
      announceToScreenReader(
        `Error in ${firstErrorField.getAttribute('aria-label') || 'field'}: ${errorMessage}`,
        'assertive'
      );
    }

    return true;
  }

  return false;
};

// Manage focus for live regions and dynamic content
export const createLiveRegion = (
  type: 'status' | 'alert' | 'log' = 'status',
  priority: 'polite' | 'assertive' = 'polite'
) => {
  const liveRegion = document.createElement('div');
  liveRegion.setAttribute('aria-live', priority);
  liveRegion.setAttribute('aria-atomic', 'true');
  liveRegion.setAttribute('role', type);
  liveRegion.className = 'sr-only';
  document.body.appendChild(liveRegion);

  const announce = (message: string) => {
    liveRegion.textContent = message;

    // Clear after a delay
    setTimeout(() => {
      liveRegion.textContent = '';
    }, 1000);
  };

  const cleanup = () => {
    if (document.body.contains(liveRegion)) {
      document.body.removeChild(liveRegion);
    }
  };

  return { announce, cleanup, element: liveRegion };
};

// Keyboard navigation helpers
export const addKeyboardNavigation = (
  container: HTMLElement,
  options: {
    arrowNavigation?: boolean;
    homeEndNavigation?: boolean;
    typeAheadSearch?: boolean;
  } = {}
) => {
  const {
    arrowNavigation = false,
    homeEndNavigation = false,
    typeAheadSearch = false,
  } = options;

  let typeAheadString = '';
  let typeAheadTimeout: NodeJS.Timeout;

  const handleKeyDown = (event: KeyboardEvent) => {
    const focusableElements = getFocusableElements(container);
    const currentIndex = focusableElements.indexOf(
      document.activeElement as HTMLElement
    );

    if (arrowNavigation) {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          const nextIndex = (currentIndex + 1) % focusableElements.length;
          focusableElements[nextIndex]?.focus();
          break;

        case 'ArrowUp':
          event.preventDefault();
          const prevIndex =
            currentIndex <= 0 ? focusableElements.length - 1 : currentIndex - 1;
          focusableElements[prevIndex]?.focus();
          break;
      }
    }

    if (homeEndNavigation) {
      switch (event.key) {
        case 'Home':
          event.preventDefault();
          focusableElements[0]?.focus();
          break;

        case 'End':
          event.preventDefault();
          focusableElements[focusableElements.length - 1]?.focus();
          break;
      }
    }

    if (typeAheadSearch && event.key.length === 1) {
      typeAheadString += event.key.toLowerCase();

      clearTimeout(typeAheadTimeout);
      typeAheadTimeout = setTimeout(() => {
        typeAheadString = '';
      }, 500);

      // Find element that starts with typed string
      const matchingElement = focusableElements.find(element => {
        const text = element.textContent?.toLowerCase() || '';
        const label = element.getAttribute('aria-label')?.toLowerCase() || '';
        return (
          text.startsWith(typeAheadString) || label.startsWith(typeAheadString)
        );
      });

      if (matchingElement) {
        matchingElement.focus();
      }
    }
  };

  container.addEventListener('keydown', handleKeyDown);

  return () => {
    container.removeEventListener('keydown', handleKeyDown);
    clearTimeout(typeAheadTimeout);
  };
};
