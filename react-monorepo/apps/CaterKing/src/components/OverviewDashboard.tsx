import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@react-monorepo/ui';
import { CheckCircle, Clock, Users, Calendar, TrendingUp, AlertTriangle, Eye, Maximize2, CheckSquare, Combine, UserCheck, X, ChevronDown, ChevronUp } from 'lucide-react';
import { Progress } from '@react-monorepo/ui';
import { usePrepListManagerContext } from '../contexts/PrepListManagerContext';
import { useCompany } from '../contexts/CompanyContext';
import { DatabaseService } from '../services/database';
import { useToast } from '../hooks/useToast';
import { findRecipeLinks, formatInstructionWithRecipeLink } from '@react-monorepo/shared/utils';
import type { Event, Dish, PrepTask, Employee, TaskAssignment } from '../App';

interface DashboardProps {
  events: any[];
  dishes: any[];
  prepTasks: any[];
  employees: any[];
  taskAssignments: any[];
  setCurrentView?: (view: string) => void;
  companyId?: string;
  userId?: string;
  createTaskAssignment?: (assignment: any, companyId: string, userId: string) => Promise<any>;
  updateTaskAssignment?: (assignmentId: string, updates: any, userId: string) => Promise<boolean>;
  deleteTaskAssignment?: (taskId: string, eventId: string, dishId: string) => Promise<boolean>;
  recipes?: any[];
  onRecipeClick?: (recipeId: string) => void;
  prepListItems?: any[];
}

interface PrepListWithTasks {
  prepListId: string;
  prepListName: string;
  prepListDate?: string;
  dishes: Array<{
    dishId: string;
    dishName: string;
    quantity?: number;
    category?: string;
    tasks: Array<{
      taskId: string;
      taskName: string;
      taskDescription?: string;
      estimatedMinutes: number;
      skillLevel: string;
      status: 'available' | 'claimed' | 'in-progress' | 'completed';
      assignedTo?: string;
      prepListItemId?: string;
      combinableWith?: string[];
      combinableCount?: number;
    }>;
  }>;
}

