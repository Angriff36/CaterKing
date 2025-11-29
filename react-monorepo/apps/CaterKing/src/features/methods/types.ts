import type { Method } from '@react-monorepo/shared/types';

export type MethodCategory =
  | 'cutting'
  | 'wrapping'
  | 'portioning'
  | 'plating'
  | 'storage'
  | 'other';

export type MethodDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface MethodFormValues {
  name: string;
  description: string;
  category: MethodCategory;
  videoUrl: string;
  instructions: string[];
  estimatedTime: string;
  difficultyLevel: MethodDifficulty;
  tags: string;
  equipment: string;
  tips: string;
}

export interface MethodsManagerHookOptions {
  methods: Method[];
  selectedMethodId?: string | null;
  onClearSelection?: () => void;
}

export interface MethodFormHandlers {
  setField: <K extends keyof MethodFormValues>(
    key: K,
    value: MethodFormValues[K]
  ) => void;
  addInstruction: () => void;
  updateInstruction: (index: number, value: string) => void;
  removeInstruction: (index: number) => void;
  handleVideoUpload: (file: File) => void;
}

export interface MethodFormMeta {
  isSubmitting: boolean;
  mode: 'create' | 'edit';
}

export interface MethodsUiState {
  searchQuery: string;
  showCreateForm: boolean;
  showEditForm: boolean;
  showDeleteDialog: boolean;
  selectedMethod: Method | null;
  methodToDelete: Method | null;
  filteredMethods: Method[];
  formValues: MethodFormValues;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
}

