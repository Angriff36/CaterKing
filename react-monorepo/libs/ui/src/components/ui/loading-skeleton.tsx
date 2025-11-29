import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./utils";
import { motion } from "framer-motion";

const skeletonVariants = cva(
  "animate-pulse rounded-md bg-muted",
  {
    variants: {
      variant: {
        default: "bg-muted",
        shimmer: "bg-gradient-to-r from-muted via-muted/50 to-muted bg-[length:200%_100%] animate-[shimmer_1.5s_ease-in-out_infinite]",
        wave: "bg-gradient-to-r from-muted to-muted/50 animate-[wave_2s_ease-in-out_infinite]"
      }
    },
    defaultVariants: {
      variant: "shimmer"
    }
  }
);

interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {}

function Skeleton({ className, variant, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(skeletonVariants({ variant }), className)}
      {...props}
    />
  );
}

// Preset skeleton components
const TaskCardSkeleton = ({ className }: { className?: string }) => (
  <div className={cn("space-y-3 p-4 border rounded-lg", className)}>
    <div className="flex items-center justify-between">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-6 w-16 rounded-full" />
    </div>
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-3/4" />
    <div className="flex items-center gap-2">
      <Skeleton className="h-4 w-4 rounded-full" />
      <Skeleton className="h-3 w-16" />
    </div>
    <Skeleton className="h-8 w-full rounded-md" />
  </div>
);

const PrepSheetSkeleton = ({ className }: { className?: string }) => (
  <div className={cn("w-80 min-h-[600px] p-6 bg-white border rounded-lg shadow-lg", className)}>
    {/* Header */}
    <div className="border-b pb-4 mb-6">
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="text-right space-y-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-6 w-20" />
        </div>
      </div>
    </div>

    {/* Sections */}
    <div className="space-y-6">
      {[1, 2, 3].map((section) => (
        <div key={section} className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <div className="space-y-2">
            {[1, 2].map((dish) => (
              <div key={dish} className="space-y-2">
                <Skeleton className="h-8 w-full" />
                <div className="ml-4 space-y-2">
                  <TaskCardSkeleton />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>

    {/* Footer */}
    <div className="mt-auto pt-6 border-t space-y-1">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-3 w-32" />
    </div>
  </div>
);

const DashboardCardSkeleton = ({ className }: { className?: string }) => (
  <div className={cn("p-6 border rounded-lg shadow-sm", className)}>
    <div className="flex items-center justify-between mb-3">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-4 w-4 rounded" />
    </div>
    <Skeleton className="h-8 w-16 mb-3" />
    <div className="flex items-center justify-between">
      <Skeleton className="h-3 w-24" />
      <div className="flex items-center gap-1">
        <Skeleton className="h-3 w-3 rounded" />
        <Skeleton className="h-3 w-8" />
      </div>
    </div>
  </div>
);

// Loading states for different components
const LoadingStates = {
  TaskCard: TaskCardSkeleton,
  PrepSheet: PrepSheetSkeleton,
  DashboardCard: DashboardCardSkeleton,
};

// Loading screen component
interface LoadingScreenProps {
  message?: string;
  submessage?: string;
}

const LoadingScreen = ({ 
  message = "Loading kitchen data...", 
  submessage = "Please wait while we prepare everything" 
}: LoadingScreenProps) => (
  <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center space-y-6 max-w-md mx-auto p-8"
    >
      {/* Loading animation */}
      <div className="relative mx-auto w-20 h-20">
        <motion.div
          className="absolute inset-0 border-4 border-kitchen-primary/20 rounded-full"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute inset-0 border-4 border-kitchen-primary border-t-transparent rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      </div>

      {/* Text */}
      <div className="space-y-2">
        <motion.h3
          className="text-xl font-semibold text-gray-800"
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          {message}
        </motion.h3>
        <p className="text-gray-600">{submessage}</p>
      </div>

      {/* Progress dots */}
      <div className="flex justify-center gap-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 bg-kitchen-primary rounded-full"
            animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              delay: i * 0.2,
              ease: "easeInOut"
            }}
          />
        ))}
      </div>
    </motion.div>
  </div>
);

export { 
  Skeleton, 
  TaskCardSkeleton, 
  PrepSheetSkeleton, 
  DashboardCardSkeleton,
  LoadingStates,
  LoadingScreen,
  skeletonVariants 
};