/**
 * Onboarding Wizard - Guided setup for new companies and users
 * Step-by-step tutorial with progress tracking
 */

import { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  Circle, 
  ChevronRight, 
  ChevronLeft,
  Sparkles,
  FileText,
  Calendar,
  Users,
  CheckSquare,
  UserPlus
} from 'lucide-react';
import { useCompany } from '../contexts/CompanyContext';
import { supabase } from '@react-monorepo/supabase';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress, Badge } from '@react-monorepo/ui';
import { cn } from '@react-monorepo/shared/utils';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  completed: boolean;
  action?: () => void;
}

export function OnboardingWizard() {
  const { currentCompany, currentEmployee } = useCompany();
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    loadOnboardingProgress();
  }, [currentCompany?.id, currentEmployee?.id]);

  async function loadOnboardingProgress() {
    if (!currentCompany?.id || !currentEmployee?.id) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_onboarding_progress')
        .select('*')
        .eq('company_id', currentCompany.id)
        .eq('user_id', currentEmployee.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      setProgress(data || {
        has_seen_tutorial: false,
        has_created_prep_list: false,
        has_created_event: false,
        has_assigned_task: false,
        has_completed_task: false,
        has_invited_team_member: false,
        show_tooltips: true
      });

      // Show onboarding if not completed
      if (!data || !data.has_seen_tutorial) {
        setShowOnboarding(true);
      }
    } catch (error) {
      console.error('Error loading onboarding progress:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function markStepComplete(stepId: string) {
    try {
      await supabase.rpc('complete_onboarding_step', { p_step_name: stepId });
      await loadOnboardingProgress();
    } catch (error) {
      console.error('Error marking step complete:', error);
    }
  }

  async function skipOnboarding() {
    if (!currentCompany?.id || !currentEmployee?.id) return;

    try {
      // Mark tutorial as seen to prevent re-showing
      // Use upsert with onConflict to handle existing records
      const { error } = await supabase
        .from('user_onboarding_progress')
        .upsert(
          {
            company_id: currentCompany.id,
            user_id: currentEmployee.id,
            has_seen_tutorial: true
          },
          {
            onConflict: 'company_id,user_id'
          }
        );
      
      if (error) {
        // If upsert fails, try update instead
        if (error.code === '23505' || error.code === '409') {
          // Unique constraint violation - record already exists, try update
          const { error: updateError } = await supabase
            .from('user_onboarding_progress')
            .update({ has_seen_tutorial: true })
            .eq('company_id', currentCompany.id)
            .eq('user_id', currentEmployee.id);
          
          if (updateError) {
            console.warn('⚠️ Could not update onboarding progress:', updateError);
          }
        } else {
          throw error;
        }
      }
      
      setShowOnboarding(false);
      console.log('✅ Onboarding skipped successfully');
    } catch (error) {
      console.error('❌ Error skipping onboarding:', error);
      // Still hide the wizard even if database update fails
      setShowOnboarding(false);
    }
  }

  const steps: OnboardingStep[] = [
    {
      id: 'tutorial',
      title: 'Welcome to PrepChef',
      description: 'Learn the basics of managing your kitchen prep workflow',
      icon: <Sparkles className="w-6 h-6" />,
      completed: progress?.has_seen_tutorial || false
    },
    {
      id: 'prep_list',
      title: 'Create Your First Prep List',
      description: 'Upload or create a prep list for an upcoming event',
      icon: <FileText className="w-6 h-6" />,
      completed: progress?.has_created_prep_list || false,
      action: () => {
        // Navigate to prep list creation
        console.log('Navigate to prep list creation');
      }
    },
    {
      id: 'event',
      title: 'Create an Event',
      description: 'Set up an event to organize your prep work',
      icon: <Calendar className="w-6 h-6" />,
      completed: progress?.has_created_event || false,
      action: () => {
        console.log('Navigate to event creation');
      }
    },
    {
      id: 'assign_task',
      title: 'Assign Tasks',
      description: 'Assign prep tasks to your team members',
      icon: <CheckSquare className="w-6 h-6" />,
      completed: progress?.has_assigned_task || false,
      action: () => {
        console.log('Navigate to task assignment');
      }
    },
    {
      id: 'complete_task',
      title: 'Complete a Task',
      description: 'Mark a prep task as complete to track progress',
      icon: <CheckCircle className="w-6 h-6" />,
      completed: progress?.has_completed_task || false,
      action: () => {
        console.log('Navigate to tasks');
      }
    },
    {
      id: 'invite_member',
      title: 'Invite Team Members',
      description: 'Add your kitchen staff to collaborate',
      icon: <UserPlus className="w-6 h-6" />,
      completed: progress?.has_invited_team_member || false,
      action: () => {
        console.log('Navigate to team management');
      }
    }
  ];

  const completedCount = steps.filter(s => s.completed).length;
  const progressPercentage = (completedCount / steps.length) * 100;
  const allCompleted = completedCount === steps.length;

  if (isLoading) return null;
  if (!showOnboarding) return null;

  const currentStepData = steps[currentStep];

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-3xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">Getting Started with PrepChef</CardTitle>
              <CardDescription>
                Complete these steps to set up your kitchen prep workflow
              </CardDescription>
            </div>
            <Badge variant="secondary">
              {completedCount}/{steps.length} Complete
            </Badge>
          </div>
          <Progress value={progressPercentage} className="mt-2" />
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current step */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg border-2 border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-500 text-white flex items-center justify-center">
                {currentStepData.icon}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold">{currentStepData.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {currentStepData.description}
                </p>
              </div>
              {currentStepData.completed && (
                <CheckCircle className="w-6 h-6 text-green-500" />
              )}
            </div>

            {currentStepData.action && !currentStepData.completed && (
              <Button 
                className="w-full gap-2"
                onClick={() => {
                  currentStepData.action?.();
                  setShowOnboarding(false);
                }}
              >
                Start this step
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}

            {currentStepData.id === 'tutorial' && !currentStepData.completed && (
              <Button 
                className="w-full gap-2"
                onClick={() => {
                  markStepComplete('tutorial');
                  setCurrentStep(1);
                }}
              >
                Continue
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* All steps overview */}
          <div className="space-y-2">
            {steps.map((step, idx) => (
              <div
                key={step.id}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-md cursor-pointer transition-colors',
                  idx === currentStep && 'bg-blue-100 dark:bg-blue-900/30',
                  step.completed && 'opacity-60'
                )}
                onClick={() => setCurrentStep(idx)}
              >
                <div className="flex-shrink-0">
                  {step.completed ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-400" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">{step.title}</p>
                </div>
                {idx === currentStep && (
                  <ChevronRight className="w-4 h-4 text-blue-500" />
                )}
              </div>
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
              disabled={currentStep === 0}
              className="gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={skipOnboarding}
              >
                Skip for now
              </Button>
              
              {currentStep < steps.length - 1 && (
                <Button
                  onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))}
                  className="gap-2"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              )}

              {currentStep === steps.length - 1 && allCompleted && (
                <Button
                  onClick={() => setShowOnboarding(false)}
                  className="gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Finish Onboarding
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

