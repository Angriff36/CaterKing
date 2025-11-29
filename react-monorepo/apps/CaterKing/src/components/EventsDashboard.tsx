import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@react-monorepo/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@react-monorepo/ui';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@react-monorepo/ui';
import { TaskCard } from '@react-monorepo/ui';
import { Plus, Calendar, Trash2, ChevronDown, ChevronUp, MapPin, User, RefreshCw, CheckCircle2, BookOpen, Video, Edit2, Save, X } from 'lucide-react';
import type { Event, Dish, PrepTask, Employee, TaskAssignment } from '../App';
import { extractDishName } from '@react-monorepo/shared/utils';
import { findRecipeLinks, formatInstructionWithRecipeLink } from '@react-monorepo/shared/utils';
import { Modal } from '@react-monorepo/ui';
import { Input } from '@react-monorepo/ui';
import { Textarea } from '@react-monorepo/ui';
import { Label } from '@react-monorepo/ui';

interface EventsDashboardProps {
  events: Event[];
  setEvents: (events: Event[]) => void;
  dishes: Dish[];
  prepTasks: PrepTask[];
  employees: Employee[];
  taskAssignments: TaskAssignment[];
  createTaskAssignment: (assignment: Omit<TaskAssignment, 'id' | 'assignedAt'>, companyId: string, userId: string) => Promise<TaskAssignment | null>;
  updateTaskAssignment: (assignmentId: string, updates: Partial<TaskAssignment>, userId: string) => Promise<boolean>;
  deleteTaskAssignment: (taskId: string, eventId: string, dishId: string) => Promise<boolean>;
  companyId: string;
  userId: string;
  onDeleteEvent?: (eventId: string) => Promise<void>;
  setCurrentView?: (view: string) => void;
  prepListCount?: number;
  recipes?: any[];
  onRecipeClick?: (recipeId: string) => void;
  onUpdateRecipe?: (id: string, updates: Partial<any>) => Promise<void>;
  onUpdateMethod?: (id: string, updates: Partial<any>) => Promise<void>;
  methods?: any[];
}

interface EventTask {
  taskId: string;
  taskName: string;
  taskDescription: string;
  estimatedMinutes: number;
  skillLevel: string;
  status: 'available' | 'claimed' | 'in-progress' | 'completed';
  assignedTo?: string;
  dishId: string;
  dishName: string;
  quantity: number;
}

