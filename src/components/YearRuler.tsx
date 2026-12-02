import React, { useEffect, useMemo, useRef } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { haptics } from '../lib/haptics';
import { ThemePalette } from '../theme/tokens';

const TICK_W = 28;

interface YearRulerProps {
  minYear: number;
  maxYear: number;
  selectedYear: number;
  onChangeYear: (year: number) => void;
  pal: ThemePalette;
  /** Slim on-soil variant (prototype `.ob-compact-tray`): 40dp tall, soil-toned ticks. */
  compact?: boolean;
}

export function YearRuler({ minYear, maxYear, selectedYear, onChangeYear, pal, compact = false }: YearRulerProps) {
  const tone = compact
    ? { accent: pal.onSoilAccent, muted: pal.onSoilMuted, line: pal.onSoilLine }
    : { accent: pal.accent, muted: pal.muted, line: pal.border };
  const scrollRef = useRef<ScrollView>(null);
  const { width } = useWindowDimensions();
  const viewportW = compact ? Math.min(width - 44, 420) : Math.min(width - 68, 360);
  const sidePad = Math.max(0, viewportW / 2 - TICK_W / 2);

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = minYear; y <= maxYear; y++) arr.push(y);
    return arr;
  }, [minYear, maxYear]);

  const selectedYearRef = useRef(selectedYear);
  selectedYearRef.current = selectedYear;

  // Last year a notch was felt for. onScroll fires every 16ms, faster than the parent re-renders
  // the new selectedYear, so compare against this (not the prop) to tick exactly once per year.
  const tickedYearRef = useRef(selectedYear);

  useEffect(() => {
    tickedYearRef.current = selectedYearRef.current; // the snap below is not a user tick
    const x = Math.max(0, (selectedYearRef.current - minYear) * TICK_W);
    scrollRef.current?.scrollTo({ x, animated: false });
  }, [minYear]); // snap when minYear changes (e.g. switching tabs)

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / TICK_W);
    const y = Math.max(minYear, Math.min(maxYear, minYear + idx));
    if (y !== tickedYearRef.current) {
      tickedYearRef.current = y;
      haptics.tick();
    }
    if (y !== selectedYear) {
      onChangeYear(y);
    }
  };

  return (
    <View style={[styles.viewport, compact && styles.viewportCompact, { width: viewportW }]}>
      <View
        style={[styles.needle, compact && styles.needleCompact, { backgroundColor: tone.accent }]}
        pointerEvents="none"
      />
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={TICK_W}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={handleScroll}
        contentContainerStyle={{ paddingHorizontal: sidePad }}
      >
        {years.map((y) => {
          const isDecade = y % 5 === 0;
          const isSel = y === selectedYear;
          return (
            <Pressable
              key={y}
              style={[styles.tick, compact && styles.tickCompact]}
              onPress={() => {
                scrollRef.current?.scrollTo({ x: (y - minYear) * TICK_W, animated: true });
                onChangeYear(y);
              }}
            >
              <View
                style={[
                  styles.bar,
                  {
                    height: compact ? (isSel ? 22 : isDecade ? 16 : 9) : isSel ? 24 : isDecade ? 18 : 11,
                    width: isSel ? 2.5 : 1.5,
                    marginBottom: compact ? 3 : 4,
                    backgroundColor: isSel ? tone.accent : isDecade ? tone.muted : tone.line,
                  },
                ]}
              />
              {isDecade ? (
                <Text
                  style={[
                    styles.label,
                    compact && styles.labelCompact,
                    { color: isSel ? tone.accent : tone.muted, fontWeight: isSel ? '700' : '500' },
                  ]}
                >
                  {y}
                </Text>
              ) : (
                <View style={{ height: compact ? 11 : 14 }} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    height: 54,
    position: 'relative',
    alignSelf: 'center',
    justifyContent: 'center',
  },
  needle: {
    position: 'absolute',
    left: '50%',
    top: 4,
    width: 2.5,
    height: 28,
    marginLeft: -1.25,
    borderRadius: 2,
    zIndex: 5,
  },
  tick: {
    width: TICK_W,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 2,
  },
  viewportCompact: {
    height: 40,
    justifyContent: 'flex-end',
  },
  needleCompact: {
    top: 0,
    height: 26,
  },
  tickCompact: {
    height: 40,
    paddingBottom: 0,
  },
  labelCompact: {
    fontSize: 10,
    lineHeight: 11,
    height: 11,
    includeFontPadding: false,
  },
  bar: {
    borderRadius: 2,
  },
  label: {
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
});
