import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { haptics } from '../lib/haptics';
import { describeSelection, ScreenTimeControls } from '../state/useScreenTime';
import { StillState } from '../state/useStillStore';
import { ThemePalette } from '../theme/tokens';
import { LockIcon, ShieldLeafIcon } from './Icons';

interface StepProps {
  pal: ThemePalette;
  screenTime: ScreenTimeControls;
  onUpdate: (patch: Partial<StillState>) => void;
}

const ESTIMATES = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 hour' },
  { minutes: 120, label: '2 hours' },
  { minutes: 180, label: '3 hours' },
  { minutes: 240, label: '4 hours' },
  { minutes: 360, label: '6 hours' },
];

/** Step 3 on iOS: Apple's Screen Time permission. */
export function ScreenTimeAccessStep({ pal, screenTime, onUpdate }: StepProps) {
  const { approved } = screenTime;
  const wasApproved = useRef(approved);
  useEffect(() => {
    if (!wasApproved.current && approved) haptics.success();
    wasApproved.current = approved;
  }, [approved]);

  const facts = [
    'You choose which apps count.',
    'Every 15 minutes in them, iOS tells still. to drop one leaf.',
    'still. never learns which apps you picked or what you do in them.',
  ];

  return (
    <View style={styles.wrap}>
      <View style={{ paddingTop: 12 }}>
        <Text style={[styles.title, { color: pal.ink }]}>Let your time{'\n'}move the leaves.</Text>
        <Text style={[styles.subtitle, { color: pal.muted }]}>
          still. uses Apple’s Screen Time to know when a leaf should fall.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: pal.surface, borderColor: pal.border }]}>
        <View style={styles.row}>
          <ShieldLeafIcon pal={pal} />
          <Text style={[styles.cardTitle, { color: pal.ink }]}>How it works</Text>
        </View>
        {facts.map((fact) => (
          <View key={fact} style={[styles.fact, { borderTopColor: pal.border }]}>
            <Text style={[styles.factText, { color: pal.ink }]}>{fact}</Text>
          </View>
        ))}
        <View style={[styles.fact, { borderTopColor: pal.border }]}>
          <Text style={[styles.cardTitle, { color: pal.ink }]}>1 leaf = 15 min · 96 leaves = your 24h day</Text>
          <Text style={[styles.note, { color: pal.muted }]}>The tree regrows at midnight.</Text>
        </View>
      </View>

      <View style={[styles.privacy, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
        <LockIcon color={pal.muted} />
        <Text style={[styles.note, { color: pal.muted }]}>On-device only · Never uploaded</Text>
      </View>

      <View style={styles.actions}>
        <ErrorText pal={pal} message={screenTime.error} />
        <PrimaryButton
          pal={pal}
          label={approved ? 'Screen Time connected ✓ Continue' : 'Connect Screen Time'}
          onPress={() => (approved ? onUpdate({ onboardingStep: 4 }) : screenTime.connect())}
        />
        {!approved && (
          // Without access there is nothing to pick, so go straight to the estimate.
          <GhostButton pal={pal} label="Not now" onPress={() => onUpdate({ onboardingStep: 5 })} />
        )}
      </View>
    </View>
  );
}

