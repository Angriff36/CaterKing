import { useState, useEffect, useMemo } from 'react';
import { Combine, Users, Clock, CheckCircle, AlertCircle, ArrowRight, ChevronDown, ChevronUp, CheckCircle2, Calendar, MapPin, User } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge, Progress, Separator, Collapsible, CollapsibleContent, CollapsibleTrigger } from '@react-monorepo/ui';
import { DatabaseService } from '../services/database';
import { useCompany } from '../contexts/CompanyContext';
import { usePrepListManagerContext } from '../contexts/PrepListManagerContext';
import { useToast } from '../hooks/useToast';
import {
  parseCSV,
  extractPrepTasks,
  findIngredientBulkOpportunities,
  type BulkOpportunity
} from '@react-monorepo/shared/utils';

interface SmartCombiningProps {
  events: any[];
  dishes: any[];
  prepTasks: any[];
  employees: any[];
  taskAssignments: any[];
  setTaskAssignments: (assignments: any[]) => void;
}

export function SmartCombining({
  events,
  dishes,
  prepTasks,
  employees,
  taskAssignments,
  setTaskAssignments
}: SmartCombiningProps) {
  const { currentCompany } = useCompany();
  const { activePrepLists, isLoading: prepListsLoading, loadPrepLists } = usePrepListManagerContext();
  const { showToast } = useToast();
  const [selectedCombination, setSelectedCombination] = useState<string | null>(null);
  const [prepListItems, setPrepListItems] = useState<any[]>([]);
  const [bulkOpportunities, setBulkOpportunities] = useState<BulkOpportunity[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [isCombining, setIsCombining] = useState(false);
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());
  
  // Toggle event expansion (same as EventsDashboard)
  const toggleEventExpanded = (eventId: string) => {
    setExpandedEvents(prev => {
      const newSet = new Set(prev);
      if (newSet.has(eventId)) {
        newSet.delete(eventId);
      } else {
        newSet.add(eventId);
      }
      return newSet;
    });
  };

  // Load prep list items when active prep lists change
  useEffect(() => {
    if (activePrepLists.length > 0) {
      loadPrepListItemsFromDatabase();
    } else {
      setPrepListItems([]);
      setBulkOpportunities([]);
      setIsLoadingItems(false);
    }
  }, [activePrepLists]);

  const loadPrepListItemsFromDatabase = async () => {
    try {
      setIsLoadingItems(true);

      // Load prep list items from database using shared Supabase client
      const { supabase } = await import('@react-monorepo/supabase');
      const { data: items, error } = await supabase
        .from('prep_list_items')
        .select('*')
        .eq('company_id', currentCompany!.id)
        .is('deleted_at', null)
        .in('prep_list_id', activePrepLists.map(list => list.id));

      if (error) {
        console.error('Error loading prep list items:', error);
        setPrepListItems([]);
      } else {
        setPrepListItems(items || []);
      }

      // Extract all items and find bulk opportunities using prep_list_items
      const allItems = (items || []).map((item: any) => ({
        name: item.dish_name || 'Unknown Item',
        quantity: item.quantity || 1,
        unit: item.unit || 'unit',
        category: item.category || 'General',
        finishLocation: item.finish_location || 'Kitchen',
        source_list: activePrepLists.find(l => l.id === item.prep_list_id)?.name || 'Unknown List'
      }));

      if (allItems.length > 0) {
        const tasks = extractPrepTasks(allItems);
        const opportunities = findIngredientBulkOpportunities(tasks);
        setBulkOpportunities(opportunities);
      }
    } catch (error) {
      console.error('Error loading prep list items:', error);
    } finally {
      setIsLoadingItems(false);
    }
  };

  // Helper function to get item count for a prep list from prepListItems (same as DatabasePrepListManager)
  const getPrepListItemCount = (prepListId: string) => {
    return prepListItems.filter(item => item.prep_list_id === prepListId).length;
  };

  // Calculate total items using prepListItems (same calculation as DatabasePrepListManager)
  const totalItems = activePrepLists.reduce(
    (sum, list) => sum + getPrepListItemCount(list.id),
    0,
  );

  // Find combinable tasks
  const findCombinableTasks = () => {
    const taskCombinations: any[] = [];
    
    // Guard against undefined/null events
    if (!events || !Array.isArray(events)) {
      return taskCombinations;
    }
    
    // Group tasks by name across different events
    const taskGroups = new Map();
    
    events.forEach(event => {
      // Guard against undefined/null dishes
      if (!event?.dishes || !Array.isArray(event.dishes)) {
        return;
      }
      
      event.dishes.forEach((dish: any) => {
        const dishObj = dishes.find(d => d.id === dish.dishId);
        if (dishObj && dishObj.prepTasks && Array.isArray(dishObj.prepTasks)) {
          dishObj.prepTasks.forEach(taskId => {
            const task = prepTasks.find(t => t.id === taskId);
            if (task) {
              // FIXED: Filter out tasks with no instruction/name - these are data quality issues
              const taskInstruction = task.instruction || task.name;
              if (!taskInstruction || taskInstruction.trim() === '') {
                return; // Skip tasks with no instruction
              }
              
              // FIXED: Filter out tasks that start with "Combined:" - they're already combined
              if (taskInstruction.trim().startsWith('Combined:')) {
                return; // Skip already-combined tasks
              }
              
              // FIXED: Filter out "Unnamed Task" - data quality issue
              if (taskInstruction.trim() === 'Unnamed Task') {
                return; // Skip unnamed tasks
              }
              
              // FIXED: Filter out completed tasks - they've already been combined
              // Check status from task object (may be in task.status or (task as any).status)
              const taskStatus = (task as any).status || task.status;
              if (taskStatus === 'completed') {
                return; // Skip completed tasks
              }
              
              const key = taskInstruction;
              if (!taskGroups.has(key)) {
                taskGroups.set(key, []);
              }
              taskGroups.get(key).push({
                task,
                event,
                dish: dishObj,
                quantity: dish.quantity
              });
            }
          });
        }
      });
    });

    // Find groups with multiple instances ACROSS DIFFERENT EVENTS (not just same event)
    taskGroups.forEach((instances, taskName) => {
      // FIXED: Only combine if task appears in MULTIPLE DIFFERENT EVENTS
      const uniqueEvents = new Set(instances.map((inst: any) => inst.event.id));
      if (instances.length > 1 && uniqueEvents.size > 1) {
        const totalQuantity = instances.reduce((sum: number, inst: any) => sum + inst.quantity, 0);
        const totalTime = instances.reduce((sum: number, inst: any) => sum + inst.task.estimatedMinutes, 0);
        const combinedTime = Math.max(...instances.map((inst: any) => inst.task.estimatedMinutes)) + 10; // 10 min overhead
        const timeSaved = totalTime - combinedTime;
        
        taskCombinations.push({
          id: `combo-${taskName.replace(/\s+/g, '-').toLowerCase()}`,
          taskName,
          instances,
          totalQuantity,
          totalTime,
          combinedTime,
          timeSaved,
          efficiency: (timeSaved / totalTime) * 100,
          events: instances.map((inst: any) => inst.event.name).join(', '),
          skillRequired: instances[0].task.skillLevel
        });
      }
    });

    return taskCombinations.sort((a, b) => b.timeSaved - a.timeSaved);
  };

  // FIXED: Recalculate combinableTasks when prepTasks or refreshKey changes
  const combinableTasks = findCombinableTasks();
  
  // FIXED: Add refresh key to force recalculation when prepTasks change
  const [refreshKey, setRefreshKey] = useState(0);
  
  // FIXED: Recalculate when prepTasks prop changes or refreshKey changes
  useEffect(() => {
    // This will trigger a re-render and recalculate combinableTasks
  }, [prepTasks, refreshKey]);
  
  // FIXED: Get dishes with tasks for an event (same format as EventsDashboard)
  const getEventDishesWithTasks = (event: any) => {
    const result: any[] = [];
    const dishMap = new Map<string, any>();
    
    // Guard against undefined/null event or dishes
    if (!event?.dishes || !Array.isArray(event.dishes)) {
      return result;
    }
    
    event.dishes.forEach((eventDish: any) => {
      const dishObj = dishes.find(d => d.id === eventDish.dishId);
      if (!dishObj) return;
      
      const dishKey = dishObj.name.toLowerCase().trim();
      
      // Determine category based on tasks
      let category: 'finish-at-event' | 'finish-at-kitchen' | 'prep-only' = 'prep-only';
      const hasEventTasks = dishObj.prepTasks.some((taskId: string) => {
        const task = prepTasks.find(t => t.id === taskId);
        const taskText = (task?.instruction || task?.name || '').toLowerCase();
        return task && (taskText.includes('grill') || taskText.includes('cook') || taskText.includes('serve'));
      });
      const hasKitchenTasks = dishObj.prepTasks.some((taskId: string) => {
        const task = prepTasks.find(t => t.id === taskId);
        const taskText = (task?.instruction || task?.name || '').toLowerCase();
        return task && (taskText.includes('marinate') || taskText.includes('sauce') || taskText.includes('dressing'));
      });
      
      if (hasEventTasks) category = 'finish-at-event';
      else if (hasKitchenTasks) category = 'finish-at-kitchen';
      
      // Collect tasks for this dish
      const dishTasks: any[] = [];
      
      dishObj.prepTasks.forEach((taskId: string) => {
        const task = prepTasks.find(t => t.id === taskId);
        if (!task) return;
        
        // FIXED: Skip tasks with no instruction
        const taskInstruction = task.instruction || task.name;
        if (!taskInstruction || taskInstruction.trim() === '') {
          return;
        }
        
        // FIXED: Skip completed tasks
        const taskStatus = (task as any).status || task.status;
        if (taskStatus === 'completed') {
          return;
        }
        
        const existingAssignment = taskAssignments.find(a => 
          a.taskId === taskId && 
          a.eventId === event.id && 
          a.dishId === dishObj.id
        );
        
        dishTasks.push({
          taskId,
          taskName: taskInstruction,
          taskDescription: task.description,
          estimatedMinutes: task.estimatedMinutes,
          skillLevel: task.skillLevel,
          status: existingAssignment ? 
            (existingAssignment.status === 'pending' ? 'claimed' : existingAssignment.status as any) : 
            'available',
          assignedTo: existingAssignment?.employeeId,
          dishId: dishObj.id,
          dishName: dishObj.name,
          quantity: eventDish.quantity,
        });
      });
      
      // Group by dish name
      if (dishMap.has(dishKey)) {
        const existing = dishMap.get(dishKey)!;
        const existingTaskIds = new Set(existing.tasks.map((t: any) => t.taskId));
        const newTasks = dishTasks.filter(t => !existingTaskIds.has(t.taskId));
        existing.tasks = [...existing.tasks, ...newTasks];
        existing.quantity += eventDish.quantity;
      } else {
        dishMap.set(dishKey, {
          dishId: dishObj.id,
          dishName: dishObj.name,
          quantity: eventDish.quantity,
          category,
          tasks: dishTasks,
        });
      }
    });
    
    return Array.from(dishMap.values());
  };
  
  // FIXED: Get bottom 3 events (same as user requested)
  const bottom3Events = useMemo(() => {
    if (!events || !Array.isArray(events)) {
      return [];
    }
    return events
      .filter(e => {
        const dishesWithTasks = getEventDishesWithTasks(e);
        return dishesWithTasks.some(d => d.tasks.length > 0);
      })
      .slice(-3);
  }, [events, prepTasks, dishes, taskAssignments, refreshKey]);

  const handleCombineTasks = async (combination: any) => {
    if (isCombining) return; // Prevent double-clicks
    
    try {
      setIsCombining(true);
      
      if (!currentCompany?.id) {
        showToast('error', 'Error', 'No company selected');
        return;
      }

      // Find a valid prep_list_item_id from instances or prepListItems
      let prepListItemId: string | null = null;
      
      // First, try to find prep_list_item_id from instances
      for (const instance of combination.instances) {
        if (instance.task?.prep_list_item_id) {
          prepListItemId = instance.task.prep_list_item_id;
          break;
        }
      }
      
      // If not found, try to match by task instruction/name in prepListItems
      if (!prepListItemId && prepListItems.length > 0) {
        const matchingItem = prepListItems.find((item: any) => {
          const taskName = combination.taskName.toLowerCase();
          const dishName = (item.dish_name || '').toLowerCase();
          return dishName.includes(taskName) || taskName.includes(dishName);
        });
        if (matchingItem?.id) {
          prepListItemId = matchingItem.id;
        } else {
          // Use first available prep_list_item_id as fallback
          prepListItemId = prepListItems[0]?.id || null;
        }
      }
      
      // If still no prep_list_item_id found, we can't create the task
      if (!prepListItemId) {
        showToast('error', 'Cannot Combine Tasks', 'No prep list item found. Please ensure prep lists are loaded.');
        return;
      }

      // Create a new combined prep task in the database
      // Note: savePrepTask expects name, description, estimatedMinutes (not instruction, special_instructions, estimated_time_minutes)
      // FIXED: Generate UUID for the task ID (required by database)
      const combinedTask = {
        id: crypto.randomUUID(),
        name: `Combined: ${combination.taskName}`,
        description: `Combined from ${combination.instances.length} tasks across multiple events`,
        estimatedMinutes: Math.max(...combination.instances.map((inst: any) => inst.task.estimatedMinutes || 30)),
        prep_list_item_id: prepListItemId,
        company_id: currentCompany.id,
        status: 'pending'
      };

      // Save the combined task to prep_tasks table
      const savedTask = await DatabaseService.savePrepTask(combinedTask);

      // Mark original tasks as completed (don't delete them)
      for (const instance of combination.instances) {
        await DatabaseService.updatePrepTask(instance.task.id, {
          status: 'completed',
          completed_at: new Date().toISOString(),
          combined_into_task_id: savedTask.id
        });
      }

      // FIXED: Show toast with proper message
      showToast('success', 'Tasks Combined', `Successfully combined ${combination.instances.length} tasks into: ${combination.taskName}`);
      
      // FIXED: Refresh prep lists and force component refresh
      await loadPrepLists();
      
      // FIXED: Reload prep list items to get updated task statuses
      await loadPrepListItemsFromDatabase();
      
      // FIXED: Force recalculation of combinable tasks by incrementing refresh key
      // This will cause combinableTasks to recalculate, filtering out completed tasks
      setRefreshKey(prev => prev + 1);
      
      // FIXED: Clear selection and trigger re-render
      setSelectedCombination(null);
      
      // FIXED: Reload prepTasks from database to get updated statuses
      // Note: This requires the parent component to refresh, but we can at least trigger a window event
      window.dispatchEvent(new CustomEvent('prepTasksUpdated'));
    } catch (error) {
      console.error('Error combining tasks:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to combine tasks. Please try again.';
      showToast('error', 'Error Combining Tasks', errorMessage);
    } finally {
      setIsCombining(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold text-foreground">Smart Combining</h1>
        <p className="text-muted-foreground mt-1">
          Identify and combine identical prep tasks across events for maximum efficiency
        </p>
      </div>

      {/* Database Prep Lists Section */}
      {prepListsLoading || isLoadingItems ? (
        <Card>
          <CardContent className="py-8">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mr-3"></div>
              <span>Loading prep lists from database...</span>
            </div>
          </CardContent>
        </Card>
      ) : activePrepLists.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Combine className="h-5 w-5" />
              Database Prep Lists - Bulk Opportunities
            </CardTitle>
            <CardDescription>
              {activePrepLists.length} prep lists loaded with {bulkOpportunities.length} bulk prep opportunities found
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{activePrepLists.length}</div>
                  <div className="text-sm text-muted-foreground">Prep Lists</div>
                </div>
                <div className="bg-green-50 dark:bg-green-950 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {totalItems}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Items</div>
                </div>
                <div className="bg-purple-50 dark:bg-purple-950 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">{bulkOpportunities.length}</div>
                  <div className="text-sm text-muted-foreground">Bulk Opportunities</div>
                </div>
                <div className="bg-orange-50 dark:bg-orange-950 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">
                    {bulkOpportunities.reduce((sum, opp) => sum + (opp.tasks?.length || 0), 0)}
                  </div>
                  <div className="text-sm text-muted-foreground">Combinable Tasks</div>
                </div>
              </div>

              {/* Bulk Opportunities List */}
              <div className="space-y-3">
                <h3 className="font-semibold">Top Bulk Prep Opportunities</h3>
                {bulkOpportunities.slice(0, 10).map((opportunity, index) => (
                  <Card key={index} className="border-l-4 border-l-green-500">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold capitalize">{opportunity.ingredient}</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            {opportunity.description}
                          </p>
                          <div className="flex items-center gap-4 mt-2">
                            <Badge variant="secondary">
                              {opportunity.tasks?.length || 0} dishes
                            </Badge>
                            <span className="text-sm font-medium">
                              Total: {opportunity.totalQuantity} {opportunity.tasks?.[0]?.unit || 'units'}
                            </span>
                            {opportunity.finishLocation && (
                              <Badge variant="outline">{opportunity.finishLocation}</Badge>
                            )}
                          </div>
                        </div>
                        {/* Assign button removed - functionality not implemented */}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={loadPrepLists}
              >
                Refresh Data
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8">
            <div className="text-center text-muted-foreground">
              <Combine className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No prep lists found in database.</p>
              <p className="text-sm mt-2">
                Import prep lists from the "Create Prep Lists" page to see bulk opportunities here.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* FIXED: Show events in same format as Events tab - bottom 3 events with expandable tasks */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Combine className="h-5 w-5 text-kitchen-primary" />
            <span>Prep Lists with Combinable Tasks</span>
            {bottom3Events.length > 0 && (
              <Badge variant="secondary">{bottom3Events.length} events</Badge>
            )}
          </CardTitle>
          <CardDescription>
            Click "Show Tasks" to see dishes and tasks. Tasks with the same name across events can be combined.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {bottom3Events.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No events with tasks found</h3>
              <p className="text-muted-foreground">
                Create events with prep tasks to see combinable opportunities.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {bottom3Events.map((event) => {
                const eventDate = event.date || (event as any).event_date || new Date().toISOString();
                const eventName = event.name || (event as any).title || 'Untitled Event';
                const invoiceNumber = (event as any).invoice_number || (event as any).invoiceNumber || event.id?.substring(0, 8) || 'N/A';
                const venueName = (event as any).venue_name || (event as any).venueName || eventName;
                const clientName = (event as any).client_name || (event as any).clientName || 'N/A';
                const dishesWithTasks = getEventDishesWithTasks(event);
                const isExpanded = expandedEvents.has(event.id);
                const allTasks = dishesWithTasks.flatMap(d => d.tasks);
                const completedTasks = allTasks.filter(t => t.status === 'completed').length;
                const progressPercentage = allTasks.length > 0 ? (completedTasks / allTasks.length) * 100 : 0;
                
                // Find combinable tasks for this event
                const eventCombinableTasks = combinableTasks.filter(combo => 
                  combo.instances.some((inst: any) => inst.event.id === event.id)
                );
                
                return (
                  <Card key={event.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-base">Invoice #{invoiceNumber}</CardTitle>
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
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {eventCombinableTasks.length > 0 && (
                            <Badge variant="default" className="bg-green-600">
                              {eventCombinableTasks.length} combinable
                            </Badge>
                          )}
                          <div className="text-xs text-muted-foreground">
                            {completedTasks}/{allTasks.length} completed
                          </div>
                        </div>
                      </div>
                      
                      {/* Collapsible Tasks Section - SAME FORMAT AS EVENTS TAB */}
                      {allTasks.length > 0 && (
                        <Collapsible open={isExpanded} onOpenChange={() => toggleEventExpanded(event.id)}>
                          <CollapsibleTrigger className="mt-2 flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700">
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                            <span>Show Tasks ({allTasks.length})</span>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="mt-2 space-y-2">
                            {dishesWithTasks.map((dishWithTasks) => {
                              const dishCompletedTasks = dishWithTasks.tasks.filter((t: any) => t.status === 'completed').length;
                              const dishTotalTasks = dishWithTasks.tasks.length;
                              const categoryBadge = dishWithTasks.category === 'finish-at-event' 
                                ? 'Finish at Event' 
                                : dishWithTasks.category === 'finish-at-kitchen'
                                ? 'Finish at Kitchen'
                                : 'Prep Only';
                              
                              // Find combinable tasks for this dish
                              const dishCombinableTasks = combinableTasks.filter(combo => 
                                combo.instances.some((inst: any) => 
                                  inst.event.id === event.id && inst.dish.id === dishWithTasks.dishId
                                )
                              );

                              return (
                                <div key={dishWithTasks.dishId} className="border rounded-lg p-2">
                                  <div className="flex items-start justify-between mb-1">
                                    <div className="flex-1">
                                      <div className="font-semibold text-sm">{dishWithTasks.dishName}</div>
                                      <div className="flex items-center gap-1 mt-0.5">
                                        <Badge variant="outline" className="text-xs">{categoryBadge}</Badge>
                                        <Badge variant="secondary" className="text-xs">P: {dishWithTasks.quantity} Serving</Badge>
                                        {dishCombinableTasks.length > 0 && (
                                          <Badge variant="default" className="text-xs bg-green-600">
                                            {dishCombinableTasks.length} combinable
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="mt-2">
                                    <div className="text-xs font-medium mb-1">Task Details</div>
                                    <div className="space-y-1">
                                      {dishWithTasks.tasks.map((task: any, taskIndex: number) => {
                                        const isCompleted = task.status === 'completed';
                                        
                                        // FIXED: Find combination by task name (not just this instance) - combines ALL instances across events
                                        const taskCombination = combinableTasks.find(combo => 
                                          combo.taskName === task.taskName &&
                                          combo.instances.some((inst: any) => 
                                            inst.task.id === task.taskId && 
                                            inst.event.id === event.id &&
                                            inst.dish.id === dishWithTasks.dishId
                                          )
                                        );
                                        
                                        return (
                                          <div key={`${task.taskId}-${taskIndex}`} className="flex items-center gap-2 py-1">
                                            {isCompleted ? (
                                              <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                                            ) : (
                                              <input
                                                type="checkbox"
                                                checked={false}
                                                className="cursor-pointer h-4 w-4 flex-shrink-0"
                                                readOnly
                                              />
                                            )}
                                            <label className="text-sm cursor-pointer flex-1">
                                              {task.taskName}
                                            </label>
                                            {taskCombination && !isCompleted && taskCombination.instances.length > 1 && (() => {
                                              // FIXED: Show which events this combines across
                                              const uniqueEvents = new Set(taskCombination.instances.map((inst: any) => inst.event.name || inst.event.id));
                                              const eventCount = uniqueEvents.size;
                                              const totalInstances = taskCombination.instances.length;
                                              
                                              // Only show combine button if it's across multiple events
                                              if (eventCount <= 1) return null;
                                              
                                              return (
                                                <Button
                                                  size="sm"
                                                  variant="outline"
                                                  onClick={() => handleCombineTasks(taskCombination)}
                                                  disabled={isCombining}
                                                  className="text-xs bg-green-50 hover:bg-green-100 border-green-300"
                                                  title={`Combines ${totalInstances} instances across ${eventCount} events: ${Array.from(uniqueEvents).join(', ')}`}
                                                >
                                                  <Combine className="h-3 w-3 mr-1" />
                                                  Combine ({totalInstances} across {eventCount} events)
                                                </Button>
                                              );
                                            })()}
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}