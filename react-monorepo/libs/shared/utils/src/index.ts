// Shared utility functions for the monorepo
// Migrated from backup_prepchef/PrepChefApp/src/utils

// API and network utilities
export * from './apiClient';
export * from './errorHandler';

// Parsing and processing utilities
export * from './textParser';
export * from './fileParser';
export * from './prepSheetParser';
export * from './recipeMatching';
export * from './recipeOcrProcessor';
export * from './recipeLinker';
export * from './videoUrlParser';
export * from './ocrProcessor';

// Form and UI utilities
export * from './formHelpers';
export * from './formOptimization';
export * from './focusUtils';
export * from './cn';

// Business logic utilities
export * from './bulkPrepLogic';
export * from './kitchenOptimizations';
export * from './event-helpers';
export * from './quick-events';

// Data and initialization utilities
export * from './initializeDemoData';
export * from './samplePrepLists';
export * from './idGenerator';

// System utilities
export * from './logger';
export * from './timeFormatting';
export * from './safeAreaUtils';
export * from './pwaInstaller';
export * from './pre-write-validation';

// Supabase utilities
export * from './supabase/info';
