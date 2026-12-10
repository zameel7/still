import React, { useEffect, useRef, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  DEFAULT_PILL_CALIBRATION,
  getPillCalibration,
  openOverlaySettings,
  PermissionsStatus,
  PillCalibration,
  PillMode,
  setPillCalibrating,
  setPillCalibration,
} from '../../modules/still-tracker';
import { haptics } from '../lib/haptics';
import { ThemePalette } from '../theme/tokens';

const MODES: { key: PillMode; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'wrap', label: 'Around camera' },
  { key: 'below', label: 'Below camera' },
];

/**
 * Lets the user line the camera-dot pill up by hand on phones that report their camera cutout
 * wrong. The live pill is shown over this screen while it is open, and every change is saved and
 * applied immediately.
 */
export function PillCalibrationModal({
  visible,
  onClose,
  pal,
  permissions,
}: {
  visible: boolean;
  onClose: () => void;
  pal: ThemePalette;
  permissions: PermissionsStatus;
}) {
  const [cal, setCal] = useState<PillCalibration>(DEFAULT_PILL_CALIBRATION);
  const canShow = permissions.overlay || permissions.accessibility;

  useEffect(() => {
    if (!visible) return;
    setCal(getPillCalibration());
    setPillCalibrating(true);
    // Leaving the app mid-calibration must not leave the pill floating over everything.
    const sub = AppState.addEventListener('change', (s) => setPillCalibrating(s === 'active'));
    return () => {
      sub.remove();
      setPillCalibrating(false);
    };
  }, [visible]);

  const apply = (next: PillCalibration) => {
    setCal(next);
    setPillCalibration(next);
    haptics.tick();
  };

  const isDefault =
    cal.offsetX === 0 && cal.offsetY === 0 && cal.gap === 0 && cal.mode === 'auto';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: pal.canvas }]}>
        <View style={styles.hintWrap}>
          <Text style={[styles.hintArrow, { color: pal.muted }]}>↑</Text>
          <Text style={[styles.hint, { color: pal.ink }]}>Line the pill up with your camera</Text>
          <Text style={[styles.hintSub, { color: pal.muted }]}>
            Changes apply right away. Open a connected app afterwards to check it there.
          </Text>
          {!canShow && (
            <Pressable onPress={() => openOverlaySettings()} style={{ marginTop: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: pal.danger, textAlign: 'center' }}>
                Allow “Display over other apps” to see the pill →
              </Text>
            </Pressable>
          )}
        </View>

        <View style={[styles.panel, { backgroundColor: pal.surface, borderColor: pal.border }]}>
          <Text style={[styles.label, { color: pal.muted }]}>Placement</Text>
          <View style={[styles.segment, { backgroundColor: pal.canvasElevated, borderColor: pal.border }]}>
            {MODES.map((m) => {
              const active = cal.mode === m.key;
              return (
                <Pressable
                  key={m.key}
                  style={[styles.segmentBtn, active && { backgroundColor: pal.surface2 }]}
                  onPress={() => apply({ ...cal, mode: m.key })}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: active ? pal.ink : pal.muted }}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Stepper
            pal={pal}
            label="Left / right"
            value={cal.offsetX}
            min={-200}
            max={200}
            decLabel="←"
            incLabel="→"
            onChange={(v) => apply({ ...cal, offsetX: v })}
          />
          <Stepper
            pal={pal}
            label="Up / down"
            value={cal.offsetY}
            min={-60}
            max={200}
            decLabel="↑"
            incLabel="↓"
            onChange={(v) => apply({ ...cal, offsetY: v })}
          />
          <Stepper
            pal={pal}
            label="Camera gap"
            value={cal.gap}
            min={-40}
            max={80}
            decLabel="−"
            incLabel="+"
            onChange={(v) => apply({ ...cal, gap: v })}
          />

          <View style={styles.actions}>
            <Pressable
              disabled={isDefault}
              style={[styles.btn, { backgroundColor: pal.surface2, borderColor: pal.border, opacity: isDefault ? 0.5 : 1 }]}
              onPress={() => apply(DEFAULT_PILL_CALIBRATION)}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>Reset</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, { backgroundColor: pal.accent, borderColor: pal.accent }]}
              onPress={onClose}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: pal.onAccent }}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** −/+ control; holding a button repeats, speeding up so large moves don't take forever. */
function Stepper({
  pal,
  label,
  value,
  min,
  max,
  decLabel,
  incLabel,
  onChange,
}: {
  pal: ThemePalette;
  label: string;
  value: number;
  min: number;
  max: number;
  decLabel: string;
  incLabel: string;
  onChange: (v: number) => void;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(value);
  latest.current = value;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const step = (dir: number) => {
    const next = Math.min(max, Math.max(min, latest.current + dir));
    if (next !== latest.current) {
      latest.current = next;
      onChangeRef.current(next);
    }
  };

  const startRepeat = (dir: number) => {
    let delay = 260;
    const loop = () => {
      step(dir);
      delay = Math.max(40, delay * 0.8);
      timer.current = setTimeout(loop, delay);
    };
    timer.current = setTimeout(loop, delay);
  };

  const btn = (dir: number, glyph: string) => (
    <Pressable
      onPressIn={() => {
        step(dir);
        startRepeat(dir);
      }}
      onPressOut={stop}
      hitSlop={6}
      style={({ pressed }) => [
        styles.stepBtn,
        { backgroundColor: pressed ? pal.surface2 : pal.canvasElevated, borderColor: pal.border },
      ]}
    >
      <Text style={{ fontSize: 18, fontWeight: '700', color: pal.ink }}>{glyph}</Text>
    </Pressable>
  );

  return (
    <View style={styles.stepRow}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>{label}</Text>
        <Text style={{ fontSize: 12, color: pal.muted }}>
          {value > 0 ? `+${value}` : value} dp
        </Text>
      </View>
      {btn(-1, decLabel)}
      {btn(1, incLabel)}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'space-between' },
  hintWrap: { paddingTop: 140, paddingHorizontal: 32, alignItems: 'center' },
  hintArrow: { fontSize: 28, marginBottom: 8 },
  hint: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  hintSub: { fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 6 },
  panel: {
    margin: 12,
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    gap: 12,
  },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 14, borderWidth: 1, gap: 4 },
  segmentBtn: { flex: 1, minHeight: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: {
    width: 48,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
