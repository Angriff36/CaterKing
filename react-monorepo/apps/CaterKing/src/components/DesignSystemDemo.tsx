import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@react-monorepo/ui';
import { DashboardCard, QuickStats } from '@react-monorepo/ui';
import { TaskCard } from '@react-monorepo/ui';
import { PrepSheet, PrepSection, PrepDish } from '@react-monorepo/ui';
import { StatusIndicator, SkillIndicator, AssignmentBadge, CombineIndicator } from '@react-monorepo/ui';
import { EnhancedButton } from '@react-monorepo/ui';
import { LoadingStates, LoadingScreen } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { Separator } from '@react-monorepo/ui';
import { 
  Calendar, 
  ChefHat, 
  Users, 
  CheckSquare, 
  Clock, 
  Star,
  Zap,
  User
} from 'lucide-react';

export function DesignSystemDemo() {
  // Sample data for demonstrations
  const sampleTask = {
    id: '1',
    name: 'Prep Vegetables',
    description: 'Wash, peel, and chop seasonal vegetables for stir fry',
    estimatedMinutes: 30,
    skillLevel: 'beginner' as const,
    status: 'available' as const,
    combinableWith: ['2', '3']
  };

  const sampleEmployee = {
    id: '1',
    name: 'Chef Maria',
    role: 'Head Chef'
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div className="max-w-7xl mx-auto space-y-12">
        
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">
            Kitchen Prep Design System
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            A comprehensive design system built for modern kitchen operations with sophisticated 
            interactions, visual polish, and developer-friendly integration.
          </p>
        </div>

        {/* Color Palette */}
        <section className="space-y-6">
          <h2 className="text-3xl font-bold">Color System</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Kitchen Colors */}
            <Card>
              <CardHeader>
                <CardTitle>Kitchen Colors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-kitchen-primary rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Primary</p>
                    <p className="text-sm text-gray-500">kitchen-primary</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-kitchen-secondary rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Secondary</p>
                    <p className="text-sm text-gray-500">kitchen-secondary</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-kitchen-accent rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Accent</p>
                    <p className="text-sm text-gray-500">kitchen-accent</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Status Colors */}
            <Card>
              <CardHeader>
                <CardTitle>Status Colors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-kitchen-success rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Success</p>
                    <p className="text-sm text-gray-500">kitchen-success</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-kitchen-warning rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Warning</p>
                    <p className="text-sm text-gray-500">kitchen-warning</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-kitchen-error rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Error</p>
                    <p className="text-sm text-gray-500">kitchen-error</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Task Status Colors */}
            <Card>
              <CardHeader>
                <CardTitle>Task Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-task-available rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Available</p>
                    <p className="text-sm text-gray-500">task-available</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-task-claimed rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Claimed</p>
                    <p className="text-sm text-gray-500">task-claimed</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-task-progress rounded-lg border"></div>
                  <div>
                    <p className="font-medium">In Progress</p>
                    <p className="text-sm text-gray-500">task-progress</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-task-completed rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Completed</p>
                    <p className="text-sm text-gray-500">task-completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Skill Level Colors */}
            <Card>
              <CardHeader>
                <CardTitle>Skill Levels</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-skill-beginner rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Beginner</p>
                    <p className="text-sm text-gray-500">skill-beginner</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-skill-intermediate rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Intermediate</p>
                    <p className="text-sm text-gray-500">skill-intermediate</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-skill-advanced rounded-lg border"></div>
                  <div>
                    <p className="font-medium">Advanced</p>
                    <p className="text-sm text-gray-500">skill-advanced</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <Separator />

        {/* Dashboard Cards */}
        <section className="space-y-6">
          <h2 className="text-3xl font-bold">Dashboard Cards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <DashboardCard
              title="Total Events"
              value="12"
              subtitle="5 upcoming events"
              icon={Calendar}
              trend={{ value: 3, label: "this week", direction: "up" }}
            />
            <DashboardCard
              title="Active Tasks"
              value="24"
              subtitle="18 in progress"
              icon={CheckSquare}
              variant="primary"
              badge={{ text: "Active", variant: "outline" }}
            />
            <DashboardCard
              title="Team Members"
              value="8"
              subtitle="6 currently assigned"
              icon={Users}
              variant="success"
            >
              <QuickStats stats={[
                { label: "Beginner", value: 3, color: "success" },
                { label: "Advanced", value: 2, color: "warning" }
              ]} />
            </DashboardCard>
            <DashboardCard
              title="Completion Rate"
              value="87%"
              subtitle="Above target"
              icon={Star}
              variant="warning"
              trend={{ value: 5, label: "improvement", direction: "up" }}
            />
          </div>
        </section>

        <Separator />

        {/* Task Cards */}
        <section className="space-y-6">
          <h2 className="text-3xl font-bold">Task Cards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Available Task */}
            <TaskCard
              task={sampleTask}
              size="default"
              showCombineIndicator={true}
              onClaim={() => console.log('Task claimed')}
            />

            {/* Claimed Task */}
            <TaskCard
              task={{
                ...sampleTask,
                status: 'claimed',
                assignedTo: '1'
              }}
              employee={sampleEmployee}
              onStatusChange={(status) => console.log('Status changed:', status)}
            />

            {/* Completed Task */}
            <TaskCard
              task={{
                ...sampleTask,
                status: 'completed',
                assignedTo: '1'
              }}
              employee={sampleEmployee}
              quantity={3}
            />
          </div>
        </section>

        <Separator />

        {/* Status Indicators */}
        <section className="space-y-6">
          <h2 className="text-3xl font-bold">Status Indicators</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <Card>
              <CardHeader>
                <CardTitle>Task Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <StatusIndicator status="available" />
                <StatusIndicator status="claimed" />
                <StatusIndicator status="in-progress" animated />
                <StatusIndicator status="completed" />
                <StatusIndicator status="overdue" pulse />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Skill Levels</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <SkillIndicator level="beginner" />
                <SkillIndicator level="intermediate" />
                <SkillIndicator level="advanced" />
                <SkillIndicator level="beginner" showStars />
                <SkillIndicator level="advanced" showStars />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Combine Indicators</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <CombineIndicator count={2} taskName="Prep Vegetables" variant="badge" />
                <CombineIndicator count={5} taskName="Prep Vegetables" variant="full" />
              </CardContent>
            </Card>
          </div>
        </section>

        <Separator />

        {/* Enhanced Buttons */}
        <section className="space-y-6">
          <h2 className="text-3xl font-bold">Enhanced Buttons</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <Card>
              <CardHeader>
                <CardTitle>Button Variants</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <EnhancedButton variant="kitchen">Kitchen Primary</EnhancedButton>
                <EnhancedButton variant="success">Success Action</EnhancedButton>
                <EnhancedButton variant="warning">Warning Action</EnhancedButton>
                <EnhancedButton variant="gradient">Gradient Style</EnhancedButton>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Button Sizes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <EnhancedButton size="sm" variant="kitchen">Small</EnhancedButton>
                <EnhancedButton size="default" variant="kitchen">Default</EnhancedButton>
                <EnhancedButton size="lg" variant="kitchen">Large</EnhancedButton>
                <EnhancedButton size="xl" variant="kitchen">Extra Large</EnhancedButton>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Button Animations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <EnhancedButton animation="scale" variant="kitchen" ripple>
                  Scale & Ripple
                </EnhancedButton>
                <EnhancedButton animation="shimmer" variant="gradient">
                  Shimmer Effect
                </EnhancedButton>
                <EnhancedButton loading loadingText="Processing...">
                  Loading State
                </EnhancedButton>
              </CardContent>
            </Card>
          </div>
        </section>

        <Separator />

        {/* Assignment Badge */}
        <section className="space-y-6">
          <h2 className="text-3xl font-bold">Assignment Badges</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <AssignmentBadge
              employee={sampleEmployee}
              status="claimed"
              timestamp="2024-01-15T10:30:00Z"
            />
            <AssignmentBadge
              employee={sampleEmployee}
              status="in-progress"
              timestamp="2024-01-15T11:00:00Z"
            />
            <AssignmentBadge
              employee={sampleEmployee}
              status="completed"
              timestamp="2024-01-15T11:30:00Z"
              compact
            />
          </div>
        </section>

        <Separator />

        {/* Loading States */}
        <section className="space-y-6">
          <h2 className="text-3xl font-bold">Loading States</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <LoadingStates.TaskCard />
            <LoadingStates.DashboardCard />
            <div className="lg:col-span-1">
              <h4 className="font-semibold mb-4">Full Screen Loading</h4>
              <div className="h-40 relative overflow-hidden rounded-lg border">
                <div className="absolute inset-0 scale-50 origin-center">
                  <LoadingScreen message="Demo Loading..." submessage="Scaled for display" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mini Prep Sheet Demo */}
        <section className="space-y-6">
          <h2 className="text-3xl font-bold">Prep Sheet Component</h2>
          <div className="flex justify-center">
            <div className="scale-75 origin-top">
              <PrepSheet
                event={{
                  id: "demo",
                  name: "Wedding Reception",
                  date: "2024-03-15"
                }}
                invoiceNumber="0001"
                magnetColor="blue"
              >
                <PrepSection title="Demo Section" badge="2 dishes">
                  <PrepDish
                    dish={{
                      id: "1",
                      name: "Grilled Chicken",
                      quantity: 50
                    }}
                    status="in-progress"
                    assignedTo="Chef Maria"
                    isExpanded={true}
                  >
                    <TaskCard
                      task={sampleTask}
                      size="compact"
                      showCombineIndicator={true}
                    />
                  </PrepDish>
                </PrepSection>
              </PrepSheet>
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="text-center py-8 text-gray-600">
          <p>Kitchen Prep Design System - Built with React, TypeScript, Tailwind CSS v4, and Motion</p>
        </div>
      </div>
    </div>
  );
}