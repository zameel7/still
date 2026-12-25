import React, { useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { BotanicalBeat, BotanicalCue, BotanicalStage } from './src/components/BotanicalStage';
import { DockIcon, SettingsGearIcon } from './src/components/Icons';
import { MainTabs } from './src/components/MainTabs';
import { LiveTrackerModal, MediaBreakdownModal, SettingsModal } from './src/components/Modals';
import { OnboardingFlow } from './src/components/OnboardingFlow';
import { ScreenTimeSpike } from './src/components/ScreenTimeSpike';
import { haptics } from './src/lib/haptics';
import { IS_IOS } from './src/state/useScreenTime';
import { CURRENT_YEAR, useStillStore } from './src/state/useStillStore';
import { PALETTES } from './src/theme/tokens';

const SHOW_SCREEN_TIME_TEST =
  IS_IOS && (__DEV__ || process.env.EXPO_PUBLIC_SCREEN_TIME_TEST === '1');

function StillAppContent() {
  const {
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
  } = useStillStore();

  const pal = PALETTES[state.theme];
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [liveSheetOpen, setLiveSheetOpen] = useState(false);
  const [mediaSheetOpen, setMediaSheetOpen] = useState(false);
  const [spikeOpen, setSpikeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [cueState, setCueState] = useState<{ cue: BotanicalCue; key: number }>({
    cue: null,
    key: 0,
  });

  // The seed landing and the tree finishing its growth are felt as well as seen.
  const onStageBeat = (beat: BotanicalBeat) => {
    if (beat === 'seed-impact') haptics.seedLand();
    else if (beat === 'pour-start') haptics.pour();
    else if (beat === 'tree-grown') haptics.treeGrown();
  };

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    if (hydrated && !state.onboardingDone && state.onboardingStep === 0) {
      setCueState((prev) => ({ cue: 'plant', key: prev.key + 1 }));
    }
  }, [hydrated]);

  // Android 13+ hides the tracking foreground-service notification unless POST_NOTIFICATIONS is
  // granted. Ask once onboarding is done; Android stops showing the prompt after two denials.
  useEffect(() => {
    if (!hydrated || !state.onboardingDone || Platform.OS !== 'android' || Number(Platform.Version) < 33) return;
    const perm = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
    PermissionsAndroid.check(perm)
      .then((granted) => (granted ? undefined : PermissionsAndroid.request(perm)))
      .catch(() => undefined);
  }, [hydrated, state.onboardingDone]);

  // Beat after 1st Device & 1st Social: shed leaves proportional to years with devices & social media.
  const onShedHistoryStep = !state.onboardingDone && state.onboardingStep === 2;
  const [historyShedActive, setHistoryShedActive] = useState(false);
  useEffect(() => {
    if (!onShedHistoryStep) {
      setHistoryShedActive(false);
      return;
    }
    const t = setTimeout(() => setHistoryShedActive(true), 240);
    return () => clearTimeout(t);
  }, [onShedHistoryStep]);

  // Entering "Which apps drain your tree?" always shows what shedding looks like: if today has
  // shed fewer than five leaves so far, five fall as a short demonstration and then grow back,
  // so the tree settles on the real count.
  const onDrainStep = !state.onboardingDone && state.onboardingStep === 4;
  const [shedDemo, setShedDemo] = useState(false);
  useEffect(() => {
    if (!onDrainStep) {
      setShedDemo(false);
      return;
    }
    setShedDemo(true);
    const t = setTimeout(() => setShedDemo(false), 5600);
    return () => clearTimeout(t);
  }, [onDrainStep]);

  // Compute botanical stage parameters matching prototype/app.js
  let growth = 1;
  let shedCount = 0;
  let groundYRatio = 0.7;
  let topYRatio = 0.14;
  let stageOpacity = 1;
  let stagePaused = false;
  let nextLeaf = 0;

  if (!state.onboardingDone) {
    if (state.onboardingStep === 0) {
      growth = 0.082 + Math.min(1, totals.age / 65) * 0.11;
      // slim in-soil controls: the crest sits low, well above the tray
      groundYRatio = 0.7;
      topYRatio = 0.14;
    } else if (state.onboardingStep === 1) {
      if (state.activeYearField === 'phoneYear') {
        const deviceAge = Math.min(1, Math.max(0, state.phoneYear - state.birthYear) / 30);
        growth = 0.7 + deviceAge * 0.06;
      } else {
        const socialRatio = totals.age > 0 ? Math.min(1, totals.connectedYears / totals.age) : 0.4;
        growth = 0.88 + socialRatio * 0.12;
      }
      groundYRatio = 0.68;
      topYRatio = 0.15; // clear the two-line title
    } else if (state.onboardingStep === 2) {
      const deviceYears = Math.max(0, CURRENT_YEAR - state.phoneYear);
      const socialYears = totals.connectedYears;
      const historyShed = Math.min(54, Math.max(6, Math.round(socialYears * 2.6 + deviceYears * 0.7)));
      growth = 0.97;
      shedCount = historyShedActive ? historyShed : 0;
      groundYRatio = 0.68;
      topYRatio = 0.15;
    } else if (state.onboardingStep === 3 || (state.onboardingStep === 5 && !IS_IOS)) {
      // Permission steps show a sample of what is being enabled instead of the tree.
      growth = 0.97;
      shedCount = totals.shedLeaves;
      stageOpacity = 0;
      stagePaused = true;
    } else if (state.onboardingStep === 4 || state.onboardingStep === 5) {
      growth = 0.97;
      shedCount = shedDemo ? Math.max(5, totals.shedLeaves) : totals.shedLeaves;
      groundYRatio = 0.64;
      topYRatio = 0.19;
    } else {
      growth = 0.97;
      shedCount = totals.shedLeaves;
      stageOpacity = 0.2;
      groundYRatio = 0.68;
    }
  } else if (state.tab === 'Today') {
    growth = 1;
    shedCount = totals.shedLeaves;
    groundYRatio = 0.68;
    topYRatio = 0.22;
    // the next leaf yellows as its quarter-hour fills (prototype parity)
    const quarter = (totals.totalSeconds / 900 + 0.5) % 1;
    nextLeaf = totals.shedLeaves < 96 ? Math.max(0, (quarter - 0.55) / 0.45) : 0;
  } else {
    stageOpacity = 0;
    stagePaused = true;
  }

  const activeFgApp = apps.find((a) => a.packageName === foregroundPkg && a.enabled);
  const androidLiveLabel = !state.running
    ? 'Paused'
    : activeFgApp
      ? `${activeFgApp.name} · live`
      : permissions.usageAccess
        ? 'Tracking · live'
        : 'Setup needed';
  const iosLiveLabel = screenTime.tracking ? 'Tracking' : 'Setup needed';
  const liveLabel = IS_IOS ? iosLiveLabel : androidLiveLabel;
  const liveOn = IS_IOS ? screenTime.tracking : state.running;

  const allDockItems: { id: 'Today' | 'Lifetime' | 'Insights' | 'Widget'; label: string }[] = [
    { id: 'Today', label: 'Today' },
    { id: 'Lifetime', label: 'Lifetime' },
    { id: 'Insights', label: 'Insights' },
    { id: 'Widget', label: 'Widget' },
  ];
  // Per-app history and widgets do not exist on iOS yet.
  const dockItems = IS_IOS
    ? allDockItems.filter((item) => item.id === 'Today' || item.id === 'Lifetime')
    : allDockItems;

  const isReelsPreview = !IS_IOS && !state.onboardingDone && state.onboardingStep === 5;

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: isReelsPreview ? '#0c0f0c' : pal.canvas }]}
      edges={isReelsPreview ? ['bottom'] : ['top', 'bottom']}
    >
      <StatusBar
        hidden={isReelsPreview}
        barStyle={isReelsPreview || state.theme !== 'light' ? 'light-content' : 'dark-content'}
        backgroundColor={isReelsPreview ? 'transparent' : pal.canvas}
        translucent={isReelsPreview}
      />

      {/* Continuous Botanical Stage Backdrop */}
      <BotanicalStage
        pal={pal}
        growth={growth}
        shedCount={shedCount}
        cue={cueState.cue}
        cueKey={cueState.key}
        groundYRatio={groundYRatio}
        topYRatio={topYRatio}
        opacity={stageOpacity}
        animate={state.running}
        paused={stagePaused}
        nextLeaf={nextLeaf}
        onBeat={state.onboardingDone ? undefined : onStageBeat}
      />

      {!state.onboardingDone ? (
        <View style={styles.container}>
          <OnboardingFlow
            state={state}
            pal={pal}
            permissions={permissions}
            screenTime={screenTime}
            apps={apps}
            totals={totals}
            cueKey={cueState.key}
            onUpdate={updateState}
            onToggleApp={toggleAppConnected}
            onTriggerWaterCue={() => setCueState((prev) => ({ cue: 'water', key: prev.key + 1 }))}
            onTriggerPlantCue={() => setCueState((prev) => ({ cue: 'plant', key: prev.key + 1 }))}
          />
        </View>
      ) : (
        <View style={styles.container}>
          {/* Main Header */}
          <View style={styles.mainHeader}>
            <Pressable onPress={() => updateState({ tab: 'Today' })}>
              <Text style={[styles.wordmark, { color: pal.ink }]}>still.</Text>
            </Pressable>

            <View style={styles.headerRight}>
              <Pressable
                style={[styles.livePill, { backgroundColor: pal.surface, borderColor: pal.border }]}
                onPress={() => (IS_IOS ? setSettingsOpen(true) : setLiveSheetOpen(true))}
              >
                <View
                  style={[
                    styles.liveDot,
                    { backgroundColor: pal.accent, opacity: liveOn ? 1 : 0.35 },
                  ]}
                />
                <Text style={{ fontSize: 12, fontWeight: '600', color: pal.ink }}>{liveLabel}</Text>
              </Pressable>

              <Pressable
                style={[styles.iconBtn, { backgroundColor: pal.surface, borderColor: pal.border }]}
                onPress={() => setSettingsOpen(true)}
              >
                <SettingsGearIcon color={pal.ink} />
              </Pressable>
            </View>
          </View>

          {/* Active Tab Content */}
          <View style={{ flex: 1 }}>
            <MainTabs
              state={state}
              pal={pal}
              apps={apps}
              weeklyHistory={weeklyHistory}
              totals={totals}
              onUpdate={updateState}
              onToggleApp={toggleAppConnected}
              onOpenMediaSheet={() => setMediaSheetOpen(true)}
              onEditTimeline={() => {
                setCueState((prev) => ({ cue: 'plant', key: prev.key + 1 }));
                updateState({ onboardingDone: false, onboardingStep: 0 });
              }}
              onShowToast={showToast}
            />
          </View>

          {/* Floating Pill Bottom Dock */}
          <View style={styles.dockWrap} pointerEvents="box-none">
            <View style={[styles.dock, { backgroundColor: pal.surface, borderColor: pal.border }]}>
              {dockItems.map((item) => {
                const active = state.tab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    style={[styles.dockItem, active && { backgroundColor: pal.surface2 }]}
                    onPress={() => updateState({ tab: item.id })}
                  >
                    <DockIcon tab={item.id} color={active ? pal.accent : pal.muted} />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: active ? '700' : '500',
                        color: active ? pal.accent : pal.muted,
                        marginTop: 2,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {/* Toast Pill */}
      {toast && (
        <View style={[styles.toastPill, { backgroundColor: pal.surface2, borderColor: pal.accent }]} pointerEvents="none">
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: pal.ink }}>{toast}</Text>
        </View>
      )}

      {/* Modals */}
      <SettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        pal={pal}
        permissions={permissions}
        screenTime={screenTime}
        apps={apps}
        onUpdate={updateState}
        onToggleApp={toggleAppConnected}
        onReplayOnboarding={() => {
          setCueState((prev) => ({ cue: 'plant', key: prev.key + 1 }));
          updateState({ onboardingDone: false, onboardingStep: 0 });
        }}
      />

      <LiveTrackerModal
        visible={liveSheetOpen}
        onClose={() => setLiveSheetOpen(false)}
        state={state}
        pal={pal}
        permissions={permissions}
        foregroundPkg={foregroundPkg}
        onUpdate={updateState}
      />

      <MediaBreakdownModal
        visible={mediaSheetOpen}
        onClose={() => setMediaSheetOpen(false)}
        pal={pal}
        apps={apps}
        totals={totals}
      />

      {/* iOS Screen Time test bench: dev builds and the CI spike build only */}
      {SHOW_SCREEN_TIME_TEST && !spikeOpen && (
        <Pressable style={styles.spikeBtn} onPress={() => setSpikeOpen(true)} accessibilityRole="button">
          <Text style={{ fontSize: 11, color: pal.muted }}>Screen Time test</Text>
        </Pressable>
      )}
      {SHOW_SCREEN_TIME_TEST && spikeOpen && (
        <ScreenTimeSpike pal={pal} onClose={() => setSpikeOpen(false)} />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  return (
    <SafeAreaProvider>
      <StillAppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  wordmark: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  mainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 6,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 14,
    alignItems: 'center',
  },
  dock: {
    flexDirection: 'row',
    width: '100%',
    borderRadius: 999,
    borderWidth: 1,
    padding: 5,
    gap: 4,
    elevation: 8,
  },
  dockItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spikeBtn: {
    position: 'absolute',
    top: 28,
    alignSelf: 'center',
    padding: 8,
  },
  toastPill: {
    position: 'absolute',
    top: 64,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 10,
  },
});
