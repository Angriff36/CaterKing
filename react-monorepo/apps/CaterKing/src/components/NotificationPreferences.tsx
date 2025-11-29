/**
 * Notification Preferences - User settings for push notifications
 * Allows users to control which notifications they receive and when
 */

import { useState, useEffect } from 'react';
import { Bell, BellOff, Clock, AlertCircle, Save, RefreshCw } from 'lucide-react';
import { useCompany } from '../contexts/CompanyContext';
import { supabase } from '@react-monorepo/supabase';
import { Button, Switch, Card, CardContent, CardDescription, CardHeader, CardTitle, Label, Input, Badge } from '@react-monorepo/ui';
import { toast } from 'sonner';

interface NotificationPrefs {
  task_assigned: boolean;
  task_completed: boolean;
  task_updated: boolean;
  task_overdue: boolean;
  event_reminder: boolean;
  shift_reminder: boolean;
  team_announcement: boolean;
  push_enabled: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  min_priority: 'low' | 'medium' | 'high';
}

export function NotificationPreferences() {
  const { currentCompany, currentEmployee } = useCompany();
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setSaving] = useState(false);
  const [deviceTokens, setDeviceTokens] = useState<any[]>([]);

  // Load preferences
  useEffect(() => {
    loadPreferences();
    loadDeviceTokens();
  }, [currentCompany?.id, currentEmployee?.id]);

  async function loadPreferences() {
    if (!currentCompany?.id || !currentEmployee?.id) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('company_id', currentCompany.id)
        .eq('user_id', currentEmployee.id)
        .single();

      if (error && error.code !== 'PGRST116') { // Not found is ok
        throw error;
      }

      setPrefs(data || getDefaultPreferences());
    } catch (error) {
      console.error('Error loading preferences:', error);
      toast.error('Failed to load notification preferences');
      setPrefs(getDefaultPreferences());
    } finally {
      setIsLoading(false);
    }
  }

  async function loadDeviceTokens() {
    if (!currentEmployee?.id) return;

    try {
      const { data, error } = await supabase
        .rpc('get_user_device_tokens', { p_user_id: currentEmployee.id });

      if (error) throw error;

      setDeviceTokens(data || []);
    } catch (error) {
      console.error('Error loading device tokens:', error);
    }
  }

  function getDefaultPreferences(): NotificationPrefs {
    return {
      task_assigned: true,
      task_completed: true,
      task_updated: true,
      task_overdue: true,
      event_reminder: true,
      shift_reminder: true,
      team_announcement: true,
      push_enabled: true,
      email_enabled: false,
      sms_enabled: false,
      quiet_hours_enabled: false,
      quiet_hours_start: null,
      quiet_hours_end: null,
      min_priority: 'low'
    };
  }

  async function savePreferences() {
    if (!currentCompany?.id || !currentEmployee?.id || !prefs) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('notification_preferences')
        .upsert({
          company_id: currentCompany.id,
          user_id: currentEmployee.id,
          ...prefs
        }, {
          onConflict: 'company_id,user_id'
        });

      if (error) throw error;

      toast.success('Notification preferences saved');
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  }

  function updatePref<K extends keyof NotificationPrefs>(
    key: K,
    value: NotificationPrefs[K]
  ) {
    setPrefs(prev => prev ? { ...prev, [key]: value } : null);
  }

  if (isLoading || !prefs) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-gray-400" />
          <p className="text-gray-500">Loading preferences...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5" />
          <h2 className="text-xl font-semibold">Notification Preferences</h2>
        </div>
        <Button onClick={savePreferences} disabled={isSaving} className="gap-2">
          {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Changes
        </Button>
      </div>

      {/* Master switches */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Delivery Methods</CardTitle>
          <CardDescription>Choose how you want to receive notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <Label htmlFor="push_enabled">Push Notifications</Label>
              {deviceTokens.length > 0 && (
                <Badge variant="secondary">{deviceTokens.length} device{deviceTokens.length > 1 ? 's' : ''}</Badge>
              )}
            </div>
            <Switch
              id="push_enabled"
              checked={prefs.push_enabled}
              onCheckedChange={(checked) => updatePref('push_enabled', checked)}
            />
          </div>

          <div className="flex items-center justify-between opacity-50">
            <div className="flex items-center gap-2">
              <span className="text-sm">📧</span>
              <Label htmlFor="email_enabled">Email Notifications</Label>
              <Badge variant="outline">Coming Soon</Badge>
            </div>
            <Switch
              id="email_enabled"
              checked={prefs.email_enabled}
              onCheckedChange={(checked) => updatePref('email_enabled', checked)}
              disabled
            />
          </div>

          <div className="flex items-center justify-between opacity-50">
            <div className="flex items-center gap-2">
              <span className="text-sm">💬</span>
              <Label htmlFor="sms_enabled">SMS Notifications</Label>
              <Badge variant="outline">Coming Soon</Badge>
            </div>
            <Switch
              id="sms_enabled"
              checked={prefs.sms_enabled}
              onCheckedChange={(checked) => updatePref('sms_enabled', checked)}
              disabled
            />
          </div>
        </CardContent>
      </Card>

      {/* Notification types */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notification Types</CardTitle>
          <CardDescription>Select which types of notifications you want to receive</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="task_assigned">Task Assignments</Label>
              <p className="text-sm text-gray-500">When a task is assigned to you</p>
            </div>
            <Switch
              id="task_assigned"
              checked={prefs.task_assigned}
              onCheckedChange={(checked) => updatePref('task_assigned', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="task_completed">Task Completions</Label>
              <p className="text-sm text-gray-500">When a task you're tracking is completed</p>
            </div>
            <Switch
              id="task_completed"
              checked={prefs.task_completed}
              onCheckedChange={(checked) => updatePref('task_completed', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="task_updated">Task Updates</Label>
              <p className="text-sm text-gray-500">When task details are modified</p>
            </div>
            <Switch
              id="task_updated"
              checked={prefs.task_updated}
              onCheckedChange={(checked) => updatePref('task_updated', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="task_overdue">Overdue Alerts</Label>
              <p className="text-sm text-gray-500">When tasks become overdue</p>
            </div>
            <Switch
              id="task_overdue"
              checked={prefs.task_overdue}
              onCheckedChange={(checked) => updatePref('task_overdue', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="event_reminder">Event Reminders</Label>
              <p className="text-sm text-gray-500">Reminders for upcoming events</p>
            </div>
            <Switch
              id="event_reminder"
              checked={prefs.event_reminder}
              onCheckedChange={(checked) => updatePref('event_reminder', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="shift_reminder">Shift Reminders</Label>
              <p className="text-sm text-gray-500">Reminders for scheduled shifts</p>
            </div>
            <Switch
              id="shift_reminder"
              checked={prefs.shift_reminder}
              onCheckedChange={(checked) => updatePref('shift_reminder', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="team_announcement">Team Announcements</Label>
              <p className="text-sm text-gray-500">Important company-wide messages</p>
            </div>
            <Switch
              id="team_announcement"
              checked={prefs.team_announcement}
              onCheckedChange={(checked) => updatePref('team_announcement', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Quiet hours */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Quiet Hours
          </CardTitle>
          <CardDescription>Set hours when you don't want to receive notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="quiet_hours_enabled">Enable Quiet Hours</Label>
            <Switch
              id="quiet_hours_enabled"
              checked={prefs.quiet_hours_enabled}
              onCheckedChange={(checked) => updatePref('quiet_hours_enabled', checked)}
            />
          </div>

          {prefs.quiet_hours_enabled && (
            <div className="grid grid-cols-2 gap-4 pl-6 border-l-2 border-gray-200">
              <div>
                <Label htmlFor="quiet_hours_start">Start Time</Label>
                <Input
                  id="quiet_hours_start"
                  type="time"
                  value={prefs.quiet_hours_start || '22:00'}
                  onChange={(e) => updatePref('quiet_hours_start', e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="quiet_hours_end">End Time</Label>
                <Input
                  id="quiet_hours_end"
                  type="time"
                  value={prefs.quiet_hours_end || '07:00'}
                  onChange={(e) => updatePref('quiet_hours_end', e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Devices */}
      {deviceTokens.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Registered Devices</CardTitle>
            <CardDescription>Devices that can receive push notifications</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {deviceTokens.map((device, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 border rounded-md"
                >
                  <div>
                    <p className="font-medium text-sm">
                      {device.device_name || `${device.platform.toUpperCase()} Device`}
                    </p>
                    <p className="text-xs text-gray-500">
                      Last used: {new Date(device.last_used_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={device.platform === 'ios' ? 'default' : 'secondary'}>
                    {device.platform.toUpperCase()}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Help text */}
      <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-900 dark:text-blue-200 space-y-2">
              <p className="font-medium">About Push Notifications</p>
              <ul className="list-disc list-inside space-y-1 text-blue-800 dark:text-blue-300">
                <li>Notifications are sent in real-time for immediate updates</li>
                <li>You can customize which types you want to receive</li>
                <li>Quiet hours prevent interruptions during off hours</li>
                <li>Multiple devices can receive the same notifications</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


