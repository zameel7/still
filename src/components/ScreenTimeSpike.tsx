import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { screenTime, ScreenTimeSnapshot } from '../../modules/still-tracker/screenTime';
import { ThemePalette } from '../theme/tokens';
import { BotanicalStage } from './BotanicalStage';

const PRESETS = [
  { label: '1 min × 30', minutes: 1, leaves: 30 },
  { label: '5 min × 96', minutes: 5, leaves: 96 },
  { label: '15 min × 96', minutes: 15, leaves: 96 },
];

/** Dev-only bench for checking that Screen Time thresholds really drop leaves on a device. */
export function ScreenTimeSpike({ pal, onClose }: { pal: ThemePalette; onClose: () => void }) {
  const [snap, setSnap] = useState<ScreenTimeSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [includePast, setIncludePast] = useState(false);

  const refresh = useCallback(async () => {
    if (!screenTime) return;
    try {
      setSnap(await screenTime.getSnapshot());
    } catch (e) {
      setError(String(e));
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 3000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refresh]);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(String(e));
    }
    await refresh();
  };

  const button = (label: string, action: () => Promise<unknown>) => (
    <Pressable
      key={label}
      style={[styles.btn, { backgroundColor: pal.surface2, borderColor: pal.border }]}
      onPress={() => run(action)}
      accessibilityRole="button"
    >
      <Text style={{ color: pal.ink, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={[StyleSheet.absoluteFill, { backgroundColor: pal.canvas }]}>
      <View style={styles.tree}>
        <BotanicalStage pal={pal} growth={1} shedCount={snap?.leaves ?? 0} />
      </View>
      <ScrollView style={styles.panel} contentContainerStyle={styles.content}>
        <Pressable onPress={onClose} accessibilityRole="button">
          <Text style={{ color: pal.accent, fontWeight: '700' }}>Close</Text>
        </Pressable>
        {!screenTime && <Text style={{ color: pal.danger }}>StillScreenTime native module is missing.</Text>}
        {error && <Text style={{ color: pal.danger }}>{error}</Text>}
        {snap && (
          <Text style={{ color: pal.ink }}>
            {`Access: ${snap.authorization}\nPicked: ${snap.apps} apps, ${snap.categories} categories\n`}
            {`Monitoring: ${snap.monitoring ? 'on' : 'off'} (${snap.config || 'never started'})\nLeaves fallen: ${snap.leaves}`}
          </Text>
        )}
        {screenTime && (
          <View style={styles.row}>
            {button('1. Allow access', () => screenTime!.requestAuthorization())}
            {button('2. Pick apps', () => screenTime!.presentAppPicker())}
            {PRESETS.map((p) =>
              button(`3. Start ${p.label}`, () => screenTime!.startMonitoring(p.minutes, p.leaves, includePast))
            )}
            {button('Stop', () => screenTime!.stopMonitoring())}
          </View>
        )}
        <View style={styles.row}>
          <Switch value={includePast} onValueChange={setIncludePast} />
          <Text style={{ color: pal.muted }}>Include earlier use today (iOS 17.4+)</Text>
        </View>
        <Text style={{ color: pal.muted, fontSize: 12 }} selectable>
          {[...(snap?.log ?? [])].reverse().join('\n') || 'No callbacks yet.'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tree: { flex: 1 },
  panel: { flex: 1 },
  content: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  btn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
});
