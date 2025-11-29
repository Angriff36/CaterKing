// Global type declarations for testing
declare global {
  interface Window {
    __PREP_CHEF_DEBUG__?: {
      // Data
      prepLists: any[];
      events: any[];
      recipes: any[];
      methods: any[];
      containers: any[];

      // Functions
      addPrepList: (prepList: any) => Promise<any>;
      updatePrepList: (id: string, updates: any) => Promise<void>;
      deletePrepList: (id: string) => Promise<void>;
      addEvent: (event: any) => Promise<any>;
      updateEvent: (id: string, updates: any) => Promise<void>;
      deleteEvent: (id: string) => Promise<void>;
      addRecipe: (recipe: any) => Promise<any>;
      updateRecipe: (id: string, updates: any) => Promise<void>;
      deleteRecipe: (id: string) => Promise<void>;
      addMethod: (method: any) => Promise<any>;
      updateMethod: (id: string, updates: any) => Promise<void>;
      deleteMethod: (id: string) => Promise<void>;
      addContainer: (container: any) => Promise<any>;
      deleteContainer: (id: string) => Promise<void>;

      // State
      isConnected: boolean;
      isLoading: boolean;
      error: string | null;

      // Auth
      company: any;
      employee: any;
      isAuthenticated: boolean;

      // Utility
      refetch: () => Promise<void>;
    };

    // Testing functions
    runSaveLoadTests?: () => Promise<void>;
    testPrepListSaveLoad?: () => Promise<void>;
    testEventSaveLoad?: () => Promise<void>;
    testConcurrentOperations?: () => Promise<void>;
    generateReport?: () => any;
    testResults?: any;
  }
}

export {};
