import { Activity, Database, Clock } from 'lucide-react';
import { Badge } from '@react-monorepo/ui';

export function AppFooter() {
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <footer className="h-10 bg-card border-t border-border px-6 flex items-center justify-between text-sm">
      {/* Left section - System status */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <Activity className="h-4 w-4 text-kitchen-success" />
          <span className="text-muted-foreground">Realtime (tasks & bundles)</span>
          <Badge variant="outline" className="h-6 px-2 text-xs">
            Connected
          </Badge>
        </div>
        
        <div className="flex items-center space-x-2">
          <Database className="h-4 w-4 text-kitchen-primary" />
          <span className="text-muted-foreground">Kitchen DB</span>
          <div className="w-2 h-2 bg-kitchen-success rounded-full animate-pulse"></div>
        </div>
      </div>

      {/* Right section - Time and date */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">
            {currentTime} • {currentDate}
          </span>
        </div>
      </div>
    </footer>
  );
}