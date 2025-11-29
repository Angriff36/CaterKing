import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AppHeader } from './AppHeader';
import { EnhancedSidebar } from './EnhancedSidebar';
import { AppFooter } from './AppFooter';
import { OfflineIndicator } from './OfflineIndicator';
import { useCompany } from '../contexts/CompanyContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { Menu, X } from 'lucide-react';
import { Button } from '@react-monorepo/ui';

interface AppLayoutProps {
  children: React.ReactNode;
}

// Map route paths to sidebar view IDs
const routeToViewMap: Record<string, string> = {
  '/dashboard': 'overview',
  '/create-prep-lists': 'create-prep-lists',
  '/smart-combining': 'smart-combining',
  '/events': 'events',
  '/team-tasks': 'team-tasks',
  '/my-tasks': 'my-tasks',
  '/recipes': 'recipes',
  '/methods': 'methods',
  '/settings': 'settings',
  '/data-migration': 'data-migration',
  '/staff': 'staff',
  '/analytics': 'analytics',
  '/conflict-metrics': 'conflict-metrics',
  '/notifications': 'notifications',
  '/performance': 'performance',
  '/dev-testing': 'dev-testing',
};

// Map sidebar view IDs to routes
const viewToRouteMap: Record<string, string> = {
  'overview': '/dashboard',
  'create-prep-lists': '/create-prep-lists',
  'smart-combining': '/smart-combining',
  'events': '/events',
  'team-tasks': '/team-tasks',
  'my-tasks': '/my-tasks',
  'recipes': '/recipes',
  'methods': '/methods',
  'settings': '/settings',
  'data-migration': '/data-migration',
  'staff': '/staff',
  'analytics': '/analytics',
  'conflict-metrics': '/conflict-metrics',
  'notifications': '/notifications',
  'performance': '/performance',
  'dev-testing': '/dev-testing',
  'mikes-module': '/production-reports', // If this route exists
};

export function AppLayout({ children }: AppLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { currentCompany, currentEmployee, isAuthenticated, logout } = useCompany();
  const networkStatus = useNetworkStatus();
  const isOnline = networkStatus?.isOnline ?? true;

  // Get current view from route
  const currentView = routeToViewMap[location.pathname] || 'overview';

  // Handle sidebar navigation
  const handleViewChange = (view: string) => {
    const route = viewToRouteMap[view];
    if (route) {
      navigate(route);
    }
  };

  // Handle dark mode toggle
  const handleToggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark');
  };

  // Handle refresh
  const handleRefresh = () => {
    window.location.reload();
  };

  // Handle sign out
  const handleSignOut = async () => {
    await logout();
    navigate('/auth');
  };

  // Don't show layout on auth pages
  if (location.pathname === '/auth' || location.pathname.startsWith('/email-verification')) {
    return <>{children}</>;
  }

  // Show layout even if not authenticated (user can see the UI, just can't access protected data)
  // The individual route components will handle their own auth checks

  return (
    <div className={`flex flex-col h-screen bg-background ${isDarkMode ? 'dark' : ''}`}>
      <AppHeader
        isDarkMode={isDarkMode}
        onToggleDarkMode={handleToggleDarkMode}
        isOnline={isOnline}
        onRefresh={handleRefresh}
        onSignOut={handleSignOut}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isSidebarOpen={isSidebarOpen}
      />

      {/* Offline Indicator Banner */}
      {isAuthenticated && <OfflineIndicator />}

      <div className="flex flex-1 overflow-hidden relative">
        {/* Mobile overlay */}
        {isSidebarOpen && (
          <div 
            className="lg:hidden fixed inset-0 bg-black/50 z-40"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
        
        {/* Sidebar - Always visible on desktop, toggleable on mobile */}
        <div className={`
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
          fixed lg:static
          top-0 left-0 h-full z-50 lg:z-auto
          transition-transform duration-300 ease-in-out
        `}>
          <EnhancedSidebar
            currentView={currentView}
            setCurrentView={handleViewChange}
          />
        </div>

        <main className="flex-1 overflow-auto w-full">
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>

      <AppFooter />
    </div>
  );
}

