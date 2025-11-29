import { useState } from 'react';
import { Plus, Save, Calendar, Users, Clock, ChefHat } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input, Label, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Badge, Separator } from '@react-monorepo/ui';

interface CreatePrepListsProps {
  events: any[];
  dishes: any[];
  prepTasks: any[];
  employees: any[];
}

export function CreatePrepLists({ events, dishes, prepTasks, employees }: CreatePrepListsProps) {
  const [listName, setListName] = useState('');
  const [selectedEvent, setSelectedEvent] = useState('');
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const handleTaskToggle = (taskId: string) => {
    setSelectedTasks(prev => 
      prev.includes(taskId) 
        ? prev.filter(id => id !== taskId)
        : [...prev, taskId]
    );
  };

  const handleSaveList = () => {
    // Implementation would save the prep list
    console.log('Saving prep list:', {
      name: listName,
      event: selectedEvent,
      tasks: selectedTasks,
      notes,
      priority
    });
  };

  const selectedEvent_obj = events.find(e => e.id === selectedEvent);
  const eventDishes = selectedEvent_obj?.dishes || [];
  const relevantTasks = prepTasks.filter(task => 
    eventDishes.some(dish => dishes.find(d => d.id === dish.dishId)?.prepTasks.includes(task.id))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold text-foreground">Create Prep Lists</h1>
        <p className="text-muted-foreground mt-1">
          Build organized preparation lists for your kitchen team
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Plus className="h-5 w-5 text-kitchen-primary" />
              <span>New Prep List</span>
            </CardTitle>
            <CardDescription>
              Create a custom preparation list for your event
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="list-name">List Name</Label>
                <Input
                  id="list-name"
                  placeholder="e.g., Wedding Reception Prep"
                  value={listName}
                  onChange={(e) => setListName(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="event-select">Event</Label>
                <Select value={selectedEvent} onValueChange={setSelectedEvent}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an event" />
                  </SelectTrigger>
                  <SelectContent>
                    {events.map((event) => (
                      <SelectItem key={event.id} value={event.id}>
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4" />
                          <span>{event.name} - {event.date}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="priority">Priority Level</Label>
                <Select value={priority} onValueChange={(value: 'low' | 'medium' | 'high') => setPriority(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">
                      <Badge variant="outline" className="mr-2">Low</Badge>
                      Standard timeline
                    </SelectItem>
                    <SelectItem value="medium">
                      <Badge variant="secondary" className="mr-2">Medium</Badge>
                      Normal priority
                    </SelectItem>
                    <SelectItem value="high">
                      <Badge variant="destructive" className="mr-2">High</Badge>
                      Rush order
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            {/* Task Selection */}
            <div>
              <Label>Select Preparation Tasks</Label>
              <p className="text-sm text-muted-foreground mb-3">
                {selectedEvent ? 'Tasks relevant to selected event:' : 'Select an event to see relevant tasks'}
              </p>
              
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {selectedEvent ? (
                  relevantTasks.length > 0 ? (
                    relevantTasks.map((task) => (
                      <div 
                        key={task.id}
                        className={`p-3 border rounded-lg cursor-pointer transition-all hover:bg-accent ${
                          selectedTasks.includes(task.id) ? 'border-kitchen-primary bg-kitchen-primary/5' : 'border-border'
                        }`}
                        onClick={() => handleTaskToggle(task.id)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{task.instruction || task.name || 'Unnamed Task'}</h4> {/* FIXED: Use instruction (database field) with fallback */}
                            <p className="text-xs text-muted-foreground mt-1">
                              {task.description}
                            </p>
                            <div className="flex items-center space-x-2 mt-2">
                              <Badge variant="outline" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                {task.estimatedMinutes}m
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {task.skillLevel}
                              </Badge>
                            </div>
                          </div>
                          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                            selectedTasks.includes(task.id) 
                              ? 'bg-kitchen-primary border-kitchen-primary' 
                              : 'border-muted-foreground'
                          }`}>
                            {selectedTasks.includes(task.id) && (
                              <div className="w-2 h-2 bg-white rounded-sm" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted-foreground text-center py-4">
                      No preparation tasks found for this event.
                    </p>
                  )
                ) : (
                  <p className="text-muted-foreground text-center py-4">
                    Select an event to see available tasks.
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Notes & Instructions</Label>
              <Textarea
                id="notes"
                placeholder="Special instructions, dietary requirements, setup notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            <Button 
              onClick={handleSaveList}
              disabled={!listName || !selectedEvent || selectedTasks.length === 0}
              className="w-full"
            >
              <Save className="h-4 w-4 mr-2" />
              Create Prep List
            </Button>
          </CardContent>
        </Card>

        {/* Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>
              Review your prep list before saving
            </CardDescription>
          </CardHeader>
          <CardContent>
            {listName && selectedEvent ? (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-lg">{listName}</h3>
                  <p className="text-muted-foreground">
                    {events.find(e => e.id === selectedEvent)?.name} - {events.find(e => e.id === selectedEvent)?.date}
                  </p>
                  <Badge variant={priority === 'high' ? 'destructive' : priority === 'medium' ? 'secondary' : 'outline'}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)} Priority
                  </Badge>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Selected Tasks ({selectedTasks.length})</h4>
                  <div className="space-y-2">
                    {selectedTasks.map(taskId => {
                      const task = prepTasks.find(t => t.id === taskId);
                      if (!task) return null;
                      
                      return (
                        <div key={taskId} className="flex items-center space-x-2 text-sm">
                          <ChefHat className="h-4 w-4 text-kitchen-primary" />
                          <span>{task.instruction || task.name || 'Unnamed Task'}</span> {/* FIXED: Use instruction (database field) with fallback */}
                          <Badge variant="outline" className="text-xs">
                            {task.estimatedMinutes}m
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {notes && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="font-medium mb-2">Notes</h4>
                      <p className="text-sm text-muted-foreground">{notes}</p>
                    </div>
                  </>
                )}

                <Separator />

                <div className="text-sm text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span>Total estimated time:</span>
                    <span className="font-medium">
                      {selectedTasks.reduce((total, taskId) => {
                        const task = prepTasks.find(t => t.id === taskId);
                        return total + (task?.estimatedMinutes || 0);
                      }, 0)} minutes
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Tasks selected:</span>
                    <span className="font-medium">{selectedTasks.length}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Plus className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Fill in the form to see a preview</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}