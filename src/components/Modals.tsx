import React, { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import {
  openAccessibilitySettings,
  openOverlaySettings,
  openUsageAccessSettings,
  PermissionsStatus,
} from '../../modules/still-tracker';
import { formatDuration, StillState, TrackedApp } from '../state/useStillStore';
import { describeSelection, IS_IOS, ScreenTimeControls } from '../state/useScreenTime';
import { ThemePalette } from '../theme/tokens';
import { AccessibilityDisclosure } from './AccessibilityDisclosure';
import { AppIcon } from './Icons';
import { PillCalibrationModal } from './PillCalibration';

// Off for everyone until a device shows that Screen Time can update it while still. is closed.
const LIVE_ACTIVITY_TEST = __DEV__ || process.env.EXPO_PUBLIC_SCREEN_TIME_TEST === '1';

export function SettingsModal({
  visible,
  onClose,
  state,
  pal,
  permissions,
  screenTime,
  apps,
  onUpdate,
  onToggleApp,
  onReplayOnboarding,
}: {
  visible: boolean;
  onClose: () => void;
  state: StillState;
  pal: ThemePalette;
  permissions: PermissionsStatus;
  screenTime: ScreenTimeControls;
  apps: TrackedApp[];
  onUpdate: (patch: Partial<StillState>) => void;
  onToggleApp: (pkg: string) => void;
  onReplayOnboarding: () => void;
}) {
  const [showAllApps, setShowAllApps] = useState(false);
  const [a11yAsk, setA11yAsk] = useState(false);
  const [calibrating, setCalibrating] = useState(false);
  const visibleApps = showAllApps ? apps : apps.filter((a) => a.isKnownSocial || a.enabled);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: pal.surface, borderColor: pal.border }]}>
          <View style={[styles.handle, { backgroundColor: pal.border }]} />
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: pal.ink }]}>Settings</Text>
            <Pressable onPress={onClose}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.accent }}>Done</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingBottom: 24 }}>
            {/* Theme */}
            <View>
              <Text style={[styles.secLabel, { color: pal.muted }]}>Appearance</Text>
              <View style={[styles.segmentControl, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
                {(['dark', 'light'] as const).map((mode) => {
                  const active = state.theme === mode;
                  return (
                    <Pressable
                      key={mode}
                      style={[styles.segmentBtn, active && { backgroundColor: pal.surface2 }]}
                      onPress={() => onUpdate({ theme: mode })}
                    >
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: active ? pal.ink : pal.muted }}>
                        {mode === 'dark' ? 'Dark' : 'Light'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {IS_IOS ? (
              <ScreenTimeSettings pal={pal} screenTime={screenTime} />
            ) : (
              <>
                {/* Android Native Permissions */}
                <View>
                  <Text style={[styles.secLabel, { color: pal.muted }]}>On-Device Permissions</Text>
                  <View style={{ gap: 8 }}>
                    <Pressable
                      style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
                      onPress={() => openUsageAccessSettings()}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Digital Wellbeing (Usage Access)</Text>
                        <Text style={{ fontSize: 12, color: pal.muted }}>Reads daily app time locally</Text>
                      </View>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: permissions.usageAccess ? pal.accent : pal.danger }}>
                        {permissions.usageAccess ? 'Allowed ✓' : 'Grant'}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
                      onPress={() => openOverlaySettings()}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Camera-Dot Floating Pill</Text>
                        <Text style={{ fontSize: 12, color: pal.muted }}>Display over other apps</Text>
                      </View>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: permissions.overlay ? pal.accent : pal.danger }}>
                        {permissions.overlay ? 'Allowed ✓' : 'Grant'}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
                      onPress={() => (permissions.accessibility ? openAccessibilitySettings() : setA11yAsk(true))}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Reels & Shorts +1 Counter</Text>
                        <Text style={{ fontSize: 12, color: pal.muted }}>Accessibility swipe detector</Text>
                      </View>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: permissions.accessibility ? pal.accent : pal.danger }}>
                        {permissions.accessibility ? 'Active ✓' : 'Enable'}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* Toggles */}
                <View style={{ gap: 8 }}>
                  <View style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Count Reels & Shorts</Text>
                    <Switch
                      value={state.countMedia}
                      onValueChange={(v) => onUpdate({ countMedia: v })}
                      trackColor={{ false: pal.track, true: pal.accent }}
                      thumbColor={pal.onAccent}
                    />
                  </View>
                  <View style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Show Camera-Dot Pill in Apps</Text>
                    <Switch
                      value={state.overlayEnabled}
                      onValueChange={(v) => onUpdate({ overlayEnabled: v })}
                      trackColor={{ false: pal.track, true: pal.accent }}
                      thumbColor={pal.onAccent}
                    />
                  </View>
                  <Pressable
                    style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
                    onPress={() => setCalibrating(true)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Adjust Pill Position</Text>
                      <Text style={{ fontSize: 12, color: pal.muted }}>Pill not sitting on your camera? Nudge it</Text>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: pal.accent }}>Calibrate</Text>
                  </Pressable>
                </View>

                {/* Connected Apps */}
                <View>
                  <View style={[styles.sheetHeader, { marginBottom: 8 }]}>
                    <Text style={[styles.secLabel, { color: pal.muted, marginBottom: 0 }]}>Connected Apps</Text>
                    <Pressable onPress={() => setShowAllApps((s) => !s)}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: pal.accent }}>
                        {showAllApps ? 'Social only' : 'Show all installed'}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={{ gap: 8 }}>
                    {visibleApps.map((app) => (
                      <View
                        key={app.packageName}
                        style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                          <AppIcon packageName={app.packageName} color={pal.accent} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>{app.name}</Text>
                            <Text style={{ fontSize: 11, color: pal.muted }} numberOfLines={1}>
                              {formatDuration(app.seconds)} today
                            </Text>
                          </View>
                        </View>
                        <Switch
                          value={app.enabled}
                          onValueChange={() => onToggleApp(app.packageName)}
                          trackColor={{ false: pal.track, true: pal.accent }}
                          thumbColor={pal.onAccent}
                        />
                      </View>
                    ))}
                  </View>
                </View>
              </>
            )}

            <View>
              <Text style={[styles.secLabel, { color: pal.muted }]}>About, Open Source & Privacy</Text>
              <View style={{ gap: 8 }}>
                <View style={[styles.infoCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: pal.ink }}>still. — 96 leaves a day</Text>
                  <Text style={{ fontSize: 12, lineHeight: 17, color: pal.muted }}>
                    100% on-device screen time reflection. Every 15 minutes in {IS_IOS ? 'the apps you pick' : 'connected social apps'} sheds one leaf.
                    Open source on GitHub—inspect the code, verify privacy, or contribute anytime.
                  </Text>
                </View>

                <Pressable
                  style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
                  onPress={() => Linking.openURL('https://still.zameel7.me/privacy.html').catch(() => {})}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Privacy Policy</Text>
                    <Text style={{ fontSize: 11.5, color: pal.muted }}>still.zameel7.me/privacy.html</Text>
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: pal.accent }}>Open</Text>
                </Pressable>

                <Pressable
                  style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
                  onPress={() => Linking.openURL('https://github.com/zameel7/still').catch(() => {})}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Open Source on GitHub</Text>
                    <Text style={{ fontSize: 11.5, color: pal.muted }}>github.com/zameel7/still</Text>
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: pal.accent }}>View</Text>
                </Pressable>

                <View style={[styles.infoCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
                  <Text style={{ fontSize: 13.5, fontWeight: '600', color: pal.ink }}>Credits</Text>
                  <Text style={{ fontSize: 11.5, lineHeight: 16.5, color: pal.muted }}>
                    Built by Zameel (zameel7.me) · Icons by Remix Icon · Typography: DM Sans & Manrope · Local
                    botanical canvas & {IS_IOS ? 'Apple Screen Time' : 'Android UsageStats'}.
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              style={[styles.secondaryBtn, { backgroundColor: pal.surface2, borderColor: pal.border }]}
              onPress={() => {
                onClose();
                onReplayOnboarding();
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Replay Intro</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
      <AccessibilityDisclosure
        visible={a11yAsk}
        pal={pal}
        onAgree={() => {
          setA11yAsk(false);
          onUpdate({ countMedia: true });
          openAccessibilitySettings();
        }}
        onDecline={() => setA11yAsk(false)}
      />
      <PillCalibrationModal
        visible={calibrating}
        onClose={() => setCalibrating(false)}
        pal={pal}
        permissions={permissions}
      />
    </Modal>
  );
}

function ScreenTimeSettings({ pal, screenTime }: { pal: ThemePalette; screenTime: ScreenTimeControls }) {
  const { approved, tracking, error } = screenTime;
  const selection = describeSelection(screenTime);
  const card = [styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }];
  return (
    <View>
      <Text style={[styles.secLabel, { color: pal.muted }]}>Screen Time</Text>
      <View style={{ gap: 8 }}>
        <Pressable style={card} onPress={screenTime.connect} disabled={approved} accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Screen Time access</Text>
            <Text style={{ fontSize: 12, color: pal.muted }}>Lets iOS tell still. when a leaf should fall</Text>
          </View>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: approved ? pal.accent : pal.danger }}>
            {approved ? 'Allowed ✓' : 'Allow'}
          </Text>
        </Pressable>
        {approved && (
          <Pressable style={card} onPress={screenTime.pickApps} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Apps that shed leaves</Text>
              <Text style={{ fontSize: 12, color: pal.muted }}>{selection || 'None picked yet'}</Text>
            </View>
            <Text style={{ fontSize: 13, fontWeight: '600', color: pal.accent }}>{selection ? 'Change' : 'Pick'}</Text>
          </Pressable>
        )}
        {approved && selection && !tracking ? (
          <Pressable style={card} onPress={screenTime.ensureTracking} accessibilityRole="button">
            <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Tracking is off</Text>
            <Text style={{ fontSize: 13, fontWeight: '600', color: pal.accent }}>Start</Text>
          </Pressable>
        ) : null}
        {approved && (
          <View style={card}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Tell me when a leaf falls</Text>
              <Text style={{ fontSize: 12, color: pal.muted }}>One notification for every 15 minutes</Text>
            </View>
            <Switch
              value={screenTime.notifications}
              onValueChange={screenTime.setNotifications}
              trackColor={{ false: pal.track, true: pal.accent }}
              accessibilityLabel="Tell me when a leaf falls"
            />
          </View>
        )}
        {approved && LIVE_ACTIVITY_TEST && screenTime.liveSupported && (
          <View style={card}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Dynamic Island and Lock Screen</Text>
              <Text style={{ fontSize: 12, color: pal.muted }}>Test only. Open still. to start it again after 8 hours</Text>
            </View>
            <Switch
              value={screenTime.live}
              onValueChange={screenTime.setLive}
              trackColor={{ false: pal.track, true: pal.accent }}
              accessibilityLabel="Dynamic Island and Lock Screen"
            />
          </View>
        )}
        {approved && (
          <View style={[styles.infoCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Tree widget</Text>
            <Text style={{ fontSize: 12, lineHeight: 17, color: pal.muted }}>
              Touch and hold your Home Screen, tap Edit, then Add Widget, and search for still.
            </Text>
          </View>
        )}
        {error && (
          <Text style={{ fontSize: 12, color: pal.danger }} accessibilityRole="alert">
            {error}
          </Text>
        )}
      </View>
    </View>
  );
}

export function LiveTrackerModal({
  visible,
  onClose,
  state,
  pal,
  permissions,
  foregroundPkg,
  onUpdate,
}: {
  visible: boolean;
  onClose: () => void;
  state: StillState;
  pal: ThemePalette;
  permissions: PermissionsStatus;
  foregroundPkg: string;
  onUpdate: (patch: Partial<StillState>) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: pal.surface, borderColor: pal.border, maxHeight: '62%' }]}>
          <View style={[styles.handle, { backgroundColor: pal.border }]} />
          <View style={styles.sheetHeader}>
            <View>
              <Text style={[styles.sheetTitle, { color: pal.ink }]}>Live Background Tracker</Text>
              <Text style={{ fontSize: 12, color: pal.muted }}>
                {permissions.serviceRunning ? 'Foreground service active' : 'Service idle'} ·{' '}
                {foregroundPkg || 'On-device'}
              </Text>
            </View>
            <Pressable onPress={onClose}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.accent }}>Close</Text>
            </Pressable>
          </View>

          <View style={{ gap: 10 }}>
            <Pressable
              style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
              onPress={() => onUpdate({ running: !state.running })}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>
                {state.running ? 'Tracking Active (Tap to Pause)' : 'Tracking Paused (Tap to Resume)'}
              </Text>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: pal.accent }}>
                {state.running ? 'ON' : 'OFF'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function MediaBreakdownModal({
  visible,
  onClose,
  pal,
  apps,
  totals,
}: {
  visible: boolean;
  onClose: () => void;
  pal: ThemePalette;
  apps: TrackedApp[];
  totals: { reels: number; shorts: number };
}) {
  const mediaApps = apps.filter((a) => a.isKnownSocial).slice(0, 5);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: pal.surface, borderColor: pal.border, maxHeight: '65%' }]}>
          <View style={[styles.handle, { backgroundColor: pal.border }]} />
          <View style={styles.sheetHeader}>
            <View>
              <Text style={[styles.sheetTitle, { color: pal.ink }]}>Short-Form Breakdown</Text>
              <Text style={{ fontSize: 12, color: pal.muted }}>
                {totals.reels} reels · {totals.shorts} shorts today
              </Text>
            </View>
            <Pressable onPress={onClose}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.accent }}>Close</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 16 }}>
            {mediaApps.map((app) => (
              <View
                key={app.packageName}
                style={[styles.permCard, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <AppIcon packageName={app.packageName} color={pal.accent} />
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>{app.name}</Text>
                    <Text style={{ fontSize: 11.5, color: pal.muted }}>{app.mediaType}</Text>
                  </View>
                </View>
                <Text style={{ fontSize: 16, fontWeight: '700', color: pal.ink }}>
                  {app.packageName === 'com.google.android.youtube' ? `${app.shorts} shorts` : `${app.reels} reels`}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '84%',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  secLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  segmentControl: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  infoCard: {
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 5,
  },
  secondaryBtn: {
    minHeight: 46,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
});
