import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * The few touch moments still. uses. Every call is fire-and-forget and never throws: a device
 * without a vibrator (or with system touch feedback off) simply feels nothing.
 *
 * On Android the platform haptic constants are preferred where one fits: they follow the system
 * "touch feedback" setting and feel crisper than a timed vibration.
 */
const isAndroid = Platform.OS === 'android';

const run = (p: Promise<void>) => {
  p.catch(() => undefined);
};

const androidOr = (type: Haptics.AndroidHaptics, fallback: () => Promise<void>) => {
  try {
    run(isAndroid ? Haptics.performAndroidHapticsAsync(type) : fallback());
  } catch {
    // native module missing (e.g. an old build without expo-haptics): stay silent
  }
};

const impact = (style: Haptics.ImpactFeedbackStyle) => {
  try {
    run(Haptics.impactAsync(style));
  } catch {
    // see above
  }
};

export const haptics = {
  /** One year notch passing under the ruler needle. */
  tick: () => androidOr(Haptics.AndroidHaptics.Segment_Tick, Haptics.selectionAsync),

  /** An app chip switched on or off. */
  toggle: (on: boolean) =>
    androidOr(on ? Haptics.AndroidHaptics.Toggle_On : Haptics.AndroidHaptics.Toggle_Off, Haptics.selectionAsync),

  /** The seed lands in the soil. */
  seedLand: () => impact(Haptics.ImpactFeedbackStyle.Soft),

  /** The watering can starts to pour. */
  pour: () => impact(Haptics.ImpactFeedbackStyle.Light),

  /** The sapling has grown into a tree: a slow, soft double beat. */
  treeGrown: () => {
    impact(Haptics.ImpactFeedbackStyle.Soft);
    setTimeout(() => impact(Haptics.ImpactFeedbackStyle.Soft), 140);
  },

  /** Something quietly appeared that wants attention (e.g. a sheet sliding in). */
  reveal: () => impact(Haptics.ImpactFeedbackStyle.Light),

  /** A permission was granted or a flow finished. */
  success: () =>
    androidOr(Haptics.AndroidHaptics.Confirm, () =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    ),
};
