import { 
  BarChart3, 
  Plus, 
  Combine, 
  Calendar, 
  Users, 
  CheckSquare, 
  BookOpen, 
  Workflow, 
  Settings, 
  Palette, 
  Code,
  PinIcon,
  Database,
  TrendingUp,
  Activity,
  Bell,
  FileText
} from 'lucide-react';
import { Button } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { Separator } from '@react-monorepo/ui';
import { ScrollArea } from '@react-monorepo/ui';
import { useCompany } from '../contexts/CompanyContext';
import { useRealtimeData } from '../hooks/useRealtimeData';
import { useState, useEffect } from 'react';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  badge?: string | number;
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
  subItems?: MenuItem[];
}

export function EnhancedSidebar({ currentView, setCurrentView }: SidebarProps) {
  const { currentCompany } = useCompany();
  const { companyData } = useRealtimeData();
  const [eventCount, setEventCount] = useState(0);
  const [combiningCount, setCombiningCount] = useState(0);
  const [recipeCount, setRecipeCount] = useState(0);

  // Update counts from real-time data
  useEffect(() => {
    if (companyData?.events) {
      setEventCount(companyData.events.length);
    }
    if (companyData?.recipes) {
      setRecipeCount(companyData.recipes.length);
    }
    // Smart combining count would come from bundles or combined lists
    if (companyData?.bundles) {
      setCombiningCount(companyData.bundles.length);
    }
  }, [companyData]);

  const menuItems: MenuItem[] = [
    { 
      id: 'overview', 
      label: 'Overview', 
      icon: BarChart3,
    },
    { 
      id: 'create-prep-lists', 
      label: 'Create Prep Lists', 
      icon: Plus,
    },
    { 
      id: 'smart-combining', 
      label: 'Smart Combining', 
      icon: Combine,
      badge: combiningCount > 0 ? combiningCount : undefined,
      badgeVariant: 'secondary'
    },
    { 
      id: 'events', 
      label: 'Events', 
      icon: Calendar,
      badge: eventCount > 0 ? eventCount : undefined,
      badgeVariant: 'destructive'
    },
    { 
      id: 'mikes-module', 
      label: 'Production Reports', 
      icon: FileText,
      badge: 'New',
      badgeVariant: 'secondary'
    },
    { 
      id: 'team-tasks', 
      label: 'Team Tasks', 
      icon: Users,
    },
    { 
      id: 'my-tasks', 
      label: 'My Tasks', 
      icon: CheckSquare,
    },
    { 
      id: 'staff', 
      label: 'Staff Management', 
      icon: Users,
      badge: 'New',
      badgeVariant: 'secondary'
    },
    { 
      id: 'recipes', 
      label: 'Recipes', 
      icon: BookOpen,
      badge: recipeCount > 0 ? recipeCount : undefined,
      badgeVariant: 'outline'
    },
    { 
      id: 'methods', 
      label: 'Methods', 
      icon: Workflow,
    },
    { 
      id: 'analytics', 
      label: 'Analytics', 
      icon: TrendingUp,
      badge: 'New',
      badgeVariant: 'secondary'
    },
    { 
      id: 'conflict-metrics', 
      label: 'Conflict Metrics', 
      icon: Activity,
      badge: 'Live',
      badgeVariant: 'outline'
    },
    { 
      id: 'notifications', 
      label: 'Notifications', 
      icon: Bell,
      badge: 'New',
      badgeVariant: 'secondary'
    },
    { 
      id: 'performance', 
      label: 'Performance', 
      icon: Activity,
      badge: 'Monitor',
      badgeVariant: 'outline'
    }
  ];

  const systemItems: MenuItem[] = [
    { 
      id: 'data-migration', 
      label: 'Data Migration', 
      icon: Database,
      badge: 'New',
      badgeVariant: 'secondary'
    },
    { 
      id: 'dev-testing', 
      label: 'Dev Testing', 
      icon: Code,
      badge: 'New',
      badgeVariant: 'secondary'
    },
    { 
      id: 'settings', 
      label: 'Settings', 
      icon: Settings,
    },
    { 
      id: 'ui-components', 
      label: 'UI Components', 
      icon: Palette,
    },
    { 
      id: 'ai-dev-assistant', 
      label: 'AI Dev Assistant', 
      icon: Code,
    }
  ];

  const renderMenuItem = (item: MenuItem, isSubItem = false) => {
    const Icon = item.icon;
    const isActive = currentView === item.id;
    
    return (
      <div key={item.id} className={isSubItem ? 'ml-4' : ''}>
        <Button
          variant={isActive ? "secondary" : "ghost"}
          className={`w-full justify-start h-10 ${isActive ? 'bg-kitchen-primary text-kitchen-primary-foreground shadow-sm' : 'hover:bg-accent'} transition-all-smooth`}
          onClick={() => setCurrentView(item.id)}
        >
          <Icon className={`h-4 w-4 ${isSubItem ? 'mr-2' : 'mr-3'} ${isActive ? 'text-kitchen-primary-foreground' : 'text-muted-foreground'}`} />
          <span className={`flex-1 text-left ${isActive ? 'font-medium' : ''}`}>
            {item.label}
          </span>
          {item.badge !== undefined && (
            <Badge 
              variant={item.badgeVariant || 'default'} 
              className={`ml-2 h-5 px-2 text-xs ${
                isActive ? 'bg-kitchen-primary-foreground text-kitchen-primary' : ''
              }`}
            >
              {item.badge}
            </Badge>
          )}
        </Button>
        
        {item.subItems && (
          <div className="mt-1 space-y-1">
            {item.subItems.map(subItem => renderMenuItem(subItem, true))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-64 bg-sidebar border-r border-sidebar-border h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-kitchen-primary rounded-lg">
            <Combine className="h-5 w-5 text-kitchen-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-sidebar-foreground">Kitchen Prep</h1>
            <p className="text-sm text-muted-foreground">Professional Catering</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-4 py-6">
        <nav className="space-y-2">
          {/* Main Navigation */}
          <div className="space-y-1">
            {menuItems.map(item => renderMenuItem(item))}
          </div>
          
          <Separator className="my-6" />
          
          {/* System Navigation */}
          <div className="space-y-1">
            <h3 className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              System
            </h3>
            {systemItems.map(item => renderMenuItem(item))}
          </div>
        </nav>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Realtime (tasks & bundles)</span>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-kitchen-success rounded-full animate-pulse"></div>
            <span>Live</span>
          </div>
        </div>
      </div>
    </div>
  );
}