import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addShortFormListener,
  getInstalledApps,
  getPermissionsStatus,
  getTodayUsage,
  getWeeklyUsage,
  InstalledApp,
  isNativeAvailable,
  PermissionsStatus,
  setConnectedPackages,
  setThemePreference,
  setTrackingConfig,
  WeeklyUsageDay,
} from '../../modules/still-tracker';
import { ThemeMode } from '../theme/tokens';
import { IS_IOS, SECONDS_PER_LEAF, useScreenTime, weekFromHistory } from './useScreenTime';

const STORAGE_KEY = '@still/state-v1';
export const CURRENT_YEAR = new Date().getFullYear();

export interface TrackedApp {
  packageName: string;
  name: string;
  seconds: number;
  reels: number;
  shorts: number;
  mediaType: string;
  enabled: boolean;
  isKnownSocial: boolean;
}

export interface StillState {
  onboardingDone: boolean;
  onboardingStep: number;
  theme: ThemeMode;
  birthYear: number;
  phoneYear: number;
  socialYear: number;
  activeYearField: 'phoneYear' | 'socialYear';
  countMedia: boolean;
  overlayEnabled: boolean;
  running: boolean;
  tab: 'Today' | 'Lifetime' | 'Insights' | 'Widget';
  insightsTab: 'Week' | 'Apps';
  selectedWeekIndex: number;
  widgetCompact: boolean;
  connectedPackages: string[];
  /** iOS only: the user's own guess, because Apple does not share past usage. */
  dailyEstimateMinutes: number;
}

const DEFAULT_CONNECTED = [
  'com.instagram.android',
  'com.google.android.youtube',
  'com.whatsapp',
  'com.facebook.katana',
];

const DEFAULT_SOCIAL_APPS: TrackedApp[] = [
  {
    packageName: 'com.instagram.android',
    name: 'Instagram',
    seconds: 0,
    reels: 0,
    shorts: 0,
    mediaType: 'Reels',
    enabled: true,
    isKnownSocial: true,
  },
  {
    packageName: 'com.google.android.youtube',
    name: 'YouTube',
    seconds: 0,
    reels: 0,
    shorts: 0,
    mediaType: 'Shorts',
    enabled: true,
    isKnownSocial: true,
  },
  {
    packageName: 'com.whatsapp',
    name: 'WhatsApp',
    seconds: 0,
    reels: 0,
    shorts: 0,
    mediaType: 'Messages',
    enabled: true,
    isKnownSocial: true,
  },
  {
    packageName: 'com.facebook.katana',
    name: 'Facebook',
    seconds: 0,
    reels: 0,
    shorts: 0,
    mediaType: 'Reels',
    enabled: true,
    isKnownSocial: true,
  },
  {
    packageName: 'com.zhiliaoapp.musically',
    name: 'TikTok',
    seconds: 0,
    reels: 0,
    shorts: 0,
    mediaType: 'Short videos',
    enabled: false,
    isKnownSocial: true,
  },
];

const EMPTY_WEEK: WeeklyUsageDay[] = [
  { day: 'M', full: 'Monday', seconds: 0 },
  { day: 'T', full: 'Tuesday', seconds: 0 },
  { day: 'W', full: 'Wednesday', seconds: 0 },
  { day: 'T', full: 'Thursday', seconds: 0 },
  { day: 'F', full: 'Friday', seconds: 0 },
  { day: 'S', full: 'Saturday', seconds: 0 },
  { day: 'S', full: 'Today', seconds: 0 },
];

const INITIAL_STATE: StillState = {
  onboardingDone: false,
  onboardingStep: 0,
  theme: 'dark',
  birthYear: 1998,
  phoneYear: 2011,
  socialYear: 2013,
  activeYearField: 'phoneYear',
  countMedia: true,
  overlayEnabled: true,
  running: true,
  tab: 'Today',
  insightsTab: 'Week',
  selectedWeekIndex: 6,
  widgetCompact: false,
  connectedPackages: DEFAULT_CONNECTED,
  dailyEstimateMinutes: 120,
};

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

