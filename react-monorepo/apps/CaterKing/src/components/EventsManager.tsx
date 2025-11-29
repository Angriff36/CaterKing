import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';
import { Input } from '@react-monorepo/ui';
import { Label } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@react-monorepo/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@react-monorepo/ui';
import { Plus, Calendar, Trash2, CheckCircle2 } from 'lucide-react';
import type { Event, Dish } from '../App';

interface EventsManagerProps {
  events: Event[];
  setEvents: (events: Event[]) => void;
  dishes: Dish[];
  onDeleteEvent?: (eventId: string) => Promise<void>;
}

export function EventsManager({ events, setEvents, dishes, onDeleteEvent }: EventsManagerProps) {
  const [isAddingEvent, setIsAddingEvent] = useState(false);
  const [newEvent, setNewEvent] = useState({ name: '', date: '', dishes: [] as { dishId: string; quantity: number }[] });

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
    if (onDeleteEvent) {
      // Call database service to delete event
      await onDeleteEvent(eventId);
    } else {
      // Fallback to local state update if no handler provided
      setEvents(events.filter(event => event.id !== eventId));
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

  const togglePrepItemCompletion = (eventId: string, prepItemIndex: number) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    const prepItems = (event as any).prepItems || [];
    if (prepItemIndex >= prepItems.length) return;

    const updatedPrepItems = [...prepItems];
    const prepItem = updatedPrepItems[prepItemIndex];
    
    // Toggle completion status - support both is_completed and isCompleted field names
    const isCurrentlyCompleted = prepItem.is_completed || prepItem.isCompleted || false;
    updatedPrepItems[prepItemIndex] = {
      ...prepItem,
      is_completed: !isCurrentlyCompleted,
      isCompleted: !isCurrentlyCompleted,
    };

    // Update the event with modified prep items
    const updatedEvents = events.map(e => 
      e.id === eventId 
        ? { ...e, prepItems: updatedPrepItems }
        : e
    );
    
    setEvents(updatedEvents);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Events</h1>
          <p className="text-muted-foreground">Manage your catering events</p>
        </div>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {events.map((event) => {
          // Handle both database format (event_date, prepItems) and app format (date, dishes)
          const eventDate = event.date || (event as any).event_date || new Date().toISOString();
          const eventName = event.name || (event as any).title || 'Untitled Event';
          const eventDishes = event.dishes || [];
          const prepItems = (event as any).prepItems || [];
          
          return (
            <Card key={event.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{eventName}</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteEvent(event.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <Calendar className="mr-1 h-4 w-4" />
                  {new Date(eventDate).toLocaleDateString()}
                </div>
              </CardHeader>
              <CardContent>
                <div>
                  <h4 className="mb-2 font-medium">
                    {prepItems.length > 0 ? `Prep Items (${prepItems.length}):` : eventDishes.length > 0 ? 'Dishes:' : 'Items:'}
                  </h4>
                  <div className="space-y-1">
                    {prepItems.length > 0 ? (
                      prepItems.slice(0, 5).map((item: any, index: number) => {
                        // Try to get the actual dish name from various sources
                        const dishName = item.dish_name || 
                                         item.name || 
                                         item.item_name ||
                                         (item.ingredients && item.ingredients[0]?.name) ||
                                         'Unknown Item';
                        const isCompleted = item.is_completed || item.isCompleted || false;
                        return (
                          <div 
                            key={index} 
                            className="flex items-center justify-between text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 rounded px-2 py-1 transition-colors"
                            onClick={() => togglePrepItemCompletion(event.id, index)}
                          >
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              {isCompleted ? (
                                <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                              ) : (
                                <input
                                  type="checkbox"
                                  checked={false}
                                  onChange={() => togglePrepItemCompletion(event.id, index)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="cursor-pointer h-4 w-4 flex-shrink-0"
                                />
                              )}
                              <span 
                                className={isCompleted ? 'line-through text-muted-foreground' : ''}
                              >
                                {dishName}
                              </span>
                            </div>
                            <Badge variant="outline">×{item.servings || 1}</Badge>
                          </div>
                        );
                      })
                    ) : eventDishes.length > 0 ? (
                      eventDishes.map((dish, index) => {
                        const dishInfo = dishes.find(d => d.id === dish.dishId);
                        return (
                          <div key={index} className="flex items-center justify-between text-sm">
                            <span>{dishInfo?.name || 'Unknown Dish'}</span>
                            <Badge variant="outline">×{dish.quantity}</Badge>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-sm text-muted-foreground italic">No prep items yet - add items to prep list</p>
                    )}
                    {prepItems.length > 5 && (
                      <p className="text-xs text-muted-foreground italic">+{prepItems.length - 5} more items...</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {events.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3>No events yet</h3>
          <p className="text-muted-foreground mb-4">Start by adding your first catering event.</p>
          <Button onClick={() => setIsAddingEvent(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Your First Event
          </Button>
        </div>
      )}
    </div>
  );
}