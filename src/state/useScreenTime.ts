import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import type { WeeklyUsageDay } from '../../modules/still-tracker';
import { screenTime, ScreenTimeSnapshot } from '../../modules/still-tracker/screenTime';

export const IS_IOS = Platform.OS === 'ios';
export const SECONDS_PER_LEAF = 900;

const MINUTES_PER_LEAF = 15;
const LEAVES_PER_DAY = 96;
// Written by the native module when monitoring starts. A test-bench run at another pace must not
// be read as quarter-hours.
const CONFIG_PREFIX = `${MINUTES_PER_LEAF} min x ${LEAVES_PER_DAY},`;

export interface ScreenTimeState {
  approved: boolean;
  /** Quarter-hour thresholds are registered, so leaves will fall. */
  tracking: boolean;
  apps: number;
  categories: number;
  leaves: number;
  /** Minutes per day, keyed by local yyyy-MM-dd. */
  history: Record<string, number>;
  notifications: boolean;
  live: boolean;
  liveSupported: boolean;
}

export interface ScreenTimeControls extends ScreenTimeState {
  error: string | null;
  connect: () => Promise<void>;
  pickApps: () => Promise<void>;
  /** Starts tracking the saved apps unless it is already running. Resolves false if it could not. */
  ensureTracking: () => Promise<boolean>;
  setNotifications: (on: boolean) => Promise<void>;
  setLive: (on: boolean) => Promise<void>;
}

const OFF: ScreenTimeState = {
  approved: false,
  tracking: false,
  apps: 0,
  categories: 0,
  leaves: 0,
  history: {},
  notifications: false,
  live: false,
  liveSupported: false,
};

const UNAVAILABLE = 'Screen Time is not available in this build of still.';

function toState(snap: ScreenTimeSnapshot): ScreenTimeState {
  const approved = snap.authorization === 'approved';
  const tracking = approved && snap.monitoring && snap.config.startsWith(CONFIG_PREFIX);
  return {
    approved,
    tracking,
    apps: snap.apps,
    categories: snap.categories,
    leaves: tracking ? Math.min(LEAVES_PER_DAY, snap.leaves) : 0,
    history: snap.history ?? {},
    notifications: snap.notifications ?? false,
    live: snap.live ?? false,
    liveSupported: snap.liveSupported ?? false,
  };
}

async function read(): Promise<ScreenTimeState> {
  if (!screenTime) return OFF;
  try {
    return toState(await screenTime.getSnapshot());
  } catch {
    // The app group is missing, e.g. in an unsigned simulator build.
    return OFF;
  }
}

/** iOS counterpart of the Android usage stats. Does nothing on Android. */
export function useScreenTime(): ScreenTimeControls {
  const [state, setState] = useState<ScreenTimeState>(OFF);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const next = await read();
    setState((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    return next;
  }, []);

  useEffect(() => {
    if (!screenTime) return;
    const refreshSurfaces = () => screenTime?.refreshSurfaces().catch(() => undefined);
    refresh();
    refreshSurfaces();
    const timer = setInterval(refresh, 3000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      refresh();
      refreshSurfaces();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refresh]);

  // Restarting clears today's leaves and lets Screen Time replay them (iOS 17.4+), so this only
  // runs when the picked apps change or tracking is off.
  const start = useCallback(async () => {
    if (!screenTime) return false;
    try {
      await screenTime.startMonitoring(MINUTES_PER_LEAF, LEAVES_PER_DAY, true);
      return true;
    } catch {
      // Usually an empty selection: do not keep counting the apps that were just removed.
      await screenTime.stopMonitoring().catch(() => undefined);
      setError('Pick at least one app or category to start.');
      return false;
    }
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    if (!screenTime) {
      setError(UNAVAILABLE);
      return;
    }
    try {
      await screenTime.requestAuthorization();
    } catch {
      setError('Screen Time access was not allowed. You can try again, or allow it later from the still. settings.');
    }
    await refresh();
  }, [refresh]);

  const pickApps = useCallback(async () => {
    setError(null);
    if (!screenTime) {
      setError(UNAVAILABLE);
      return;
    }
    try {
      if (await screenTime.presentAppPicker()) await start();
    } catch {
      setError('Could not open the app picker. Please try again.');
    }
    await refresh();
  }, [refresh, start]);

  const ensureTracking = useCallback(async () => {
    setError(null);
    if ((await read()).tracking) return true;
    const ok = await start();
    await refresh();
    return ok;
  }, [refresh, start]);

  const setNotifications = useCallback(
    async (on: boolean) => {
      setError(null);
      const allowed = await screenTime?.setNotifications(on).catch(() => false);
      if (on && !allowed) setError('Notifications are off for still. You can allow them in the Settings app.');
      await refresh();
    },
    [refresh]
  );

  const setLive = useCallback(
    async (on: boolean) => {
      setError(null);
      await screenTime?.setLive(on).catch(() => setError('Could not change this. Please try again.'));
      await refresh();
    },
    [refresh]
  );

  return { ...state, error, connect, pickApps, ensureTracking, setNotifications, setLive };
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The last seven days, oldest first and today last, in the shape the Android usage stats use. */
export function weekFromHistory(history: Record<string, number>, today = new Date()): WeeklyUsageDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    // Going through the calendar date keeps this right across daylight saving changes.
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
    const pad = (n: number) => String(n).padStart(2, '0');
    const minutes = history[`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`];
    const name = WEEKDAYS[date.getDay()];
    return {
      day: name[0],
      full: i === 6 ? 'Today' : name,
      seconds: (minutes ?? 0) * 60,
      recorded: minutes !== undefined,
    };
  });
}

export function describeSelection({ apps, categories }: { apps: number; categories: number }): string {
  const parts = [];
  if (apps > 0) parts.push(`${apps} ${apps === 1 ? 'app' : 'apps'}`);
  if (categories > 0) parts.push(`${categories} ${categories === 1 ? 'category' : 'categories'}`);
  return parts.join(' · ');
}
