import { registerPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';

export interface USSDDialOptions {
  vpa: string;
  amount: string;
  bank: string;
  simSlot: number;
}

export interface USSDStateResult {
  state: string;
  message: string;
}

export interface AccessibilityResult {
  enabled: boolean;
}

export interface USSDStateEvent {
  state: string;
  message: string;
}

export interface USSDPluginInterface {
  /**
   * Dials *99# and stores payment data for the AccessibilityService to use.
   */
  dial(options: USSDDialOptions): Promise<{ success: boolean }>;

  /**
   * Returns the current USSD automation state.
   */
  getUssdState(): Promise<USSDStateResult>;

  /**
   * Checks if the OfflineUPI AccessibilityService is enabled.
   */
  checkAccessibilityEnabled(): Promise<AccessibilityResult>;

  /**
   * Opens system Accessibility Settings.
   */
  openAccessibilitySettings(): Promise<void>;

  /**
   * Checks and requests CALL_PHONE permission.
   */
  checkCallPermission(): Promise<{ granted: boolean }>;

  /**
   * Requests CALL_PHONE permission.
   */
  requestCallPermission(): Promise<{ granted: boolean }>;

  /**
   * Resets the USSD automation state back to IDLE.
   * Call this before starting a new transaction to clear stale state.
   */
  resetState(): Promise<void>;

  /**
   * Listen for USSD state change events from the AccessibilityService.
   */
  addListener(
    eventName: 'ussdStateChanged',
    listenerFunc: (event: USSDStateEvent) => void
  ): Promise<PluginListenerHandle>;
}

// Register the native plugin — this resolves to the Java USSDPlugin on Android
const USSDPlugin = registerPlugin<USSDPluginInterface>('USSDPlugin');

export default USSDPlugin;
