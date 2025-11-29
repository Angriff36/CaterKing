import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import type { TeamMember } from '@react-monorepo/shared/types';
// TODO: PrepListWithItems type needs to be migrated
// import type { PrepListWithItems } from '../../../packages/data/src/services/PrepListService';

export interface PrepItem {
  name: string;
  quantity: number;
  unit: string;
  notes?: string;
  sourceList?: string;
}

// Re-export PrepList type from @prep-chef/core (includes all 20 database fields)
export type { PrepList } from '@react-monorepo/shared/types';

export interface Event {
  id: string;
  name?: string;
  title?: string;
  date?: string;
  event_date?: string;
  guest_count?: number;
  venue_name?: string;
  company_id?: string;
  invoiceNumber?: string;
  status?: 'planning' | 'in-progress' | 'completed' | 'archived';
  totalServings?: number;
  prepItems?: string[];
}

export interface Recipe {
  id: string;
  name: string;
  description?: string;
  ingredients: string[];
  instructions: string | string[];
  prep_time?: number;
  cook_time?: number;
  servings?: number;
  category?: string;
  company_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Method {
  id: string;
  name: string;
  description?: string;
  steps?: string[];
  equipment?: string[];
  company_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Container {
  id: string;
  name: string;
  type?:
    | 'hotel_pan'
    | 'cambro'
    | 'lexan'
    | 'sauce_cup'
    | 'deli_container'
    | 'vacuum_bag'
    | 'aluminum_pan'
    | 'other';
  capacity?: number;
  unit?: string;
  company_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PrepTask {
  id: string;
  instruction: string; // NOT "name" - this is the actual column name
  company_id: string;
  prep_list_item_id: string; // REQUIRED in database
  status?: string;
  quantity?: number;
  unit?: string;
  special_instructions?: string; // NOT "instructions"
  display_order?: number;
  earliest_start_date?: string;
  recipe_reference?: string;
  assigned_to?: string;
  started_at?: string;
  completed_at?: string;
  estimated_time_minutes?: number; // NOT "estimated_time"
  actual_time_minutes?: number;
  deleted_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface TaskAssignment {
  id: string;
  task_id: string; // Database column name
  user_id: string; // Database column name (NOT "employeeId" or "assigned_to")
  event_id?: string; // Database column name
  assigned_date?: string; // Database column name (NOT "assignedAt")
  created_at?: string;
  updated_at?: string;
  company_id?: string;
}

export interface AppData {
  prepLists: PrepListWithItems[];
  events: Event[];
  recipes: Recipe[];
  methods: Method[];
  containers: Container[];
  prepTasks: PrepTask[];
  teamMembers: TeamMember[];
  taskAssignments: TaskAssignment[];
  _version?: number;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
}

export interface UseRealtimeDataReturn extends AppData {
  isLoading: boolean;
  error: string | null;
  isConnected: boolean;
  updatePrepList: (id: string, updates: Partial<PrepListWithItems>) => Promise<void>;
  addPrepList: (prepList: Omit<PrepListWithItems, 'id'>) => Promise<PrepListWithItems>;
  deletePrepList: (id: string) => Promise<void>;
  updateEvent: (id: string, updates: Partial<Event>) => Promise<void>;
  addEvent: (event: Omit<Event, 'id'>) => Promise<Event>;
  deleteEvent: (id: string) => Promise<void>;
  updateRecipe: (id: string, updates: Partial<Recipe>) => Promise<void>;
  addRecipe: (
    recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<Recipe>;
  deleteRecipe: (id: string) => Promise<void>;
  updateMethod: (id: string, updates: Partial<Method>) => Promise<void>;
  addMethod: (
    method: Omit<Method, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<Method>;
  deleteMethod: (id: string) => Promise<void>;
  addContainer: (container: Omit<Container, 'id'>) => Promise<Container>;
  deleteContainer: (id: string) => Promise<void>;
  createTaskAssignment: (assignment: Omit<TaskAssignment, 'id' | 'assignedAt'>, companyId: string, userId: string) => Promise<TaskAssignment | null>;
  updateTaskAssignment: (assignmentId: string, updates: Partial<TaskAssignment>, userId: string) => Promise<boolean>;
  deleteTaskAssignment: (taskId: string, eventId: string, dishId: string) => Promise<boolean>;
  refetch: () => Promise<void>;
  refreshData: () => Promise<void>;
}

export type RealtimePayload = RealtimePostgresChangesPayload<unknown>;
