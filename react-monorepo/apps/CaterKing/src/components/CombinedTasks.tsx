import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@react-monorepo/ui';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@react-monorepo/ui';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@react-monorepo/ui';
import { Combine, Clock, User, Calendar, CheckSquare, AlertCircle } from 'lucide-react';
import type { Event, Dish, PrepTask, Employee, TaskAssignment } from '../App';
import { extractDishName } from '@react-monorepo/shared/utils';

interface CombinedTasksProps {
  events: Event[];
  dishes: Dish[];
  prepTasks: PrepTask[];
  employees: Employee[];
  taskAssignments: TaskAssignment[];
  setTaskAssignments: (assignments: TaskAssignment[]) => void;
}

interface CombinedTask {
  taskId: string;
  taskName: string;
  totalQuantity: number;
  totalTime: number;
  skillLevel: string;
  events: Array<{
    eventId: string;
    eventName: string;
    eventDate: string;
    dishQuantities: Array<{
      dishId: string;
      dishName: string;
      quantity: number;
    }>;
  }>;
}

export function CombinedTasks({
  events,
  dishes,
  prepTasks,
  employees,
  taskAssignments,
  setTaskAssignments
}: CombinedTasksProps) {
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  useEffect(() => {
    if (!selectedEmployee && employees && Array.isArray(employees) && employees.length === 1) {
      setSelectedEmployee(employees[0].id);
    }
  }, [selectedEmployee, employees]);
  const [_isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [_selectedTask, setSelectedTask] = useState<CombinedTask | null>(null);

  // Calculate combined tasks across all events
  const combinedTasks = useMemo(() => {
    const taskMap = new Map<string, CombinedTask>();

    // Guard against undefined/null events, dishes, and prepTasks
    if (!events || !Array.isArray(events) || !dishes || !Array.isArray(dishes) || !prepTasks || !Array.isArray(prepTasks)) {
      return Array.from(taskMap.values());
    }

    events.forEach(event => {
      // Use event.dishes if available, otherwise fall back to generating from prepItems
      const eventDishes = event.dishes || (event.prepItems || []).map((prepItem: unknown, index: number) => {
        // FIXED: Generate dish ID using dish name (consistent with actual dishes array) instead of index
        // This ensures event.dishes[].dishId matches dishes[].id for proper lookup
        const dishName = extractDishName(prepItem as any);
        const normalizedDishName = dishName.toLowerCase().trim().replace(/\s+/g, '-');
        const dishId = `dish-${event.id}-${normalizedDishName}`;
        
        return {
          dishId, // Use name-based ID to match dishes array
          quantity: prepItem.servings || 1
        };
      });


      eventDishes.forEach((eventDish: any) => {
        const dish = dishes.find(d => d.id === eventDish.dishId);
        if (!dish || !dish.prepTasks || !Array.isArray(dish.prepTasks)) return;

        dish.prepTasks.forEach(taskId => {
          const task = prepTasks.find(t => t.id === taskId);
          if (!task) return;

          if (!taskMap.has(taskId)) {
            taskMap.set(taskId, {
              taskId,
              taskName: task.instruction || task.name || 'Unnamed Task', // FIXED: Use instruction (database field) with fallback
              totalQuantity: 0,
              totalTime: 0,
              skillLevel: task.skillLevel,
              events: []
            });
          }

          const combinedTask = taskMap.get(taskId)!;
          combinedTask.totalQuantity += eventDish.quantity;
          combinedTask.totalTime += task.estimatedMinutes * eventDish.quantity;

          // Find or create event entry
          let eventEntry = combinedTask.events.find(e => e.eventId === event.id);
          if (!eventEntry) {
            eventEntry = {
              eventId: event.id,
              eventName: event.name,
              eventDate: event.date,
              dishQuantities: []
            };
            combinedTask.events.push(eventEntry);
          }

          // Add dish quantity
          eventEntry.dishQuantities.push({
            dishId: dish.id,
            dishName: dish.name,
            quantity: eventDish.quantity
          });
        });
      });
    });

    return Array.from(taskMap.values()).sort((a, b) => b.totalTime - a.totalTime);
  }, [events, dishes, prepTasks]);

  const assignTask = (combinedTask: CombinedTask, employeeId: string) => {
    const newAssignments: TaskAssignment[] = [];

    combinedTask.events.forEach(event => {
      event.dishQuantities.forEach(dish => {
        const assignment: TaskAssignment = {
          id: `${Date.now()}-${Math.random()}`,
          taskId: combinedTask.taskId,
          employeeId,
          eventId: event.eventId,
          dishId: dish.dishId,
          quantity: dish.quantity,
          status: 'pending',
          assignedAt: new Date().toISOString()
        };
        newAssignments.push(assignment);
      });
    });

    setTaskAssignments([...(taskAssignments || []), ...newAssignments]);
    setIsAssignDialogOpen(false);
    setSelectedTask(null);
    setSelectedEmployee('');
  };

  const getTaskStatus = (taskId: string) => {
    if (!taskAssignments || !Array.isArray(taskAssignments)) {
      return 'unassigned';
    }
    const assignments = taskAssignments.filter(a => a.taskId === taskId);
    if (assignments.length === 0) return 'unassigned';
    
    const completed = assignments.filter(a => a.status === 'completed').length;
    const inProgress = assignments.filter(a => a.status === 'in-progress').length;
    
    if (completed === assignments.length) return 'completed';
    if (inProgress > 0 || completed > 0) return 'in-progress';
    return 'assigned';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'unassigned':
        return 'bg-gray-100 text-gray-800';
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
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

  const qualifiedEmployees = (skillLevel: string) => {
    if (!employees || !Array.isArray(employees)) {
      return [];
    }
    const skillLevels = ['beginner', 'intermediate', 'advanced'];
    const requiredIndex = skillLevels.indexOf(skillLevel);
    return employees.filter(emp => skillLevels.indexOf(emp.skillLevel) >= requiredIndex);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1>Combined Tasks</h1>
        <p className="text-muted-foreground">
          View and assign preparation tasks consolidated across all events
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{combinedTasks.length}</div>
            <p className="text-xs text-muted-foreground">Unique prep tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">
              {Math.round(combinedTasks.reduce((sum, task) => sum + task.totalTime, 0) / 60)}h
            </div>
            <p className="text-xs text-muted-foreground">Estimated work</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Assigned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">
              {combinedTasks.filter(task => getTaskStatus(task.taskId) !== 'unassigned').length}
            </div>
            <p className="text-xs text-muted-foreground">Tasks assigned</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">
              {combinedTasks.filter(task => getTaskStatus(task.taskId) === 'completed').length}
            </div>
            <p className="text-xs text-muted-foreground">Tasks finished</p>
          </CardContent>
        </Card>
      </div>

      {/* Combined Tasks Table */}
      <Card>
        <CardHeader>
          <CardTitle>Combined Prep Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          {combinedTasks.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Task</TableHead>
                  <TableHead>Skill Level</TableHead>
                  <TableHead>Total Quantity</TableHead>
                  <TableHead>Total Time</TableHead>
                  <TableHead>Events</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {combinedTasks.map((task) => {
                  const status = getTaskStatus(task.taskId);
                  return (
                    <TableRow key={task.taskId}>
                      <TableCell>{task.taskName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getSkillLevelColor(task.skillLevel)}>
                          {task.skillLevel}
                        </Badge>
                      </TableCell>
                      <TableCell>{task.totalQuantity}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {Math.round(task.totalTime)} min
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {task.events.map(event => (
                            <div key={event.eventId} className="text-sm">
                              <span className="font-medium">{event.eventName}</span>
                              <div className="text-xs text-muted-foreground">
                                {new Date(event.eventDate).toLocaleDateString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getStatusColor(status)}>
                          {status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {status === 'unassigned' && (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                size="sm" 
                                onClick={() => setSelectedTask(task)}
                              >
                                <User className="w-3 h-3 mr-1" />
                                Assign
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Assign Task: {task.taskName}</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <p className="text-sm text-muted-foreground mb-2">
                                    This task will be assigned across {task.events.length} event(s) 
                                    with a total quantity of {task.totalQuantity} and estimated time of {Math.round(task.totalTime)} minutes.
                                  </p>
                                  <div className="text-sm space-y-1">
                                    {task.events.map(event => (
                                      <div key={event.eventId} className="flex justify-between">
                                        <span>{event.eventName}</span>
                                        <span>{event.dishQuantities.reduce((sum, dish) => sum + dish.quantity, 0)} items</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <label className="text-sm">Assign to Employee:</label>
                                  <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                                    <SelectTrigger data-testid={`bulk-assign-trigger-${task.taskId}`}>
                                      <SelectValue placeholder="Select employee" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {qualifiedEmployees(task.skillLevel).map(employee => (
                                        <SelectItem
                                          key={employee.id}
                                          value={employee.id}
                                          data-testid={`bulk-assign-option-${task.taskId}-${employee.id}`}
                                        >
                                          {employee.name} ({employee.role}) - {employee.skillLevel}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  {qualifiedEmployees(task.skillLevel).length === 0 && (
                                    <div className="flex items-center gap-2 mt-2 text-sm text-orange-600">
                                      <AlertCircle className="w-4 h-4" />
                                      No employees qualified for {task.skillLevel} level tasks
                                    </div>
                                  )}
                                </div>
                                <div className="flex justify-end gap-2">
                                  <Button variant="outline" onClick={() => {
                                    setSelectedTask(null);
                                    setSelectedEmployee('');
                                  }}>
                                    Cancel
                                  </Button>
                                  <Button 
                                    onClick={() => assignTask(task, selectedEmployee)}
                                    disabled={!selectedEmployee}
                                  >
                                    Assign Task
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <Combine className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3>No tasks to combine</h3>
              <p className="text-muted-foreground">
                Add events with dishes that have prep tasks to see the combined view.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
