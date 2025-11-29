import React, { useState } from 'react';
import { useCompany } from '../contexts/CompanyContext';
import { PrepListManagerProvider } from '../contexts/PrepListManagerContext';
import { Button } from '@react-monorepo/ui';
import { Menu, X, ChefHat, LogOut } from 'lucide-react';
import { DatabasePrepListManager } from './DatabasePrepListManager';
import { SmartCombining } from './SmartCombining';
import { BulletinBoard } from './BulletinBoard';
import { CombinedTasks } from './CombinedTasks';
import { RecipesManager } from './RecipesManager';

interface DashboardLayoutProps {
  children?: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [currentView, setCurrentView] = useState<string>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { currentCompany, currentEmployee, logout } = useCompany();

  const handleSignOut = async () => {
    await logout();
  };

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'prep-lists', label: 'Prep Lists', icon: '📋' },
    { id: 'smart-combining', label: 'Smart Combining', icon: '🔗' },
    { id: 'recipes', label: 'Recipes', icon: '📖' },
    { id: 'tasks', label: 'Tasks', icon: '✅' },
    { id: 'bulletin', label: 'Bulletin Board', icon: '📌' },
  ];

  const renderContent = () => {
    switch (currentView) {
      case 'prep-lists':
        return <DatabasePrepListManager />;
      case 'smart-combining':
        return <SmartCombining />;
      case 'recipes':
        return <RecipesManager />;
      case 'tasks':
        return <CombinedTasks />;
      case 'bulletin':
        return <BulletinBoard />;
      case 'overview':
      default:
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">CaterKing Dashboard</h1>
              <p className="text-gray-600 mt-2">Welcome back, {currentEmployee?.name || 'User'}!</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold mb-2">Company</h3>
                <p className="text-gray-600">{currentCompany?.name || 'Loading...'}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold mb-2">Your Role</h3>
                <p className="text-gray-600">{currentEmployee?.role || 'Loading...'}</p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow">
                <h3 className="text-lg font-semibold mb-2">Quick Actions</h3>
                <div className="mt-4 space-y-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setCurrentView('prep-lists')}
                    className="w-full"
                  >
                    Create Prep List
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setCurrentView('recipes')}
                    className="w-full"
                  >
                    View Recipes
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <PrepListManagerProvider companyId={currentCompany?.id}>
      <div className="flex flex-col h-screen bg-gray-50">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="h-10 w-10"
          >
            {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <ChefHat className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">CaterKing</h1>
              <p className="text-sm text-gray-600">{currentCompany?.name || 'Loading...'}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            {currentEmployee?.name || 'User'}
          </span>
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`
            ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            lg:translate-x-0
            fixed lg:static
            top-16 left-0 h-[calc(100vh-4rem)] z-40 lg:z-auto
            w-64 bg-white border-r border-gray-200
            transition-transform duration-300 ease-in-out
            overflow-y-auto
          `}
        >
          {isSidebarOpen && (
            <div className="p-4">
              <nav className="space-y-2">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setCurrentView(item.id)}
                    className={`
                      w-full flex items-center space-x-3 px-4 py-3 rounded-lg
                      transition-colors
                      ${
                        currentView === item.id
                          ? 'bg-blue-50 text-blue-700 font-medium'
                          : 'text-gray-700 hover:bg-gray-50'
                      }
                    `}
                  >
                    <span className="text-xl">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          )}
        </aside>

        {/* Mobile overlay */}
        {isSidebarOpen && (
          <div
            className="lg:hidden fixed inset-0 bg-black/50 z-30"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main content */}
        <main className="flex-1 overflow-auto">
          <div className="p-6">
            {children || renderContent()}
          </div>
        </main>
      </div>
    </PrepListManagerProvider>
  );
}

