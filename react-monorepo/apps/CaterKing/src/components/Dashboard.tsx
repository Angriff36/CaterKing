import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { DashboardCard, QuickStats } from '@react-monorepo/ui';
import { StatusIndicator } from '@react-monorepo/ui';
import { Calendar, ChefHat, Users, CheckSquare, Clock, TrendingUp, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import type { Event, Dish, PrepTask, Employee, TaskAssignment } from '../App';

interface DashboardProps {
  events: Event[];
  dishes: Dish[];
  prepTasks: PrepTask[];
  employees: Employee[];
  taskAssignments: TaskAssignment[];
}

export function Dashboard({ events, dishes, prepTasks, employees, taskAssignments }: DashboardProps) {
  const upcomingEvents = events.filter(event => new Date(event.date) >= new Date()).slice(0, 3);
  const completedTasks = taskAssignments.filter(task => task.status === 'completed').length;
  const pendingTasks = taskAssignments.filter(task => task.status === 'pending').length;
  const inProgressTasks = taskAssignments.filter(task => task.status === 'in-progress').length;
  
  // Calculate additional metrics
  const totalTasks = taskAssignments.length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const activeEmployees = new Set(taskAssignments.map(t => t.employeeId)).size;
  const averageTaskTime = prepTasks.reduce((sum, task) => sum + task.estimatedMinutes, 0) / prepTasks.length || 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl font-bold tracking-tight">Kitchen Dashboard</h1>
        <p className="text-muted-foreground mt-2">Real-time overview of your kitchen operations</p>
      </motion.div>

      {/* Primary Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard
          title="Total Events"
          value={events.length}
          subtitle={`${upcomingEvents.length} upcoming events`}
          icon={Calendar}
          badge={upcomingEvents.length > 0 ? { text: "Active", variant: "default" } : undefined}
          trend={upcomingEvents.length > 0 ? {
            value: upcomingEvents.length,
            label: "this week",
            direction: "up"
          } : undefined}
        />

        <DashboardCard
          title="Dishes & Prep Tasks"
          value={dishes.length}
          subtitle={`${prepTasks.length} total prep tasks`}
          icon={ChefHat}
          variant="primary"
        >
          <QuickStats stats={[
            { label: "Avg. Time", value: `${Math.round(averageTaskTime)}m`, color: "primary" },
            { label: "Types", value: new Set(prepTasks.map(t => t.skillLevel)).size, color: "default" }
          ]} />
        </DashboardCard>

        <DashboardCard
          title="Team Members"
          value={employees.length}
          subtitle={`${activeEmployees} currently assigned`}
          icon={Users}
          badge={activeEmployees > 0 ? { text: `${activeEmployees} Active`, variant: "outline" } : undefined}
        >
          <QuickStats stats={[
            { label: "Beginner", value: employees.filter(e => e.skillLevel === 'beginner').length, color: "success" },
            { label: "Advanced", value: employees.filter(e => e.skillLevel === 'advanced').length, color: "warning" }
          ]} />
        </DashboardCard>

        <DashboardCard
          title="Task Progress"
          value={`${completionRate}%`}
          subtitle={`${completedTasks} of ${totalTasks} completed`}
          icon={CheckSquare}
          variant={completionRate >= 80 ? "success" : completionRate >= 50 ? "warning" : "error"}
          trend={completedTasks > 0 ? {
            value: completedTasks,
            label: "completed",
            direction: "up"
          } : undefined}
        /></div>

      {/* Secondary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Events */}
        <DashboardCard
          title="Upcoming Events"
          value={upcomingEvents.length}
          subtitle="Events scheduled"
          icon={Calendar}
          size="expanded"
          className="lg:col-span-2"
        >
          <div className="space-y-3 mt-4">
            {upcomingEvents.length > 0 ? (
              upcomingEvents.map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between p-4 border rounded-xl hover:shadow-sm transition-all duration-200 hover:border-kitchen-primary/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-kitchen-primary rounded-full" />
                    <div>
                      <p className="font-semibold text-sm">{event.name}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {new Date(event.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {event.dishes.length} dishes
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {event.dishes.reduce((sum, dish) => sum + dish.quantity, 0)} servings
                    </Badge>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="text-center py-8">
                <Calendar className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No upcoming events</p>
                <p className="text-sm text-muted-foreground">Schedule events to see them here</p>
              </div>
            )}
          </div>
        </DashboardCard>

        {/* Task Status Breakdown */}
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5" />
              Task Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {taskAssignments.length > 0 ? (
                <>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-task-available/30">
                      <div className="flex items-center gap-2">
                        <StatusIndicator status="available" size="sm" showIcon={false} />
                        <span className="text-sm font-medium">Pending</span>
                      </div>
                      <Badge variant="outline">{pendingTasks}</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 rounded-lg border border-kitchen-warning/30 bg-task-progress/30">
                      <div className="flex items-center gap-2">
                        <StatusIndicator status="in-progress" size="sm" animated />
                        <span className="text-sm font-medium">In Progress</span>
                      </div>
                      <Badge variant="secondary">{inProgressTasks}</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 rounded-lg border border-kitchen-success/30 bg-task-completed/30">
                      <div className="flex items-center gap-2">
                        <StatusIndicator status="completed" size="sm" />
                        <span className="text-sm font-medium">Completed</span>
                      </div>
                      <Badge className="bg-kitchen-success text-white">{completedTasks}</Badge>
                    </div>
                  </div>
                  
                  {/* Progress visualization */}
                  <div className="pt-4 border-t">
                    <div className="flex justify-between text-sm mb-2">
                      <span>Overall Progress</span>
                      <span className="font-medium">{completionRate}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <motion.div
                        className="bg-kitchen-success h-2 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${completionRate}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-6">
                  <CheckSquare className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No tasks assigned yet</p>
                  <p className="text-sm text-muted-foreground">Create events and assign tasks to see progress</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}