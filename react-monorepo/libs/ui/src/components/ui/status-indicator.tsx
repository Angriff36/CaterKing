import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Badge } from "./badge";
import { cn } from "./utils";
import { motion } from "framer-motion";
import { 
  Circle, 
  Clock, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  User, 
  Zap,
  Star
} from "lucide-react";

const statusIndicatorVariants = cva(
  "inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border transition-all duration-200",
  {
    variants: {
      status: {
        available: "bg-task-available text-gray-700 border-gray-300 hover:bg-gray-100",
        claimed: "bg-task-claimed text-kitchen-primary border-kitchen-primary/30 hover:bg-kitchen-primary/10",
        "in-progress": "bg-task-progress text-kitchen-warning border-kitchen-warning/30 hover:bg-kitchen-warning/10",
        completed: "bg-task-completed text-kitchen-success border-kitchen-success/30 hover:bg-kitchen-success/10",
        overdue: "bg-kitchen-error/10 text-kitchen-error border-kitchen-error/30 hover:bg-kitchen-error/20"
      },
      size: {
        sm: "px-2 py-0.5 text-xs",
        default: "px-3 py-1 text-xs",
        lg: "px-4 py-2 text-sm"
      },
      animated: {
        true: "",
        false: ""
      }
    },
    defaultVariants: {
      status: "available",
      size: "default",
      animated: false
    }
  }
);

const skillIndicatorVariants = cva(
  "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border",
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

interface StatusIndicatorProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof statusIndicatorVariants> {
  label?: string;
  showIcon?: boolean;
  pulse?: boolean;
}

const StatusIndicator = React.forwardRef<HTMLDivElement, StatusIndicatorProps>(
  ({ 
    className, 
    status, 
    size, 
    animated, 
    label, 
    showIcon = true, 
    pulse = false,
    children, 
    ...props 
  }, ref) => {
    const getStatusIcon = () => {
      switch (status) {
        case 'available': return Circle;
        case 'claimed': return Clock;
        case 'in-progress': return Play;
        case 'completed': return CheckCircle2;
        case 'overdue': return AlertCircle;
        default: return Circle;
      }
    };

    const StatusIcon = getStatusIcon();
    const displayLabel = label || status?.replace('-', ' ').toUpperCase();

    const content = (
      <div
        className={cn(statusIndicatorVariants({ status, size, animated, className }))}
        ref={ref}
        {...props}
      >
        {showIcon && (
          <StatusIcon className={cn(
            "w-3 h-3",
            status === 'in-progress' && animated && "animate-spin",
            pulse && "animate-pulse"
          )} />
        )}
        {displayLabel}
        {children}
      </div>
    );

    if (animated && status === 'in-progress') {
      return (
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          {content}
        </motion.div>
      );
    }

    return content;
  }
);

StatusIndicator.displayName = "StatusIndicator";

interface SkillIndicatorProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof skillIndicatorVariants> {
  showStars?: boolean;
}

const SkillIndicator = React.forwardRef<HTMLDivElement, SkillIndicatorProps>(
  ({ className, level, showStars = false, children, ...props }, ref) => {
    const getStarCount = () => {
      switch (level) {
        case 'beginner': return 1;
        case 'intermediate': return 2;
        case 'advanced': return 3;
        default: return 1;
      }
    };

    return (
      <div
        className={cn(skillIndicatorVariants({ level, className }))}
        ref={ref}
        {...props}
      >
        {showStars && (
          <div className="flex">
            {Array.from({ length: getStarCount() }).map((_, i) => (
              <Star key={i} className="w-2.5 h-2.5 fill-current" />
            ))}
          </div>
        )}
        {level}
        {children}
      </div>
    );
  }
);

SkillIndicator.displayName = "SkillIndicator";

// Assignment Badge Component
interface AssignmentBadgeProps {
  employee: {
    id: string;
    name: string;
    role?: string;
  };
  status: 'claimed' | 'in-progress' | 'completed';
  timestamp?: string;
  compact?: boolean;
}

const AssignmentBadge = ({ 
  employee, 
  status, 
  timestamp, 
  compact = false 
}: AssignmentBadgeProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "flex items-center gap-2 p-2 rounded-lg border",
        status === 'claimed' && "bg-kitchen-primary/10 border-kitchen-primary/30",
        status === 'in-progress' && "bg-kitchen-warning/10 border-kitchen-warning/30",
        status === 'completed' && "bg-kitchen-success/10 border-kitchen-success/30"
      )}
    >
      <User className={cn(
        "flex-shrink-0",
        compact ? "w-3 h-3" : "w-4 h-4",
        status === 'claimed' && "text-kitchen-primary",
        status === 'in-progress' && "text-kitchen-warning",
        status === 'completed' && "text-kitchen-success"
      )} />
      
      <div className={cn("min-w-0", compact ? "text-xs" : "text-sm")}>
        <div className="font-medium truncate">{employee.name}</div>
        {!compact && employee.role && (
          <div className="text-xs text-muted-foreground">{employee.role}</div>
        )}
        {!compact && timestamp && (
          <div className="text-xs text-muted-foreground">
            {new Date(timestamp).toLocaleTimeString()}
          </div>
        )}
      </div>
      
      <StatusIndicator 
        status={status} 
        size="sm" 
        animated={status === 'in-progress'}
        className="ml-auto"
      />
    </motion.div>
  );
};

// Combine Indicator Component
interface CombineIndicatorProps {
  count: number;
  taskName: string;
  variant?: 'badge' | 'full';
}

const CombineIndicator = ({ 
  count, 
  taskName, 
  variant = 'badge' 
}: CombineIndicatorProps) => {
  if (variant === 'badge') {
    return (
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        className="inline-flex items-center gap-1 bg-kitchen-warning/20 text-kitchen-warning text-xs px-2 py-1 rounded-full border border-kitchen-warning/30 font-medium"
      >
        <Zap className="w-3 h-3" />
        <span>{count}</span>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-2 p-2 bg-kitchen-warning/10 rounded-lg border border-kitchen-warning/20"
    >
      <Zap className="w-4 h-4 text-kitchen-warning flex-shrink-0" />
      <span className="text-sm text-kitchen-warning font-medium">
        Can combine with {count} similar "{taskName}" task{count > 1 ? 's' : ''}
      </span>
    </motion.div>
  );
};

export { 
  StatusIndicator, 
  SkillIndicator, 
  AssignmentBadge, 
  CombineIndicator,
  statusIndicatorVariants, 
  skillIndicatorVariants 
};