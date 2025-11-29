import { Network } from '@capacitor/network';
import { Preferences } from '@capacitor/preferences';
import { App } from '@capacitor/app';

export interface OfflineData {
  timestamp: number;
  data: any;
  type: string;
  id: string;
}

export interface NetworkStatus {
  connected: boolean;
  connectionType: string;
}

class OfflineManager {
  private isOnline: boolean = true;
  private offlineQueue: OfflineData[] = [];
  private listeners: ((status: NetworkStatus) => void)[] = [];
  private syncInProgress: boolean = false;

  constructor() {
    this.initializeNetworkMonitoring();
    this.loadOfflineQueue();
  }

  private async initializeNetworkMonitoring() {
    // Get initial network status
    const status = await Network.getStatus();
    this.isOnline = status.connected;
    
    // Listen for network changes
    Network.addListener('networkStatusChange', (status) => {
      this.isOnline = status.connected;
      this.notifyListeners({
        connected: status.connected,
        connectionType: status.connectionType
      });

      // If we just came online, try to sync offline data
      if (status.connected && this.offlineQueue.length > 0) {
        this.syncOfflineData();
      }
    });

    // Listen for app state changes
    App.addListener('appStateChange', ({ isActive }) => {
      if (isActive && this.isOnline) {
        this.syncOfflineData();
      }
    });
  }

  private async loadOfflineQueue() {
    try {
      const { value } = await Preferences.get({ key: 'offline_queue' });
      if (value) {
        this.offlineQueue = JSON.parse(value);
      }
    } catch (error) {
      console.error('Error loading offline queue:', error);
    }
  }

  private async saveOfflineQueue() {
    try {
      await Preferences.set({
        key: 'offline_queue',
        value: JSON.stringify(this.offlineQueue)
      });
    } catch (error) {
      console.error('Error saving offline queue:', error);
    }
  }

  public addNetworkListener(listener: (status: NetworkStatus) => void) {
    this.listeners.push(listener);
  }

  public removeNetworkListener(listener: (status: NetworkStatus) => void) {
    this.listeners = this.listeners.filter(l => l !== listener);
  }

  private notifyListeners(status: NetworkStatus) {
    this.listeners.forEach(listener => listener(status));
  }

  public isConnected(): boolean {
    return this.isOnline;
  }

  public async queueOfflineAction(data: any, type: string, id: string) {
    const offlineData: OfflineData = {
      timestamp: Date.now(),
      data,
      type,
      id
    };

    this.offlineQueue.push(offlineData);
    await this.saveOfflineQueue();

    console.log(`Queued offline action: ${type} (${id})`);
  }

  public async syncOfflineData() {
    if (this.syncInProgress || !this.isOnline || this.offlineQueue.length === 0) {
      return;
    }

    this.syncInProgress = true;
    console.log(`Syncing ${this.offlineQueue.length} offline actions...`);

    const successfulActions: string[] = [];

    for (const action of this.offlineQueue) {
      try {
        const success = await this.processOfflineAction(action);
        if (success) {
          successfulActions.push(action.id);
        }
      } catch (error) {
        console.error(`Failed to sync action ${action.id}:`, error);
      }
    }

    // Remove successfully synced actions
    this.offlineQueue = this.offlineQueue.filter(
      action => !successfulActions.includes(action.id)
    );

    await this.saveOfflineQueue();
    this.syncInProgress = false;

    console.log(`Synced ${successfulActions.length} actions, ${this.offlineQueue.length} remaining`);
  }

  private async processOfflineAction(action: OfflineData): Promise<boolean> {
    // This is where you would implement the actual sync logic
    // For now, we'll simulate a successful sync
    console.log(`Processing offline action: ${action.type} (${action.id})`);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // In a real implementation, you would make actual API calls here
    // based on the action type and data
    return true;
  }

  public getOfflineQueue(): OfflineData[] {
    return [...this.offlineQueue];
  }

  public clearOfflineQueue() {
    this.offlineQueue = [];
    this.saveOfflineQueue();
  }

  public async saveData(key: string, data: any) {
    try {
      await Preferences.set({
        key,
        value: JSON.stringify(data)
      });
    } catch (error) {
      console.error(`Error saving data for key ${key}:`, error);
    }
  }

  public async getData(key: string): Promise<any> {
    try {
      const { value } = await Preferences.get({ key });
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error(`Error getting data for key ${key}:`, error);
      return null;
    }
  }

  public async removeData(key: string) {
    try {
      await Preferences.remove({ key });
    } catch (error) {
      console.error(`Error removing data for key ${key}:`, error);
    }
  }
}

// Export singleton instance
export const offlineManager = new OfflineManager();
export default offlineManager;
