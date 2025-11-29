import { useState } from 'react';
import { 
  Settings, 
  Monitor, 
  Layout, 
  ClipboardList, 
  Users, 
  Bell, 
  Accessibility, 
  Zap,
  Search,
  Save,
  RotateCcw,
  X,
  Moon,
  Sun,
  Smartphone,
  Volume2,
  VolumeX,
  Eye,
  Hand,
  Clock,
  Globe,
  Thermometer,
  Download,
  Upload,
  RefreshCw,
  ChevronRight,
  Menu,
  Check,
  AlertTriangle,
  Shield
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@react-monorepo/ui';
import { Button } from '@react-monorepo/ui';
import { Input } from '@react-monorepo/ui';
import { Label } from '@react-monorepo/ui';
import { Switch } from '@react-monorepo/ui';
import { Slider } from '@react-monorepo/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@react-monorepo/ui';
import { Separator } from '@react-monorepo/ui';
import { Badge } from '@react-monorepo/ui';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@react-monorepo/ui';
import { ScrollArea } from '@react-monorepo/ui';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@react-monorepo/ui';
import { DataLeakageDashboard } from './DataLeakageDashboard';

interface SettingsState {
  // Kitchen Environment
  lightingMode: 'auto' | 'manual';
  brightness: number;
  autoBrightness: boolean;
  highContrast: boolean;
  colorBlindSupport: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
  touchSensitivity: 'low' | 'medium' | 'high';
  touchTargetSize: 'small' | 'medium' | 'large';
  temperatureDisplay: 'fahrenheit' | 'celsius';
  timeFormat: '12h' | '24h';
  measurementUnits: 'imperial' | 'metric';
  language: string;
  timerSoundLevel: number;
  backgroundNoiseFiltering: boolean;
  splashScreenProtection: boolean;
  oneHandedMode: boolean;

  // User Interface
  layoutDensity: 'compact' | 'comfortable' | 'spacious';
  sidebarPosition: 'left' | 'right';
  navigationStyle: 'tabs' | 'buttons' | 'dropdown';
  quickActionsBar: boolean;
  theme: 'kitchen-optimized' | 'light' | 'dark' | 'auto';
  accentColor: string;
  fontSize: 'small' | 'medium' | 'large';
  iconStyle: 'filled' | 'outlined' | 'mixed';
  dragAndDrop: boolean;
  gestureNavigation: boolean;
  doubleTapActions: boolean;
  longPressDuration: number;
  showTooltips: boolean;
  animationSpeed: 'slow' | 'normal' | 'fast';
  dataDensity: 'standard' | 'compact' | 'detailed';
  realTimeUpdates: boolean;

  // Task Management
  autoAssignment: boolean;
  bulkOperations: boolean;
  taskPrioritization: 'auto' | 'manual';
  deadlineWarnings: boolean;
  deadlineWarningTime: number;
  progressTracking: 'detailed' | 'simple';
  taskTemplates: boolean;
  smartGrouping: boolean;
  conflictResolution: 'auto' | 'manual';

  // Team Coordination
  roleBasedAccess: boolean;
  teamCommunication: boolean;
  shiftScheduling: boolean;
  performanceMetrics: boolean;
  collaborativeEditing: boolean;
  taskDelegation: boolean;

  // Notifications
  browserNotifications: boolean;
  pushNotifications: boolean;
  emailNotifications: boolean;
  soundAlerts: boolean;
  soundType: string;
  vibration: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  priorityFiltering: 'high' | 'medium' | 'low';

  // Accessibility
  highContrastMode: boolean;
  largeText: boolean;
  screenReader: boolean;
  reducedMotion: boolean;
  keyboardNavigation: boolean;
  voiceCommands: boolean;
  magnification: boolean;

  // Performance
  offlineMode: boolean;
  dataSync: 'auto' | 'manual';
  cacheManagement: boolean;
  cacheSize: number;
  imageOptimization: boolean;
  backgroundRefresh: boolean;
  concurrentOperations: number;
}

const defaultSettings: SettingsState = {
  // Kitchen Environment defaults
  lightingMode: 'auto',
  brightness: 80,
  autoBrightness: true,
  highContrast: false,
  colorBlindSupport: 'none',
  touchSensitivity: 'medium',
  touchTargetSize: 'medium',
  temperatureDisplay: 'fahrenheit',
  timeFormat: '12h',
  measurementUnits: 'imperial',
  language: 'en-US',
  timerSoundLevel: 70,
  backgroundNoiseFiltering: true,
  splashScreenProtection: true,
  oneHandedMode: false,

  // User Interface defaults
  layoutDensity: 'comfortable',
  sidebarPosition: 'left',
  navigationStyle: 'tabs',
  quickActionsBar: true,
  theme: 'kitchen-optimized',
  accentColor: '#2563eb',
  fontSize: 'medium',
  iconStyle: 'filled',
  dragAndDrop: true,
  gestureNavigation: true,
  doubleTapActions: true,
  longPressDuration: 300,
  showTooltips: true,
  animationSpeed: 'normal',
  dataDensity: 'standard',
  realTimeUpdates: true,

  // Task Management defaults
  autoAssignment: true,
  bulkOperations: true,
  taskPrioritization: 'auto',
  deadlineWarnings: true,
  deadlineWarningTime: 30,
  progressTracking: 'detailed',
  taskTemplates: true,
  smartGrouping: true,
  conflictResolution: 'auto',

  // Team Coordination defaults
  roleBasedAccess: true,
  teamCommunication: true,
  shiftScheduling: true,
  performanceMetrics: true,
  collaborativeEditing: true,
  taskDelegation: true,

  // Notifications defaults
  browserNotifications: true,
  pushNotifications: true,
  emailNotifications: false,
  soundAlerts: true,
  soundType: 'chime',
  vibration: true,
  quietHoursStart: '22:00',
  quietHoursEnd: '06:00',
  priorityFiltering: 'medium',

  // Accessibility defaults
  highContrastMode: false,
  largeText: false,
  screenReader: false,
  reducedMotion: false,
  keyboardNavigation: false,
  voiceCommands: false,
  magnification: false,

  // Performance defaults
  offlineMode: true,
  dataSync: 'auto',
  cacheManagement: true,
  cacheSize: 100,
  imageOptimization: true,
  backgroundRefresh: true,
  concurrentOperations: 3
};

export function SettingsPage() {
  const [settings, setSettings] = useState<SettingsState>(defaultSettings);
  const [searchQuery, setSearchQuery] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [openSections, setOpenSections] = useState<string[]>(['kitchen-environment']);
  const [activeCategory, setActiveCategory] = useState<string>('kitchen-environment');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const updateSetting = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasUnsavedChanges(true);
  };

  const handleSave = () => {
    // In a real app, this would save to backend/localStorage
    console.log('Saving settings:', settings);
    setHasUnsavedChanges(false);
  };

  const handleReset = () => {
    setSettings(defaultSettings);
    setHasUnsavedChanges(true);
  };

  const handleImport = () => {
    // In a real app, this would open a file picker
    alert('Settings import functionality would be implemented here');
  };

  const handleExport = () => {
    // In a real app, this would download a settings file
    const settingsBlob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(settingsBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kitchen-prep-settings.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSection = (sectionId: string) => {
    setOpenSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const categories = [
    {
      id: 'kitchen-environment',
      title: 'Kitchen Environment',
      icon: Monitor,
      description: 'Optimize for kitchen conditions and equipment'
    },
    {
      id: 'user-interface',
      title: 'User Interface',
      icon: Layout,
      description: 'Customize layout and visual preferences'
    },
    {
      id: 'task-management',
      title: 'Task Management',
      icon: ClipboardList,
      description: 'Configure task handling and workflows'
    },
    {
      id: 'team-coordination',
      title: 'Team Coordination',
      icon: Users,
      description: 'Manage team features and collaboration'
    },
    {
      id: 'notifications',
      title: 'Notifications',
      icon: Bell,
      description: 'Control alerts and notification preferences'
    },
    {
      id: 'accessibility',
      title: 'Accessibility',
      icon: Accessibility,
      description: 'Enhance usability for all team members'
    },
    {
      id: 'performance',
      title: 'Performance',
      icon: Zap,
      description: 'Optimize app performance and data usage'
    },
    {
      id: 'security-monitoring',
      title: 'Security Monitoring',
      icon: Shield,
      description: 'Data leakage monitoring and security alerts'
    }
  ];

  const filteredCategories = categories.filter(category =>
    category.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    category.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const settingsThatRequireRestart = [
    'theme', 'language', 'fontSize', 'layoutDensity'
  ];

  const requiresRestart = (key: string) => settingsThatRequireRestart.includes(key);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col space-y-4">
        {/* Title and mobile menu */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-semibold text-foreground">Settings</h1>
              <p className="text-muted-foreground mt-1">
                Configure your kitchen management experience
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {hasUnsavedChanges && (
              <Badge variant="destructive" className="animate-pulse">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Unsaved Changes
              </Badge>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleImport}>
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button onClick={handleSave} disabled={!hasUnsavedChanges}>
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search settings..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings Navigation */}
        <div className={`lg:col-span-1 ${isMobileSidebarOpen ? 'block' : 'hidden lg:block'}`}>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center justify-between">
                Categories
                <Button
                  variant="ghost"
                  size="sm"
                  className="lg:hidden"
                  onClick={() => setIsMobileSidebarOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[600px]">
                <div className="space-y-1 p-4">
                  {filteredCategories.map((category) => {
                    const Icon = category.icon;
                    const isActive = openSections.includes(category.id);
                    return (
                      <Button
                        key={category.id}
                        variant={isActive ? "secondary" : "ghost"}
                        className="w-full justify-start h-auto p-3"
                        onClick={() => {
                          toggleSection(category.id);
                          setActiveCategory(category.id);
                          setIsMobileSidebarOpen(false);
                        }}
                      >
                        <Icon className={`h-4 w-4 mr-3 ${isActive ? 'text-kitchen-primary' : 'text-muted-foreground'}`} />
                        <div className="flex-1 text-left">
                          <div className="font-medium text-sm">{category.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {category.description}
                          </div>
                        </div>
                        {isActive && (
                          <Check className="h-4 w-4 text-kitchen-primary" />
                        )}
                      </Button>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Settings Content */}
        <div className="lg:col-span-3">
          <ScrollArea className="h-[600px]">
            <div className="space-y-6">
              {/* Kitchen Environment Settings */}
              <Collapsible 
                open={openSections.includes('kitchen-environment')}
                onOpenChange={() => toggleSection('kitchen-environment')}
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <Monitor className="h-5 w-5 text-kitchen-primary" />
                        <div>
                          <CardTitle>Kitchen Environment Settings</CardTitle>
                          <CardDescription>
                            Optimize for kitchen conditions and equipment
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      {/* Lighting & Display */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Display & Lighting</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Lighting Mode</Label>
                            <Select value={settings.lightingMode} onValueChange={(value: 'auto' | 'manual') => updateSetting('lightingMode', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="auto">Auto</SelectItem>
                                <SelectItem value="manual">Manual</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Screen Brightness ({settings.brightness}%)</Label>
                            <Slider
                              value={[settings.brightness]}
                              onValueChange={(value) => updateSetting('brightness', value[0])}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Auto-Brightness</Label>
                            <p className="text-sm text-muted-foreground">Adjust based on ambient light</p>
                          </div>
                          <Switch
                            checked={settings.autoBrightness}
                            onCheckedChange={(checked) => updateSetting('autoBrightness', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>High Contrast</Label>
                            <p className="text-sm text-muted-foreground">Better visibility in bright kitchens</p>
                          </div>
                          <Switch
                            checked={settings.highContrast}
                            onCheckedChange={(checked) => updateSetting('highContrast', checked)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Color Blind Support</Label>
                          <Select value={settings.colorBlindSupport} onValueChange={(value: any) => updateSetting('colorBlindSupport', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              <SelectItem value="protanopia">Protanopia (Red-blind)</SelectItem>
                              <SelectItem value="deuteranopia">Deuteranopia (Green-blind)</SelectItem>
                              <SelectItem value="tritanopia">Tritanopia (Blue-blind)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Separator />

                      {/* Touch & Interaction */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Touch & Interaction</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Touch Sensitivity</Label>
                            <Select value={settings.touchSensitivity} onValueChange={(value: any) => updateSetting('touchSensitivity', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Touch Target Size</Label>
                            <Select value={settings.touchTargetSize} onValueChange={(value: any) => updateSetting('touchTargetSize', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="small">Small</SelectItem>
                                <SelectItem value="medium">Medium (Recommended)</SelectItem>
                                <SelectItem value="large">Large</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Splash Screen Protection</Label>
                            <p className="text-sm text-muted-foreground">Prevent accidental touches from wet hands</p>
                          </div>
                          <Switch
                            checked={settings.splashScreenProtection}
                            onCheckedChange={(checked) => updateSetting('splashScreenProtection', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>One-Handed Mode</Label>
                            <p className="text-sm text-muted-foreground">Optimize for mobile kitchen use</p>
                          </div>
                          <Switch
                            checked={settings.oneHandedMode}
                            onCheckedChange={(checked) => updateSetting('oneHandedMode', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      {/* Units & Formats */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Units & Formats</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label>Temperature Display</Label>
                            <Select value={settings.temperatureDisplay} onValueChange={(value: any) => updateSetting('temperatureDisplay', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="fahrenheit">Fahrenheit (°F)</SelectItem>
                                <SelectItem value="celsius">Celsius (°C)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Time Format</Label>
                            <Select value={settings.timeFormat} onValueChange={(value: any) => updateSetting('timeFormat', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="12h">12 Hour</SelectItem>
                                <SelectItem value="24h">24 Hour</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Measurement Units</Label>
                            <Select value={settings.measurementUnits} onValueChange={(value: any) => updateSetting('measurementUnits', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="imperial">Imperial</SelectItem>
                                <SelectItem value="metric">Metric</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Language</Label>
                          <Select value={settings.language} onValueChange={(value) => updateSetting('language', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="en-US">English (US)</SelectItem>
                              <SelectItem value="en-GB">English (UK)</SelectItem>
                              <SelectItem value="es-ES">Español</SelectItem>
                              <SelectItem value="fr-FR">Français</SelectItem>
                              <SelectItem value="de-DE">Deutsch</SelectItem>
                              <SelectItem value="it-IT">Italiano</SelectItem>
                              <SelectItem value="ja-JP">日本語</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Separator />

                      {/* Audio Settings */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Audio Settings</h4>
                        
                        <div className="space-y-2">
                          <Label>Timer Sound Level ({settings.timerSoundLevel}%)</Label>
                          <Slider
                            value={[settings.timerSoundLevel]}
                            onValueChange={(value) => updateSetting('timerSoundLevel', value[0])}
                            max={100}
                            step={5}
                            className="w-full"
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Background Noise Filtering</Label>
                            <p className="text-sm text-muted-foreground">Filter out kitchen ambient noise</p>
                          </div>
                          <Switch
                            checked={settings.backgroundNoiseFiltering}
                            onCheckedChange={(checked) => updateSetting('backgroundNoiseFiltering', checked)}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* User Interface Settings */}
              <Collapsible 
                open={openSections.includes('user-interface')}
                onOpenChange={() => toggleSection('user-interface')}
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <Layout className="h-5 w-5 text-kitchen-primary" />
                        <div>
                          <CardTitle>User Interface Settings</CardTitle>
                          <CardDescription>
                            Customize layout and visual preferences
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      {/* Layout */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Layout & Navigation</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Layout Density</Label>
                            <Select value={settings.layoutDensity} onValueChange={(value: any) => updateSetting('layoutDensity', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="compact">Compact</SelectItem>
                                <SelectItem value="comfortable">Comfortable</SelectItem>
                                <SelectItem value="spacious">Spacious</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Sidebar Position</Label>
                            <Select value={settings.sidebarPosition} onValueChange={(value: any) => updateSetting('sidebarPosition', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="left">Left</SelectItem>
                                <SelectItem value="right">Right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Navigation Style</Label>
                          <Select value={settings.navigationStyle} onValueChange={(value: any) => updateSetting('navigationStyle', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="tabs">Tabs</SelectItem>
                              <SelectItem value="buttons">Buttons</SelectItem>
                              <SelectItem value="dropdown">Dropdown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Quick Actions Bar</Label>
                            <p className="text-sm text-muted-foreground">Floating action buttons for common tasks</p>
                          </div>
                          <Switch
                            checked={settings.quickActionsBar}
                            onCheckedChange={(checked) => updateSetting('quickActionsBar', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      {/* Theme & Appearance */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Theme & Appearance</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Label>Theme</Label>
                              {requiresRestart('theme') && (
                                <Badge variant="outline" className="text-xs">
                                  <RefreshCw className="h-3 w-3 mr-1" />
                                  Restart Required
                                </Badge>
                              )}
                            </div>
                            <Select value={settings.theme} onValueChange={(value: any) => updateSetting('theme', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="kitchen-optimized">Kitchen Optimized</SelectItem>
                                <SelectItem value="light">Light</SelectItem>
                                <SelectItem value="dark">Dark</SelectItem>
                                <SelectItem value="auto">Auto</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Label>Font Size</Label>
                              {requiresRestart('fontSize') && (
                                <Badge variant="outline" className="text-xs">
                                  <RefreshCw className="h-3 w-3 mr-1" />
                                  Restart Required
                                </Badge>
                              )}
                            </div>
                            <Select value={settings.fontSize} onValueChange={(value: any) => updateSetting('fontSize', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="small">Small</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="large">Large</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Icon Style</Label>
                          <Select value={settings.iconStyle} onValueChange={(value: any) => updateSetting('iconStyle', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="filled">Filled</SelectItem>
                              <SelectItem value="outlined">Outlined</SelectItem>
                              <SelectItem value="mixed">Mixed</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Data Density</Label>
                          <Select value={settings.dataDensity} onValueChange={(value: any) => updateSetting('dataDensity', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="standard">Standard</SelectItem>
                              <SelectItem value="compact">Compact</SelectItem>
                              <SelectItem value="detailed">Detailed</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Separator />

                      {/* Interactions */}
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Interactions & Gestures</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Drag & Drop</Label>
                            <p className="text-sm text-muted-foreground">Reorder tasks and elements</p>
                          </div>
                          <Switch
                            checked={settings.dragAndDrop}
                            onCheckedChange={(checked) => updateSetting('dragAndDrop', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Gesture Navigation</Label>
                            <p className="text-sm text-muted-foreground">Swipe gestures for navigation</p>
                          </div>
                          <Switch
                            checked={settings.gestureNavigation}
                            onCheckedChange={(checked) => updateSetting('gestureNavigation', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Double Tap Actions</Label>
                            <p className="text-sm text-muted-foreground">Quick actions on double tap</p>
                          </div>
                          <Switch
                            checked={settings.doubleTapActions}
                            onCheckedChange={(checked) => updateSetting('doubleTapActions', checked)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Long Press Duration ({settings.longPressDuration}ms)</Label>
                          <Slider
                            value={[settings.longPressDuration]}
                            onValueChange={(value) => updateSetting('longPressDuration', value[0])}
                            min={100}
                            max={500}
                            step={50}
                            className="w-full"
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Show Tooltips</Label>
                            <p className="text-sm text-muted-foreground">Help text for UI elements</p>
                          </div>
                          <Switch
                            checked={settings.showTooltips}
                            onCheckedChange={(checked) => updateSetting('showTooltips', checked)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Animation Speed</Label>
                          <Select value={settings.animationSpeed} onValueChange={(value: any) => updateSetting('animationSpeed', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="slow">Slow</SelectItem>
                              <SelectItem value="normal">Normal</SelectItem>
                              <SelectItem value="fast">Fast</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Real-Time Updates</Label>
                            <p className="text-sm text-muted-foreground">Live data synchronization</p>
                          </div>
                          <Switch
                            checked={settings.realTimeUpdates}
                            onCheckedChange={(checked) => updateSetting('realTimeUpdates', checked)}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Task Management Settings */}
              <Collapsible 
                open={openSections.includes('task-management')}
                onOpenChange={() => toggleSection('task-management')}
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <ClipboardList className="h-5 w-5 text-kitchen-primary" />
                        <div>
                          <CardTitle>Task Management Settings</CardTitle>
                          <CardDescription>
                            Configure task handling and workflows
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Assignment & Automation</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Auto Assignment</Label>
                            <p className="text-sm text-muted-foreground">Automatically assign tasks based on skills</p>
                          </div>
                          <Switch
                            checked={settings.autoAssignment}
                            onCheckedChange={(checked) => updateSetting('autoAssignment', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Bulk Operations</Label>
                            <p className="text-sm text-muted-foreground">Enable batch processing of tasks</p>
                          </div>
                          <Switch
                            checked={settings.bulkOperations}
                            onCheckedChange={(checked) => updateSetting('bulkOperations', checked)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Task Prioritization</Label>
                          <Select value={settings.taskPrioritization} onValueChange={(value: any) => updateSetting('taskPrioritization', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="auto">Automatic</SelectItem>
                              <SelectItem value="manual">Manual</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Smart Grouping</Label>
                            <p className="text-sm text-muted-foreground">AI-powered task grouping</p>
                          </div>
                          <Switch
                            checked={settings.smartGrouping}
                            onCheckedChange={(checked) => updateSetting('smartGrouping', checked)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Conflict Resolution</Label>
                          <Select value={settings.conflictResolution} onValueChange={(value: any) => updateSetting('conflictResolution', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="auto">Automatic</SelectItem>
                              <SelectItem value="manual">Manual</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Deadlines & Progress</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Deadline Warnings</Label>
                            <p className="text-sm text-muted-foreground">Alert when tasks are due soon</p>
                          </div>
                          <Switch
                            checked={settings.deadlineWarnings}
                            onCheckedChange={(checked) => updateSetting('deadlineWarnings', checked)}
                          />
                        </div>

                        {settings.deadlineWarnings && (
                          <div className="space-y-2">
                            <Label>Warning Time ({settings.deadlineWarningTime} minutes before)</Label>
                            <Slider
                              value={[settings.deadlineWarningTime]}
                              onValueChange={(value) => updateSetting('deadlineWarningTime', value[0])}
                              min={5}
                              max={120}
                              step={5}
                              className="w-full"
                            />
                          </div>
                        )}

                        <div className="space-y-2">
                          <Label>Progress Tracking</Label>
                          <Select value={settings.progressTracking} onValueChange={(value: any) => updateSetting('progressTracking', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="detailed">Detailed</SelectItem>
                              <SelectItem value="simple">Simple</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Task Templates</Label>
                            <p className="text-sm text-muted-foreground">Use predefined task templates</p>
                          </div>
                          <Switch
                            checked={settings.taskTemplates}
                            onCheckedChange={(checked) => updateSetting('taskTemplates', checked)}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Team Coordination Settings */}
              <Collapsible 
                open={openSections.includes('team-coordination')}
                onOpenChange={() => toggleSection('team-coordination')}
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <Users className="h-5 w-5 text-kitchen-primary" />
                        <div>
                          <CardTitle>Team Coordination Settings</CardTitle>
                          <CardDescription>
                            Manage team features and collaboration
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Access & Permissions</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Role-Based Access</Label>
                            <p className="text-sm text-muted-foreground">Control features by user role</p>
                          </div>
                          <Switch
                            checked={settings.roleBasedAccess}
                            onCheckedChange={(checked) => updateSetting('roleBasedAccess', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Task Delegation</Label>
                            <p className="text-sm text-muted-foreground">Allow task reassignment</p>
                          </div>
                          <Switch
                            checked={settings.taskDelegation}
                            onCheckedChange={(checked) => updateSetting('taskDelegation', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Communication & Scheduling</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Team Communication</Label>
                            <p className="text-sm text-muted-foreground">In-app messaging and updates</p>
                          </div>
                          <Switch
                            checked={settings.teamCommunication}
                            onCheckedChange={(checked) => updateSetting('teamCommunication', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Shift Scheduling</Label>
                            <p className="text-sm text-muted-foreground">Manage work schedules</p>
                          </div>
                          <Switch
                            checked={settings.shiftScheduling}
                            onCheckedChange={(checked) => updateSetting('shiftScheduling', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Collaborative Editing</Label>
                            <p className="text-sm text-muted-foreground">Real-time collaboration on tasks</p>
                          </div>
                          <Switch
                            checked={settings.collaborativeEditing}
                            onCheckedChange={(checked) => updateSetting('collaborativeEditing', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Analytics & Performance</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Performance Metrics</Label>
                            <p className="text-sm text-muted-foreground">Track team productivity</p>
                          </div>
                          <Switch
                            checked={settings.performanceMetrics}
                            onCheckedChange={(checked) => updateSetting('performanceMetrics', checked)}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Notifications Settings */}
              <Collapsible 
                open={openSections.includes('notifications')}
                onOpenChange={() => toggleSection('notifications')}
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <Bell className="h-5 w-5 text-kitchen-primary" />
                        <div>
                          <CardTitle>Notification Settings</CardTitle>
                          <CardDescription>
                            Control alerts and notification preferences
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Notification Types</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Browser Notifications</Label>
                            <p className="text-sm text-muted-foreground">Desktop notifications in browser</p>
                          </div>
                          <Switch
                            checked={settings.browserNotifications}
                            onCheckedChange={(checked) => updateSetting('browserNotifications', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Push Notifications</Label>
                            <p className="text-sm text-muted-foreground">Mobile push alerts</p>
                          </div>
                          <Switch
                            checked={settings.pushNotifications}
                            onCheckedChange={(checked) => updateSetting('pushNotifications', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Email Notifications</Label>
                            <p className="text-sm text-muted-foreground">Email alerts for important updates</p>
                          </div>
                          <Switch
                            checked={settings.emailNotifications}
                            onCheckedChange={(checked) => updateSetting('emailNotifications', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Audio & Haptic</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Sound Alerts</Label>
                            <p className="text-sm text-muted-foreground">Audio notifications</p>
                          </div>
                          <Switch
                            checked={settings.soundAlerts}
                            onCheckedChange={(checked) => updateSetting('soundAlerts', checked)}
                          />
                        </div>

                        {settings.soundAlerts && (
                          <div className="space-y-2">
                            <Label>Sound Type</Label>
                            <Select value={settings.soundType} onValueChange={(value) => updateSetting('soundType', value)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="chime">Chime</SelectItem>
                                <SelectItem value="bell">Bell</SelectItem>
                                <SelectItem value="whistle">Whistle</SelectItem>
                                <SelectItem value="kitchen-timer">Kitchen Timer</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Vibration</Label>
                            <p className="text-sm text-muted-foreground">Haptic feedback for mobile</p>
                          </div>
                          <Switch
                            checked={settings.vibration}
                            onCheckedChange={(checked) => updateSetting('vibration', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Quiet Hours & Filtering</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Quiet Hours Start</Label>
                            <Input
                              type="time"
                              value={settings.quietHoursStart}
                              onChange={(e) => updateSetting('quietHoursStart', e.target.value)}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Quiet Hours End</Label>
                            <Input
                              type="time"
                              value={settings.quietHoursEnd}
                              onChange={(e) => updateSetting('quietHoursEnd', e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Priority Filtering</Label>
                          <Select value={settings.priorityFiltering} onValueChange={(value: any) => updateSetting('priorityFiltering', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="high">High Priority Only</SelectItem>
                              <SelectItem value="medium">Medium & High</SelectItem>
                              <SelectItem value="low">All Priorities</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Accessibility Settings */}
              <Collapsible 
                open={openSections.includes('accessibility')}
                onOpenChange={() => toggleSection('accessibility')}
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <Accessibility className="h-5 w-5 text-kitchen-primary" />
                        <div>
                          <CardTitle>Accessibility Settings</CardTitle>
                          <CardDescription>
                            Enhance usability for all team members
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Visual Accessibility</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>High Contrast Mode</Label>
                            <p className="text-sm text-muted-foreground">Enhanced contrast for better visibility</p>
                          </div>
                          <Switch
                            checked={settings.highContrastMode}
                            onCheckedChange={(checked) => updateSetting('highContrastMode', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Large Text</Label>
                            <p className="text-sm text-muted-foreground">Increase text size for readability</p>
                          </div>
                          <Switch
                            checked={settings.largeText}
                            onCheckedChange={(checked) => updateSetting('largeText', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Magnification</Label>
                            <p className="text-sm text-muted-foreground">Screen zoom functionality</p>
                          </div>
                          <Switch
                            checked={settings.magnification}
                            onCheckedChange={(checked) => updateSetting('magnification', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Reduced Motion</Label>
                            <p className="text-sm text-muted-foreground">Minimize animations for motion sensitivity</p>
                          </div>
                          <Switch
                            checked={settings.reducedMotion}
                            onCheckedChange={(checked) => updateSetting('reducedMotion', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Input & Navigation</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Keyboard Navigation</Label>
                            <p className="text-sm text-muted-foreground">Full keyboard accessibility</p>
                          </div>
                          <Switch
                            checked={settings.keyboardNavigation}
                            onCheckedChange={(checked) => updateSetting('keyboardNavigation', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Screen Reader Support</Label>
                            <p className="text-sm text-muted-foreground">Compatible with assistive technology</p>
                          </div>
                          <Switch
                            checked={settings.screenReader}
                            onCheckedChange={(checked) => updateSetting('screenReader', checked)}
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Voice Commands</Label>
                            <p className="text-sm text-muted-foreground">Hands-free operation</p>
                          </div>
                          <Switch
                            checked={settings.voiceCommands}
                            onCheckedChange={(checked) => updateSetting('voiceCommands', checked)}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Performance Settings */}
              <Collapsible 
                open={openSections.includes('performance')}
                onOpenChange={() => toggleSection('performance')}
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <Zap className="h-5 w-5 text-kitchen-primary" />
                        <div>
                          <CardTitle>Performance Settings</CardTitle>
                          <CardDescription>
                            Optimize app performance and data usage
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Data & Sync</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Offline Mode</Label>
                            <p className="text-sm text-muted-foreground">Work without internet connection</p>
                          </div>
                          <Switch
                            checked={settings.offlineMode}
                            onCheckedChange={(checked) => updateSetting('offlineMode', checked)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Data Sync</Label>
                          <Select value={settings.dataSync} onValueChange={(value: any) => updateSetting('dataSync', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="auto">Automatic</SelectItem>
                              <SelectItem value="manual">Manual</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Background Refresh</Label>
                            <p className="text-sm text-muted-foreground">Update data in background</p>
                          </div>
                          <Switch
                            checked={settings.backgroundRefresh}
                            onCheckedChange={(checked) => updateSetting('backgroundRefresh', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Cache & Storage</h4>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Cache Management</Label>
                            <p className="text-sm text-muted-foreground">Automatically manage local storage</p>
                          </div>
                          <Switch
                            checked={settings.cacheManagement}
                            onCheckedChange={(checked) => updateSetting('cacheManagement', checked)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Cache Size Limit ({settings.cacheSize} MB)</Label>
                          <Slider
                            value={[settings.cacheSize]}
                            onValueChange={(value) => updateSetting('cacheSize', value[0])}
                            min={50}
                            max={500}
                            step={25}
                            className="w-full"
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Image Optimization</Label>
                            <p className="text-sm text-muted-foreground">Compress images for faster loading</p>
                          </div>
                          <Switch
                            checked={settings.imageOptimization}
                            onCheckedChange={(checked) => updateSetting('imageOptimization', checked)}
                          />
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium text-foreground">Processing</h4>
                        
                        <div className="space-y-2">
                          <Label>Concurrent Operations ({settings.concurrentOperations})</Label>
                          <p className="text-sm text-muted-foreground">Number of parallel operations</p>
                          <Slider
                            value={[settings.concurrentOperations]}
                            onValueChange={(value) => updateSetting('concurrentOperations', value[0])}
                            min={1}
                            max={10}
                            step={1}
                            className="w-full"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Security Monitoring Settings */}
              <Collapsible 
                open={openSections.includes('security-monitoring')}
                onOpenChange={() => toggleSection('security-monitoring')}
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <Shield className="h-5 w-5 text-kitchen-primary" />
                        <div>
                          <CardTitle>Security Monitoring</CardTitle>
                          <CardDescription>
                            Data leakage monitoring and security alerts
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent>
                      <DataLeakageDashboard />
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
              
              {/* Settings Summary */}
              {hasUnsavedChanges && (
                <Card className="border-kitchen-warning bg-kitchen-warning/5">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-kitchen-warning">
                      <AlertTriangle className="h-5 w-5" />
                      <span>Unsaved Changes</span>
                    </CardTitle>
                    <CardDescription>
                      You have unsaved changes. Click "Save Changes" to apply them.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {Object.entries(settings).filter(([key, value]) => 
                        JSON.stringify(value) !== JSON.stringify(defaultSettings[key as keyof SettingsState])
                      ).map(([key]) => (
                        <Badge key={key} variant="outline" className="text-xs">
                          {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                          {requiresRestart(key) && (
                            <RefreshCw className="h-3 w-3 ml-1" />
                          )}
                        </Badge>
                      ))}
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button onClick={handleSave} size="sm">
                        <Save className="h-4 w-4 mr-2" />
                        Save All Changes
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleReset}>
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Discard Changes
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
              
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}