export function EventsDashboard({
  events,
  setEvents,
  dishes,
  prepTasks,
  employees,
  taskAssignments,
  createTaskAssignment,
  updateTaskAssignment,
  deleteTaskAssignment,
  companyId,
  userId,
  onDeleteEvent,
  setCurrentView,
  prepListCount = 0,
  recipes = [],
  onRecipeClick,
  onUpdateRecipe,
  onUpdateMethod,
  methods = [],
}: EventsDashboardProps) {
  const [isAddingEvent, setIsAddingEvent] = useState(false);
  const [newEvent, setNewEvent] = useState({ name: '', date: '', dishes: [] as { dishId: string; quantity: number }[] });
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'in-progress' | 'completed'>('all');
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());
  const [selectedRecipe, setSelectedRecipe] = useState<any | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<any | null>(null);
  const [isEditingRecipe, setIsEditingRecipe] = useState(false);
  const [isEditingMethod, setIsEditingMethod] = useState(false);
  const [editedRecipe, setEditedRecipe] = useState<any | null>(null);
  const [editedMethod, setEditedMethod] = useState<any | null>(null);
  const [fullSizeImage, setFullSizeImage] = useState<string | null>(null);

  // Events Manager Functions
  const addEvent = () => {
    if (newEvent.name && newEvent.date) {
      const event: Event = {
        id: Date.now().toString(),
        name: newEvent.name,
        date: newEvent.date,
        dishes: newEvent.dishes
      };
      setEvents([...events, event]);
      setNewEvent({ name: '', date: '', dishes: [] });
      setIsAddingEvent(false);
    }
  };

  const deleteEvent = async (eventId: string) => {
    // FIXED: Prevent double-clicks by checking if already deleting
    if (deletingEventId === eventId) {
      return;
    }
    
    try {
      setDeletingEventId(eventId);
      if (onDeleteEvent) {
        await onDeleteEvent(eventId);
      } else {
        if (events && Array.isArray(events)) {
          setEvents(events.filter(event => event.id !== eventId));
        }
      }
    } finally {
      setDeletingEventId(null);
    }
  };

  const addDishToEvent = () => {
    setNewEvent({
      ...newEvent,
      dishes: [...newEvent.dishes, { dishId: '', quantity: 1 }]
    });
  };

  const updateEventDish = (index: number, field: 'dishId' | 'quantity', value: string | number) => {
    const updatedDishes = [...newEvent.dishes];
    updatedDishes[index] = { ...updatedDishes[index], [field]: value };
    setNewEvent({ ...newEvent, dishes: updatedDishes });
  };

  const removeDishFromEvent = (index: number) => {
    setNewEvent({
      ...newEvent,
      dishes: newEvent.dishes.filter((_, i) => i !== index)
    });
  };

  // Get all tasks for an event, grouped by dish
  interface DishWithTasks {
    dishId: string;
    dishName: string;
    quantity: number;
    category: 'finish-at-event' | 'finish-at-kitchen' | 'prep-only';
    tasks: EventTask[];
  }

  const getEventDishesWithTasks = (event: Event): DishWithTasks[] => {
    const result: DishWithTasks[] = [];
    const dishMap = new Map<string, DishWithTasks>();
    
    // Debug: Log event state for troubleshooting
    if (import.meta.env.DEV) {
      console.debug(`[EventsDashboard] getEventDishesWithTasks called for event:`, {
        eventId: event.id,
        eventName: event.name,
        dishesCount: event.dishes?.length || 0,
        hasPrepItems: !!(event as any).prepItems,
        prepItemsLength: (event as any).prepItems?.length || 0,
        prepItems: (event as any).prepItems ? (event as any).prepItems.slice(0, 3).map((pi: any) => ({
          id: pi.id,
          dish_name: pi.dish_name,
          name: pi.name,
          item_name: pi.item_name
        })) : null
      });
    }
    
    event.dishes.forEach((eventDish, eventDishIndex) => {
      // Try to find dish by ID first, then by matching with prepItems
      let dish = dishes.find(d => d.id === eventDish.dishId);
      
      // If not found by ID, try to find by matching prepItem name
      if (!dish && (event as any).prepItems) {
        const prepItem = (event as any).prepItems[eventDishIndex];
        if (prepItem) {
          // FIXED: Use standardized dish name extraction function
          const dishName = extractDishName(prepItem);
          dish = dishes.find(d => d.name.toLowerCase().trim() === dishName.toLowerCase().trim());
          
          if (import.meta.env.DEV && !dish) {
            console.debug(`[EventsDashboard] Dish not found by name fallback:`, {
              eventId: event.id,
              eventDishId: eventDish.dishId,
              extractedDishName: dishName,
              availableDishNames: dishes.map(d => d.name).slice(0, 5),
              prepItem: prepItem
            });
          }
        }
      }
      
      if (!dish) {
        if (import.meta.env.DEV) {
          console.warn(`[EventsDashboard] Dish not found for eventDish:`, {
            eventId: event.id,
            eventDishId: eventDish.dishId,
            eventDishIndex,
            hasPrepItems: !!(event as any).prepItems,
            prepItemsLength: (event as any).prepItems?.length || 0,
            availableDishIds: dishes.map(d => d.id).slice(0, 5),
            availableDishNames: dishes.map(d => d.name).slice(0, 5)
          });
        }
        return;
      }
      
      // Group by dish name to avoid duplicates
      const dishKey = dish.name.toLowerCase().trim();

      // Determine category based on tasks
      let category: 'finish-at-event' | 'finish-at-kitchen' | 'prep-only' = 'prep-only';
      const hasEventTasks = dish.prepTasks.some(taskId => {
        const task = prepTasks.find(t => t.id === taskId);
        const taskText = (task?.instruction || task?.name || '').toLowerCase();
        return task && (taskText.includes('grill') || taskText.includes('cook') || taskText.includes('serve'));
      });
      const hasKitchenTasks = dish.prepTasks.some(taskId => {
        const task = prepTasks.find(t => t.id === taskId);
        const taskText = (task?.instruction || task?.name || '').toLowerCase();
        return task && (taskText.includes('marinate') || taskText.includes('sauce') || taskText.includes('dressing'));
      });
      
      if (hasEventTasks) category = 'finish-at-event';
      else if (hasKitchenTasks) category = 'finish-at-kitchen';
      
      // Collect ALL tasks for this dish - iterate through ALL prepTasks
      const dishTasks: EventTask[] = [];
      
      // Debug: Log to see what tasks we're getting
      if (import.meta.env.DEV && dish.prepTasks.length > 0) {
        console.debug(`[EventsDashboard] Dish "${dish.name}" has ${dish.prepTasks.length} prepTasks:`, dish.prepTasks);
      }
      
      // Debug: Log successful dish ID matching
      if (import.meta.env.DEV) {
        console.debug(`[EventsDashboard] Successfully matched dish:`, {
          eventId: event.id,
          eventDishId: eventDish.dishId,
          dishId: dish.id,
          dishName: dish.name,
          prepTasksCount: dish.prepTasks.length
        });
      }
      
      dish.prepTasks.forEach(taskId => {
        const task = prepTasks.find(t => t.id === taskId);
        if (!task) {
          if (import.meta.env.DEV) {
            console.warn(`[EventsDashboard] Task ${taskId} not found in prepTasks array`);
          }
          return;
        }

        const existingAssignment = taskAssignments.find(a => 
          a.taskId === taskId && 
          a.eventId === event.id && 
          a.dishId === dish.id
        );

        dishTasks.push({
          taskId,
          taskName: task.instruction || task.name || 'Unnamed Task',
          taskDescription: task.description,
          estimatedMinutes: task.estimatedMinutes,
          skillLevel: task.skillLevel,
          status: existingAssignment ? 
            (existingAssignment.status === 'pending' ? 'claimed' : existingAssignment.status as any) : 
            'available',
          assignedTo: existingAssignment?.employeeId,
          dishId: dish.id,
          dishName: dish.name,
          quantity: eventDish.quantity,
        });
      });

      // Debug: Log collected tasks
      if (import.meta.env.DEV && dishTasks.length > 0) {
        console.debug(`[EventsDashboard] Collected ${dishTasks.length} tasks for dish "${dish.name}":`, dishTasks.map(t => t.taskName));
      }

      // Group by dish name - if dish already exists, merge tasks and sum quantities
      if (dishMap.has(dishKey)) {
        const existing = dishMap.get(dishKey)!;
        // Merge tasks, avoiding duplicates
        const existingTaskIds = new Set(existing.tasks.map(t => t.taskId));
        const newTasks = dishTasks.filter(t => !existingTaskIds.has(t.taskId));
        existing.tasks = [...existing.tasks, ...newTasks];
        existing.quantity += eventDish.quantity;
      } else {
        // Create new entry with ALL tasks for this dish
        dishMap.set(dishKey, {
          dishId: dish.id,
          dishName: dish.name,
          quantity: eventDish.quantity,
          category,
          tasks: dishTasks,
        });
      }
    });

    return Array.from(dishMap.values());
  };

  // Get all tasks for an event (flat list for stats)
  const getEventTasks = (event: Event): EventTask[] => {
    const dishesWithTasks = getEventDishesWithTasks(event);
    return dishesWithTasks.flatMap(d => d.tasks);
  };

  // Get event status based on tasks
  const getEventStatus = (event: Event): 'pending' | 'in-progress' | 'completed' => {
    const tasks = getEventTasks(event);
    if (tasks.length === 0) return 'pending';
    
    const completedCount = tasks.filter(t => t.status === 'completed').length;
    const inProgressCount = tasks.filter(t => t.status === 'in-progress').length;
    
    if (completedCount === tasks.length) return 'completed';
    if (completedCount > 0 || inProgressCount > 0) return 'in-progress';
    return 'pending';
  };

  // Filter events by status
  // FIXED: Show all events when filterStatus is 'all', regardless of whether they have tasks
  const filteredEvents = useMemo(() => {
    // Guard against undefined/null events
    if (!events || !Array.isArray(events)) {
      return [];
    }
    if (filterStatus === 'all') return events;
    return events.filter(event => getEventStatus(event) === filterStatus);
  }, [events, filterStatus]);

  // Calculate summary stats
  const summaryStats = useMemo(() => {
    // Guard against undefined/null events
    if (!events || !Array.isArray(events)) {
      return {
        totalEvents: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        totalTasks: 0,
        completedTasks: 0,
      };
    }
    
    const totalEvents = events.length;
    const pending = events.filter(e => getEventStatus(e) === 'pending').length;
    const inProgress = events.filter(e => getEventStatus(e) === 'in-progress').length;
    const completed = events.filter(e => getEventStatus(e) === 'completed').length;
    const totalTasks = events.reduce((sum, e) => sum + getEventTasks(e).length, 0);
    const completedTasks = events.reduce((sum, e) => 
      sum + getEventTasks(e).filter(t => t.status === 'completed').length, 0);
    // Calculate total prep items across all events (using same logic as per-event display)
    const totalPrepItems = events.reduce((sum, e) => {
      const prepItems = (e as any).prepItems || (e as any).prep_items || [];
      return sum + prepItems.length;
    }, 0);
    // FIXED: Use shared prep list count so Events tab matches Create Prep Lists + Smart Combining
    const totalPrepLists = prepListCount;

    return { totalEvents, pending, inProgress, completed, totalTasks, completedTasks, totalPrepItems, totalPrepLists };
  }, [events, prepListCount]);

  const claimTask = async (eventId: string, taskId: string, dishId: string, employeeId?: string) => {
    // Use userId from props (current logged-in user) as default
    const targetEmployee = employeeId || userId;
    if (!targetEmployee) {
      console.warn('[EventsDashboard] Cannot claim task: no employee selected');
      return;
    }

    const event = events.find(e => e.id === eventId);
    const eventDish = event?.dishes.find(d => d.dishId === dishId);
    
    if (!event || !eventDish) {
      console.warn('[EventsDashboard] Event or dish not found:', { eventId, dishId });
      return;
    }

    const existingAssignment = taskAssignments.find(a => 
      a.taskId === taskId && 
      a.eventId === eventId && 
      a.dishId === dishId
    );

    if (existingAssignment) {
      console.warn('[EventsDashboard] Task already assigned:', existingAssignment);
      return;
    }

    try {
      await createTaskAssignment(
        {
          taskId,
          employeeId: targetEmployee,
          eventId,
          dishId: eventDish.dishId,
          quantity: eventDish.quantity,
          status: 'pending',
        },
        companyId,
        userId
      );
    } catch (error) {
      console.error('[EventsDashboard] Failed to claim task:', error);
    }
  };

  const unclaimTask = async (eventId: string, taskId: string, dishId: string) => {
    try {
      await deleteTaskAssignment(taskId, eventId, dishId);
    } catch (error) {
      console.error('[EventsDashboard] Failed to unclaim task:', error);
    }
  };

  const updateTaskStatus = async (eventId: string, taskId: string, dishId: string, newStatus: 'pending' | 'in-progress' | 'completed') => {
    const assignment = taskAssignments.find(a => 
      a.taskId === taskId && 
      a.eventId === eventId && 
      a.dishId === dishId
    );

    if (!assignment) {
      console.warn('[EventsDashboard] Task assignment not found for status update');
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
    } catch (error) {
      console.error('[EventsDashboard] Failed to update task status:', error);
    }
  };

  const toggleEventExpanded = (eventId: string) => {
    const newExpanded = new Set(expandedEvents);
    if (newExpanded.has(eventId)) {
      newExpanded.delete(eventId);
    } else {
      newExpanded.add(eventId);
    }
    setExpandedEvents(newExpanded);
  };

  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    return employee?.name || 'Unknown';
  };

  // Recipe edit handlers
  const handleStartEditRecipe = () => {
    if (selectedRecipe) {
      setEditedRecipe({ ...selectedRecipe });
      setIsEditingRecipe(true);
    }
  };

  const handleCancelEditRecipe = () => {
    setIsEditingRecipe(false);
    setEditedRecipe(null);
  };

  const handleSaveRecipe = async () => {
    if (!editedRecipe || !onUpdateRecipe || !selectedRecipe?.id) return;
    
    try {
      await onUpdateRecipe(selectedRecipe.id, editedRecipe);
      setSelectedRecipe(editedRecipe);
      setIsEditingRecipe(false);
      setEditedRecipe(null);
    } catch (error) {
      console.error('Failed to update recipe:', error);
      alert('Failed to save recipe. Please try again.');
    }
  };

  // Method edit handlers
  const handleStartEditMethod = () => {
    if (selectedMethod) {
      setEditedMethod({ ...selectedMethod });
      setIsEditingMethod(true);
    }
  };

  const handleCancelEditMethod = () => {
    setIsEditingMethod(false);
    setEditedMethod(null);
  };

  const handleSaveMethod = async () => {
    if (!editedMethod || !onUpdateMethod || !selectedMethod?.id) return;
    
    try {
      await onUpdateMethod(selectedMethod.id, editedMethod);
      setSelectedMethod(editedMethod);
      setIsEditingMethod(false);
      setEditedMethod(null);
    } catch (error) {
      console.error('Failed to update method:', error);
      alert('Failed to save method. Please try again.');
    }
  };

  // Extract unique recipe and method IDs from event prep items and prep tasks
  const getEventRecipeAndMethodIds = (event: Event): { recipeIds: string[]; methodIds: string[] } => {
    const recipeIds = new Set<string>();
    const methodIds = new Set<string>();
    
    // Check prep items directly on event
    const prepItems = (event as any).prepItems || (event as any).prep_items || [];
    
    prepItems.forEach((prepItem: any) => {
      // Check prep item level
      if (prepItem.recipe_id) recipeIds.add(prepItem.recipe_id);
      if (prepItem.method_id) methodIds.add(prepItem.method_id);
      
      // Check ingredients within prep items
      const ingredients = prepItem.ingredients || prepItem.ingredient_list || [];
      ingredients.forEach((ingredient: any) => {
        if (ingredient.recipe_id || ingredient.recipeId) {
          recipeIds.add(ingredient.recipe_id || ingredient.recipeId);
        }
        if (ingredient.method_id || ingredient.methodId) {
          methodIds.add(ingredient.method_id || ingredient.methodId);
        }
      });
    });
    
    // Check prep tasks linked to event dishes
    event.dishes.forEach((eventDish) => {
      const dish = dishes.find(d => d.id === eventDish.dishId);
      if (dish) {
        dish.prepTasks.forEach((taskId) => {
          const task = prepTasks.find(t => t.id === taskId);
          if (task) {
            // Check if prep task has recipe_id or method_id
            const taskAny = task as any;
            if (taskAny.recipe_id) recipeIds.add(taskAny.recipe_id);
            if (taskAny.method_id) methodIds.add(taskAny.method_id);
          }
        });
      }
    });
    
    return {
      recipeIds: Array.from(recipeIds),
      methodIds: Array.from(methodIds),
    };
  };

  return (
    <div className="space-y-3 p-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Event Task Dashboard</h1>
          <p className="text-xs text-muted-foreground">Track and manage event tasks</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Dialog open={isAddingEvent} onOpenChange={setIsAddingEvent}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Event
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Event</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="eventName">Event Name</Label>
                  <Input
                    id="eventName"
                    value={newEvent.name}
                    onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                    placeholder="Wedding Reception, Corporate Lunch, etc."
                  />
                </div>
                <div>
                  <Label htmlFor="eventDate">Event Date</Label>
                  <Input
                    id="eventDate"
                    type="date"
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>Dishes</Label>
                    <Button variant="outline" size="sm" onClick={addDishToEvent}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {newEvent.dishes.map((dish, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Select
                          value={dish.dishId}
                          onValueChange={(value) => updateEventDish(index, 'dishId', value)}
                        >
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select dish" />
                          </SelectTrigger>
                          <SelectContent>
                            {dishes.map((d) => (
                              <SelectItem key={d.id} value={d.id}>
                                {d.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          placeholder="Qty"
                          min="1"
                          value={dish.quantity}
                          onChange={(e) => updateEventDish(index, 'quantity', parseInt(e.target.value))}
                          className="w-20"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeDishFromEvent(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setIsAddingEvent(false)}>
                    Cancel
                  </Button>
                  <Button onClick={addEvent}>Add Event</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-2">
        <Card>
          <CardContent className="pt-3 pb-3">
            <div className="text-lg font-bold">{summaryStats.totalEvents}</div>
            <p className="text-xs text-muted-foreground">Total Events</p>
          </CardContent>
        </Card>
        <Card className={filterStatus === 'pending' ? 'bg-yellow-50 border-yellow-200' : ''}>
          <CardContent className="pt-3 pb-3">
            <div className="text-lg font-bold">{summaryStats.pending}</div>
            <p className="text-xs text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card className={filterStatus === 'in-progress' ? 'bg-blue-50 border-blue-200' : ''}>
          <CardContent className="pt-3 pb-3">
            <div className="text-lg font-bold">{summaryStats.inProgress}</div>
            <p className="text-xs text-muted-foreground">In Progress</p>
          </CardContent>
        </Card>
        <Card className={filterStatus === 'completed' ? 'bg-green-50 border-green-200' : ''}>
          <CardContent className="pt-3 pb-3">
            <div className="text-lg font-bold">{summaryStats.completed}</div>
            <p className="text-xs text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3">
            <div className="text-lg font-bold">{summaryStats.completedTasks}/{summaryStats.totalTasks}</div>
            <p className="text-xs text-muted-foreground">Tasks Done</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3">
            <div className="text-lg font-bold">{summaryStats.totalPrepLists}</div>
            <p className="text-xs text-muted-foreground">Prep Lists</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Buttons */}
      <div className="flex items-center gap-1">
        <span className="text-xs font-medium">Filter:</span>
        <Button
          variant={filterStatus === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilterStatus('all')}
        >
          All Events
        </Button>
        <Button
          variant={filterStatus === 'pending' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilterStatus('pending')}
        >
          Pending
        </Button>
        <Button
          variant={filterStatus === 'in-progress' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilterStatus('in-progress')}
        >
          In Progress
        </Button>
        <Button
          variant={filterStatus === 'completed' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilterStatus('completed')}
        >
          Completed
        </Button>
      </div>

      {/* Events List */}
      <div className="space-y-2">
        {filteredEvents.map((event) => {
          const eventDate = event.date || (event as any).event_date || new Date().toISOString();
          const eventName = event.name || (event as any).title || 'Untitled Event';
          const eventStatus = getEventStatus(event);
          const tasks = getEventTasks(event);
          const completedTasks = tasks.filter(t => t.status === 'completed').length;
          const isExpanded = expandedEvents.has(event.id);
          const progressPercentage = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;

          // FIXED: Get invoice number from database field instead of UUID
          const invoiceNumber = (event as any).invoice_number || (event as any).invoiceNumber || event.id?.substring(0, 8) || 'N/A';
          // FIXED: Get venue name from database field - show event name if venue not available
          const venueName = (event as any).venue_name || (event as any).venueName || eventName;
          // FIXED: Get client name from database field
          const clientName = (event as any).client_name || (event as any).clientName || 'N/A';
          
          // Get recipe and method IDs for this event
          const { recipeIds, methodIds } = getEventRecipeAndMethodIds(event);

          return (
            <Card key={event.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base">Invoice #{invoiceNumber}</CardTitle>
                        <Badge 
                          variant={
                            eventStatus === 'completed' ? 'default' :
                            eventStatus === 'in-progress' ? 'secondary' :
                            'outline'
                          }
                          className={
                            eventStatus === 'pending' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : ''
                          }
                        >
                          {eventStatus.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          <span>Site: {venueName}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span>Date: {new Date(eventDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span>Client: {clientName}</span>
                        </div>
                        {recipeIds.length > 0 && setCurrentView && (
                          <div className="flex items-center gap-1">
                            <BookOpen className="h-3 w-3" />
                            <span className="flex items-center gap-1">
                              Recipes:
                              {recipeIds.map((recipeId, idx) => (
                                <button
                                  key={recipeId}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setCurrentView('recipes');
                                  }}
                                  className="text-blue-600 hover:text-blue-800 underline font-medium"
                                >
                                  Recipe {idx + 1}
                                  {idx < recipeIds.length - 1 && ','}
                                </button>
                              ))}
                            </span>
                          </div>
                        )}
                        {methodIds.length > 0 && setCurrentView && (
                          <div className="flex items-center gap-1">
                            <Video className="h-3 w-3" />
                            <span className="flex items-center gap-1">
                              Methods:
                              {methodIds.map((methodId, idx) => (
                                <button
                                  key={methodId}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setCurrentView('methods');
                                  }}
                                  className="text-blue-600 hover:text-blue-800 underline font-medium"
                                >
                                  Method {idx + 1}
                                  {idx < methodIds.length - 1 && ','}
                                </button>
                              ))}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      // FIXED: Prevent double-clicks
                      if (deletingEventId === event.id) return;
                      
                      // FIXED: Add confirmation dialog before deleting
                      if (window.confirm(`Are you sure you want to delete event "${eventName}"? This action cannot be undone.`)) {
                        await deleteEvent(event.id);
                      }
                    }}
                    disabled={deletingEventId === event.id}
                    className="text-destructive hover:text-destructive"
                  >
                    {deletingEventId === event.id ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-destructive"></div>
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                
                {/* Progress Bar */}
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium">Progress</span>
                    <span className="text-xs text-muted-foreground">{completedTasks}/{tasks.length} tasks</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>
                </div>

                {/* Collapsible Tasks Section */}
                {tasks.length > 0 && (
                  <Collapsible open={isExpanded} onOpenChange={() => toggleEventExpanded(event.id)}>
                    <CollapsibleTrigger className="mt-2 flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700">
                      {isExpanded ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                      <span>Show Tasks ({tasks.length})</span>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2 space-y-2">
                      {getEventDishesWithTasks(event).map((dishWithTasks) => {
                        const dishCompletedTasks = dishWithTasks.tasks.filter(t => t.status === 'completed').length;
                        const dishTotalTasks = dishWithTasks.tasks.length;
                        const categoryBadge = dishWithTasks.category === 'finish-at-event' 
                          ? 'Finish at Event' 
                          : dishWithTasks.category === 'finish-at-kitchen'
                          ? 'Finish at Kitchen'
                          : 'Prep Only';

                        return (
                          <div key={dishWithTasks.dishId} className="border rounded-lg p-2">
                            <div className="flex items-start justify-between mb-1">
                              <div className="flex-1">
                                <div className="font-semibold text-sm">{dishWithTasks.dishName}</div>
                                <div className="flex items-center gap-1 mt-0.5">
                                  <Badge variant="outline" className="text-xs">{categoryBadge}</Badge>
                                  <Badge variant="secondary" className="text-xs">P: {dishWithTasks.quantity} Serving</Badge>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                onClick={() => {
                                  // Claim the first available task for this dish
                                  const firstAvailableTask = dishWithTasks.tasks.find(t => t.status === 'available');
                                  if (firstAvailableTask) {
                                    claimTask(event.id, firstAvailableTask.taskId, dishWithTasks.dishId);
                                  }
                                }}
                                disabled={!dishWithTasks.tasks.some(t => t.status === 'available')}
                              >
                                Claim Task
                              </Button>
                            </div>
                            <div className="mt-2">
                              <div className="text-xs font-medium mb-1">Task Details</div>
                              <div className="space-y-1">
                                {dishWithTasks.tasks.map((task, taskIndex) => {
                                  const taskEmployee = task.assignedTo ? employees.find(e => e.id === task.assignedTo) : undefined;
                                  const assignment = taskAssignments.find(a => 
                                    a.taskId === task.taskId && 
                                    a.eventId === event.id && 
                                    a.dishId === task.dishId
                                  );

                                  const isCompleted = task.status === 'completed';
                                  
                                  return (
                                    <div key={`${task.taskId}-${taskIndex}`} className="flex items-center gap-2 py-1">
                                      {isCompleted ? (
                                        <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                                      ) : (
                                        <input
                                          type="radio"
                                          checked={false}
                                          onChange={() => {
                                            if (task.status === 'available') {
                                              claimTask(event.id, task.taskId, task.dishId);
                                            } else if (task.status !== 'completed') {
                                              updateTaskStatus(event.id, task.taskId, task.dishId, 'completed');
                                            }
                                          }}
                                          className="cursor-pointer h-4 w-4 flex-shrink-0"
                                        />
                                      )}
                                      <label className="text-sm cursor-pointer flex-1">
                                        {(() => {
                                          // Apply recipe linking to task name if recipes are available
                                          if (task.taskName && recipes.length > 0) {
                                            const recipeLink = findRecipeLinks(task.taskName, recipes);
                                            if (recipeLink.hasRecipe && recipeLink.recipeId) {
                                              const recipe = recipes.find(r => r.id === recipeLink.recipeId);
                                              return formatInstructionWithRecipeLink(
                                                task.taskName,
                                                recipeLink.recipeId,
                                                recipe?.name,
                                                (recipeId) => {
                                                  const recipe = recipes.find(r => r.id === recipeId);
                                                  if (recipe) {
                                                    setSelectedRecipe(recipe);
                                                  }
                                                }
                                              );
                                            }
                                          }
                                          return task.taskName;
                                        })()}
                                      </label>
                                      {task.status !== 'available' && task.status !== 'completed' && task.assignedTo === userId && (
                                        <div className="flex items-center gap-2">
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                              if (task.status === 'claimed') {
                                                updateTaskStatus(event.id, task.taskId, task.dishId, 'in-progress');
                                              } else if (task.status === 'in-progress') {
                                                updateTaskStatus(event.id, task.taskId, task.dishId, 'completed');
                                              }
                                            }}
                                          >
                                            {task.status === 'claimed' ? 'Start' : task.status === 'in-progress' ? 'Complete' : ''}
                                          </Button>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => unclaimTask(event.id, task.taskId, task.dishId)}
                                          >
                                            Unclaim
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="text-xs text-muted-foreground mt-2">
                                {dishCompletedTasks}/{dishTotalTasks} completed
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </CardHeader>
            </Card>
          );
        })}
      </div>

      {filteredEvents.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3>No events found</h3>
          <p className="text-muted-foreground mb-4">
            {filterStatus === 'all' 
              ? 'Start by adding your first catering event.'
              : `No ${filterStatus} events found.`}
          </p>
          {filterStatus === 'all' && (
            <Button onClick={() => setIsAddingEvent(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Event
            </Button>
          )}
        </div>
      )}

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <Modal
          isOpen={!!selectedRecipe}
          onClose={() => {
            setSelectedRecipe(null);
            setIsEditingRecipe(false);
            setEditedRecipe(null);
          }}
          title={isEditingRecipe && editedRecipe ? editedRecipe.name : selectedRecipe.name}
          size="lg"
        >
          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            {!isEditingRecipe && (
              <div className="flex justify-end mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleStartEditRecipe}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </div>
            )}
            {isEditingRecipe && editedRecipe ? (
              // Edit Mode
              <>
                <div>
                  <Label htmlFor="recipe-name">Name</Label>
                  <Input
                    id="recipe-name"
                    value={editedRecipe.name || ''}
                    onChange={(e) => setEditedRecipe({ ...editedRecipe, name: e.target.value })}
                  />
                </div>
                
                <div>
                  <Label htmlFor="recipe-description">Description</Label>
                  <Textarea
                    id="recipe-description"
                    value={editedRecipe.description || ''}
                    onChange={(e) => setEditedRecipe({ ...editedRecipe, description: e.target.value })}
                    rows={3}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="recipe-yield">Yield</Label>
                    <Input
                      id="recipe-yield"
                      value={editedRecipe.yield || editedRecipe.servings || ''}
                      onChange={(e) => setEditedRecipe({ ...editedRecipe, yield: e.target.value, servings: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="recipe-difficulty">Difficulty</Label>
                    <Select
                      value={editedRecipe.difficulty || 'medium'}
                      onValueChange={(value) => setEditedRecipe({ ...editedRecipe, difficulty: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="recipe-instructions">Instructions</Label>
                  <Textarea
                    id="recipe-instructions"
                    value={
                      Array.isArray(editedRecipe.instructions)
                        ? editedRecipe.instructions.join('\n')
                        : typeof editedRecipe.instructions === 'string'
                        ? editedRecipe.instructions
                        : ''
                    }
                    onChange={(e) => {
                      const value = e.target.value;
                      setEditedRecipe({
                        ...editedRecipe,
                        instructions: value.split('\n').filter(Boolean),
                      });
                    }}
                    rows={8}
                  />
                </div>
                
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={handleCancelEditRecipe}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveRecipe}>
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                </div>
              </>
            ) : (
              // View Mode
              <>
                {selectedRecipe.image && (
                  <div className="mb-4 relative">
                    <img
                      src={selectedRecipe.image}
                      alt={selectedRecipe.name}
                      className="w-full max-h-64 object-contain rounded-xl border cursor-pointer hover:opacity-90 transition-opacity bg-gray-50"
                      onClick={() => setFullSizeImage(selectedRecipe.image || null)}
                    />
                    <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                      Click to view full size
                    </div>
                  </div>
                )}
                
                {selectedRecipe.description && (
                  <p className="text-gray-600">{selectedRecipe.description}</p>
                )}
                
                {selectedRecipe.yield && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Yield: </span>
                    <span className="text-gray-900">{selectedRecipe.yield}</span>
                  </div>
                )}
                
                {selectedRecipe.difficulty && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Difficulty: </span>
                    <span className="text-gray-900 capitalize">{selectedRecipe.difficulty}</span>
                  </div>
                )}
                
                {selectedRecipe.tags && selectedRecipe.tags.length > 0 && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Tags: </span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {selectedRecipe.tags.map((tag: string) => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Ingredients */}
                {selectedRecipe.ingredients && selectedRecipe.ingredients.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">
                      Ingredients ({selectedRecipe.ingredients.length})
                    </h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto border rounded-md p-4 bg-gray-50">
                      {selectedRecipe.ingredients.map((ing: any, idx: number) => {
                        if (typeof ing === 'string') {
                          return (
                            <div key={idx} className="text-sm text-gray-700">
                              {ing}
                            </div>
                          );
                        } else {
                          return (
                            <div key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                              <span className="font-medium">
                                {ing.quantity && ing.unit
                                  ? `${ing.quantity} ${ing.unit}`
                                  : ing.quantity || ''}
                              </span>
                              <span>{ing.name}</span>
                            </div>
                          );
                        }
                      })}
                    </div>
                  </div>
                )}
                
                {/* Instructions */}
                {(() => {
                  let instructions: string[] = [];
                  if (Array.isArray(selectedRecipe.instructions)) {
                    instructions = selectedRecipe.instructions.map((inst: any) => {
                      if (typeof inst === 'string') return inst;
                      return inst.instruction || inst.step || String(inst);
                    });
                  } else if (typeof selectedRecipe.instructions === 'string') {
                    instructions = selectedRecipe.instructions.split('\n').filter(Boolean);
                  }
                  
                  if (instructions.length === 0) return null;
                  
                  return (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 mb-3">
                        Instructions ({instructions.length})
                      </h4>
                      <div className="space-y-2 max-h-64 overflow-y-auto border rounded-md p-4 bg-gray-50">
                        {instructions.map((step, idx) => (
                          <div key={idx} className="text-sm text-gray-700">
                            <span className="font-medium">{idx + 1}.</span> {step}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        </Modal>
      )}

      {/* Method Detail Modal */}
      {selectedMethod && (
        <Modal
          isOpen={!!selectedMethod}
          onClose={() => {
            setSelectedMethod(null);
            setIsEditingMethod(false);
            setEditedMethod(null);
          }}
          title={isEditingMethod && editedMethod ? editedMethod.name : selectedMethod.name}
          size="lg"
        >
          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            {!isEditingMethod && (
              <div className="flex justify-end mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleStartEditMethod}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </div>
            )}
            {isEditingMethod && editedMethod ? (
              // Edit Mode
              <>
                <div>
                  <Label htmlFor="method-name">Name</Label>
                  <Input
                    id="method-name"
                    value={editedMethod.name || ''}
                    onChange={(e) => setEditedMethod({ ...editedMethod, name: e.target.value })}
                  />
                </div>
                
                <div>
                  <Label htmlFor="method-description">Description</Label>
                  <Textarea
                    id="method-description"
                    value={editedMethod.description || ''}
                    onChange={(e) => setEditedMethod({ ...editedMethod, description: e.target.value })}
                    rows={3}
                  />
                </div>
                
                <div>
                  <Label htmlFor="method-video-url">Video URL</Label>
                  <Input
                    id="method-video-url"
                    value={editedMethod.videoUrl || editedMethod.video_url || ''}
                    onChange={(e) => setEditedMethod({ 
                      ...editedMethod, 
                      videoUrl: e.target.value,
                      video_url: e.target.value 
                    })}
                    placeholder="https://..."
                  />
                </div>
                
                <div>
                  <Label htmlFor="method-steps">Steps</Label>
                  <Textarea
                    id="method-steps"
                    value={
                      Array.isArray(editedMethod.instructions || editedMethod.steps)
                        ? (editedMethod.instructions || editedMethod.steps || []).map((step: any) => 
                            typeof step === 'string' ? step : step.instruction || step.step || String(step)
                          ).join('\n')
                        : typeof (editedMethod.instructions || editedMethod.steps) === 'string'
                        ? editedMethod.instructions || editedMethod.steps
                        : ''
                    }
                    onChange={(e) => {
                      const value = e.target.value;
                      const steps = value.split('\n').filter(Boolean);
                      setEditedMethod({
                        ...editedMethod,
                        instructions: steps,
                        steps: steps,
                      });
                    }}
                    rows={8}
                  />
                </div>
                
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={handleCancelEditMethod}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveMethod}>
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                </div>
              </>
            ) : (
              // View Mode
              <>
                {selectedMethod.description && (
                  <p className="text-gray-600">{selectedMethod.description}</p>
                )}
                
                {selectedMethod.videoUrl && (
                  <div className="bg-black rounded-lg overflow-hidden">
                    <video
                      src={selectedMethod.videoUrl}
                      controls
                      className="w-full h-64 object-cover"
                    />
                  </div>
                )}
                
                {selectedMethod.instructions && selectedMethod.instructions.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Steps</h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                      {selectedMethod.instructions.map((step: any, index: number) => (
                        <li key={index}>
                          {typeof step === 'string' ? step : step.instruction || step.step || String(step)}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}
          </div>
        </Modal>
      )}

      {/* Full Size Image Modal */}
      {fullSizeImage && (
        <div 
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-[60] p-4"
          onClick={() => setFullSizeImage(null)}
        >
          <div className="relative max-w-[95vw] max-h-[95vh]">
            <button
              onClick={() => setFullSizeImage(null)}
              className="absolute top-4 right-4 text-white hover:text-gray-300 z-10 bg-black/50 rounded-full p-2"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={fullSizeImage}
              alt="Full size recipe image"
              className="max-w-full max-h-[95vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
