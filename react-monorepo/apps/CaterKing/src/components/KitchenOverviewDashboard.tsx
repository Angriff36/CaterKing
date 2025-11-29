import React from 'react';
import { 
  Clock, 
  CheckCircle, 
  Calendar, 
  Users, 
  TrendingUp,
  Activity,
  ChefHat
} from 'lucide-react';

interface KitchenOverviewDashboardProps {
  events: any[];
  teamMembers: any[];
  groupedItems: any[];
  recipes: any[];
  onClaimTask: (eventId: string, prepItemId: string, ingredientIndex: number, userId: string, itemName?: string) => Promise<void>;
  onCompleteTask: (eventId: string, prepItemId: string, ingredientIndex: number, itemName?: string) => Promise<void>;
  onUpdateEvent: (eventId: string, updates: any) => Promise<void>;
  onLogout: () => void;
}

export default function KitchenOverviewDashboard({
  events,
  teamMembers,
  groupedItems,
  recipes,
  onClaimTask,
  onCompleteTask,
  onUpdateEvent,
  onLogout
}: KitchenOverviewDashboardProps) {
  // Calculate metrics
  const activeTasks = events.reduce((total, event) => {
    if (event && event.prep_items) {
      return total + event.prep_items.filter((item: any) => 
        item.ingredients && item.ingredients.some((ing: any) => !ing.completed)
      ).length;
    }
    return total;
  }, 0);

  const inProgressTasks = events.reduce((total, event) => {
    if (event && event.prep_items) {
      return total + event.prep_items.filter((item: any) => 
        item.ingredients && item.ingredients.some((ing: any) => ing.assigned_to && !ing.completed)
      ).length;
    }
    return total;
  }, 0);

  const upcomingEvents = events.filter(e => 
    e && e.status && e.status !== 'completed' && e.status !== 'archived'
  ).length;

  const availableStaff = teamMembers.filter(member => 
    member.availability === 'available'
  ).length;

  const completionRate = activeTasks > 0 ? Math.round((activeTasks - inProgressTasks) / activeTasks * 100) : 0;

  // Mock performance data (in real app, this would come from analytics)
  const performanceData = {
    averagePrepTime: '2.3 hrs',
    efficiency: 87,
    onTimeCompletion: 94,
    qualityScore: 96
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Kitchen Overview</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Real-time prep status and kitchen operations
          </p>
        </div>
        
        {/* Time Filters */}
        <div className="flex space-x-2">
          <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium">
            Today
          </button>
          <button className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg font-medium">
            This Week
          </button>
          <button className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg font-medium">
            This Month
          </button>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Active Tasks */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Clock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">{activeTasks}</span>
          </div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Active Tasks</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">{inProgressTasks} in progress</p>
        </div>

        {/* Completion Rate */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">{completionRate}%</span>
          </div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Completion Rate</h3>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
            <div 
              className="bg-green-500 h-2 rounded-full transition-all duration-300" 
              style={{ width: `${completionRate}%` }}
            ></div>
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <Calendar className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">{upcomingEvents}</span>
          </div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Upcoming Events</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Next: {events.find(e => e && e.status && e.status !== 'completed')?.name || 'No events'}
          </p>
        </div>

        {/* Staff Available */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-lg">
              <Users className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">{availableStaff}</span>
          </div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Staff Available</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">All skill levels</p>
        </div>
      </div>

      {/* Kitchen Performance Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Kitchen Performance</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Today's productivity metrics</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Average Prep Time</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{performanceData.averagePrepTime}</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-blue-500 h-2 rounded-full" style={{ width: '75%' }}></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Efficiency</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{performanceData.efficiency}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-green-500 h-2 rounded-full" style={{ width: `${performanceData.efficiency}%` }}></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">On-Time Completion</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{performanceData.onTimeCompletion}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${performanceData.onTimeCompletion}%` }}></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Quality Score</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{performanceData.qualityScore}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${performanceData.qualityScore}%` }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Activity</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Latest kitchen operations and updates</p>
        </div>
        
        {activeTasks === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              No active tasks! Great job!
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              All prep work is complete.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {events.slice(0, 3).map((event, index) => (
              <div key={event.id || index} className="flex items-center space-x-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900 rounded-lg flex items-center justify-center">
                  <ChefHat className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900 dark:text-white">{event.name || 'Event'}</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {event.prep_items?.length || 0} prep items • {event.status || 'active'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {event.date ? new Date(event.date).toLocaleDateString() : 'Today'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
