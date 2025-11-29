import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Collapsible, CollapsibleContent, CollapsibleTrigger } from '@react-monorepo/ui';
import { Clock, User, Calendar, CheckSquare, AlertCircle, UserCheck, Hand, ChevronDown, ChevronUp, Combine, Sparkles } from 'lucide-react';
import type { Event, Dish, PrepTask, Employee, TaskAssignment } from '../App';
import { usePrepListManagerContext } from '../contexts/PrepListManagerContext';
import { useCompany } from '../contexts/CompanyContext';
import { DatabaseService } from '../services/database';
import { useToast } from '../hooks/useToast';
import { findRecipeLinks, formatInstructionWithRecipeLink } from '@react-monorepo/shared/utils';

interface BulletinBoardProps {
  events: Event[];
  dishes: Dish[];
  prepTasks: PrepTask[];
  employees: Employee[];
  taskAssignments: TaskAssignment[];
  createTaskAssignment: (assignment: Omit<TaskAssignment, 'id' | 'assignedAt'>, companyId: string, userId: string) => Promise<TaskAssignment | null>;
  updateTaskAssignment: (assignmentId: string, updates: Partial<TaskAssignment>, userId: string) => Promise<boolean>;
  deleteTaskAssignment: (taskId: string, eventId: string, dishId: string) => Promise<boolean>;
  companyId: string;
  userId: string;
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
      combinableWith?: string[]; // Task IDs that can be combined
      combinableCount?: number; // Number of similar tasks across prep lists
    }>;
  }>;
}

