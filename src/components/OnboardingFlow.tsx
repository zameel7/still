import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import {
  openAccessibilitySettings,
  openOverlaySettings,
  openUsageAccessSettings,
  PermissionsStatus,
} from '../../modules/still-tracker';
import { haptics } from '../lib/haptics';
import { CURRENT_YEAR, formatDuration, StillState, TrackedApp } from '../state/useStillStore';
import { IS_IOS, ScreenTimeControls } from '../state/useScreenTime';
import { ThemePalette } from '../theme/tokens';
import { AccessibilityDisclosure } from './AccessibilityDisclosure';
import { AppIcon, LockIcon, ShieldLeafIcon } from './Icons';
import { DailyEstimateStep, ScreenTimeAccessStep, ScreenTimeAppsStep } from './IosOnboardingSteps';
import { FullScreenReelsPreview } from './PillPreview';
import { YearRuler } from './YearRuler';

interface OnboardingFlowProps {
  state: StillState;
  pal: ThemePalette;
  permissions: PermissionsStatus;
  screenTime: ScreenTimeControls;
  apps: TrackedApp[];
  totals: {
    totalSeconds: number;
    reels: number;
    shorts: number;
    age: number;
    connectedYears: number;
    lifeDays: number;
    lifeYears: number;
    lifePercent: number;
    shedLeaves: number;
    leavesLeft: number;
  };
  cueKey?: number;
  onUpdate: (patch: Partial<StillState>) => void;
  onToggleApp: (pkg: string) => void;
  onTriggerWaterCue: () => void;
  onTriggerPlantCue: () => void;
}

