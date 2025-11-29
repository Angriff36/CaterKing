import { useState } from 'react';
import { ChefHat, Sun, Moon, Wifi, WifiOff, RefreshCw, LogOut, Bell, Menu, X } from 'lucide-react';
import { Button, Badge, Switch } from '@react-monorepo/ui';
import { useCompany } from '../contexts/CompanyContext';

interface AppHeaderProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isOnline: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
}

export function AppHeader({ 
  isDarkMode, 
  onToggleDarkMode, 
  isOnline, 
  onRefresh, 
  onSignOut,
  onToggleSidebar,
  isSidebarOpen = true
}: AppHeaderProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { currentCompany, currentEmployee } = useCompany();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const currentDate = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <header className="h-16 bg-card border-b border-border px-6 flex items-center justify-between">
      {/* Left section - Logo and Company Info */}
      <div className="flex items-center space-x-4">
        {/* Sidebar Toggle Button - Always visible */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleSidebar || (() => {})}
          aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          title={isSidebarOpen ? 'Hide navigation' : 'Show navigation'}
          className="h-10 w-10"
        >
          {isSidebarOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </Button>
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-kitchen-primary rounded-lg">
            <ChefHat className="h-6 w-6 text-kitchen-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">PrepChef</h1>
            <p className="text-sm text-muted-foreground">
              {currentCompany?.name || 'Loading...'}
            </p>
          </div>
        </div>
        
        {/* Status indicators */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <Switch
              checked={isDarkMode}
              onCheckedChange={onToggleDarkMode}
              className="data-[state=checked]:bg-kitchen-primary"
            />
            <span className="text-sm text-muted-foreground">
              {isDarkMode ? 'Dark' : 'Light'}
            </span>
          </div>
          
          <div className="flex items-center space-x-1">
            {isOnline ? (
              <Wifi className="h-4 w-4 text-kitchen-success" />
            ) : (
              <WifiOff className="h-4 w-4 text-kitchen-error" />
            )}
            <span className="text-sm text-muted-foreground">
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </div>

      {/* Right section - User info and actions */}
      <div className="flex items-center space-x-4">
        <div className="text-right">
          <p className="text-sm font-medium text-foreground">
            Welcome, {currentEmployee?.name || 'User'}!
          </p>
          <p className="text-xs text-muted-foreground">
            {currentTime} • {currentDate}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="relative"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span className="ml-2">Refresh</span>
        </Button>

        <div className="relative">
          <Button variant="outline" size="sm" className="relative">
            <Bell className="h-4 w-4" />
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
            >
              3
            </Badge>
          </Button>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onSignOut}
          className="text-destructive hover:text-destructive-foreground hover:bg-destructive"
        >
          <LogOut className="h-4 w-4" />
          <span className="ml-2">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}