export function BulletinBoard({ 
  events, 
  dishes, 
  prepTasks, 
  employees, 
  taskAssignments, 
  createTaskAssignment,
  updateTaskAssignment,
  deleteTaskAssignment,
  companyId,
  userId,
  recipes = [],
  onRecipeClick,
  prepListItems = [],
}: BulletinBoardProps) {
  const { activePrepLists } = usePrepListManagerContext();
  const { currentCompany } = useCompany();
  const { showToast } = useToast();
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [expandedPrepLists, setExpandedPrepLists] = useState<Set<string>>(new Set());
  const [expandedDishes, setExpandedDishes] = useState<Set<string>>(new Set());
  const [isCombining, setIsCombining] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!selectedEmployee && employees && Array.isArray(employees) && employees.length === 1) {
      setSelectedEmployee(employees[0].id);
    }
  }, [selectedEmployee, employees]);

  // Find combinable tasks across all prep lists
  const combinableTasks = useMemo(() => {
    const taskGroups = new Map<string, Array<{ task: PrepTask; prepListId: string; dishId: string }>>();
    
    // Guard against undefined/null prepTasks
    if (!prepTasks || !Array.isArray(prepTasks)) {
      return Array.from(taskGroups.values()).flat();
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
      
      // Find which prep list this task belongs to via prep_list_item_id
      const prepListItem = prepListItems.find(item => item.id === (task as any).prep_list_item_id);
      const prepListId = prepListItem?.prep_list_id || 'unknown';
      const dishId = prepListItem?.id || 'unknown';
      
      taskGroups.get(key)!.push({ task, prepListId, dishId });
    });
    
    // Filter to only groups with multiple instances across different prep lists
    const combinable = new Map<string, Array<{ task: PrepTask; prepListId: string; dishId: string }>>();
    taskGroups.forEach((instances, key) => {
      const uniquePrepLists = new Set(instances.map(inst => inst.prepListId));
      if (instances.length > 1 && uniquePrepLists.size > 1) {
        combinable.set(key, instances);
      }
    });
    
    return combinable;
  }, [prepTasks, prepListItems, refreshKey]);

  // Get color for combinable tasks (consistent across same task name)
  const getCombinableColor = (taskName: string, combinableCount: number) => {
    if (combinableCount <= 1) return '';
    
    const hash = taskName.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    const colors = [
      'bg-blue-50 border-blue-200',
      'bg-green-50 border-green-200',
      'bg-yellow-50 border-yellow-200',
      'bg-purple-50 border-purple-200',
      'bg-pink-50 border-pink-200',
      'bg-indigo-50 border-indigo-200',
      'bg-orange-50 border-orange-200',
      'bg-teal-50 border-teal-200',
    ];
    
    return colors[Math.abs(hash) % colors.length];
  };

  // Build prep lists with tasks structure
  const prepListsWithTasks = useMemo(() => {
    const result: PrepListWithTasks[] = [];
    
    // Guard against undefined/null prepTasks and taskAssignments
    if (!prepTasks || !Array.isArray(prepTasks) || !taskAssignments || !Array.isArray(taskAssignments)) {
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
          // FIXED: Check both prep_list_item_id field names (database vs interface)
          const taskPrepListItemId = (task as any).prep_list_item_id || (task as any).prepListItemId;
          return taskPrepListItemId === item.id;
        });
        
        // DEBUG: Log if no tasks found for debugging
        if (import.meta.env.DEV && itemTasks.length === 0 && prepTasks.length > 0) {
          console.debug('[BulletinBoard] No tasks found for prep list item:', {
            itemId: item.id,
            dishName: item.dish_name,
            prepListId: prepList.id,
            totalTasks: prepTasks.length,
            sampleTask: prepTasks[0] ? {
              id: prepTasks[0].id,
              prep_list_item_id: (prepTasks[0] as any).prep_list_item_id,
              prepListItemId: (prepTasks[0] as any).prepListItemId,
              instruction: prepTasks[0].instruction || prepTasks[0].name
            } : null
          });
        }
        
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
  }, [activePrepLists, prepListItems, prepTasks, taskAssignments, combinableTasks]);

  const togglePrepListExpanded = (prepListId: string) => {
    const newExpanded = new Set(expandedPrepLists);
    if (newExpanded.has(prepListId)) {
      newExpanded.delete(prepListId);
    } else {
      newExpanded.add(prepListId);
    }
    setExpandedPrepLists(newExpanded);
  };

  const toggleDishExpanded = (dishKey: string) => {
    const newExpanded = new Set(expandedDishes);
    if (newExpanded.has(dishKey)) {
      newExpanded.delete(dishKey);
    } else {
      newExpanded.add(dishKey);
    }
    setExpandedDishes(newExpanded);
  };

  const claimTask = async (taskId: string, prepListId: string, dishId: string, employeeId?: string) => {
    const targetEmployee = employeeId || selectedEmployee;
    if (!targetEmployee) {
      showToast('error', 'Error', 'Please select an employee first');
      return;
    }

    // FIXED: Bulletin Board should work without events - prep lists can exist independently
    // Try to find event, but don't require it
    const event = events && Array.isArray(events) ? events.find(e => (e as any).prep_list_id === prepListId) : undefined;
    
    // If event exists, use event-based assignment
    if (event && event.dishes && Array.isArray(event.dishes) && dishes && Array.isArray(dishes)) {
      const eventDish = event.dishes.find(d => {
        const dish = dishes.find(dish => dish.id === d.dishId);
        return dish?.name === prepListItems.find(item => item.id === dishId)?.dish_name;
      });

      if (eventDish && taskAssignments && Array.isArray(taskAssignments)) {
        const existingAssignment = taskAssignments.find(a => 
          a.taskId === taskId && 
          a.eventId === event.id && 
          a.dishId === eventDish.dishId
        );

        if (existingAssignment) {
          showToast('warning', 'Already Assigned', 'This task is already assigned');
          return;
        }

        try {
          const result = await createTaskAssignment(
            {
              taskId,
              employeeId: targetEmployee,
              eventId: event.id,
              dishId: eventDish.dishId,
              quantity: eventDish.quantity || 1,
              status: 'pending',
            },
            companyId,
            userId
          );

          if (result) {
            showToast('success', 'Task Claimed', 'Task has been assigned');
            setRefreshKey(prev => prev + 1);
          }
        } catch (error) {
          console.error('[BulletinBoard] Failed to claim task:', error);
          showToast('error', 'Error', 'Failed to claim task');
        }
        return;
      }
    }

    // FIXED: If no event, create a direct task assignment without event
    // This allows Bulletin Board to work with prep lists that don't have events
    try {
      // Check if task is already assigned (without event)
      const existingAssignment = taskAssignments && Array.isArray(taskAssignments) ? taskAssignments.find(a => 
        a.taskId === taskId && 
        !a.eventId // Assignment without event
      ) : undefined;

      if (existingAssignment) {
        showToast('warning', 'Already Assigned', 'This task is already assigned');
        return;
      }

      // FIXED: Create assignment directly to prep list item (no event required)
      // Note: This requires createTaskAssignment to support optional eventId
      // For now, we'll update the task status directly
      const task = prepTasks && Array.isArray(prepTasks) ? prepTasks.find(t => t.id === taskId) : undefined;
      if (task) {
        // Update task status to claimed
        await DatabaseService.updatePrepTask(taskId, {
          status: 'claimed',
          assigned_to: targetEmployee
        } as any);
        
        showToast('success', 'Task Claimed', 'Task has been assigned');
        setRefreshKey(prev => prev + 1);
      }
    } catch (error) {
      console.error('[BulletinBoard] Failed to claim task:', error);
      showToast('error', 'Error', 'Failed to claim task');
    }
  };

  const unclaimTask = async (taskId: string, prepListId: string, dishId: string) => {
    const event = events && Array.isArray(events) ? events.find(e => (e as any).prep_list_id === prepListId) : undefined;
    if (!event || !event.dishes || !Array.isArray(event.dishes) || !dishes || !Array.isArray(dishes)) return;

    const eventDish = event.dishes.find(d => {
      const dish = dishes.find(dish => dish.id === d.dishId);
      return dish?.name === prepListItems.find(item => item.id === dishId)?.dish_name;
    });

    if (!eventDish) return;

    try {
      await deleteTaskAssignment(taskId, event.id, eventDish.dishId);
      showToast('success', 'Task Unclaimed', 'Task assignment removed');
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('[BulletinBoard] Failed to unclaim task:', error);
      showToast('error', 'Error', 'Failed to unclaim task');
    }
  };

  const updateTaskStatus = async (taskId: string, prepListId: string, dishId: string, newStatus: 'pending' | 'in-progress' | 'completed') => {
    const event = events && Array.isArray(events) ? events.find(e => (e as any).prep_list_id === prepListId) : undefined;
    if (!event || !event.dishes || !Array.isArray(event.dishes) || !dishes || !Array.isArray(dishes)) return;

    const eventDish = event.dishes.find(d => {
      const dish = dishes.find(dish => dish.id === d.dishId);
      return dish?.name === prepListItems.find(item => item.id === dishId)?.dish_name;
    });

    if (!eventDish) return;

    const assignment = taskAssignments.find(a => 
      a.taskId === taskId && 
      a.eventId === event.id && 
      a.dishId === eventDish.dishId
    );

    if (!assignment) {
      showToast('error', 'Error', 'Task assignment not found');
      return;
    }

    try {
      await updateTaskAssignment(
        assignment.id,
        {
          status: newStatus,
          completedAt: newStatus === 'completed' ? new Date().toISOString() : undefined,
        },
        userId
      );
      showToast('success', 'Status Updated', `Task marked as ${newStatus}`);
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('[BulletinBoard] Failed to update task status:', error);
      showToast('error', 'Error', 'Failed to update task status');
    }
  };

  const handleCombineTasks = async (taskName: string, taskIds: string[]) => {
    if (isCombining) return;
    
    try {
      setIsCombining(true);
      
      if (!currentCompany?.id) {
        showToast('error', 'Error', 'No company selected');
        return;
      }

      // Get all tasks to combine
      if (!prepTasks || !Array.isArray(prepTasks)) {
        showToast('error', 'Error', 'No prep tasks available');
        return;
      }
      const tasksToCombine = prepTasks.filter(t => taskIds.includes(t.id));
      if (tasksToCombine.length === 0) {
        showToast('error', 'Error', 'No tasks found to combine');
        return;
      }

      // Find a valid prep_list_item_id
      let prepListItemId: string | null = null;
      for (const task of tasksToCombine) {
        const itemId = (task as any).prep_list_item_id;
        if (itemId) {
          prepListItemId = itemId;
          break;
        }
      }

      if (!prepListItemId && prepListItems.length > 0) {
        prepListItemId = prepListItems[0].id;
      }

      if (!prepListItemId) {
        showToast('error', 'Cannot Combine Tasks', 'No prep list item found');
        return;
      }

      // Create combined task
      const combinedTask = {
        id: crypto.randomUUID(),
        name: `Combined: ${taskName}`,
        description: `Combined from ${tasksToCombine.length} tasks across multiple prep lists`,
        estimatedMinutes: Math.max(...tasksToCombine.map(t => t.estimatedMinutes || 30)),
        prep_list_item_id: prepListItemId,
        company_id: currentCompany.id,
        status: 'pending'
      };

      const savedTask = await DatabaseService.savePrepTask(combinedTask);

      // Mark original tasks as completed
      for (const task of tasksToCombine) {
        await DatabaseService.updatePrepTask(task.id, {
          status: 'completed',
          completed_at: new Date().toISOString(),
          combined_into_task_id: savedTask.id
        });
      }

      showToast('success', 'Tasks Combined', `Successfully combined ${tasksToCombine.length} tasks`);
      setRefreshKey(prev => prev + 1);
      
      // Trigger refresh event
      window.dispatchEvent(new CustomEvent('prepTasksUpdated'));
    } catch (error) {
      console.error('[BulletinBoard] Failed to combine tasks:', error);
      showToast('error', 'Error', 'Failed to combine tasks');
    } finally {
      setIsCombining(false);
    }
  };

  const getSkillLevelColor = (skillLevel: string) => {
    switch (skillLevel) {
      case 'beginner':
        return 'bg-green-100 text-green-800';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800';
      case 'advanced':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getEmployeeName = (employeeId: string) => {
    if (!employees || !Array.isArray(employees)) {
      return 'Unknown Employee';
    }
    const employee = employees.find(e => e.id === employeeId);
    return employee?.name || 'Unknown Employee';
  };

  const totalTasks = prepListsWithTasks.reduce((sum, list) => 
    sum + list.dishes.reduce((dishSum, dish) => dishSum + dish.tasks.length, 0), 0
  );
  
  const availableTasks = prepListsWithTasks.reduce((sum, list) => 
    sum + list.dishes.reduce((dishSum, dish) => 
      dishSum + dish.tasks.filter(t => t.status === 'available').length, 0), 0
  );
  
  const completedTasks = prepListsWithTasks.reduce((sum, list) => 
    sum + list.dishes.reduce((dishSum, dish) => 
      dishSum + dish.tasks.filter(t => t.status === 'completed').length, 0), 0
  );

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="h-8 w-8 text-kitchen-primary" />
              Prep Lists Bulletin Board
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Full-screen view of all prep lists with combinable tasks highlighted
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-gray-500" />
              <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees && Array.isArray(employees) ? employees.map(employee => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name} ({employee.role})
                    </SelectItem>
                  )) : null}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Total Prep Lists</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{prepListsWithTasks.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Total Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTasks}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Available</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{availableTasks}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{completedTasks}</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Prep Lists Grid - Full Screen */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {prepListsWithTasks.map((prepList) => {
            const isExpanded = expandedPrepLists.has(prepList.prepListId);
            const listTasks = prepList.dishes.reduce((sum, dish) => sum + dish.tasks.length, 0);
            const listCompleted = prepList.dishes.reduce((sum, dish) => 
              sum + dish.tasks.filter(t => t.status === 'completed').length, 0
            );
            const progressPercentage = listTasks > 0 ? (listCompleted / listTasks) * 100 : 0;

            return (
              <Card key={prepList.prepListId} className="shadow-lg">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{prepList.prepListName}</CardTitle>
                      {prepList.prepListDate && (
                        <div className="flex items-center gap-1 mt-1 text-sm text-gray-600">
                          <Calendar className="h-4 w-4" />
                          {new Date(prepList.prepListDate).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                    <Badge variant="outline" className="ml-2">
                      {listTasks} tasks
                    </Badge>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium">Progress</span>
                      <span className="text-xs text-muted-foreground">{listCompleted}/{listTasks}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercentage}%` }}
                      />
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  {/* Collapsible Tasks Section */}
                  <Collapsible open={isExpanded} onOpenChange={() => togglePrepListExpanded(prepList.prepListId)}>
                    <CollapsibleTrigger className="w-full flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <div className="flex items-center gap-2">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                        <span className="text-sm font-medium">Show Tasks ({listTasks})</span>
                      </div>
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent className="mt-3 space-y-3">
                      {prepList.dishes.map((dish) => {
                        const dishKey = `${prepList.prepListId}-${dish.dishId}`;
                        const isDishExpanded = expandedDishes.has(dishKey);
                        const dishCompleted = dish.tasks.filter(t => t.status === 'completed').length;
                        const dishTotal = dish.tasks.length;
                        const categoryBadge = dish.category === 'finish-at-event' 
                          ? 'Finish at Event' 
                          : dish.category === 'finish-at-kitchen'
                          ? 'Finish at Kitchen'
                          : 'Prep Only';

                        return (
                          <div key={dish.dishId} className="border rounded-lg p-3">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="font-semibold text-sm">{dish.dishName}</div>
                                <div className="flex items-center gap-1 mt-1">
                                  <Badge variant="outline" className="text-xs">{categoryBadge}</Badge>
                                  {dish.quantity && (
                                    <Badge variant="secondary" className="text-xs">
                                      {dish.quantity} Serving{dish.quantity !== 1 ? 's' : ''}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Dish Tasks */}
                            <Collapsible open={isDishExpanded} onOpenChange={() => toggleDishExpanded(dishKey)}>
                              <CollapsibleTrigger className="w-full flex items-center justify-between p-1 hover:bg-gray-50 rounded text-xs text-blue-600">
                                <span>Tasks ({dishTotal})</span>
                                {isDishExpanded ? (
                                  <ChevronUp className="h-3 w-3" />
                                ) : (
                                  <ChevronDown className="h-3 w-3" />
                                )}
                              </CollapsibleTrigger>
                              
                              <CollapsibleContent className="mt-2 space-y-2">
                                {dish.tasks.map((task, taskIndex) => {
                                  const taskEmployee = task.assignedTo && employees && Array.isArray(employees) ? employees.find(e => e.id === task.assignedTo) : undefined;
                                  const isCompleted = task.status === 'completed';
                                  const combinableColor = getCombinableColor(task.taskName, task.combinableCount || 0);
                                  const hasCombinable = (task.combinableCount || 0) > 1;

                                  return (
                                    <div
                                      key={`${task.taskId}-${taskIndex}`}
                                      className={`p-2 rounded-lg border ${combinableColor} ${hasCombinable ? 'border-2' : ''}`}
                                    >
                                      <div className="flex items-start gap-2">
                                        {isCompleted ? (
                                          <CheckSquare className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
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
                                            className="cursor-pointer h-4 w-4 flex-shrink-0 mt-1"
                                          />
                                        )}
                                        
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-start justify-between gap-2">
                                            <label className="text-sm cursor-pointer flex-1">
                                              {(() => {
                                                // Apply recipe linking
                                                if (task.taskName && recipes.length > 0) {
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
                                                }
                                                return task.taskName;
                                              })()}
                                            </label>
                                            
                                            {hasCombinable && (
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
                                                className="text-xs bg-green-50 hover:bg-green-100 border-green-300"
                                              >
                                                <Combine className="h-3 w-3 mr-1" />
                                                Combine ({task.combinableCount})
                                              </Button>
                                            )}
                                          </div>
                                          
                                          <div className="flex items-center gap-2 mt-1">
                                            <Badge className={getSkillLevelColor(task.skillLevel)} variant="outline">
                                              {task.skillLevel}
                                            </Badge>
                                            <div className="flex items-center gap-1 text-xs text-gray-500">
                                              <Clock className="h-3 w-3" />
                                              {task.estimatedMinutes} min
                                            </div>
                                            {task.assignedTo && (
                                              <div className="flex items-center gap-1 text-xs text-gray-600">
                                                <User className="h-3 w-3" />
                                                {getEmployeeName(task.assignedTo)}
                                              </div>
                                            )}
                                          </div>
                                          
                                          {task.status !== 'available' && task.status !== 'completed' && task.assignedTo === userId && (
                                            <div className="flex items-center gap-2 mt-2">
                                              <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                  if (task.status === 'claimed') {
                                                    updateTaskStatus(task.taskId, prepList.prepListId, dish.dishId, 'in-progress');
                                                  } else if (task.status === 'in-progress') {
                                                    updateTaskStatus(task.taskId, prepList.prepListId, dish.dishId, 'completed');
                                                  }
                                                }}
                                              >
                                                {task.status === 'claimed' ? 'Start' : 'Complete'}
                                              </Button>
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => unclaimTask(task.taskId, prepList.prepListId, dish.dishId)}
                                              >
                                                Unclaim
                                              </Button>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </CollapsibleContent>
                            </Collapsible>
                          </div>
                        );
                      })}
                    </CollapsibleContent>
                  </Collapsible>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {prepListsWithTasks.length === 0 && (
          <div className="text-center py-16">
            <CheckSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-600">No prep lists available</h3>
            <p className="text-gray-500 mt-2">
              Create prep lists to see them here
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
