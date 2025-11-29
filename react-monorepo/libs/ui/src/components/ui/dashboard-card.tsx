import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import { Badge } from "./badge";
import { cn } from "./utils";
import { motion } from "framer-motion";
import { LucideIcon, TrendingUp, TrendingDown, Minus } from "lucide-react";

const dashboardCardVariants = cva(
  "transition-all duration-300 hover:shadow-lg group cursor-default",
  {
    variants: {
      variant: {
        default: "hover:border-kitchen-primary/30",
        primary: "border-kitchen-primary/30 bg-kitchen-primary/5",
        success: "border-kitchen-success/30 bg-kitchen-success/5",
        warning: "border-kitchen-warning/30 bg-kitchen-warning/5",
        error: "border-kitchen-error/30 bg-kitchen-error/5"
      },
      size: {
        compact: "",
        default: "",
        expanded: "col-span-2"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

interface DashboardCardProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof dashboardCardVariants> {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: number;
    label: string;
    direction: 'up' | 'down' | 'neutral';
  };
  icon?: LucideIcon;
  badge?: {
    text: string;
    variant?: 'default' | 'secondary' | 'outline' | 'destructive';
  };
  children?: React.ReactNode;
}

const DashboardCard = React.forwardRef<HTMLDivElement, DashboardCardProps>(
  ({ 
    className, 
    title, 
    value, 
    subtitle, 
    trend, 
    icon: Icon, 
    badge, 
    variant, 
    size, 
    children,
    ...props 
  }, ref) => {
    const getTrendIcon = () => {
      switch (trend?.direction) {
        case 'up': return TrendingUp;
        case 'down': return TrendingDown;
        default: return Minus;
      }
    };

    const getTrendColor = () => {
      switch (trend?.direction) {
        case 'up': return 'text-kitchen-success';
        case 'down': return 'text-kitchen-error';
        default: return 'text-muted-foreground';
      }
    };

    const TrendIcon = getTrendIcon();

    return (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        <Card 
          className={cn(dashboardCardVariants({ variant, size, className }))}
          ref={ref}
          {...props}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground group-hover:text-kitchen-primary transition-colors">
              {title}
            </CardTitle>
            <div className="flex items-center gap-2">
              {badge && (
                <Badge variant={badge.variant || "outline"} className="text-xs">
                  {badge.text}
                </Badge>
              )}
              {Icon && (
                <Icon className="h-4 w-4 text-muted-foreground group-hover:text-kitchen-primary transition-colors" />
              )}
            </div>
          </CardHeader>
          
          <CardContent className="space-y-3">
            {/* Main value */}
            <motion.div 
              className="text-3xl font-bold tracking-tight group-hover:text-kitchen-primary transition-colors"
              initial={{ scale: 1 }}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
            >
              {value}
            </motion.div>

            {/* Subtitle and trend */}
            <div className="flex items-center justify-between">
              {subtitle && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {subtitle}
                </p>
              )}
              
              {trend && (
                <div className={cn("flex items-center gap-1 text-xs", getTrendColor())}>
                  <TrendIcon className="h-3 w-3" />
                  <span className="font-medium">
                    {trend.value > 0 ? '+' : ''}{trend.value}
                  </span>
                  <span className="text-muted-foreground">{trend.label}</span>
                </div>
              )}
            </div>

            {/* Additional content */}
            {children && (
              <div className="pt-2 border-t border-border/50">
                {children}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    );
  }
);

DashboardCard.displayName = "DashboardCard";

// Quick Stats Component
interface QuickStatsProps {
  stats: Array<{
    label: string;
    value: string | number;
    color?: 'default' | 'primary' | 'success' | 'warning' | 'error';
  }>;
}

const QuickStats = ({ stats }: QuickStatsProps) => {
  const getStatColor = (color?: string) => {
    switch (color) {
      case 'primary': return 'text-kitchen-primary';
      case 'success': return 'text-kitchen-success';
      case 'warning': return 'text-kitchen-warning';
      case 'error': return 'text-kitchen-error';
      default: return 'text-foreground';
    }
  };

  return (
    <div className="grid grid-cols-2 gap-4">
      {stats.map((stat, index) => (
        <motion.div
          key={index}
          className="text-center p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <div className={cn("text-lg font-bold", getStatColor(stat.color))}>
            {stat.value}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {stat.label}
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export { DashboardCard, QuickStats, dashboardCardVariants };