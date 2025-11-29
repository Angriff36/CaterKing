import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Badge } from "./badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible";
import { ChevronDown, ChevronRight, Calendar, Hash } from "lucide-react";
import { cn } from "./utils";
import { motion, AnimatePresence } from "framer-motion";

const prepSheetVariants = cva(
  "relative bg-white shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl group",
  {
    variants: {
      size: {
        compact: "p-4 min-h-[400px] w-72",
        default: "p-6 min-h-[600px] w-80",
        expanded: "p-8 min-h-[700px] w-96"
      },
      rotation: {
        none: "",
        subtle: "rotate-1 hover:rotate-0",
        moderate: "rotate-2 hover:rotate-0"
      }
    },
    defaultVariants: {
      size: "default",
      rotation: "subtle"
    }
  }
);

const magnetVariants = cva(
  "absolute -top-3 left-1/2 transform -translate-x-1/2 rounded-full shadow-lg border-2 z-10 transition-all duration-300 group-hover:shadow-xl",
  {
    variants: {
      color: {
        silver: "bg-gray-400 border-gray-500",
        red: "bg-red-400 border-red-500",
        blue: "bg-blue-400 border-blue-500",
        green: "bg-green-400 border-green-500"
      },
      size: {
        sm: "w-5 h-5",
        default: "w-6 h-6",
        lg: "w-8 h-8"
      }
    },
    defaultVariants: {
      color: "silver",
      size: "default"
    }
  }
);

interface PrepSheetProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof prepSheetVariants> {
  event: {
    id: string;
    name: string;
    date: string;
  };
  invoiceNumber: string;
  magnetColor?: VariantProps<typeof magnetVariants>['color'];
  children?: React.ReactNode;
}

const PrepSheet = React.forwardRef<HTMLDivElement, PrepSheetProps>(
  ({ 
    className, 
    event, 
    invoiceNumber, 
    size, 
    rotation, 
    magnetColor = "silver", 
    children,
    ...props 
  }, ref) => {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={{ y: -5 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="relative"
      >
        {/* Magnet */}
        <div className={cn(magnetVariants({ color: magnetColor, size: "default" }))} />
        
        {/* Paper shadow for depth */}
        <div className="absolute inset-0 bg-gray-300 rounded translate-x-1 translate-y-1 opacity-30" />
        
        {/* Main paper */}
        <div
          className={cn(prepSheetVariants({ size, rotation, className }))}
          ref={ref}
          {...props}
        >
          {/* Header */}
          <div className="border-b-2 border-gray-300 pb-4 mb-6">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <motion.h3 
                  className="text-lg font-bold uppercase tracking-wide text-gray-800"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  {event.name}
                </motion.h3>
                <div className="flex items-center gap-2 mt-2 text-gray-600">
                  <Calendar className="h-4 w-4" />
                  <p className="text-sm font-medium">
                    {new Date(event.date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-gray-500 mb-1">
                  <Hash className="h-3 w-3" />
                  <p className="text-xs uppercase tracking-wide">Invoice</p>
                </div>
                <p className="text-2xl font-bold text-gray-800 font-mono">
                  {invoiceNumber}
                </p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-6 flex-1">
            {children}
          </div>

          {/* Footer */}
          <div className="mt-auto pt-6 border-t-2 border-gray-200 text-xs text-gray-500 space-y-1">
            <p>Printed: {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
            <p className="font-mono">Kitchen Prep System v2.0</p>
          </div>
        </div>
      </motion.div>
    );
  }
);

PrepSheet.displayName = "PrepSheet";

// Section component for organizing dishes
interface PrepSectionProps {
  title: string;
  children: React.ReactNode;
  badge?: string | number;
}

const PrepSection = ({ title, children, badge }: PrepSectionProps) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold uppercase tracking-wide text-gray-700 border-b border-gray-300 pb-1">
          {title}
        </h4>
        {badge && (
          <Badge variant="outline" className="text-xs">
            {badge}
          </Badge>
        )}
      </div>
      <div className="space-y-2">
        {children}
      </div>
    </div>
  );
};

// Dish component for prep sheets
interface PrepDishProps {
  dish: {
    id: string;
    name: string;
    quantity: number;
  };
  children: React.ReactNode;
  status?: 'pending' | 'in-progress' | 'completed';
  assignedTo?: string;
  isExpanded?: boolean;
  onToggle?: () => void;
}

const PrepDish = ({ 
  dish, 
  children, 
  status, 
  assignedTo, 
  isExpanded = false, 
  onToggle 
}: PrepDishProps) => {
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'completed': return 'text-kitchen-success border-kitchen-success/30 bg-kitchen-success/10';
      case 'in-progress': return 'text-kitchen-warning border-kitchen-warning/30 bg-kitchen-warning/10';
      case 'claimed': return 'text-kitchen-primary border-kitchen-primary/30 bg-kitchen-primary/10';
      default: return 'text-gray-600 border-gray-200 bg-gray-50';
    }
  };

  return (
    <Collapsible open={isExpanded} onOpenChange={onToggle}>
      <CollapsibleTrigger className="w-full">
        <motion.div 
          className={cn(
            "p-3 border rounded-lg transition-all duration-200 hover:shadow-sm",
            getStatusColor(status)
          )}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
        >
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: isExpanded ? 90 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronRight className="w-4 h-4" />
              </motion.div>
              <div className="text-left">
                <span className="font-semibold text-sm">{dish.name}</span>
                <span className="text-sm ml-2">× {dish.quantity}</span>
              </div>
            </div>
            <div className="text-right">
              {status && assignedTo && (
                <div className="text-xs">
                  <div className="font-medium uppercase tracking-wide">
                    {status === 'claimed' ? 'CLAIMED' :
                     status === 'in-progress' ? 'IN PROGRESS' :
                     status === 'completed' ? 'COMPLETED' : ''}
                  </div>
                  <div className="text-gray-600 mt-1">{assignedTo}</div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </CollapsibleTrigger>
      
      <CollapsibleContent>
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="ml-4 border-l-2 border-gray-200 pl-4 mt-2 space-y-2"
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </CollapsibleContent>
    </Collapsible>
  );
};

export { PrepSheet, PrepSection, PrepDish, prepSheetVariants, magnetVariants };