/** Step 4 on iOS: Apple's own picker. The app only gets counts back, never names. */
export function ScreenTimeAppsStep({
  pal,
  screenTime,
  shedLeaves,
  onUpdate,
}: StepProps & { shedLeaves: number }) {
  const selection = describeSelection(screenTime);
  const next = () => onUpdate({ onboardingStep: 5 });

  return (
    <View style={styles.wrap}>
      <View style={[styles.row, styles.header]}>
        <Text style={[styles.title, { color: pal.ink }]}>Which apps drain{'\n'}your tree?</Text>
        <View style={[styles.pill, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
          <Text style={[styles.pillText, { color: pal.accent }]}>{shedLeaves} / 96 shed</Text>
        </View>
      </View>

      <View style={[styles.sheet, { backgroundColor: pal.surface, borderColor: pal.border }]}>
        {selection ? (
          <Pressable
            style={[styles.selection, { backgroundColor: pal.surface2, borderColor: pal.accent }]}
            onPress={screenTime.pickApps}
            accessibilityRole="button"
            accessibilityLabel={`Picked ${selection}. Change`}
          >
            <Text style={[styles.cardTitle, { color: pal.ink }]}>{selection}</Text>
            <Text style={[styles.pillText, { color: pal.accent }]}>Change</Text>
          </Pressable>
        ) : null}
        <Text style={[styles.note, styles.centered, { color: pal.muted }]}>
          Every 15 min in the apps you pick sheds 1 of today’s 96 leaves.
        </Text>
        <ErrorText pal={pal} message={screenTime.error} />
        {selection ? (
          <PrimaryButton
            pal={pal}
            label="Continue"
            onPress={async () => {
              if (await screenTime.ensureTracking()) next();
            }}
          />
        ) : (
          <>
            <PrimaryButton
              pal={pal}
              label={screenTime.approved ? 'Pick apps' : 'Connect Screen Time'}
              onPress={screenTime.approved ? screenTime.pickApps : screenTime.connect}
            />
            <GhostButton pal={pal} label="Not now" onPress={next} />
          </>
        )}
      </View>
    </View>
  );
}

/** Step 5 on iOS: Apple keeps past usage private, so the lifetime figure needs the user's own guess. */
export function DailyEstimateStep({
  pal,
  minutes,
  onUpdate,
}: {
  pal: ThemePalette;
  minutes: number;
  onUpdate: StepProps['onUpdate'];
}) {
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, styles.header, { color: pal.ink }]}>
        How long are you on{'\n'}social apps each day?
      </Text>

      <View style={[styles.sheet, { backgroundColor: pal.surface, borderColor: pal.border }]}>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {ESTIMATES.map((option) => {
            const selected = option.minutes === minutes;
            return (
              <Pressable
                key={option.minutes}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? pal.surface2 : pal.canvasElevated,
                    borderColor: selected ? pal.accent : pal.border,
                  },
                ]}
                onPress={() => {
                  haptics.tick();
                  onUpdate({ dailyEstimateMinutes: option.minutes });
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
              >
                <Text style={[styles.cardTitle, { color: selected ? pal.accent : pal.ink }]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.note, styles.centered, { color: pal.muted }]}>
          A rough guess is fine. Your daily average is in Settings → Screen Time.
        </Text>
        <PrimaryButton pal={pal} label="Calculate my snapshot" onPress={() => onUpdate({ onboardingStep: 6 })} />
      </View>
    </View>
  );
}

function PrimaryButton({ pal, label, onPress }: { pal: ThemePalette; label: string; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.primary, { backgroundColor: pal.accent }]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <Text style={[styles.primaryText, { color: pal.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

function GhostButton({ pal, label, onPress }: { pal: ThemePalette; label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.ghost} onPress={onPress} accessibilityRole="button">
      <Text style={{ fontSize: 13.5, fontWeight: '500', color: pal.muted }}>{label}</Text>
    </Pressable>
  );
}

function ErrorText({ pal, message }: { pal: ThemePalette; message: string | null }) {
  if (!message) return null;
  return (
    <Text style={[styles.note, styles.centered, { color: pal.danger }]} accessibilityRole="alert">
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 20, paddingBottom: 16, justifyContent: 'space-between' },
  header: { paddingTop: 12, alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -1, lineHeight: 35 },
  subtitle: { fontSize: 14, lineHeight: 20, marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 12 },
  cardTitle: { fontSize: 13.5, fontWeight: '700' },
  fact: { paddingTop: 12, borderTopWidth: 1, gap: 2 },
  factText: { fontSize: 14, lineHeight: 20 },
  note: { fontSize: 12, lineHeight: 16 },
  centered: { textAlign: 'center' },
  privacy: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  actions: { gap: 10, paddingBottom: 12 },
  pill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  pillText: { fontSize: 12, fontWeight: '600' },
  sheet: { borderRadius: 26, borderWidth: 1, padding: 12, gap: 10 },
  selection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexBasis: '30%',
    flexGrow: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
  },
  primary: {
    minHeight: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryText: { fontSize: 15, fontWeight: '700' },
  ghost: { minHeight: 42, alignItems: 'center', justifyContent: 'center' },
});