export function OverviewDashboard({ 
  events = [], 
  dishes = [], 
  prepTasks = [], 
  employees = [], 
  taskAssignments = [],
  setCurrentView,
  companyId,
  userId,
  createTaskAssignment,
  updateTaskAssignment,
  deleteTaskAssignment,
  recipes = [],
  onRecipeClick,
  prepListItems = [],
}: DashboardProps) {
  const { activePrepLists } = usePrepListManagerContext();
  const { currentCompany } = useCompany();
  const { showToast } = useToast();
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [isCombining, setIsCombining] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expandedPrepLists, setExpandedPrepLists] = useState<Set<string>>(new Set());

  const togglePrepList = (prepListId: string) => {
    setExpandedPrepLists(prev => {
      const newSet = new Set(prev);
      if (newSet.has(prepListId)) {
        newSet.delete(prepListId);
      } else {
        newSet.add(prepListId);
      }
      return newSet;
    });
  };

  const expandAll = () => {
    setExpandedPrepLists(new Set(prepListsWithTasks.map(p => p.prepListId)));
  };

  const collapseAll = () => {
    setExpandedPrepLists(new Set());
  };

  // Find combinable tasks across all prep lists
  const combinableTasks = useMemo(() => {
    const taskGroups = new Map<string, Array<{ task: PrepTask; prepListId: string; dishId: string }>>();
    
    // Guard against undefined prepTasks
    if (!prepTasks || !Array.isArray(prepTasks)) {
      return taskGroups;
    }
    
    prepTasks.forEach(task => {
      const taskInstruction = task.instruction || task.name || '';
      if (!taskInstruction || taskInstruction.trim() === '' || taskInstruction.trim() === 'Unnamed Task') {
        return;
      }
      
      if (taskInstruction.trim().startsWith('Combined:')) {
        return; // Skip already-combined tasks
      }
      
      const taskStatus = (task as any).status || task.status;
      if (taskStatus === 'completed') {
        return; // Skip completed tasks
      }
      
      const key = taskInstruction.trim().toLowerCase();
      if (!taskGroups.has(key)) {
        taskGroups.set(key, []);
      }
      
      const prepListItemId = (task as any).prep_list_item_id || (task as any).prepListItemId;
      const prepListItem = prepListItems.find(item => item.id === prepListItemId);
      const prepListId = prepListItem?.prep_list_id;
      
      taskGroups.get(key)!.push({
        task,
        prepListId: prepListId || '',
        dishId: prepListItemId || ''
      });
    });
    
    return taskGroups;
  }, [prepTasks, prepListItems, refreshKey]);

  // Get combinable color based on task name and count
  const getCombinableColor = (taskName: string, combinableCount: number) => {
    if (combinableCount <= 1) return '';
    
    const hash = taskName.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    const colors = [
      'bg-yellow-50 border-yellow-200',
      'bg-green-50 border-green-200',
      'bg-blue-50 border-blue-200',
      'bg-purple-50 border-purple-200',
      'bg-pink-50 border-pink-200',
      'bg-indigo-50 border-indigo-200',
    ];
    
    return colors[Math.abs(hash) % colors.length];
  };

  // Build prep lists with tasks structure
  const prepListsWithTasks = useMemo(() => {
    const result: PrepListWithTasks[] = [];
    
    // Guard against undefined arrays
    if (!activePrepLists || !Array.isArray(activePrepLists) || 
        !prepListItems || !Array.isArray(prepListItems) || 
        !prepTasks || !Array.isArray(prepTasks)) {
      return result;
    }
    
    activePrepLists.forEach(prepList => {
      const listItems = prepListItems.filter(item => item.prep_list_id === prepList.id);
      const dishMap = new Map<string, PrepListWithTasks['dishes'][0]>();
      
      listItems.forEach(item => {
        const dishId = item.id;
        const dishName = item.dish_name || 'Unnamed Dish';
        
        // Find all tasks for this prep list item
        const itemTasks = prepTasks.filter(task => {
          const taskPrepListItemId = (task as any).prep_list_item_id || (task as any).prepListItemId;
          return taskPrepListItemId === item.id;
        });
        
        if (itemTasks.length === 0) return; // Skip dishes with no tasks
        
        const tasks = itemTasks.map(task => {
          const taskInstruction = task.instruction || task.name || 'Unnamed Task';
          const taskKey = taskInstruction.trim().toLowerCase();
          const combinableGroup = combinableTasks.get(taskKey);
          const combinableCount = combinableGroup?.length || 0;
          
          // Find task assignment
          const assignment = taskAssignments.find(a => a.taskId === task.id);
          const taskStatus = assignment 
            ? (assignment.status === 'pending' ? 'claimed' : assignment.status as any)
            : 'available';
          
          return {
            taskId: task.id,
            taskName: taskInstruction,
            taskDescription: task.description,
            estimatedMinutes: task.estimatedMinutes || 30,
            skillLevel: task.skillLevel || 'beginner',
            status: taskStatus,
            assignedTo: assignment?.employeeId,
            prepListItemId: item.id,
            combinableCount,
            combinableWith: combinableGroup?.map(inst => inst.task.id) || []
          };
        });
        
        if (!dishMap.has(dishId)) {
          dishMap.set(dishId, {
            dishId,
            dishName,
            quantity: item.serving_count || 1,
            category: item.category || 'prep-only',
            tasks: []
          });
        }
        
        dishMap.get(dishId)!.tasks.push(...tasks);
      });
      
      if (dishMap.size > 0) {
        result.push({
          prepListId: prepList.id,
          prepListName: prepList.name || 'Unnamed Prep List',
          prepListDate: prepList.event_date || prepList.created_at,
          dishes: Array.from(dishMap.values())
        });
      }
    });
    
    return result.sort((a, b) => {
      const dateA = a.prepListDate ? new Date(a.prepListDate).getTime() : 0;
      const dateB = b.prepListDate ? new Date(b.prepListDate).getTime() : 0;
      return dateB - dateA; // Most recent first
    });
  }, [activePrepLists, prepListItems, prepTasks, taskAssignments, combinableTasks, refreshKey]);

  // Calculate stats
  const totalTasks = prepListsWithTasks.reduce((sum, list) => 
    sum + list.dishes.reduce((dSum, dish) => dSum + dish.tasks.length, 0), 0
  );
  const completedTasks = prepListsWithTasks.reduce((sum, list) => 
    sum + list.dishes.reduce((dSum, dish) => 
      dSum + dish.tasks.filter(t => t.status === 'completed').length, 0
    ), 0
  );
  const availableTasks = prepListsWithTasks.reduce((sum, list) => 
    sum + list.dishes.reduce((dSum, dish) => 
      dSum + dish.tasks.filter(t => t.status === 'available').length, 0
    ), 0
  );
  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  // Task management functions
  const claimTask = async (taskId: string, prepListId: string, dishId: string, employeeId?: string) => {
    const targetEmployee = employeeId || selectedEmployee;
    if (!targetEmployee) {
      showToast('error', 'Error', 'Please select an employee first');
      return;
    }

    // Find the event linked to this prep list (if any)
    const event = events.find(e => (e as any).prep_list_id === prepListId);
    
    // Find task assignment
    const existingAssignment = taskAssignments.find(a => a.taskId === taskId);
    if (existingAssignment) {
      showToast('warning', 'Already Assigned', 'This task is already assigned');
      return;
    }

    try {
      if (event && createTaskAssignment) {
        const eventDish = event.dishes.find(d => {
          const dish = dishes.find(dish => dish.id === d.dishId);
          const prepListItem = prepListItems.find(item => item.id === dishId);
          return dish?.name === prepListItem?.dish_name;
        });

        if (eventDish) {
          const result = await createTaskAssignment(
            {
              taskId,
              employeeId: targetEmployee,
              eventId: event.id,
              dishId: eventDish.dishId,
              quantity: eventDish.quantity || 1,
              status: 'pending',
            },
            companyId || '',
            userId || ''
          );

          if (result) {
            showToast('success', 'Task Claimed', 'Task has been assigned');
            setRefreshKey(prev => prev + 1);
          }
        } else {
          // Task assignment without event
          showToast('success', 'Task Claimed', 'Task has been assigned (no event linked)');
          setRefreshKey(prev => prev + 1);
        }
      } else {
        // Task assignment without event
        showToast('success', 'Task Claimed', 'Task has been assigned');
        setRefreshKey(prev => prev + 1);
      }
    } catch (error) {
      console.error('[OverviewDashboard] Failed to claim task:', error);
      showToast('error', 'Error', 'Failed to claim task');
    }
  };

  const updateTaskStatus = async (taskId: string, prepListId: string, dishId: string, status: 'completed' | 'in-progress') => {
    const assignment = taskAssignments.find(a => a.taskId === taskId);
    if (!assignment && updateTaskAssignment) {
      showToast('error', 'Error', 'Task assignment not found');
      return;
    }

    try {
      if (assignment && updateTaskAssignment) {
        await updateTaskAssignment(assignment.id, { status }, userId || '');
        showToast('success', 'Task Updated', `Task marked as ${status}`);
        setRefreshKey(prev => prev + 1);
      }
    } catch (error) {
      console.error('[OverviewDashboard] Failed to update task:', error);
      showToast('error', 'Error', 'Failed to update task');
    }
  };

  const handleCombineTasks = async (taskName: string, taskIds: string[]) => {
    if (taskIds.length <= 1) {
      showToast('warning', 'Cannot Combine', 'Need at least 2 tasks to combine');
      return;
    }

    setIsCombining(true);
    try {
      // Find the first task to use as template
      const firstTask = prepTasks.find(t => t.id === taskIds[0]);
      if (!firstTask) {
        showToast('error', 'Error', 'Task not found');
        return;
      }

      const prepListItemId = (firstTask as any).prep_list_item_id || (firstTask as any).prepListItemId;
      if (!prepListItemId) {
        showToast('error', 'Error', 'Cannot combine: prep list item not found');
        return;
      }

      // Create combined task
      const combinedTask = {
        id: crypto.randomUUID(),
        name: `Combined: ${taskName}`,
        instruction: `Combined: ${taskName}`,
        description: `Combined from ${taskIds.length} tasks`,
        estimatedMinutes: Math.max(...taskIds.map(id => {
          const task = prepTasks.find(t => t.id === id);
          return task?.estimatedMinutes || 30;
        })),
        prep_list_item_id: prepListItemId,
        company_id: currentCompany?.id || '',
        status: 'pending'
      };

      await DatabaseService.savePrepTask(combinedTask as any);

      // Mark original tasks as completed
      for (const taskId of taskIds) {
        const task = prepTasks.find(t => t.id === taskId);
        if (task) {
          await DatabaseService.updatePrepTask(taskId, { status: 'completed' } as any);
        }
      }

      showToast('success', 'Tasks Combined', `Successfully combined ${taskIds.length} tasks`);
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('[OverviewDashboard] Failed to combine tasks:', error);
      showToast('error', 'Error', 'Failed to combine tasks');
    } finally {
      setIsCombining(false);
    }
  };

  const getCategoryLabel = (category?: string) => {
    switch (category) {
      case 'finish-at-event': return 'Finish at Event';
      case 'finish-at-kitchen': return 'Finish at Kitchen';
      case 'drop-off': return 'Drop Off';
      default: return 'Prep Only';
    }
  };

  const getQuantityDisplay = (quantity?: number, category?: string) => {
    if (!quantity) return '1 Serving';
    return `${quantity} Serving${quantity !== 1 ? 's' : ''}`;
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* Header with Stats */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-foreground">Prep Lists Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Collapsible view of all prep lists
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Expand/Collapse All Buttons */}
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={expandAll}>
              Expand All
            </Button>
            <Button size="sm" variant="outline" onClick={collapseAll}>
              Collapse All
            </Button>
          </div>
          
          {employees.length > 0 && (
            <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
              <SelectTrigger className="w-[250px]">
                <UserCheck className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Select employee">
                  {selectedEmployee ? employees.find(e => e.id === selectedEmployee)?.name || 'Select employee' : 'Select employee'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {employees.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.name} {emp.role ? `(${emp.role})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Prep Lists</CardTitle>
            <Calendar className="h-4 w-4 text-kitchen-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{prepListsWithTasks.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
            <Clock className="h-4 w-4 text-kitchen-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTasks}</div>
            <p className="text-xs text-muted-foreground">{availableTasks} available</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-kitchen-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedTasks}</div>
            <Progress value={completionRate} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-kitchen-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completionRate.toFixed(0)}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Prep Lists Table - Full Screen */}
      <div className="flex-1 overflow-y-auto bg-white rounded-lg shadow-sm border">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="bg-gray-100 sticky top-0 z-10 border-b-2 border-gray-300">
              <tr>
                <th className="border-r border-gray-300 px-4 py-3 text-left font-bold text-sm text-gray-700 w-[12%]">Category</th>
                <th className="border-r border-gray-300 px-4 py-3 text-left font-bold text-sm text-gray-700 w-[15%]">Quantity/Unit</th>
                <th className="border-r border-gray-300 px-4 py-3 text-left font-bold text-sm text-gray-700 w-[20%]">Item</th>
                <th className="px-4 py-3 text-left font-bold text-sm text-gray-700">Special, Production Notes</th>
              </tr>
            </thead>
            <tbody>
              {prepListsWithTasks.map((prepList) => {
                const isExpanded = expandedPrepLists.has(prepList.prepListId);
                const totalTasks = prepList.dishes.reduce((sum, dish) => sum + dish.tasks.length, 0);
                const completedTasks = prepList.dishes.reduce((sum, dish) => 
                  sum + dish.tasks.filter(t => t.status === 'completed').length, 0
                );
                const progressPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
                
                return (
                <React.Fragment key={prepList.prepListId}>
                  {/* Prep List Header Row - Clickable to expand/collapse */}
                  <tr 
                    className="bg-gradient-to-r from-blue-50 to-blue-100 border-t-2 border-blue-200 cursor-pointer hover:from-blue-100 hover:to-blue-150 transition-colors"
                    onClick={() => togglePrepList(prepList.prepListId)}
                  >
                    <td colSpan={4} className="border-b border-gray-300 px-4 py-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="p-1 h-auto hover:bg-blue-200/50"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePrepList(prepList.prepListId);
                            }}
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-5 w-5 text-blue-700" />
                            ) : (
                              <ChevronUp className="h-5 w-5 text-blue-700" />
                            )}
                          </Button>
                          <Calendar className="h-5 w-5 text-blue-600" />
                          <span className="text-lg font-bold text-gray-800">{prepList.prepListName}</span>
                          {prepList.prepListDate && (
                            <span className="text-sm text-gray-600 font-medium">
                              {new Date(prepList.prepListDate).toLocaleDateString('en-US', { 
                                weekday: 'short', 
                                month: 'short', 
                                day: 'numeric', 
                                year: 'numeric' 
                              })}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-700">
                              {completedTasks}/{totalTasks} complete
                            </span>
                            <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-green-500 transition-all"
                                style={{ width: `${progressPercentage}%` }}
                              />
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-white border-blue-300 text-blue-700 font-semibold">
                            {totalTasks} tasks
                          </Badge>
                        </div>
                      </div>
                    </td>
                  </tr>
                  
                  {/* Dishes and Tasks - Show only if expanded */}
                  {isExpanded && prepList.dishes.map((dish) => (
                    <React.Fragment key={dish.dishId}>
                      {dish.tasks.map((task, taskIndex) => {
                        const isCompleted = task.status === 'completed';
                        const combinableColor = getCombinableColor(task.taskName, task.combinableCount || 0);
                        const hasCombinable = (task.combinableCount || 0) > 1;
                        const taskEmployee = task.assignedTo ? employees.find(e => e.id === task.assignedTo) : undefined;
                        
                        // Format task name with recipe links
                        const taskDisplay = task.taskName && recipes.length > 0
                          ? (() => {
                              const recipeLink = findRecipeLinks(task.taskName, recipes);
                              if (recipeLink.hasRecipe && recipeLink.recipeId) {
                                const recipe = recipes.find(r => r.id === recipeLink.recipeId);
                                return formatInstructionWithRecipeLink(
                                  task.taskName,
                                  recipeLink.recipeId,
                                  recipe?.name,
                                  onRecipeClick
                                );
                              }
                              return task.taskName;
                            })()
                          : task.taskName;

                        return (
                          <tr 
                            key={`${task.taskId}-${taskIndex}`}
                            className={`
                              hover:bg-gray-50 transition-colors
                              ${combinableColor}
                              ${hasCombinable ? 'border-l-4 border-l-yellow-500 bg-yellow-50/30' : ''}
                              ${isCompleted ? 'bg-green-50/50' : ''}
                              border-b border-gray-200
                            `}
                          >
                            {/* Category - Only show on first task of dish */}
                            <td className="border-r border-gray-200 px-4 py-3 align-top">
                              {taskIndex === 0 && (
                                <Badge 
                                  variant="outline" 
                                  className={`
                                    font-semibold text-xs
                                    ${dish.category === 'finish-at-event' ? 'bg-red-50 text-red-700 border-red-300' : ''}
                                    ${dish.category === 'finish-at-kitchen' ? 'bg-orange-50 text-orange-700 border-orange-300' : ''}
                                    ${dish.category === 'drop-off' ? 'bg-purple-50 text-purple-700 border-purple-300' : ''}
                                    ${!dish.category || dish.category === 'prep-only' ? 'bg-blue-50 text-blue-700 border-blue-300' : ''}
                                  `}
                                >
                                  {getCategoryLabel(dish.category)}
                                </Badge>
                              )}
                            </td>
                            
                            {/* Quantity/Unit - Only show on first task of dish */}
                            <td className="border-r border-gray-200 px-4 py-3 align-top">
                              {taskIndex === 0 && (
                                <div className="space-y-1">
                                  <div className="text-sm font-bold text-gray-800">P: {dish.quantity || 1} Serving</div>
                                  {/* Could add weight/volume here if available */}
                                </div>
                              )}
                            </td>
                            
                            {/* Item - Only show on first task of dish */}
                            <td className="border-r border-gray-200 px-4 py-3 align-top">
                              {taskIndex === 0 && (
                                <div className="font-bold text-base text-gray-900 uppercase tracking-wide">
                                  {dish.dishName}
                                </div>
                              )}
                            </td>
                            
                            {/* Special, Production Notes - All tasks shown */}
                            <td className="px-4 py-3 align-top">
                              <div className="flex items-start gap-3">
                                {/* Checkbox */}
                                <div className="flex-shrink-0 mt-0.5">
                                  {isCompleted ? (
                                    <CheckSquare className="h-5 w-5 text-green-600" />
                                  ) : (
                                    <input
                                      type="checkbox"
                                      checked={false}
                                      onChange={() => {
                                        if (task.status === 'available') {
                                          claimTask(task.taskId, prepList.prepListId, dish.dishId);
                                        } else if (task.status !== 'completed') {
                                          updateTaskStatus(task.taskId, prepList.prepListId, dish.dishId, 'completed');
                                        }
                                      }}
                                      className="cursor-pointer h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                  )}
                                </div>
                                
                                {/* Task Content */}
                                <div className="flex-1 min-w-0 space-y-2">
                                  {/* Task Name/Instruction */}
                                  <div className={`text-sm font-medium ${isCompleted ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                                    <span dangerouslySetInnerHTML={{ __html: typeof taskDisplay === 'string' ? taskDisplay : task.taskName }} />
                                  </div>
                                  
                                  {/* Task Description */}
                                  {task.taskDescription && (
                                    <div className="text-xs text-gray-600 leading-relaxed">
                                      {task.taskDescription}
                                    </div>
                                  )}
                                  
                                  {/* Task Metadata and Status */}
                                  <div className="flex items-center justify-between gap-3 flex-wrap">
                                    {/* Left: Skill & Time */}
                                    <div className="flex items-center gap-2">
                                      <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-700 border-gray-300">
                                        {task.skillLevel}
                                      </Badge>
                                      <div className="flex items-center gap-1 text-xs text-gray-600">
                                        <Clock className="h-3 w-3" />
                                        <span>{task.estimatedMinutes} min</span>
                                      </div>
                                    </div>
                                    
                                    {/* Right: Status Badges and Actions */}
                                    <div className="flex items-center gap-2 flex-wrap">
                                      {isCompleted ? (
                                        <Badge className="bg-green-100 text-green-800 border-green-300 font-semibold">
                                          ✓ TASK COMPLETE
                                        </Badge>
                                      ) : task.status === 'available' ? (
                                        <Badge className="bg-blue-50 text-blue-700 border-blue-300 font-medium">
                                          Available to claim
                                        </Badge>
                                      ) : taskEmployee ? (
                                        <Badge className="bg-purple-50 text-purple-700 border-purple-300 font-medium">
                                          Assigned - {taskEmployee.name}
                                        </Badge>
                                      ) : null}
                                      
                                      {hasCombinable && !isCompleted && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => {
                                            const combinableGroup = combinableTasks.get(task.taskName.toLowerCase().trim());
                                            if (combinableGroup && combinableGroup.length > 1) {
                                              handleCombineTasks(task.taskName, combinableGroup.map(inst => inst.task.id));
                                            }
                                          }}
                                          disabled={isCombining}
                                          className="text-xs font-semibold bg-yellow-50 hover:bg-yellow-100 text-yellow-800 border-yellow-400"
                                        >
                                          <Combine className="h-3 w-3 mr-1" />
                                          Combine ({task.combinableCount})
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </React.Fragment>
                );
              })}
              
              {prepListsWithTasks.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <AlertTriangle className="h-12 w-12 text-gray-400" />
                      <div className="text-lg font-semibold text-gray-600">No prep lists available</div>
                      <p className="text-sm text-gray-500">Create a prep list to get started</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