export function OnboardingFlow({
  state,
  pal,
  permissions,
  screenTime,
  apps,
  totals,
  cueKey,
  onUpdate,
  onToggleApp,
  onTriggerWaterCue,
  onTriggerPlantCue,
}: OnboardingFlowProps) {
  const step = state.onboardingStep;
  const prevStepRef = useRef(step);

  const [step0Ready, setStep0Ready] = useState(false);
  const step0Anim = useRef(new Animated.Value(0)).current;

  const [step1Ready, setStep1Ready] = useState(true);
  const step1Anim = useRef(new Animated.Value(1)).current;

  const [step2Ready, setStep2Ready] = useState(false);
  const step2Anim = useRef(new Animated.Value(0)).current;

  const [step3Ready, setStep3Ready] = useState(permissions.usageAccess);
  const step3Anim = useRef(new Animated.Value(permissions.usageAccess ? 1 : 0)).current;

  const [step5ControlsVisible, setStep5ControlsVisible] = useState(false);
  const [a11yAsk, setA11yAsk] = useState(false);
  const step5SheetAnim = useRef(new Animated.Value(0)).current;

  const [snapshotReady, setSnapshotReady] = useState(false);

  // Beat 0: let the seed drop, soil pile, and tender shoot finish emerging before revealing Year picker
  useEffect(() => {
    if (step !== 0) return;
    setStep0Ready(false);
    step0Anim.setValue(0);
    const t = setTimeout(() => {
      setStep0Ready(true);
      Animated.timing(step0Anim, { toValue: 1, duration: 450, useNativeDriver: true }).start();
    }, 2600);
    return () => clearTimeout(t);
  }, [step, cueKey, step0Anim]);

  // Beat 1: when coming from Step 0, wait for watering can & sapling->tree growth before revealing pickers
  useEffect(() => {
    const cameFromSeed = prevStepRef.current === 0 && step === 1;
    prevStepRef.current = step;
    if (step !== 1) return;

    if (cameFromSeed) {
      setStep1Ready(false);
      step1Anim.setValue(0);
      const t = setTimeout(() => {
        setStep1Ready(true);
        Animated.timing(step1Anim, { toValue: 1, duration: 420, useNativeDriver: true }).start();
      }, 3650);
      return () => clearTimeout(t);
    }

    setStep1Ready(true);
    step1Anim.setValue(1);
  }, [step, step1Anim]);

  // Beat 2: unobstructed shedding beat after 1st Device & 1st Social are chosen
  useEffect(() => {
    if (step !== 2) return;
    setStep2Ready(false);
    step2Anim.setValue(0);
    const t = setTimeout(() => {
      setStep2Ready(true);
      Animated.timing(step2Anim, { toValue: 1, duration: 360, useNativeDriver: true }).start();
    }, 2400);
    return () => clearTimeout(t);
  }, [step, step2Anim]);

  // Beat 3: show Digital Wellbeing sample before asking for permission
  useEffect(() => {
    if (step !== 3) return;
    if (permissions.usageAccess) {
      setStep3Ready(true);
      step3Anim.setValue(1);
      return;
    }
    setStep3Ready(false);
    step3Anim.setValue(0);
    const t = setTimeout(() => {
      setStep3Ready(true);
      Animated.timing(step3Anim, { toValue: 1, duration: 320, useNativeDriver: true }).start();
    }, 1450);
    return () => clearTimeout(t);
  }, [step, permissions.usageAccess, step3Anim]);

  // Digital Wellbeing just got connected (user is back from system settings): confirm it by touch.
  const usageAccessRef = useRef(permissions.usageAccess);
  useEffect(() => {
    const was = usageAccessRef.current;
    usageAccessRef.current = permissions.usageAccess;
    if (!was && permissions.usageAccess && step === 3) haptics.success();
  }, [permissions.usageAccess, step]);

  // Beat 5: show full-screen IG Reels + pill + click-to-enlarge beat unobstructed, then reveal permission drawer
  useEffect(() => {
    if (step !== 5) {
      setStep5ControlsVisible(false);
      step5SheetAnim.setValue(0);
      return;
    }
    setStep5ControlsVisible(false);
    step5SheetAnim.setValue(0);
    const t = setTimeout(() => setStep5ControlsVisible(true), 4500);
    return () => clearTimeout(t);
  }, [step, step5SheetAnim]);

  useEffect(() => {
    if (IS_IOS || step !== 5 || !step5ControlsVisible) return;
    haptics.reveal();
    Animated.timing(step5SheetAnim, { toValue: 1, duration: 340, useNativeDriver: true }).start();
  }, [step, step5ControlsVisible, step5SheetAnim]);

  useEffect(() => {
    if (step === 6) {
      setSnapshotReady(false);
      const t = setTimeout(() => setSnapshotReady(true), 850);
      return () => clearTimeout(t);
    }
  }, [step]);

  // Step 0: Seed drop + Soil pile -> reveal Birth Year picker
  if (step === 0) {
    return (
      <View style={styles.stepWrap}>
        <Animated.View style={{ paddingTop: 12, opacity: step0Anim }}>
          <Text style={[styles.title, { color: pal.ink }]}>When were you born?</Text>
        </Animated.View>

        <View style={{ flex: 1 }} />

        {/* Slim, cardless controls planted in the deep soil: revealed after seed drops & soil piles */}
        <Animated.View
          pointerEvents={step0Ready ? 'auto' : 'none'}
          style={[
            styles.tray,
            {
              opacity: step0Anim,
              transform: [
                {
                  translateY: step0Anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }),
                },
              ],
            },
          ]}
        >
          <View style={styles.trayHeader}>
            <Text style={[styles.trayYear, { color: pal.onSoilAccent }]}>{state.birthYear}</Text>
            <Text style={[styles.trayMeta, { color: pal.onSoilMuted }]}>
              {totals.age} years · {totals.age} rings
            </Text>
          </View>

          <YearRuler
            compact
            minYear={1945}
            maxYear={CURRENT_YEAR}
            selectedYear={state.birthYear}
            pal={pal}
            onChangeYear={(y) =>
              onUpdate({
                birthYear: y,
                phoneYear: Math.max(y, state.phoneYear),
                socialYear: Math.max(y, state.socialYear),
              })
            }
          />

          <Pressable
            style={[styles.soilBtn, { backgroundColor: pal.soilBtn }]}
            onPress={() => {
              onTriggerWaterCue();
              onUpdate({ onboardingStep: 1, activeYearField: 'phoneYear' });
            }}
          >
            <Text style={[styles.soilBtnText, { color: pal.soilBtnInk }]}>Continue</Text>
          </Pressable>
        </Animated.View>
      </View>
    );
  }

  // Step 1: Watering can pours & sapling grows into a tree -> reveal 1st Device & 1st Social pickers
  if (step === 1) {
    const field = state.activeYearField;
    const selectedYear = state[field];
    const metaLabel =
      field === 'phoneYear'
        ? `${Math.max(0, state.phoneYear - state.birthYear)} yrs old at 1st device`
        : `${totals.connectedYears} yrs on social media`;

    return (
      <View style={styles.stepWrap}>
        <View style={[styles.rowBetween, styles.headerRow]}>
          <Text style={[styles.title, { color: pal.ink }]}>
            {step1Ready ? 'When did you\ngo online?' : 'Watering your\nyears of growth…'}
          </Text>
          {step1Ready ? (
            <View style={[styles.pill, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
              <Text style={[styles.pillText, { color: pal.accent }]}>{totals.connectedYears} yrs online</Text>
            </View>
          ) : null}
        </View>

        <View style={{ flex: 1 }} />

        <Animated.View
          pointerEvents={step1Ready ? 'auto' : 'none'}
          style={[
            styles.tray,
            {
              opacity: step1Anim,
              transform: [
                {
                  translateY: step1Anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.yearTabs, { borderColor: pal.onSoilLine }]}>
            {(['phoneYear', 'socialYear'] as const).map((f) => {
              const active = field === f;
              return (
                <Pressable
                  key={f}
                  style={[
                    styles.yearTab,
                    active && { backgroundColor: 'rgba(241, 237, 226, 0.2)', borderColor: pal.onSoilLine },
                  ]}
                  onPress={() => onUpdate({ activeYearField: f })}
                >
                  <Text style={[styles.yearTabK, { color: active ? pal.onSoil : pal.onSoilMuted }]}>
                    {f === 'phoneYear' ? '1st Device' : '1st Social'}
                  </Text>
                  <Text style={[styles.yearTabV, { color: pal.onSoil }]}>{state[f]}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.trayMeta, { color: pal.onSoilMuted, textAlign: 'center' }]}>{metaLabel}</Text>

          <YearRuler
            compact
            minYear={state.birthYear}
            maxYear={CURRENT_YEAR}
            selectedYear={selectedYear}
            pal={pal}
            onChangeYear={(y) => {
              if (field === 'phoneYear') {
                onUpdate({ phoneYear: y, socialYear: Math.max(y, state.socialYear) });
              } else {
                onUpdate({ socialYear: y });
              }
            }}
          />

          <View style={styles.dualActions}>
            <Pressable
              style={[styles.soilBtnGhost, { borderColor: pal.onSoilLine }]}
              onPress={() => {
                onTriggerPlantCue();
                onUpdate({ onboardingStep: 0 });
              }}
            >
              <Text style={[styles.soilBtnText, { color: pal.onSoil, fontWeight: '600' }]}>Back</Text>
            </Pressable>
            <Pressable
              style={[styles.soilBtn, { flex: 1, backgroundColor: pal.soilBtn }]}
              onPress={() => {
                if (field === 'phoneYear') {
                  onUpdate({ activeYearField: 'socialYear' });
                } else {
                  onUpdate({ onboardingStep: 2 });
                }
              }}
            >
              <Text style={[styles.soilBtnText, { color: pal.soilBtnInk }]}>Continue</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    );
  }

  // Step 2: Unobstructed shedding beat proportional to 1st Device & 1st Social years
  if (step === 2) {
    const deviceYears = Math.max(0, CURRENT_YEAR - state.phoneYear);
    return (
      <View style={styles.stepWrap}>
        <View style={[styles.rowBetween, styles.headerRow]}>
          <Text style={[styles.title, { color: pal.ink }]}>
            Every year online{'\n'}leaves its mark.
          </Text>
          <View style={[styles.pill, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
            <Text style={[styles.pillText, { color: pal.accent }]}>{totals.connectedYears} yrs online</Text>
          </View>
        </View>

        <View style={{ flex: 1 }} />

        <Animated.View
          pointerEvents={step2Ready ? 'auto' : 'none'}
          style={[
            styles.tray,
            {
              opacity: step2Anim,
              transform: [
                {
                  translateY: step2Anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }),
                },
              ],
            },
          ]}
        >
          <Text style={[styles.trayMeta, { color: pal.onSoilMuted, textAlign: 'center' }]}>
            {deviceYears} yrs with a device · {totals.connectedYears} yrs on social media
          </Text>
          <View style={styles.dualActions}>
            <Pressable
              style={[styles.soilBtnGhost, { borderColor: pal.onSoilLine }]}
              onPress={() => onUpdate({ onboardingStep: 1, activeYearField: 'socialYear' })}
            >
              <Text style={[styles.soilBtnText, { color: pal.onSoil, fontWeight: '600' }]}>Back</Text>
            </Pressable>
            <Pressable
              style={[styles.soilBtn, { flex: 1, backgroundColor: pal.soilBtn }]}
              onPress={() => onUpdate({ onboardingStep: 3 })}
            >
              <Text style={[styles.soilBtnText, { color: pal.soilBtnInk }]}>Continue</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    );
  }

  // iOS has its own steps 3 to 5: no usage stats, no drawing over other apps, no swipe counter
  if (IS_IOS && step === 3) {
    return <ScreenTimeAccessStep pal={pal} screenTime={screenTime} onUpdate={onUpdate} />;
  }
  if (IS_IOS && step === 4) {
    return (
      <ScreenTimeAppsStep pal={pal} screenTime={screenTime} shedLeaves={totals.shedLeaves} onUpdate={onUpdate} />
    );
  }
  if (IS_IOS && step === 5) {
    return <DailyEstimateStep pal={pal} minutes={state.dailyEstimateMinutes} onUpdate={onUpdate} />;
  }

  // Step 3: Digital Wellbeing / Usage Access (sample shown first, then permission CTA)
  if (step === 3) {
    return (
      <View style={styles.stepWrap}>
        <View style={{ paddingTop: 12 }}>
          <Text style={[styles.title, { color: pal.ink }]}>
            See where today’s{'\n'}leaves went.
          </Text>
          <Text style={[styles.subtitle, { color: pal.muted }]}>
            Digital Wellbeing tells still. how long each app was open. That is all it reads.
          </Text>
        </View>

        {/* What they are signing up for: a sample of the breakdown this permission feeds */}
        <View style={[styles.sampleCard, { backgroundColor: pal.surface, borderColor: pal.border }]}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <ShieldLeafIcon pal={pal} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: pal.ink }}>Today, from Digital Wellbeing</Text>
            </View>
            <View style={[styles.pill, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
              <Text style={[styles.pillText, { color: pal.muted }]}>Sample</Text>
            </View>
          </View>

          {SAMPLE_USAGE.map((row) => (
            <View key={row.pkg} style={[styles.sampleRow, { borderTopColor: pal.border }]}>
              <View style={[styles.appIconBox, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
                <View style={styles.appIconScale}>
                  <AppIcon packageName={row.pkg} color={pal.accent} />
                </View>
              </View>
              <Text style={[styles.appName, { flex: 1, color: pal.ink }]}>{row.name}</Text>
              <Text style={[styles.sampleTime, { color: pal.ink }]}>{row.time}</Text>
              <Text style={[styles.sampleLeaves, { color: pal.widget.gold }]}>−{row.leaves} leaves</Text>
            </View>
          ))}

          <View style={styles.leafBar}>
            {Array.from({ length: 24 }, (_, i) => (
              <View
                key={i}
                style={[styles.leafSeg, { backgroundColor: i < 22 ? pal.accent : pal.widget.goldTrack }]}
              />
            ))}
          </View>
          <LeafRule pal={pal} />
        </View>

        <View style={[styles.privacyNote, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
          <LockIcon color={pal.muted} />
          <Text style={{ fontSize: 12, color: pal.muted }}>On-device only · Never uploaded</Text>
        </View>

        <Animated.View
          pointerEvents={step3Ready ? 'auto' : 'none'}
          style={{
            gap: 10,
            paddingBottom: 12,
            opacity: step3Anim,
            transform: [{ translateY: step3Anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
          }}
        >
          {permissions.usageAccess ? (
            <>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: pal.accent }]}
                onPress={() => onUpdate({ onboardingStep: 4 })}
              >
                <Text style={[styles.primaryBtnText, { color: pal.onAccent }]}>Digital Wellbeing Connected ✓</Text>
              </Pressable>
              <Pressable style={styles.ghostBtn} onPress={() => onUpdate({ onboardingStep: 4 })}>
                <Text style={[styles.ghostBtnText, { color: pal.muted }]}>Continue</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: pal.accent }]}
                onPress={() => openUsageAccessSettings()}
              >
                <Text style={[styles.primaryBtnText, { color: pal.onAccent }]}>Connect Digital Wellbeing</Text>
              </Pressable>
              <Pressable style={styles.ghostBtn} onPress={() => onUpdate({ onboardingStep: 4 })}>
                <Text style={[styles.ghostBtnText, { color: pal.muted }]}>Not now</Text>
              </Pressable>
            </>
          )}
        </Animated.View>
      </View>
    );
  }

  // Step 4: Which apps drain your tree? + Beat 4 Leaf Shedding
  if (step === 4) {
    const displayApps = apps.filter((a) => a.isKnownSocial).slice(0, 6);
    return (
      <View style={styles.stepWrap}>
        <View style={[styles.rowBetween, styles.headerRow]}>
          <Text style={[styles.title, { color: pal.ink }]}>
            Which apps drain{'\n'}your tree?
          </Text>
          <View style={[styles.pill, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
            <Text style={[styles.pillText, { color: pal.accent }]}>{totals.shedLeaves} / 96 shed</Text>
          </View>
        </View>

        <View style={{ flex: 1 }} />

        <View style={[styles.sheetCard, { backgroundColor: pal.surface, borderColor: pal.border }]}>
          {/* Compact two-column app chips */}
          <View style={styles.appGrid}>
            {displayApps.map((app) => (
              <Pressable
                key={app.packageName}
                style={[
                  styles.appChip,
                  {
                    backgroundColor: app.enabled ? pal.surface2 : pal.canvasElevated,
                    borderColor: app.enabled ? pal.accent : pal.border,
                  },
                ]}
                onPress={() => {
                  haptics.toggle(!app.enabled);
                  onToggleApp(app.packageName);
                }}
                accessibilityRole="switch"
                accessibilityState={{ checked: app.enabled }}
                accessibilityLabel={app.name}
              >
                <View style={[styles.appIconBox, { backgroundColor: pal.surface, borderColor: pal.border }]}>
                  <View style={styles.appIconScale}>
                    <AppIcon packageName={app.packageName} color={pal.accent} />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.appName, { color: pal.ink }]} numberOfLines={1}>
                    {app.name}
                  </Text>
                  <Text style={[styles.appSub, { color: pal.muted }]} numberOfLines={1}>
                    {app.seconds > 0 ? `${formatDuration(app.seconds)} · ` : ''}
                    {app.mediaType}
                  </Text>
                </View>
                <View
                  style={[
                    styles.addCircle,
                    {
                      backgroundColor: app.enabled ? pal.accent : 'transparent',
                      borderColor: app.enabled ? pal.accent : pal.border,
                    },
                  ]}
                >
                  <Text style={[styles.addCircleText, { color: app.enabled ? pal.onAccent : pal.muted }]}>
                    {app.enabled ? '✓' : '+'}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>

          <Text style={{ fontSize: 12, lineHeight: 16, color: pal.muted, textAlign: 'center' }}>
            Every 15 min in these apps sheds 1 of today’s 96 leaves.
          </Text>

          <Pressable
            style={[styles.primaryBtn, styles.primaryBtnSlim, { backgroundColor: pal.accent }]}
            onPress={() => onUpdate({ onboardingStep: 5 })}
          >
            <Text style={[styles.primaryBtnText, { color: pal.onAccent }]}>Continue</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Step 5: Full-screen realistic Instagram Reels sample + Camera-Dot Pill -> permission drawer after watching
  if (step === 5) {
    const pillOn = state.overlayEnabled && permissions.overlay;
    const countOn = state.countMedia && permissions.accessibility;
    return (
      <View style={styles.reelsStepRoot}>
        <FullScreenReelsPreview
          pillOn={state.overlayEnabled}
          countOn={state.overlayEnabled && state.countMedia}
          controlsVisible={step5ControlsVisible}
          onRevealControls={() => setStep5ControlsVisible(true)}
        />

        {step5ControlsVisible ? (
          <Animated.View
            style={[
              styles.reelsDrawer,
              {
                backgroundColor: pal.surface,
                borderColor: pal.border,
                opacity: step5SheetAnim,
                transform: [
                  {
                    translateY: step5SheetAnim.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }),
                  },
                ],
              },
            ]}
          >
            <View style={{ gap: 2, marginBottom: 4 }}>
              <Text style={[styles.drawerTitle, { color: pal.ink }]}>See it while you scroll.</Text>
              <Text style={{ fontSize: 12.5, color: pal.muted }}>
                Turn on the camera-dot pill and optional swipe counter.
              </Text>
            </View>

            <View style={[styles.toggleRow, { backgroundColor: pal.canvasElevated, borderColor: pillOn ? pal.accent : pal.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.toggleTitle, { color: pal.ink }]}>Camera-dot pill</Text>
                <Text style={[styles.toggleSub, { color: pal.muted }]}>
                  {pillOn
                    ? 'On · Display over other apps'
                    : state.overlayEnabled
                      ? 'Needs “Display over other apps”'
                      : 'Display over other apps'}
                </Text>
              </View>
              <Switch
                value={pillOn}
                onValueChange={(v) => {
                  if (v && !permissions.overlay) {
                    // Keep it enabled so the pill starts the moment the permission is granted.
                    onUpdate({ overlayEnabled: true });
                    openOverlaySettings();
                  } else {
                    onUpdate({ overlayEnabled: v });
                  }
                }}
                trackColor={{ false: pal.track, true: pal.accent }}
                thumbColor={pal.mode === 'dark' ? pal.ink : '#ffffff'}
                accessibilityLabel="Camera-dot pill"
              />
            </View>

            <View style={[styles.toggleRow, { backgroundColor: pal.canvasElevated, borderColor: countOn ? pal.accent : pal.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.toggleTitle, { color: pal.ink }]}>Reels & Shorts +1</Text>
                <Text style={[styles.toggleSub, { color: pal.muted }]}>
                  {countOn
                    ? 'On · Accessibility, swipes only'
                    : state.countMedia
                      ? 'Needs Accessibility · swipes only'
                      : 'Accessibility · swipes only'}
                </Text>
              </View>
              <Switch
                value={countOn}
                onValueChange={(v) => {
                  if (v && !permissions.accessibility) {
                    // Prominent disclosure before the system settings hand-off (Play User Data policy)
                    setA11yAsk(true);
                  } else {
                    onUpdate({ countMedia: v });
                  }
                }}
                trackColor={{ false: pal.track, true: pal.accent }}
                thumbColor={pal.mode === 'dark' ? pal.ink : '#ffffff'}
                accessibilityLabel="Reels and Shorts plus one counter"
              />
            </View>

            <Pressable
              style={[styles.primaryBtn, styles.primaryBtnSlim, { backgroundColor: pal.accent, marginTop: 2 }]}
              onPress={() => onUpdate({ onboardingStep: 6 })}
            >
              <Text style={[styles.primaryBtnText, { color: pal.onAccent }]}>Calculate my snapshot</Text>
            </Pressable>
            <Text style={{ fontSize: 11.5, color: pal.muted, textAlign: 'center' }}>
              Both optional. Change them anytime in settings.
            </Text>
          </Animated.View>
        ) : null}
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
      </View>
    );
  }

  // Step 6: Snapshot Reveal (On-device only — NO login/backup prompt)
  if (!snapshotReady) {
    return (
      <View style={styles.stepWrap}>
        <Text style={[styles.title, { color: pal.ink, paddingTop: 12 }]}>
          Adding up your{'\n'}social media life...
        </Text>
        <View style={[styles.snapshotCard, { backgroundColor: pal.surface, borderColor: pal.border, marginVertical: 'auto' }]}>
          <View style={[styles.shimmer, { width: '48%', height: 14, backgroundColor: pal.surface2 }]} />
          <View style={[styles.shimmer, { width: '74%', height: 42, marginTop: 14, backgroundColor: pal.surface2 }]} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <View style={[styles.shimmer, { flex: 1, height: 64, backgroundColor: pal.surface2 }]} />
            <View style={[styles.shimmer, { flex: 1, height: 64, backgroundColor: pal.surface2 }]} />
          </View>
        </View>
        <View style={[styles.primaryBtn, { backgroundColor: pal.surface2, opacity: 0.6 }]}>
          <Text style={[styles.primaryBtnText, { color: pal.muted }]}>Preparing…</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.stepWrap}>
      <Text style={[styles.title, { color: pal.ink, paddingTop: 12 }]}>
        Here is what{'\n'}your tree sees.
      </Text>

      <View style={[styles.snapshotCard, { backgroundColor: pal.surface, borderColor: pal.border, marginVertical: 'auto' }]}>
        <View style={styles.rowBetween}>
          <View style={[styles.pill, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
            <Text style={[styles.pillText, { color: pal.accent }]}>
              {IS_IOS
                ? screenTime.tracking
                  ? 'Screen Time on'
                  : 'Screen Time off'
                : permissions.usageAccess
                  ? 'Digital Wellbeing live'
                  : 'Digital Wellbeing off'}
            </Text>
          </View>
          <Text style={{ fontSize: 12, color: pal.muted }}>{totals.connectedYears} yrs online</Text>
        </View>

        <View style={{ marginTop: 18 }}>
          <Text style={{ fontSize: 12, color: pal.muted }}>Estimated lifetime on social media</Text>
          <Text style={[styles.heroYears, { color: pal.accent }]}>
            {totals.lifeYears.toFixed(1)}{' '}
            <Text style={{ fontSize: 20, color: pal.ink, fontWeight: '600' }}>years</Text>
          </Text>
          <Text style={{ fontSize: 13, color: pal.muted, marginTop: 4 }}>
            ~{Math.round(totals.lifeDays).toLocaleString()} full 24h days ({totals.lifePercent.toFixed(1)}% of life)
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <View style={[styles.statBox, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
            <Text style={[styles.statBoxV, { color: pal.ink }]}>{formatDuration(totals.totalSeconds)}</Text>
            <Text style={[styles.statBoxK, { color: pal.muted }]}>Today ({totals.shedLeaves} leaves shed)</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
            <Text style={[styles.statBoxV, { color: pal.ink }]}>
              {IS_IOS ? formatDuration(state.dailyEstimateMinutes * 60) : totals.reels + totals.shorts}
            </Text>
            <Text style={[styles.statBoxK, { color: pal.muted }]}>
              {IS_IOS ? 'Your guess for a usual day' : 'Reels & Shorts today'}
            </Text>
          </View>
        </View>

        <View style={[styles.leafRuleDivider, { borderTopColor: pal.border }]}>
          <LeafRule pal={pal} />
        </View>
      </View>

      <Pressable
        style={[styles.primaryBtn, { backgroundColor: pal.accent, marginBottom: 10 }]}
        onPress={() => {
          haptics.success();
          onUpdate({ onboardingDone: true, tab: 'Today' });
        }}
      >
        <Text style={[styles.primaryBtnText, { color: pal.onAccent }]}>Enter still.</Text>
      </Pressable>
    </View>
  );
}

const SAMPLE_USAGE = [
  { pkg: 'com.instagram.android', name: 'Instagram', time: '1h 13m', leaves: 5 },
  { pkg: 'com.google.android.youtube', name: 'YouTube', time: '48m', leaves: 3 },
];

/** The one rule behind every number in the app. */
function LeafRule({ pal }: { pal: ThemePalette }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={{ fontSize: 13.5, fontWeight: '700', color: pal.ink }}>
        1 leaf = 15 min <Text style={{ color: pal.muted, fontWeight: '500' }}>·</Text> 96 leaves = your 24h day
      </Text>
      <Text style={{ fontSize: 12, lineHeight: 16, color: pal.muted }}>
        Every 15 minutes {IS_IOS ? 'in the apps you pick' : 'on social apps'} sheds one leaf. The tree regrows at midnight.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sampleCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  sampleTime: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  sampleLeaves: {
    width: 68,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  leafBar: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
  },
  leafSeg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  leafRuleDivider: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  toggleTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  toggleSub: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 1,
  },
  stepWrap: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 16,
    justifyContent: 'space-between',
  },
  reelsStepRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  reelsDrawer: {
    marginHorizontal: 12,
    marginBottom: 10,
    borderRadius: 24,
    borderWidth: 1,
    padding: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 14,
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -1,
    lineHeight: 35,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  headerRow: {
    paddingTop: 12,
    alignItems: 'flex-start',
  },
  tray: {
    marginHorizontal: 2,
    gap: 8,
  },
  trayHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  trayYear: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 27,
    lineHeight: 30,
    letterSpacing: -1.1,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
  trayMeta: {
    fontSize: 12,
    lineHeight: 15,
  },
  yearTabs: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  yearTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 7,
    minHeight: 32,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  yearTabK: {
    fontSize: 12,
  },
  yearTabV: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dualActions: {
    flexDirection: 'row',
    gap: 8,
  },
  soilBtn: {
    minHeight: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  soilBtnGhost: {
    width: 78,
    minHeight: 42,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soilBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  primaryBtnSlim: {
    minHeight: 46,
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  ghostBtn: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBtnText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  privacyNote: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 16,
  },
  sheetCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  appGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  appChip: {
    flexBasis: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingLeft: 7,
    paddingRight: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  appIconBox: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIconScale: {
    transform: [{ scale: 0.8 }],
  },
  appName: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 16,
  },
  appSub: {
    fontSize: 10.5,
    lineHeight: 13,
  },
  addCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCircleText: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '700',
    includeFontPadding: false,
  },
  snapshotCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 20,
  },
  shimmer: {
    borderRadius: 10,
  },
  heroYears: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -2,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  statBox: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  statBoxV: {
    fontSize: 18,
    fontWeight: '700',
  },
  statBoxK: {
    fontSize: 11.5,
    marginTop: 2,
  },
});
