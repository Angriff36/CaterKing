import React from 'react';
import {
  Package,
  AlertTriangle,
  CheckCircle,
  Users,
  Settings,
  RefreshCw,
  Split,
  Merge,
  User,
  TrendingUp,
  Plus,
  X,
} from 'lucide-react';
import { GroupedItem, TeamMember, Recipe } from '@react-monorepo/shared/types';
import { upsertBulkAssignment } from '../services/assignments';
import { findBestRecipeMatch } from '@react-monorepo/shared/utils';
import RecipeTooltip from './RecipeTooltip';
import { useBulkAssignmentSync } from '../features/bulk-assignments/useBulkAssignmentSync';

interface CombinedListProps {
  groupedItems: GroupedItem[];
  recipes?: Recipe[];
  onUpdateGrouping: (items: GroupedItem[]) => void;
  onRecipeClick?: (recipeId: string) => void;
  onCreateRecipe?: (
    recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>
  ) => void;
  teamMembers?: TeamMember[];
}

const CombinedList: React.FC<CombinedListProps> = ({
  groupedItems,
  recipes = [],
  onUpdateGrouping,
  onRecipeClick,
  onCreateRecipe,
  teamMembers = [],
}) => {
  const [selectedItems, setSelectedItems] = React.useState(new Set<number>());
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [pendingAssign, setPendingAssign] = React.useState<{
    groupIndex: number;
    workerId: string;
  } | null>(null);
  const [selectedAssignees, setSelectedAssignees] = React.useState<
    Record<number, string>
  >({});

  useBulkAssignmentSync({
    groupedItems,
    onUpdateGrouping,
    setSelectedAssignees,
  });

  const toggleItemSelection = (index: number) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(index)) newSelection.delete(index);
    else newSelection.add(index);
    setSelectedItems(newSelection);
  };

  const mergeSelectedItems = () => {
    const indices = Array.from(selectedItems).sort((a, b) => a - b);
    if (indices.length < 2) return;

    const base = groupedItems[indices[0]];
    const others = indices.slice(1).map(i => groupedItems[i]);

    // Prevent merging items with the same normalized name
    const allNormalizedNames = [
      base.normalizedName,
      ...others.map(o => o.normalizedName),
    ];
    const uniqueNames = new Set(allNormalizedNames);

    if (uniqueNames.size === 1) {
      // Same items - simple quantity merge
      const merged: GroupedItem = {
        ...base,
        items: base.items.concat(...others.map(o => o.items)),
        totalQuantity:
          base.totalQuantity + others.reduce((s, o) => s + o.totalQuantity, 0),
      };

      const newGroups = groupedItems.filter((_, idx) => !indices.includes(idx));
      newGroups.splice(indices[0], 0, merged);
      onUpdateGrouping(newGroups);
      setSelectedItems(new Set());
    } else {
      // Different items - cannot merge
      alert(
        'Cannot merge different ingredients. Please select items with the same name.'
      );
      setSelectedItems(new Set());
    }
  };

  const removeItemFromGroup = (groupIndex: number, itemIndex: number) => {
    const group = groupedItems[groupIndex];
    if (!group || group.items.length <= 1) return; // Don't remove if it's the last item

    const newItems = group.items.filter((_, idx) => idx !== itemIndex);
    const newTotalQuantity = newItems.reduce(
      (sum, item) => sum + item.quantity,
      0
    );

    const updatedGroup: GroupedItem = {
      ...group,
      items: newItems,
      totalQuantity: newTotalQuantity,
    };

    const newGroups = [...groupedItems];
    newGroups[groupIndex] = updatedGroup;
    onUpdateGrouping(newGroups);
  };

  const splitItem = (groupIndex: number) => {
    // Split the group into individual items
    const group = groupedItems[groupIndex];
    if (!group || group.items.length <= 1) return;

    const newGroups = groupedItems.filter((_, idx) => idx !== groupIndex);

    // Create separate groups for each item
    group.items.forEach(item => {
      const singleItemGroup: GroupedItem = {
        ...group,
        items: [item],
        totalQuantity: item.quantity,
        normalizedName: item.name?.toLowerCase().trim() || 'unnamed',
        confidence: 1.0, // Single items have perfect confidence
      };
      newGroups.push(singleItemGroup);
    });

    onUpdateGrouping(newGroups);
  };

  const assignWorkerToBulkPrep = async (
    workerId: string,
    groupIndex: number
  ) => {
    const nextGroups = groupedItemsRef.current.map((group, index) =>
      index === groupIndex
        ? {
            ...group,
            items: group.items.map(item => ({ ...item, assignedTo: workerId })),
          }
        : group,
    );

    groupedItemsRef.current = nextGroups;
    onUpdateGrouping(nextGroups);
    setSelectedAssignees(prev => ({ ...prev, [groupIndex]: workerId }));
    setPendingAssign(null);

    const targetGroup = nextGroups[groupIndex];

    try {
      const groupKey = `${targetGroup.normalizedName}::${targetGroup.unit}`;
      await upsertBulkAssignment(
        groupKey,
        targetGroup.items,
        workerId,
        null
      );
    } catch (e) {
      console.debug(
        '[CombinedList] Persisting bulk assignment failed; keeping local state only.',
        e
      );
    }
  };

  const confirmPendingAssign = () => {
    if (!pendingAssign) return;
    assignWorkerToBulkPrep(pendingAssign.workerId, pendingAssign.groupIndex);
  };

  const cancelPendingAssign = () => {
    setPendingAssign(null);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-100 text-green-700';
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  const getConfidenceIcon = (confidence: number) => {
    if (confidence >= 0.8) return <CheckCircle className="w-3 h-3" />;
    if (confidence >= 0.6) return <AlertTriangle className="w-3 h-3" />;
    return <AlertTriangle className="w-3 h-3" />;
  };

  const formatQuantity = (quantity: number, unit: string) =>
    `${quantity} ${unit}${quantity !== 1 ? 's' : ''}`;

  const lowConfidenceItems = groupedItems
    .filter(g => g.confidence < 0.8)
    .flatMap(g => g.items);

  if (groupedItems.length === 0) {
    return (
      <div className="text-center py-16">
        <TrendingUp className="w-16 h-16 mx-auto mb-4 text-gray-300" />
        <h3 className="text-xl font-semibold text-gray-600 mb-2">
          No combinations available yet
        </h3>
        <p className="text-gray-500 mb-6">
          Create multiple prep lists or events to see smart combination
          opportunities
        </p>
        <button
          onClick={() => (window.location.hash = '#input')}
          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" /> Create Your First Prep List
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Smart Ingredient Combinations
        </h2>
        <p className="text-gray-600">
          We found {groupedItems.length} opportunities to bulk prep ingredients
          across your lists
        </p>
      </div>

      <div className="bg-white rounded-lg p-4 border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-gray-900 flex items-center gap-2">
            <Settings className="w-4 h-4" />
            🔧 Advanced Grouping Controls
          </h3>
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            {showAdvanced ? '🔼 Hide' : '🔽 Show'} Advanced
          </button>
        </div>

        {showAdvanced && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  mergeSelectedItems();
                }}
                disabled={selectedItems.size < 2}
                className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                type="button"
              >
                <Merge className="w-4 h-4" />
                🔗 Combine Selected ({selectedItems.size})
              </button>
              <button
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedItems(new Set());
                }}
                className="flex items-center gap-2 px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
                type="button"
              >
                <RefreshCw className="w-4 h-4" />
                🔄 Clear Selection
              </button>
            </div>

            {lowConfidenceItems.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-medium text-yellow-800 mb-2">
                  ⚠️ Please double-check these groupings
                </h4>
                <div className="space-y-1">
                  {lowConfidenceItems.map((item, idx) => {
                    const matchedRecipe = findBestRecipeMatch(
                      item.name,
                      recipes
                    );
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="flex-1 text-sm">
                          <span className="font-medium">
                            {item.sourceList}:
                          </span>{' '}
                          {item.quantity} {item.unit}{' '}
                          <RecipeTooltip
                            recipe={matchedRecipe || undefined}
                            ingredient={item.name}
                            onCreateRecipe={ingredientName => {
                              if (
                                typeof window !== 'undefined' &&
                                !window.confirm(
                                  `Create recipe for "${ingredientName}"?`
                                )
                              )
                                return;
                              if (onCreateRecipe) {
                                onCreateRecipe({
                                  name: ingredientName,
                                  description: `Auto-created recipe for ${ingredientName}`,
                                  ingredients: [],
                                  instructions: [],
                                  yield: '1 batch',
                                  difficulty: 'medium',
                                  tags: [],
                                });
                              } else if (onRecipeClick) {
                                onRecipeClick('');
                              } else if (typeof window !== 'undefined') {
                                window.alert(
                                  `Please create a recipe for ${ingredientName} in the Recipes tab.`
                                );
                              }
                            }}
                            onViewFullRecipe={recipe =>
                              onRecipeClick?.(recipe.id)
                            }
                          >
                            <span
                              className={`${matchedRecipe ? 'text-blue-600 hover:text-blue-800 underline cursor-pointer' : ''}`}
                            >
                              {item.name}
                            </span>
                          </RecipeTooltip>
                          {item.notes && (
                            <span className="text-gray-400">
                              {' '}
                              ({item.notes})
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div
        role="region"
        aria-label="Combined ingredients list"
        aria-describedby="combined-list-instructions"
      >
        <div id="combined-list-instructions" className="sr-only">
          Combined ingredients list. Use arrow keys to navigate, Space to select
          items, Ctrl+A to select all, Ctrl+M to merge selected items, Delete to
          split items. {groupedItems.length} items total.
        </div>

        {groupedItems.map((group, index) => (
          <div
            key={index}
            data-keyboard-nav
            tabIndex={0}
            className={`border rounded-lg p-4 hover:shadow-sm transition-all ${selectedItems.has(index) ? 'border-blue-500 bg-blue-50' : 'border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2`}
            onKeyDown={e => {
              switch (e.key) {
                case ' ':
                  e.preventDefault();
                  toggleItemSelection(index);
                  break;
                case 'Enter':
                  e.preventDefault();
                  break;
                case 'Delete':
                case 'Backspace':
                  e.preventDefault();
                  if (group.items.length > 1) splitItem(index);
                  break;
              }
            }}
            onClick={() => toggleItemSelection(index)}
            role="option"
            aria-selected={selectedItems.has(index)}
            aria-label={`${group.normalizedName}, ${group.totalQuantity} ${group.unit} from ${group.items.length} sources`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                <input
                  type="checkbox"
                  checked={selectedItems.has(index)}
                  onChange={() => toggleItemSelection(index)}
                  className="mt-1 w-4 h-4 text-blue-600"
                  tabIndex={-1}
                  aria-label={`Select ${group.normalizedName}`}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Package className="w-4 h-4 text-gray-600" />
                    <RecipeTooltip
                      recipe={
                        findBestRecipeMatch(group.normalizedName, recipes) ||
                        undefined
                      }
                      ingredient={group.normalizedName}
                      onCreateRecipe={ingredientName => {
                        if (
                          typeof window !== 'undefined' &&
                          !window.confirm(
                            `Create recipe for "${ingredientName}"?`
                          )
                        )
                          return;
                        if (onCreateRecipe) {
                          onCreateRecipe({
                            name: ingredientName,
                            description: `Auto-created recipe for ${ingredientName}`,
                            ingredients: [],
                            instructions: [],
                            yield: '1 batch',
                            difficulty: 'medium',
                            tags: [],
                          });
                        } else if (onRecipeClick) {
                          onRecipeClick('');
                        } else if (typeof window !== 'undefined') {
                          window.alert(
                            `Please create a recipe for ${ingredientName} in the Recipes tab.`
                          );
                        }
                      }}
                      onViewFullRecipe={recipe => onRecipeClick?.(recipe.id)}
                    >
                      <h3
                        className={`font-medium text-gray-900 capitalize ${findBestRecipeMatch(group.normalizedName, recipes) ? 'text-blue-600 hover:text-blue-800 cursor-pointer' : ''}`}
                      >
                        {group.normalizedName}
                      </h3>
                    </RecipeTooltip>
                    <div
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getConfidenceColor(group.confidence)}`}
                    >
                      {getConfidenceIcon(group.confidence)}
                      {Math.round(group.confidence * 100)}% match
                    </div>
                  </div>

                  <div className="text-lg font-semibold text-blue-600 mb-3">
                    {formatQuantity(group.totalQuantity, group.unit)}
                  </div>

                  <div className="mb-3 p-2 bg-green-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-green-800 flex items-center gap-2">
                        <User className="w-4 h-4" />
                        👨‍🍳 Assign Bulk Prep to:
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedAssignees[index] || ''}
                          onChange={e => {
                            const val = e.target.value;
                            if (!val) {
                              setSelectedAssignees(prev => {
                                const copy = { ...prev };
                                delete copy[index];
                                return copy;
                              });
                              return;
                            }
                            setPendingAssign({
                              groupIndex: index,
                              workerId: val,
                            });
                            setSelectedAssignees(prev => ({
                              ...prev,
                              [index]: val,
                            }));
                          }}
                          className="text-sm border border-gray-300 rounded px-2 py-1"
                          aria-label={`Assign bulk prep for ${group.normalizedName}`}
                        >
                          <option value="">👤 Select team member...</option>
                          {teamMembers
                            .filter(m => m.availability === 'available')
                            .map(member => (
                              <option key={member.id} value={member.id}>
                                {member.name} ({member.role})
                              </option>
                            ))}
                        </select>
                        {pendingAssign && pendingAssign.groupIndex === index ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={e => {
                                e.preventDefault();
                                e.stopPropagation();
                                confirmPendingAssign();
                              }}
                              className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                              type="button"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={e => {
                                e.preventDefault();
                                e.stopPropagation();
                                cancelPendingAssign();
                                setSelectedAssignees(prev => {
                                  const copy = { ...prev };
                                  delete copy[index];
                                  return copy;
                                });
                              }}
                              className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
                              type="button"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Users className="w-3 h-3" />{' '}
                      <span>
                        From {group.items.length} source
                        {group.items.length !== 1 ? 's' : ''}:
                      </span>
                    </div>
                    {group.items.map((item, itemIndex) => {
                      const itemRecipe = findBestRecipeMatch(
                        item.name,
                        recipes
                      );
                      return (
                        <div
                          key={itemIndex}
                          className="ml-5 text-xs text-gray-500 flex items-center justify-between"
                        >
                          <div className="flex-1">
                            <span className="font-medium">
                              {item.sourceList}:
                            </span>{' '}
                            {item.quantity} {item.unit}{' '}
                            <RecipeTooltip
                              recipe={itemRecipe || undefined}
                              ingredient={item.name}
                              onCreateRecipe={ingredientName => {
                                if (
                                  typeof window !== 'undefined' &&
                                  !window.confirm(
                                    `Create recipe for "${ingredientName}"?`
                                  )
                                )
                                  return;
                                if (onCreateRecipe) {
                                  onCreateRecipe({
                                    name: ingredientName,
                                    description: `Auto-created recipe for ${ingredientName}`,
                                    ingredients: [],
                                    instructions: [],
                                    yield: '1 batch',
                                    difficulty: 'medium',
                                    tags: [],
                                  });
                                } else if (onRecipeClick) {
                                  onRecipeClick('');
                                } else if (typeof window !== 'undefined') {
                                  window.alert(
                                    `Please create a recipe for ${ingredientName} in the Recipes tab.`
                                  );
                                }
                              }}
                              onViewFullRecipe={recipe =>
                                onRecipeClick?.(recipe.id)
                              }
                            >
                              <span
                                className={`${itemRecipe ? 'text-blue-500 hover:text-blue-700 cursor-pointer underline' : ''}`}
                              >
                                {item.name}
                              </span>
                            </RecipeTooltip>
                            {item.notes && (
                              <span className="text-gray-400">
                                {' '}
                                ({item.notes})
                              </span>
                            )}
                          </div>
                          {group.items.length > 1 && (
                            <button
                              onClick={e => {
                                e.preventDefault();
                                e.stopPropagation();
                                removeItemFromGroup(index, itemIndex);
                              }}
                              className="ml-2 p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                              title={`Remove ${item.name} from this group`}
                              aria-label={`Remove ${item.name} from group`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {group.items.length > 1 && (
                <button
                  onClick={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    splitItem(index);
                  }}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-red-600 hover:text-red-700 border border-red-200 rounded ml-2"
                  aria-label={`Split ${group.normalizedName} into separate items`}
                  tabIndex={-1}
                >
                  <Split className="w-3 h-3" />
                  ✂️ Separate
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Subscribe to remote assignment changes so all users see updates */}

        {groupedItems.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Package className="w-12 h-12 mx-auto mb-2 text-gray-300" />
            <p>🤔 No items to combine yet</p>
            <p className="text-sm mt-1">
              Add some prep lists or events to see smart grouping in action!
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
        <div className="font-medium mb-1">⌨️ Keyboard Shortcuts:</div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>↑↓ Navigate items</div>
          <div>Space Select/deselect</div>
          <div>Ctrl+A Select all</div>
          <div>Ctrl+M Merge selected</div>
          <div>Delete Split item</div>
          <div>Esc Clear selection</div>
        </div>
      </div>
    </div>
  );
};

export default CombinedList;
