import React, { useEffect } from 'react';
import { cn } from './utils';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  children: React.ReactNode;
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  className?: string;
  kitchenMode?: boolean;
  splashResistant?: boolean;
  highContrast?: boolean;
  urgentAction?: boolean;
}

export interface ModalHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  onClose?: () => void;
  showCloseButton?: boolean;
  kitchenMode?: boolean;
  highContrast?: boolean;
  urgentAction?: boolean;
}

export interface ModalContentProps
  extends React.HTMLAttributes<HTMLDivElement> {}

export interface ModalFooterProps
  extends React.HTMLAttributes<HTMLDivElement> {}

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  size = 'md',
  children,
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  className,
  kitchenMode = false,
  splashResistant = false,
  highContrast = false,
  urgentAction = false,
}) => {
  // Handle escape key
  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, closeOnEscape, onClose]);

  // Prevent body scroll when modal is open (iOS fix)
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      // iOS Safari specific fix
      document.body.style.position = 'fixed';
      document.body.style.top = `-${window.scrollY}px`;
      document.body.style.width = '100%';
    } else {
      const scrollY = document.body.style.top;
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY || '0') * -1);
      }
    }

    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    full: 'max-w-[calc(100vw-2rem)] max-h-[calc(100vh-2rem)]',
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && closeOnBackdropClick) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleBackdropClick}
        aria-hidden="true"
      />

      {/* Modal container - mobile-first with safe areas */}
      <div className="relative w-full h-full flex items-center justify-center p-4 safe-screen">
        <div
          className={cn(
            // Base modal styles
            'relative w-full rounded-lg shadow-xl',
            'dark:border dark:border-gray-700',
            // Kitchen environment optimizations
            kitchenMode &&
              'shadow-2xl border-2 border-gray-300 backdrop-blur-md',
            splashResistant && 'bg-opacity-98 backdrop-blur-sm',
            highContrast && 'bg-white border-black border-4 shadow-2xl',
            urgentAction && 'border-red-500 border-4 shadow-red-200 shadow-2xl',
            // Background variations
            highContrast
              ? 'bg-white'
              : urgentAction
                ? 'bg-red-50'
                : kitchenMode
                  ? 'bg-white bg-opacity-98'
                  : 'bg-white dark:bg-gray-900',
            // Mobile-first sizing
            'max-h-full overflow-hidden',
            // Size classes
            sizeClasses[size],
            // Full screen on very small devices
            'sm:max-h-[90vh]',
            // Animation
            'animate-in fade-in-0 zoom-in-95 duration-200',
            className
          )}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'modal-title' : undefined}
        >
          {/* Modal header */}
          {(title || showCloseButton) && (
            <ModalHeader
              onClose={onClose}
              showCloseButton={showCloseButton}
              kitchenMode={kitchenMode}
              highContrast={highContrast}
              urgentAction={urgentAction}
            >
              {title && (
                <h2
                  id="modal-title"
                  className={cn(
                    'pr-8',
                    highContrast
                      ? 'text-black font-bold text-xl'
                      : urgentAction
                        ? 'text-red-800 font-bold text-lg'
                        : kitchenMode
                          ? 'text-gray-900 font-semibold text-lg drop-shadow-sm'
                          : 'text-lg font-semibold text-gray-900 dark:text-gray-100'
                  )}
                >
                  {title}
                </h2>
              )}
            </ModalHeader>
          )}

          {/* Modal content */}
          <div className="flex-1 overflow-y-auto scroll-touch">{children}</div>
        </div>
      </div>
    </div>
  );
};

const ModalHeader = React.forwardRef<HTMLDivElement, ModalHeaderProps>(
  (
    {
      className,
      onClose,
      showCloseButton = true,
      kitchenMode = false,
      highContrast = false,
      urgentAction = false,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        className={cn(
          'flex items-center justify-between p-4',
          // Kitchen environment optimizations
          highContrast
            ? 'border-b-4 border-black bg-gray-100'
            : urgentAction
              ? 'border-b-2 border-red-500 bg-red-50'
              : kitchenMode
                ? 'border-b-2 border-gray-300 bg-gray-50 shadow-sm'
                : 'border-b border-gray-200 dark:border-gray-700',
          className
        )}
        ref={ref}
        {...props}
      >
        <div className="flex-1 min-w-0">{children}</div>
        {showCloseButton && onClose && (
          <button
            onClick={onClose}
            className={cn(
              'ml-4 p-2 rounded-md transition-colors duration-200',
              'focus:outline-none focus:ring-2',
              // Kitchen environment close button optimizations
              highContrast
                ? 'text-black hover:bg-gray-200 focus:ring-black bg-white border-2 border-black'
                : urgentAction
                  ? 'text-red-700 hover:bg-red-100 focus:ring-red-500 bg-white border border-red-300'
                  : kitchenMode
                    ? 'text-gray-600 hover:bg-gray-200 focus:ring-blue-500 bg-white border border-gray-300 shadow-sm'
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 focus:ring-blue-500',
              // Enhanced touch target for kitchen use
              'min-h-[44px] min-w-[44px] touch-manipulation'
            )}
            aria-label="Close modal"
          >
            <svg
              className={cn('w-5 h-5', highContrast && 'w-6 h-6 font-bold')}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={highContrast ? 3 : 2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>
    );
  }
);

const ModalContent = React.forwardRef<HTMLDivElement, ModalContentProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        className={cn('p-4 text-gray-600 dark:text-gray-300', className)}
        ref={ref}
        {...props}
      />
    );
  }
);

const ModalFooter = React.forwardRef<HTMLDivElement, ModalFooterProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        className={cn(
          'flex items-center justify-end space-x-2 p-4',
          'border-t border-gray-200 dark:border-gray-700',
          // Mobile-friendly footer
          'flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

Modal.displayName = 'Modal';
ModalHeader.displayName = 'ModalHeader';
ModalContent.displayName = 'ModalContent';
ModalFooter.displayName = 'ModalFooter';

export { Modal, ModalHeader, ModalContent, ModalFooter };
