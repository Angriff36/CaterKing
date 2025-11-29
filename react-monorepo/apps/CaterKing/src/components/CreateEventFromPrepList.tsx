import React, { useState } from 'react';
import { Calendar, FileText, Plus, X } from 'lucide-react';
import { PrepList, Event, EventPrepItem } from '@react-monorepo/shared/types';

interface CreateEventFromPrepListProps {
  prepLists: PrepList[];
  onCreateEvent: (event: Omit<Event, 'id'>) => void;
  onClose: () => void;
  companyId?: string;
}

const CreateEventFromPrepList: React.FC<CreateEventFromPrepListProps> = ({
  prepLists,
  onCreateEvent,
  onClose,
  companyId,
}) => {
  const [selectedPrepList, setSelectedPrepList] = useState<PrepList | null>(
    null
  );
  const [eventDetails, setEventDetails] = useState({
    name: '',
    date: new Date().toISOString().split('T')[0],
    invoiceNumber: '',
    venue: '',
    guestCount: 0,
  });

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPrepList || !eventDetails.name.trim()) return;

    try {
      // Convert prep list items to event prep items
      const eventPrepItems: EventPrepItem[] = (
        selectedPrepList.items || []
      ).map(item => ({
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: item.name,
        servings: 1,
        finishLocation: 'kitchen',
        ingredients: [
          {
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            instructions:
              item.notes ||
              `Prepare ${item.quantity} ${item.unit} ${item.name}`,
          },
        ],
        specialInstructions: item.notes || '',
        priority: 'medium' as const,
        prepListId: selectedPrepList.id,
      }));

      const newEvent: Omit<Event, 'id'> = {
        name: eventDetails.name,
        date: eventDetails.date,
        venue_name: eventDetails.venue,
        guest_count: eventDetails.guestCount,
        invoiceNumber: eventDetails.invoiceNumber || `INV-${Date.now()}`,
        prepItems: eventPrepItems,
        status: 'planning',
        totalServings: eventDetails.guestCount || 1,
        company_id: companyId,
      };

      await onCreateEvent(newEvent);
      onClose();
    } catch (error) {
      console.error('Failed to create event from prep list:', error);
      // Error will be handled by the parent component's error handling
      throw error;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Create Event from Prep List
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleCreateEvent} className="p-6 space-y-6">
          {/* Prep List Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Prep List
            </label>
            <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded-md">
              {prepLists.map(prepList => (
                <button
                  key={prepList.id}
                  type="button"
                  onClick={() => setSelectedPrepList(prepList)}
                  className={`w-full text-left p-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700 ${
                    selectedPrepList?.id === prepList.id
                      ? 'bg-blue-50 dark:bg-blue-900 border-blue-200 dark:border-blue-700'
                      : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {prepList.name}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {prepList.items?.length || 0} items
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Event Details */}
          {selectedPrepList && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Event Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    value={eventDetails.name}
                    onChange={e =>
                      setEventDetails(prev => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Enter event name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    value={eventDetails.date}
                    onChange={e =>
                      setEventDetails(prev => ({
                        ...prev,
                        date: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Venue
                  </label>
                  <input
                    type="text"
                    value={eventDetails.venue}
                    onChange={e =>
                      setEventDetails(prev => ({
                        ...prev,
                        venue: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Event venue"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Guest Count
                  </label>
                  <input
                    type="number"
                    value={eventDetails.guestCount}
                    onChange={e =>
                      setEventDetails(prev => ({
                        ...prev,
                        guestCount: parseInt(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Number of guests"
                    min="0"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    value={eventDetails.invoiceNumber}
                    onChange={e =>
                      setEventDetails(prev => ({
                        ...prev,
                        invoiceNumber: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Invoice number (optional)"
                  />
                </div>
              </div>

              {/* Preview */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-md p-4">
                <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Preview: Items from "{selectedPrepList.name}"
                </h4>
                <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                  {selectedPrepList.items?.slice(0, 5).map((item, index) => (
                    <div key={index}>
                      • {item.quantity} {item.unit} {item.name}
                    </div>
                  ))}
                  {selectedPrepList.items &&
                    selectedPrepList.items.length > 5 && (
                      <div className="text-gray-500">
                        ... and {selectedPrepList.items.length - 5} more items
                      </div>
                    )}
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedPrepList || !eventDetails.name.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Create Event</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateEventFromPrepList;
