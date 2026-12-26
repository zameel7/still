import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

/** iOS only. Apple never exposes app names or minutes here, just how many thresholds were reached. */
export interface ScreenTimeSnapshot {
  authorization: 'notDetermined' | 'denied' | 'approved' | 'unknown';
  monitoring: boolean;
  leaves: number;
  apps: number;
  categories: number;
  config: string;
  /** Minutes per day, keyed by local yyyy-MM-dd. Days that were never tracked are missing. */
  history?: Record<string, number>;
  log: string[];
}

export interface ScreenTimeNative {
  getSnapshot(): Promise<ScreenTimeSnapshot>;
  requestAuthorization(): Promise<string>;
  presentAppPicker(): Promise<boolean>;
  startMonitoring(minutesPerLeaf: number, leafCount: number, includePast: boolean): Promise<void>;
  stopMonitoring(): Promise<void>;
}

export const screenTime: ScreenTimeNative | null =
  Platform.OS === 'ios' ? requireOptionalNativeModule<ScreenTimeNative>('StillScreenTime') : null;
