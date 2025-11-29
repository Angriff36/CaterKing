import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Lazy load components for performance
// Handle both default and named exports
const OverviewDashboard = lazy(() => 
  import('../components/OverviewDashboard').then(module => ({
    default: module.OverviewDashboard || module.default
  }))
);
const DatabasePrepListManager = lazy(() => 
  import('../components/DatabasePrepListManager').then(module => ({
    default: module.DatabasePrepListManager || module.default
  }))
);
const SmartCombining = lazy(() => 
  import('../components/SmartCombining').then(module => ({
    default: module.SmartCombining || module.default
  }))
);
const EventsDashboard = lazy(() => 
  import('../components/EventsDashboard').then(module => ({
    default: module.EventsDashboard || module.default
  }))
);
const CombinedTasks = lazy(() => 
  import('../components/CombinedTasks').then(module => ({
    default: module.CombinedTasks || module.default
  }))
);
const BulletinBoard = lazy(() => 
  import('../components/BulletinBoard').then(module => ({
    default: module.BulletinBoard || module.default
  }))
);
const RecipesManager = lazy(() => 
  import('../components/RecipesManager').then(module => ({
    default: module.RecipesManager || module.default
  }))
);
const MethodsManager = lazy(() => import('../components/MethodsManager'));
const SettingsPage = lazy(() => 
  import('../components/SettingsPage').then(module => ({
    default: module.SettingsPage || module.default
  }))
);
const AdvancedDataMigrationManager = lazy(() => 
  import('../components/AdvancedDataMigrationManager').then(module => ({
    default: module.AdvancedDataMigrationManager || module.default
  }))
);
const StaffManager = lazy(() => 
  import('../components/StaffManager').then(module => ({
    default: module.StaffManager || module.default
  }))
);
const AnalyticsDashboardNew = lazy(() => 
  import('../components/analytics/AnalyticsDashboardNew').then(module => ({
    default: module.AnalyticsDashboardNew || module.default
  }))
);
const ConflictMetricsDashboard = lazy(() => 
  import('../components/ConflictMetricsDashboard').then(module => ({
    default: module.ConflictMetricsDashboard || module.default
  }))
);
const EmailVerification = lazy(() => 
  import('../components/CompanyRegistration/EmailVerification').then(module => ({
    default: module.EmailVerification || module.default
  }))
);
const NotificationPreferences = lazy(() => 
  import('../components/NotificationPreferences').then(module => ({
    default: module.NotificationPreferences || module.default
  }))
);
const PerformanceMonitor = lazy(() => 
  import('../components/PerformanceMonitor').then(module => ({
    default: module.PerformanceMonitor || module.default
  }))
);
const DevTestingTab = lazy(() => 
  import('../components/DevTestingTab').then(module => ({
    default: module.DevTestingTab || module.default
  }))
);
const CompanyAuthPage = lazy(() => 
  import('../components/CompanyAuth/CompanyAuthPage').then(module => ({
    default: module.default || module.CompanyAuthPage
  }))
);

export function AppRoutes() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<OverviewDashboard />} />
        <Route path="/create-prep-lists" element={<DatabasePrepListManager />} />
        <Route path="/smart-combining" element={<SmartCombining />} />
        <Route path="/events" element={<EventsDashboard />} />
        <Route path="/team-tasks" element={<CombinedTasks />} />
        <Route path="/my-tasks" element={<BulletinBoard />} />
        <Route path="/recipes" element={<RecipesManager />} />
        <Route path="/methods" element={<MethodsManager />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/data-migration" element={<AdvancedDataMigrationManager />} />
        <Route path="/staff" element={<StaffManager />} />
        <Route path="/analytics" element={<AnalyticsDashboardNew />} />
        <Route path="/conflict-metrics" element={<ConflictMetricsDashboard />} />
        <Route path="/email-verification" element={<EmailVerification />} />
        <Route path="/notifications" element={<NotificationPreferences />} />
        <Route path="/performance" element={<PerformanceMonitor />} />
        <Route path="/dev-testing" element={<DevTestingTab />} />
        <Route path="/auth" element={<CompanyAuthPage />} />
        {/* Add a catch-all route for 404 or redirect */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

