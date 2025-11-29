// PWA Installation Utilities

export interface PWAInstallPrompt {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export class PWAInstaller {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private isInstalled = false;
  private installButton: HTMLElement | null = null;

  constructor() {
    this.init();
  }

  private init() {
    // Listen for the beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', e => {
      console.log('PWA: beforeinstallprompt event fired');

      // Prevent the default mini-infobar from appearing
      e.preventDefault();

      // Save the event for later use
      this.deferredPrompt = e;

      // Show custom install button
      this.showInstallButton();
    });

    // Listen for successful installation
    window.addEventListener('appinstalled', () => {
      console.log('PWA: App was successfully installed');
      this.isInstalled = true;
      this.hideInstallButton();
      this.deferredPrompt = null;

      // Show success message
      this.showInstallSuccessMessage();
    });

    // Check if app is already installed
    this.checkIfInstalled();
  }

  private checkIfInstalled() {
    // Check if running in standalone mode (installed)
    if (window.matchMedia('(display-mode: standalone)').matches) {
      this.isInstalled = true;
      console.log('PWA: App is running in standalone mode');
    }

    // Check if running as PWA in browser
    if ((navigator as any).standalone === true) {
      this.isInstalled = true;
      console.log('PWA: App is running in iOS standalone mode');
    }
  }

  public showInstallButton() {
    if (this.isInstalled || !this.deferredPrompt) return;

    // Create install button if it doesn't exist
    if (!this.installButton) {
      this.installButton = document.createElement('button');
      this.installButton.innerHTML = `
        <div class="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
          </svg>
          <span class="font-medium">📱 Install App</span>
        </div>
      `;
      this.installButton.className =
        'fixed top-4 right-4 z-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-lg';
      this.installButton.setAttribute(
        'aria-label',
        'Install PrepList Pro as an app'
      );
      this.installButton.onclick = () => this.installApp();

      document.body.appendChild(this.installButton);
    }

    this.installButton.style.display = 'block';
  }

  public hideInstallButton() {
    if (this.installButton) {
      this.installButton.style.display = 'none';
    }
  }

  public async installApp(): Promise<boolean> {
    if (!this.deferredPrompt) {
      console.log('PWA: No install prompt available');
      return false;
    }

    try {
      // Show the install prompt
      await this.deferredPrompt.prompt();

      // Wait for the user's choice
      const choiceResult = await this.deferredPrompt.userChoice;

      if (choiceResult.outcome === 'accepted') {
        console.log('PWA: User accepted the install prompt');
        this.hideInstallButton();
        return true;
      } else {
        console.log('PWA: User dismissed the install prompt');
        return false;
      }
    } catch (error) {
      console.error('PWA: Error during installation:', error);
      return false;
    } finally {
      this.deferredPrompt = null;
    }
  }

  private showInstallSuccessMessage() {
    // Show a temporary success message
    const successMessage = document.createElement('div');
    successMessage.innerHTML = `
      <div class="fixed top-4 right-4 z-50 bg-green-100 border border-green-200 text-green-800 px-4 py-3 rounded-lg shadow-lg">
        <div class="flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
          </svg>
          <span class="font-medium">🎉 App installed successfully!</span>
        </div>
        <p class="text-sm mt-1">You can now access PrepList Pro from your home screen.</p>
      </div>
    `;

    document.body.appendChild(successMessage);

    // Remove after 5 seconds
    setTimeout(() => {
      document.body.removeChild(successMessage);
    }, 5000);
  }

  public getInstallationStatus() {
    return {
      isInstalled: this.isInstalled,
      canInstall: !!this.deferredPrompt,
      isStandalone: window.matchMedia('(display-mode: standalone)').matches,
    };
  }
}

// Create global PWA installer instance
export const pwaInstaller = new PWAInstaller();

// Helper function to check PWA support
export const checkPWASupport = () => {
  const hasServiceWorker = 'serviceWorker' in navigator;
  const hasManifest = document.querySelector('link[rel="manifest"]');
  const hasSecureContext = window.isSecureContext;

  return {
    hasServiceWorker,
    hasManifest: !!hasManifest,
    hasSecureContext,
    isSupported: hasServiceWorker && hasManifest && hasSecureContext,
  };
};

// Helper to detect PWA display mode
export const getPWADisplayMode = () => {
  if (window.matchMedia('(display-mode: standalone)').matches) {
    return 'standalone';
  }
  if (window.matchMedia('(display-mode: minimal-ui)').matches) {
    return 'minimal-ui';
  }
  if (window.matchMedia('(display-mode: fullscreen)').matches) {
    return 'fullscreen';
  }
  return 'browser';
};

// Handle app shortcuts
export const handleAppShortcuts = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const action = urlParams.get('action');

  switch (action) {
    case 'create-list':
      // Navigate to create prep list
      return 'input';
    case 'events':
      // Navigate to events
      return 'events';
    case 'overview':
      // Navigate to task overview
      return 'overview';
    default:
      return null;
  }
};
