import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import USSDPlugin from '../plugins/ussdPlugin';

export type Screen =
  | 'permissions'
  | 'setup'
  | 'main'
  | 'scanner'
  | 'amount'
  | 'processing'
  | 'success'
  | 'failure';

export type UssdState =
  | 'IDLE'
  | 'DIALING'
  | 'MENU_1'
  | 'SELECTING_UPI'
  | 'ENTERING_VPA'
  | 'ENTERING_AMOUNT'
  | 'ENTERING_REMARK'
  | 'PIN_SCREEN'
  | 'WAITING_FOR_PIN'
  | 'SUCCESS'
  | 'FAILED';

export interface UserConfig {
  phoneNumber: string;
  bank: string;
  simSlot: number; // 0 or 1
  isSetupComplete: boolean;
}

export interface PaymentData {
  vpa: string;
  payeeName: string;
  amount: string;
  note: string;
  currency: string;
}

export interface Transaction {
  id: string;
  vpa: string;
  payeeName: string;
  amount: string;
  status: 'success' | 'failed';
  timestamp: number;
  errorMessage?: string;
}

export interface Permissions {
  camera: boolean;
  phone: boolean;
  accessibility: boolean;
}

interface AppState {
  // Navigation
  currentScreen: Screen;
  setScreen: (screen: Screen) => void;

  // User config
  userConfig: UserConfig;
  setUserConfig: (config: Partial<UserConfig>) => void;

  // Permissions
  permissions: Permissions;
  setPermission: (key: keyof Permissions, value: boolean) => void;

  // Current payment
  currentPayment: PaymentData | null;
  setCurrentPayment: (data: PaymentData | null) => void;

  // USSD state
  ussdState: UssdState;
  ussdMessage: string;
  setUssdState: (state: UssdState, message?: string) => void;

  // Transaction history
  transactions: Transaction[];
  addTransaction: (tx: Transaction) => void;

  // Error
  errorMessage: string;
  setErrorMessage: (msg: string) => void;

  // Reset payment state
  resetPayment: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Navigation
      currentScreen: 'permissions',
      setScreen: (screen) => set({ currentScreen: screen }),

      // User config
      userConfig: {
        phoneNumber: '7004391317',
        bank: 'INDIANBANK',
        simSlot: 0,
        isSetupComplete: true,
      },
      setUserConfig: (config) =>
        set((state) => ({
          userConfig: { ...state.userConfig, ...config },
        })),

      // Permissions
      permissions: {
        camera: false,
        phone: false,
        accessibility: false,
      },
      setPermission: (key, value) =>
        set((state) => ({
          permissions: { ...state.permissions, [key]: value },
        })),

      // Current payment
      currentPayment: null,
      setCurrentPayment: (data) => set({ currentPayment: data }),

      // USSD state
      ussdState: 'IDLE',
      ussdMessage: '',
      setUssdState: (ussdState, ussdMessage = '') =>
        set({ ussdState, ussdMessage }),

      // Transaction history
      transactions: [],
      addTransaction: (tx) =>
        set((state) => ({
          transactions: [tx, ...state.transactions].slice(0, 50),
        })),

      // Error
      errorMessage: '',
      setErrorMessage: (errorMessage) => set({ errorMessage }),

      // Reset
      resetPayment: () => {
        set({
          currentPayment: null,
          ussdState: 'IDLE',
          ussdMessage: '',
          errorMessage: '',
        });
        // Reset native USSD state to clear stale SUCCESS/FAILED
        try { USSDPlugin.resetState(); } catch {}
      },
    }),
    {
      name: 'offlineupi-storage',
      partialize: (state) => ({
        userConfig: state.userConfig,
        transactions: state.transactions,
        currentScreen: state.userConfig.isSetupComplete ? 'main' : 'permissions',
      }),
    }
  )
);
