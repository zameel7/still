import { Platform } from 'react-native';
import { requireOptionalNativeModule, EventEmitter } from 'expo-modules-core';

export interface PermissionsStatus {
  usageAccess: boolean;
  overlay: boolean;
  accessibility: boolean;
  serviceRunning: boolean;
}

export interface InstalledApp {
  packageName: string;
  name: string;
  isKnownSocial: boolean;
  mediaType: string;
}

export interface TodayUsageResult {
  hasPermission: boolean;
  totalSeconds: number;
  perApp: Record<string, number>;
  reelsCount: number;
  shortsCount: number;
  foregroundPackage: string;
}

export interface WeeklyUsageDay {
  full: string;
  day: string;
  seconds: number;
  /** False when nothing was recorded, which is not the same as no use. Only set on iOS. */
  recorded?: boolean;
}

export interface ShortFormIncrementEvent {
  packageName: string;
  kind: 'reel' | 'short';
  count: number;
  reelsCount: number;
  shortsCount: number;
}

const native = Platform.OS === 'android' ? requireOptionalNativeModule<any>('StillTracker') : null;
const emitter = native ? new EventEmitter(native) : null;

export const isNativeAvailable = Boolean(native);

export function getPermissionsStatus(): PermissionsStatus {
  if (!native) {
    return { usageAccess: false, overlay: false, accessibility: false, serviceRunning: false };
  }
  return native.getPermissionsStatus();
}

export function openUsageAccessSettings(): void {
  native?.openUsageAccessSettings();
}

export function openOverlaySettings(): void {
  native?.openOverlaySettings();
}

export function openAccessibilitySettings(): void {
  native?.openAccessibilitySettings();
}

export async function getInstalledApps(): Promise<InstalledApp[]> {
  if (!native) return [];
  return native.getInstalledApps();
}

export function getConnectedPackages(): string[] {
  if (!native) return [];
  return native.getConnectedPackages();
}

export function setConnectedPackages(packages: string[]): void {
  native?.setConnectedPackages(packages);
}

export function setThemePreference(theme: 'dark' | 'light'): void {
  native?.setThemePreference(theme);
}

export function setTrackingConfig(
  trackingEnabled: boolean,
  countMedia: boolean,
  overlayEnabled: boolean
): void {
  native?.setTrackingConfig(trackingEnabled, countMedia, overlayEnabled);
}

export function startTrackingService(): void {
  native?.startTrackingService();
}

export function stopTrackingService(): void {
  native?.stopTrackingService();
}

export async function getTodayUsage(): Promise<TodayUsageResult> {
  if (!native) {
    return {
      hasPermission: false,
      totalSeconds: 0,
      perApp: {},
      reelsCount: 0,
      shortsCount: 0,
      foregroundPackage: '',
    };
  }
  return native.getTodayUsage();
}

export async function getWeeklyUsage(): Promise<WeeklyUsageDay[]> {
  if (!native) return [];
  return native.getWeeklyUsage();
}

export function requestPinWidget(compact: boolean): boolean {
  if (!native) return false;
  return native.requestPinWidget(compact);
}

export function refreshWidgets(): void {
  native?.refreshWidgets();
}

export function triggerPlusOnePulse(kind: 'reel' | 'short'): number {
  if (!native) return 0;
  return native.triggerPlusOnePulse(kind);
}

export type PillMode = 'auto' | 'wrap' | 'below';

/** Manual nudges (in dp) on top of the auto-detected camera-dot pill position. */
export interface PillCalibration {
  offsetX: number;
  offsetY: number;
  gap: number;
  mode: PillMode;
}

export const DEFAULT_PILL_CALIBRATION: PillCalibration = { offsetX: 0, offsetY: 0, gap: 0, mode: 'auto' };

export function getPillCalibration(): PillCalibration {
  if (!native) return DEFAULT_PILL_CALIBRATION;
  return native.getPillCalibration();
}

export function setPillCalibration(c: PillCalibration): void {
  native?.setPillCalibration(c.offsetX, c.offsetY, c.gap, c.mode);
}

/** While on, the pill shows over still. itself so it can be lined up with the camera. */
export function setPillCalibrating(on: boolean): void {
  native?.setPillCalibrating(on);
}

export function addShortFormListener(
  cb: (event: ShortFormIncrementEvent) => void
): { remove: () => void } {
  if (!emitter) return { remove: () => {} };
  return (emitter as any).addListener('onShortFormIncrement', cb);
}
