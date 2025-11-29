import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Badge } from "./badge";
import { Button } from "./button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Clock, User, Zap, X } from "lucide-react";
import { cn } from "./utils";

const taskCardVariants = cva(
  "relative overflow-hidden rounded-lg border bg-card text-card-foreground transition-all duration-300 hover:shadow-md group",
  {
    variants: {
      status: {
        available: "border-border hover:border-kitchen-primary/20 hover:bg-task-available/50",
        claimed: "border-kitchen-primary/30 bg-task-claimed/30 shadow-sm",
        "in-progress": "border-kitchen-warning/40 bg-task-progress/40 shadow-md ring-1 ring-kitchen-warning/20",
        completed: "border-kitchen-success/40 bg-task-completed/40 shadow-sm opacity-75"
      },
      size: {
        compact: "p-3",
        default: "p-4",
        expanded: "p-6"
      },
      interactive: {
        true: "cursor-pointer hover:scale-[1.02] active:scale-[0.98]",
        false: ""
      }
    },
    defaultVariants: {
      status: "available",
      size: "default",
      interactive: false
    }
  }
);

const skillBadgeVariants = cva(
  "text-xs font-medium px-2 py-1 rounded-full border",
  {
    variants: {
      level: {
        beginner: "bg-skill-beginner text-green-800 border-green-300",
        intermediate: "bg-skill-intermediate text-yellow-800 border-yellow-300",
        advanced: "bg-skill-advanced text-red-800 border-red-300"
      }
    },
    defaultVariants: {
      level: "beginner"
    }
  }
);

interface TaskCardProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof taskCardVariants> {
  task: {
    id: string;
    name: string;
    description: string;
    estimatedMinutes: number;
    skillLevel: 'beginner' | 'intermediate' | 'advanced';
    status?: 'available' | 'claimed' | 'in-progress' | 'completed';
    assignedTo?: string;
    combinableWith?: string[];
  };
  employee?: {
    id: string;
    name: string;
  };
  quantity?: number;
  onClaim?: () => void;
  onUnclaim?: () => void;
  onStatusChange?: (status: 'pending' | 'in-progress' | 'completed') => void;
  onAssign?: (employeeId: string) => void;
  assignableEmployees?: Array<{ id: string; name: string; role?: string; skillLevel?: string }>;
  showCombineIndicator?: boolean;
}

const TaskCard = React.forwardRef<HTMLDivElement, TaskCardProps>(
  ({ 
    className, 
    task, 
    employee, 
    quantity, 
    status, 
    size, 
    interactive, 
    onClaim, 
    onUnclaim,
    onStatusChange,
    onAssign,
    assignableEmployees,
    showCombineIndicator = false,
    ...props 
  }, ref) => {
    const cardStatus = status || task.status || 'available';
    const canCombine = task.combinableWith && task.combinableWith.length > 0;

    return (
      <div
        className={cn(taskCardVariants({ status: cardStatus, size, interactive, className }))}
        ref={ref}
        {...props}
      >
        {/* Combine indicator */}
        {showCombineIndicator && canCombine && (
          <div className="absolute top-2 right-2 z-10">
            <div className="flex items-center gap-1 bg-kitchen-warning/20 text-kitchen-warning text-xs px-2 py-1 rounded-full border border-kitchen-warning/30">
              <Zap className="h-3 w-3" />
              <span>{task.combinableWith!.length}</span>
            </div>
          </div>
        )}

        {/* Status indicator bar */}
        <div className={cn(
          "absolute top-0 left-0 right-0 h-1 transition-all duration-300",
          cardStatus === 'claimed' && "bg-kitchen-primary",
          cardStatus === 'in-progress' && "bg-kitchen-warning",
          cardStatus === 'completed' && "bg-kitchen-success",
          cardStatus === 'available' && "bg-transparent"
        )} />

        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold leading-tight truncate group-hover:text-kitchen-primary transition-colors">
                {task.instruction || task.name || 'Unnamed Task'} {/* FIXED: Use instruction (database field) with fallback */}
              </h4>
              {quantity && quantity > 1 && (
                <span className="text-sm text-muted-foreground">× {quantity}</span>
              )}
            </div>
            <div className={cn(skillBadgeVariants({ level: task.skillLevel }))}>
              {task.skillLevel}
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {task.description}
          </p>

          {/* Time estimate */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>{task.estimatedMinutes} min</span>
            {quantity && quantity > 1 && (
              <span className="text-kitchen-primary font-medium">
                ({task.estimatedMinutes * quantity} min total)
              </span>
            )}
          </div>

          {/* Assignment info */}
          {task.assignedTo && employee && (
            <div className="flex items-center gap-2 p-2 bg-kitchen-primary/5 rounded-md">
              <User className="h-4 w-4 text-kitchen-primary" />
              <span className="text-sm font-medium text-kitchen-primary">
                {employee.name}
              </span>
              <Badge variant="outline" className="ml-auto">
                {cardStatus === 'claimed' ? 'CLAIMED' : 
                 cardStatus === 'in-progress' ? 'IN PROGRESS' : 'COMPLETED'}
              </Badge>
            </div>
          )}

          {/* Combine indicator */}
          {canCombine && (
            <div className="flex items-center gap-2 p-2 bg-kitchen-warning/10 rounded-md border border-kitchen-warning/20">
              <Zap className="h-4 w-4 text-kitchen-warning" />
              <span className="text-sm text-kitchen-warning font-medium">
                Can combine with {task.combinableWith!.length} similar task{task.combinableWith!.length > 1 ? 's' : ''}
              </span>
            </div>
          )}

          {/* Action buttons */}
          <div className="space-y-2 pt-2">
            {cardStatus === 'available' && (
              <div className="space-y-2">
                {onClaim && (
                  <Button 
                    size="sm" 
                    className="w-full bg-kitchen-primary hover:bg-kitchen-primary/90"
                    onClick={onClaim}
                  >
                    Claim Task
                  </Button>
                )}
                {onAssign && assignableEmployees && assignableEmployees.length > 0 && (
                  <Select onValueChange={(value) => onAssign(value)}>
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue placeholder="Assign to..." />
                    </SelectTrigger>
                    <SelectContent>
                      {assignableEmployees.map(emp => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.name} {emp.role && `(${emp.role})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}

            {task.assignedTo && (
              <div className="space-y-2">
                {onStatusChange && cardStatus !== 'completed' && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="w-full border-kitchen-primary text-kitchen-primary hover:bg-kitchen-primary hover:text-kitchen-primary-foreground"
                    onClick={() => onStatusChange(cardStatus === 'claimed' ? 'in-progress' : 'completed')}
                  >
                    {cardStatus === 'claimed' ? 'Start Task' : 'Complete'}
                  </Button>
                )}
                {onUnclaim && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="w-full border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    onClick={onUnclaim}
                  >
                    <X className="h-3 w-3 mr-1" />
                    Unclaim
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

TaskCard.displayName = "TaskCard";

export { TaskCard, taskCardVariants, skillBadgeVariants };