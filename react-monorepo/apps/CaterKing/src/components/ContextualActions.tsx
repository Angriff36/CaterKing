import React, { useState } from 'react';
import {
  MoreVertical,
  Plus,
  Edit3,
  Share2,
  Download,
  Archive,
  Trash2,
} from 'lucide-react';

interface Action {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  shortcut?: string;
  description?: string;
}

interface ContextualActionsProps {
  primaryActions?: Action[];
  secondaryActions?: Action[];
  moreActions?: Action[];
  layout?: 'horizontal' | 'vertical' | 'compact';
  showLabels?: boolean;
  className?: string;
}

const ContextualActions: React.FC<ContextualActionsProps> = ({
  primaryActions = [],
  secondaryActions = [],
  moreActions = [],
  layout = 'horizontal',
  showLabels = true,
  className = '',
}) => {
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const getButtonStyles = (
    variant: Action['variant'] = 'secondary',
    isPrimary = false
  ) => {
    const baseStyles = `
      flex items-center gap-2 px-3 py-2 rounded-lg font-medium transition-all duration-200
      focus:outline-none focus:ring-2 focus:ring-offset-2 transform hover:scale-105 active:scale-95
      disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
    `;

    switch (variant) {
      case 'primary':
        return `${baseStyles} bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 shadow-lg`;
      case 'danger':
        return `${baseStyles} bg-red-600 text-white hover:bg-red-700 focus:ring-red-500`;
      default:
        return `${baseStyles} ${
          isPrimary
            ? 'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-500'
            : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-blue-500'
        }`;
    }
  };

  const renderAction = (action: Action, showLabel = true, className = '') => (
    <button
      key={action.id}
      onClick={action.onClick}
      disabled={action.disabled}
      className={`${getButtonStyles(action.variant)} ${className}`}
      title={action.description || action.label}
      aria-label={action.description || action.label}
    >
      {action.icon}
      {showLabel && (
        <span className={layout === 'compact' ? 'hidden sm:inline' : ''}>
          {action.label}
        </span>
      )}
      {action.shortcut && showLabels && (
        <kbd className="ml-2 px-1 py-0.5 text-xs bg-black/10 rounded">
          {action.shortcut}
        </kbd>
      )}
    </button>
  );

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Primary Actions */}
      <div
        className={`flex items-center ${layout === 'vertical' ? 'flex-col' : 'gap-2'}`}
      >
        {primaryActions.map(action =>
          renderAction(
            action,
            showLabels,
            layout === 'compact' ? 'text-sm' : ''
          )
        )}
      </div>

      {/* Secondary Actions */}
      {secondaryActions.length > 0 && (
        <>
          {primaryActions.length > 0 && (
            <div className="w-px h-6 bg-gray-300" aria-hidden="true" />
          )}
          <div
            className={`flex items-center ${layout === 'vertical' ? 'flex-col' : 'gap-2'}`}
          >
            {secondaryActions.map(action =>
              renderAction(
                action,
                showLabels && layout !== 'compact',
                'text-sm'
              )
            )}
          </div>
        </>
      )}

      {/* More Actions Menu */}
      {moreActions.length > 0 && (
        <div className="relative">
          <button
            onClick={() => setShowMoreMenu(!showMoreMenu)}
            className={getButtonStyles('secondary')}
            aria-label="More actions"
            aria-expanded={showMoreMenu}
            aria-haspopup="true"
          >
            <MoreVertical className="w-4 h-4" />
            {showLabels && layout !== 'compact' && <span>More</span>}
          </button>

          {showMoreMenu && (
            <div className="absolute top-full right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
              <div className="p-2" role="menu">
                {moreActions.map(action => (
                  <button
                    key={action.id}
                    onClick={() => {
                      action.onClick();
                      setShowMoreMenu(false);
                    }}
                    disabled={action.disabled}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2 text-left rounded-lg
                      transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500
                      ${
                        action.variant === 'danger'
                          ? 'text-red-700 hover:bg-red-50'
                          : 'text-gray-700 hover:bg-gray-100'
                      }
                      disabled:opacity-50 disabled:cursor-not-allowed
                    `}
                    role="menuitem"
                  >
                    {action.icon}
                    <div className="flex-1">
                      <div className="font-medium">{action.label}</div>
                      {action.description && (
                        <div className="text-xs text-gray-500">
                          {action.description}
                        </div>
                      )}
                    </div>
                    {action.shortcut && (
                      <kbd className="text-xs text-gray-500">
                        {action.shortcut}
                      </kbd>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Example usage component showing contextual actions for different pages
export const useContextualActions = (currentPath: string, context: any) => {
  const getActionsForPath = (
    path: string
  ): {
    primary: Action[];
    secondary: Action[];
    more: Action[];
  } => {
    switch (path) {
      case 'input':
        return {
          primary: [
            {
              id: 'create-list',
              label: 'Create List',
              icon: <Plus className="w-4 h-4" />,
              onClick: () => context?.onCreateList?.(),
              variant: 'primary',
              shortcut: 'Ctrl+N',
            },
          ],
          secondary: [
            {
              id: 'upload-file',
              label: 'Upload File',
              icon: <Upload className="w-4 h-4" />,
              onClick: () => context?.onUploadFile?.(),
              description: 'Import from CSV, Excel, or image',
            },
          ],
          more: [
            {
              id: 'clear-form',
              label: 'Clear Form',
              icon: <Trash2 className="w-4 h-4" />,
              onClick: () => context?.onClearForm?.(),
              variant: 'danger',
            },
          ],
        };

      case 'events':
        return {
          primary: [
            {
              id: 'new-event',
              label: 'New Event',
              icon: <Plus className="w-4 h-4" />,
              onClick: () => context?.onCreateEvent?.(),
              variant: 'primary',
              shortcut: 'Ctrl+N',
            },
          ],
          secondary: [
            {
              id: 'filter-events',
              label: 'Filter',
              icon: <Search className="w-4 h-4" />,
              onClick: () => context?.onToggleFilter?.(),
            },
            {
              id: 'export-events',
              label: 'Export',
              icon: <Download className="w-4 h-4" />,
              onClick: () => context?.onExport?.(),
            },
          ],
          more: [
            {
              id: 'archive-completed',
              label: 'Archive Completed',
              icon: <Archive className="w-4 h-4" />,
              onClick: () => context?.onArchiveCompleted?.(),
            },
          ],
        };

      case 'recipes':
        return {
          primary: [
            {
              id: 'new-recipe',
              label: 'New Recipe',
              icon: <Plus className="w-4 h-4" />,
              onClick: () => context?.onCreateRecipe?.(),
              variant: 'primary',
              shortcut: 'Ctrl+N',
            },
          ],
          secondary: [
            {
              id: 'search-recipes',
              label: 'Search',
              icon: <Search className="w-4 h-4" />,
              onClick: () => context?.onFocusSearch?.(),
              shortcut: 'Ctrl+F',
            },
          ],
          more: [
            {
              id: 'import-recipes',
              label: 'Import Recipes',
              icon: <Download className="w-4 h-4" />,
              onClick: () => context?.onImportRecipes?.(),
            },
            {
              id: 'recipe-categories',
              label: 'Manage Categories',
              icon: <Edit3 className="w-4 h-4" />,
              onClick: () => context?.onManageCategories?.(),
            },
          ],
        };

      default:
        return { primary: [], secondary: [], more: [] };
    }
  };

  return getActionsForPath(currentPath);
};

export default ContextualActions;