export function useStillStore() {
  const [state, setState] = useState<StillState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const screenTime = useScreenTime();
  const [permissions, setPermissions] = useState<PermissionsStatus>({
    usageAccess: false,
    overlay: false,
    accessibility: false,
    serviceRunning: false,
  });
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [perAppUsage, setPerAppUsage] = useState<Record<string, number>>({});
  const [nativeReels, setNativeReels] = useState(0);
  const [nativeShorts, setNativeShorts] = useState(0);
  const [foregroundPkg, setForegroundPkg] = useState('');
  const [androidWeek, setAndroidWeek] = useState<WeeklyUsageDay[]>(EMPTY_WEEK);
  // The native side adds an entry for the new day, so this also moves on at midnight.
  const weeklyHistory = useMemo(
    () => (IS_IOS ? weekFromHistory(screenTime.history) : androidWeek),
    [screenTime.history, androidWeek]
  );

  // Hydrate from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            setState((prev) => ({ ...prev, ...parsed }));
          } catch {
            // ignore
          }
        }
      })
      .finally(() => setHydrated(true));
  }, []);

  // Persist changes
  const updateState = useCallback((updater: Partial<StillState> | ((prev: StillState) => StillState)) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // Sync config to native SharedPreferences + Service
  useEffect(() => {
    if (!hydrated || !isNativeAvailable) return;
    setConnectedPackages(state.connectedPackages);
    setThemePreference(state.theme);
    setTrackingConfig(state.running, state.countMedia, state.overlayEnabled);
  }, [
    hydrated,
    state.connectedPackages,
    state.theme,
    state.running,
    state.countMedia,
    state.overlayEnabled,
  ]);

  const refreshNativeData = useCallback(async () => {
    if (!isNativeAvailable) return;
    const perms = getPermissionsStatus();
    setPermissions(perms);

    const today = await getTodayUsage();
    setPerAppUsage(today.perApp);
    setNativeReels(today.reelsCount);
    setNativeShorts(today.shortsCount);
    setForegroundPkg(today.foregroundPackage);

    if (perms.usageAccess) {
      const week = await getWeeklyUsage();
      if (week.length === 7) setAndroidWeek(week);
    }
  }, []);

  // Load installed apps once + on foreground
  const loadInstalled = useCallback(async () => {
    if (!isNativeAvailable) return;
    const list = await getInstalledApps();
    setInstalledApps(list);
  }, []);

  useEffect(() => {
    loadInstalled();
    refreshNativeData();

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshNativeData();
        loadInstalled();
      }
    });

    const a11ySub = addShortFormListener((ev) => {
      setNativeReels(ev.reelsCount);
      setNativeShorts(ev.shortsCount);
    });

    const interval = setInterval(() => {
      refreshNativeData();
    }, 1000);

    return () => {
      sub.remove();
      a11ySub.remove();
      clearInterval(interval);
    };
  }, [loadInstalled, refreshNativeData]);

  // Build unified apps list from live installed packages
  const apps: TrackedApp[] = useMemo(() => {
    // Apple never tells the app which apps were picked.
    if (IS_IOS) return [];
    if (!isNativeAvailable || installedApps.length === 0) {
      return DEFAULT_SOCIAL_APPS.map((a) => ({
        ...a,
        enabled: state.connectedPackages.includes(a.packageName),
      }));
    }

    return installedApps.map((app) => {
      const enabled = state.connectedPackages.includes(app.packageName);
      const realSec = perAppUsage[app.packageName] ?? 0;
      const seconds = permissions.usageAccess ? realSec : 0;
      const reels =
        app.packageName === 'com.instagram.android' && permissions.accessibility ? nativeReels : 0;
      const shorts =
        app.packageName === 'com.google.android.youtube' && permissions.accessibility ? nativeShorts : 0;
      return {
        packageName: app.packageName,
        name: app.name,
        seconds,
        reels,
        shorts,
        mediaType: app.mediaType,
        enabled,
        isKnownSocial: app.isKnownSocial,
      };
    });
  }, [installedApps, state.connectedPackages, permissions, perAppUsage, nativeReels, nativeShorts]);

  const totals = useMemo(() => {
    const enabledApps = apps.filter((a) => a.enabled);
    const totalSeconds = IS_IOS
      ? screenTime.leaves * SECONDS_PER_LEAF
      : enabledApps.reduce((sum, a) => sum + a.seconds, 0);
    const reels = state.countMedia
      ? permissions.accessibility
        ? nativeReels
        : enabledApps.reduce((sum, a) => sum + a.reels, 0)
      : 0;
    const shorts = state.countMedia
      ? permissions.accessibility
        ? nativeShorts
        : enabledApps.reduce((sum, a) => sum + a.shorts, 0)
      : 0;

    const age = Math.max(1, CURRENT_YEAR - state.birthYear);
    const connectedYears = Math.max(0, CURRENT_YEAR - state.socialYear);
    // Estimate lifetime using the past 6 full days' average when Digital Wellbeing is active,
    // so early-morning partial today usage (e.g. 1-2 mins at 4 AM) doesn't show "0.0 years".
    const pastFullDays = weeklyHistory.slice(0, 6);
    const pastAvgSeconds =
      permissions.usageAccess && pastFullDays.length > 0
        ? pastFullDays.reduce((sum, d) => sum + d.seconds, 0) / pastFullDays.length
        : 0;
    const baselineDailySeconds = IS_IOS
      ? state.dailyEstimateMinutes * 60
      : permissions.usageAccess
        ? Math.max(pastAvgSeconds, totalSeconds)
        : totalSeconds;
    const lifeDays = (connectedYears * 365.25 * baselineDailySeconds) / 86400;
    const lifeYears = lifeDays / 365.25;
    const lifePercent = age > 0 ? Math.min(100, (lifeDays / (age * 365.25)) * 100) : 0;
    const shedLeaves = Math.min(96, Math.round((totalSeconds / 86400) * 96));
    const leavesLeft = Math.max(0, 96 - shedLeaves);

    return {
      totalSeconds,
      baselineDailySeconds,
      reels,
      shorts,
      age,
      connectedYears,
      lifeDays,
      lifeYears,
      lifePercent,
      shedLeaves,
      leavesLeft,
    };
  }, [
    apps,
    screenTime.leaves,
    state.dailyEstimateMinutes,
    state.countMedia,
    state.birthYear,
    state.socialYear,
    permissions.accessibility,
    permissions.usageAccess,
    weeklyHistory,
    nativeReels,
    nativeShorts,
  ]);

  const toggleAppConnected = useCallback(
    (packageName: string) => {
      updateState((prev) => {
        const exists = prev.connectedPackages.includes(packageName);
        const connectedPackages = exists
          ? prev.connectedPackages.filter((p) => p !== packageName)
          : [...prev.connectedPackages, packageName];
        return { ...prev, connectedPackages };
      });
    },
    [updateState]
  );

  return {
    state,
    hydrated,
    updateState,
    permissions,
    screenTime,
    apps,
    totals,
    foregroundPkg,
    weeklyHistory,
    toggleAppConnected,
    refreshNativeData,
  };
}
