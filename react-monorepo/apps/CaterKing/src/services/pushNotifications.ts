import { PushNotifications, Token, ActionPerformed, PushNotificationSchema } from '@capacitor/push-notifications';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export interface NotificationData {
  title: string;
  body: string;
  data?: any;
  id?: string;
}

class PushNotificationService {
  private isInitialized: boolean = false;
  private token: string | null = null;
  private listeners: ((notification: PushNotificationSchema) => void)[] = [];

  constructor() {
    this.initialize();
  }

  private async initialize() {
    if (this.isInitialized) return;

    try {
      // Request permissions
      const permStatus = await PushNotifications.requestPermissions();
      
      if (permStatus.receive === 'granted') {
        // Register with Apple / Google to receive push via APNS/FCM
        await PushNotifications.register();

        // Add listeners for push notification events
        this.setupListeners();
        
        this.isInitialized = true;
        console.log('Push notifications initialized successfully');
      } else {
        console.warn('Push notification permissions denied');
      }
    } catch (error) {
      console.error('Error initializing push notifications:', error);
    }
  }

  private setupListeners() {
    // On success, we should be able to receive notifications
    PushNotifications.addListener('registration', (token: Token) => {
      this.token = token.value;
      console.log('Push registration success, token: ' + token.value);
      
      // Send token to your server here
      this.sendTokenToServer(token.value);
    });

    // Some issue with our setup and push will not work
    PushNotifications.addListener('registrationError', (err: any) => {
      console.error('Error on registration: ' + JSON.stringify(err));
    });

    // Show us the notification payload if the app is open on our device
    PushNotifications.addListener('pushNotificationReceived', (notification: PushNotificationSchema) => {
      console.log('Push notification received: ', notification);
      
      // Trigger haptic feedback
      this.triggerHapticFeedback();
      
      // Notify listeners
      this.notifyListeners(notification);
    });

    // Method called when tapping on a notification
    PushNotifications.addListener('pushNotificationActionPerformed', (notification: ActionPerformed) => {
      console.log('Push notification action performed', notification.actionId, notification.inputValue);
      
      // Handle notification tap
      this.handleNotificationTap(notification);
    });

    // Handle app state changes
    App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        // App became active, check for pending notifications
        this.checkPendingNotifications();
      }
    });
  }

  private async sendTokenToServer(token: string) {
    try {
      // Register device token in database using Supabase RPC
      const { supabase } = await import('@react-monorepo/supabase');
      const { Device } = await import('@capacitor/device');
      
      // Get device information
      const deviceInfo = await Device.getInfo();
      const deviceId = await Device.getId();
      
      // Determine platform
      const platform = deviceInfo.platform === 'ios' ? 'ios' 
                     : deviceInfo.platform === 'android' ? 'android' 
                     : 'web';

      // Register token in database
      const { data, error } = await supabase.rpc('register_device_token', {
        p_token: token,
        p_platform: platform,
        p_device_id: deviceId.identifier || deviceInfo.model,
        p_device_name: deviceInfo.name || deviceInfo.model,
        p_device_model: deviceInfo.model,
        p_os_version: deviceInfo.osVersion,
        p_app_version: deviceInfo.appVersion || '1.0.0'
      });

      if (error) {
        console.error('Error registering device token:', error);
        return;
      }

      console.log('Device token registered successfully:', data);
    } catch (error) {
      console.error('Error sending token to server:', error);
    }
  }

  private async triggerHapticFeedback() {
    try {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } catch (error) {
      console.warn('Haptic feedback not available:', error);
    }
  }

  private notifyListeners(notification: PushNotificationSchema) {
    this.listeners.forEach(listener => listener(notification));
  }

  private handleNotificationTap(notification: ActionPerformed) {
    // Handle different notification actions
    const data = notification.notification.data;
    
    if (data?.action) {
      switch (data.action) {
        case 'open_prep_list':
          // Navigate to specific prep list
          console.log('Opening prep list:', data.prepListId);
          break;
        case 'open_task':
          // Navigate to specific task
          console.log('Opening task:', data.taskId);
          break;
        case 'open_team':
          // Navigate to team section
          console.log('Opening team section');
          break;
        default:
          console.log('Unknown notification action:', data.action);
      }
    }
  }

  private async checkPendingNotifications() {
    // Check if there are any pending notifications to process
    // This could involve checking local storage or making API calls
    console.log('Checking for pending notifications...');
  }

  public addNotificationListener(listener: (notification: PushNotificationSchema) => void) {
    this.listeners.push(listener);
  }

  public removeNotificationListener(listener: (notification: PushNotificationSchema) => void) {
    this.listeners = this.listeners.filter(l => l !== listener);
  }

  public getToken(): string | null {
    return this.token;
  }

  public async scheduleLocalNotification(notification: NotificationData) {
    try {
      // For local notifications, you would use a different approach
      // This is a placeholder for the actual implementation
      console.log('Scheduling local notification:', notification);
      
      // In a real implementation, you might use:
      // - Local Notifications plugin
      // - Background tasks
      // - Server-sent events
    } catch (error) {
      console.error('Error scheduling local notification:', error);
    }
  }

  public async sendTestNotification() {
    if (!this.isInitialized) {
      console.warn('Push notifications not initialized');
      return;
    }

    const testNotification: NotificationData = {
      title: 'Test Notification',
      body: 'This is a test notification from Prep Chef',
      data: { action: 'test' }
    };

    await this.scheduleLocalNotification(testNotification);
  }

  public async requestPermissions(): Promise<boolean> {
    try {
      const permStatus = await PushNotifications.requestPermissions();
      return permStatus.receive === 'granted';
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return false;
    }
  }

  public isSupported(): boolean {
    // Check if push notifications are supported on this platform
    return typeof PushNotifications !== 'undefined';
  }
}

// Export singleton instance
export const pushNotificationService = new PushNotificationService();
export default pushNotificationService;

