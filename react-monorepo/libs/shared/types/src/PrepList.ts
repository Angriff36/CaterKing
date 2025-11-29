export interface PrepItem {
  name: string;
  quantity: number;
  unit: string;
  notes?: string;
  sourceList?: string;
}

export interface GroupedItem {
  normalizedName: string;
  items: PrepItem[];
  totalQuantity: number;
  unit: string;
  confidence: number; // How confident we are in the grouping (0-1)
  category?: string;
  assignedTo?: string; // Team member assigned to bulk prep this item
}

export interface ParsedLine {
  quantity: number;
  unit: string;
  item: string;
  notes?: string;
}

export interface EventPrepItem {
  id: string;
  name: string;
  servings: number;
  finishLocation: 'kitchen' | 'event';
  ingredients: EventIngredient[];
  specialInstructions: string;
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
  isCompleted?: boolean;
  prepListId: string; // Reference to the parent prep list
}

export interface EventIngredient {
  name: string;
  quantity: number;
  unit: string;
  instructions: string;
  notes?: string;
  recipeId?: string; // Link to recipe if this is a "MAKE" instruction
  methodId?: string; // Link to preparation method
  containerId?: string; // Container for finished item
  assignedTo?: string;
  estimatedTime?: number; // in minutes
  isCompleted?: boolean;
}

export interface Event {
  id: string;
  name?: string; // Legacy support
  title?: string; // Database field
  date?: string; // Legacy support
  event_date?: string; // Database field
  invoiceNumber?: string;
  prepItems?: EventPrepItem[];
  status?: 'planning' | 'in-progress' | 'completed' | 'archived';
  totalServings?: number;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  ingredients: RecipeIngredient[];
  instructions: RecipeStep[];
  yield: string;
  prepTime?: string;
  cookTime?: string;
  totalTime?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  tags?: string[];
  notes?: string;
  image?: string; // Base64 encoded image or URL
  createdAt: string;
  updatedAt: string;
  // Enhanced fields for integrated recipe book
  companyId: string;
  baseServings: number;
  servingSize: string;
  difficultyLevel: 'easy' | 'medium' | 'hard';
  videoUrl?: string;
  videoThumbnail?: string;
  scalingNotes?: string;
}

export interface RecipeIngredient {
  id: string;
  name: string;
  quantity?: number;
  unit?: string;
  notes?: string;
}

export interface RecipeStep {
  id: string;
  stepNumber: number;
  instruction: string;
  time?: number; // in minutes
  temperature?: string;
  notes?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  skills: string[];
  availability: 'available' | 'busy' | 'unavailable';
  currentTasks: number;
  email: string;
  password: string; // In real app, this would be hashed
}

export interface User {
  id: string;
  name: string;
  role: string;
  email: string;
  skills: string[];
  availability: 'available' | 'busy' | 'unavailable';
}

export interface AuthState {
  isAuthenticated: boolean;
  currentUser: User | null;
}
export interface TaskAssignment {
  id?: string;
  taskId: string; // Maps to task_id in database
  eventId?: string; // Maps to event_id in database
  assignedTo: string; // Maps to user_id in database (NOT "assigned_to")
  assignedDate?: string; // Maps to assigned_date in database (NOT "assignedAt")
  createdAt?: string; // Maps to created_at in database
  updatedAt?: string; // Maps to updated_at in database
  companyId?: string; // Maps to company_id in database
  // Note: The following fields don't exist in database:
  // prepItemId, ingredientIndex, estimatedTime, priority, status, dueDate,
  // progressPercentage, statusTimestamp, lastModifiedBy, estimatedTimeRemaining,
  // activeUsers, lastSyncTimestamp, conflictResolution, realTimeMetadata
  // These would need to be added to database or tracked elsewhere
}

export interface Method {
  id: string;
  name: string;
  description: string;
  category:
    | 'cutting'
    | 'wrapping'
    | 'portioning'
    | 'plating'
    | 'storage'
    | 'other';
  videoUrl?: string; // Base64 video or URL
  instructions: string[];
  estimatedTime?: number; // in minutes
  difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
  equipment?: string[];
  tips?: string;
  createdAt: string;
  updatedAt: string;
  // Enhanced fields for video integration
  companyId: string;
  videoDuration?: number; // in seconds
  videoFormat?: string;
  videoThumbnailUrl?: string;
  videoFileSize?: number; // in bytes
  isActive: boolean;
}

export interface Container {
  id: string;
  name: string;
  type:
    | 'hotel_pan'
    | 'cambro'
    | 'lexan'
    | 'sauce_cup'
    | 'deli_container'
    | 'vacuum_bag'
    | 'aluminum_pan'
    | 'other';
  size: string; // e.g., "1/3 pan", "2 qt", "4oz cup"
  description?: string;
}

// New interfaces for integrated recipe book system

export interface RecipeMethod {
  id: string;
  recipeId: string;
  methodId: string;
  stepNumber?: number; // Which recipe step this method applies to
  isPrimary: boolean; // Is this the primary method for this step
  autoLinked: boolean; // Was this link created automatically
  createdAt: string;
  updatedAt: string;
}

export interface RecipeScalingRule {
  id: string;
  recipeId: string;
  ingredientName: string;
  scalingType: 'linear' | 'logarithmic' | 'fixed' | 'custom';
  minScaleFactor: number;
  maxScaleFactor: number;
  customFormula?: string; // For complex scaling formulas
  notes?: string;
  createdAt: string;
}

export interface RecipeVideoTimestamp {
  id: string;
  recipeId: string;
  methodId?: string;
  stepNumber: number;
  startTime: number; // in seconds
  endTime?: number; // in seconds, null for open-ended
  description?: string;
  createdAt: string;
}

export interface RecipeScalingCalculation {
  originalServings: number;
  targetServings: number;
  scaleFactor: number;
  scaledIngredients: {
    name: string;
    originalQuantity: number;
    scaledQuantity: number;
    unit: string;
    scalingRule?: RecipeScalingRule;
  }[];
}
