import React from 'react';
import { ChevronRight, Home } from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  path: string;
  icon?: React.ReactNode;
}

interface BreadcrumbNavigationProps {
  items: BreadcrumbItem[];
  onNavigate: (path: string) => void;
  className?: string;
  showHome?: boolean;
  maxItems?: number;
}

const BreadcrumbNavigation: React.FC<BreadcrumbNavigationProps> = ({
  items,
  onNavigate,
  className = '',
  showHome = true,
  maxItems = 4,
}) => {
  // Truncate breadcrumbs if too many
  const displayItems =
    items.length > maxItems
      ? [
          items[0],
          { label: '...', path: '', icon: null },
          ...items.slice(-(maxItems - 2)),
        ]
      : items;

  return (
    <nav
      aria-label="Breadcrumb navigation"
      className={`flex items-center gap-1 text-sm ${className}`}
      role="navigation"
    >
      {/* Home link */}
      {showHome && (
        <>
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-1 px-2 py-1 text-gray-500 hover:text-gray-700 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Go to dashboard"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">Home</span>
          </button>
          {items.length > 0 && (
            <ChevronRight
              className="w-4 h-4 text-gray-400"
              aria-hidden="true"
            />
          )}
        </>
      )}

      {/* Breadcrumb items */}
      <ol className="flex items-center gap-1">
        {displayItems.map((item, index) => {
          const isLast = index === displayItems.length - 1;
          const isEllipsis = item.label === '...';

          return (
            <li key={index} className="flex items-center gap-1">
              {isEllipsis ? (
                <span className="px-2 py-1 text-gray-400" aria-hidden="true">
                  ...
                </span>
              ) : (
                <button
                  onClick={() => !isLast && onNavigate(item.path)}
                  disabled={isLast}
                  className={`
                    flex items-center gap-1 px-2 py-1 rounded transition-colors
                    focus:outline-none focus:ring-2 focus:ring-blue-500
                    ${
                      isLast
                        ? 'text-gray-900 font-medium cursor-default'
                        : 'text-gray-500 hover:text-gray-700'
                    }
                  `}
                  aria-current={isLast ? 'page' : undefined}
                  aria-label={
                    isLast
                      ? `Current page: ${item.label}`
                      : `Navigate to ${item.label}`
                  }
                >
                  {item.icon && (
                    <span className="flex-shrink-0">{item.icon}</span>
                  )}
                  <span className="truncate max-w-32 sm:max-w-none">
                    {item.label}
                  </span>
                </button>
              )}

              {!isLast && !isEllipsis && (
                <ChevronRight
                  className="w-4 h-4 text-gray-400"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default BreadcrumbNavigation;
