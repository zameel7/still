import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { requestPinWidget, WeeklyUsageDay } from '../../modules/still-tracker';
import { CURRENT_YEAR, formatDuration, StillState, TrackedApp } from '../state/useStillStore';
import { IS_IOS } from '../state/useScreenTime';
import { ThemePalette } from '../theme/tokens';
import { AppIcon, HomeGlyph, HomeGlyphId, WidgetTreePreviewSVG } from './Icons';

interface MainTabsProps {
  state: StillState;
  pal: ThemePalette;
  apps: TrackedApp[];
  weeklyHistory: WeeklyUsageDay[];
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
  onUpdate: (patch: Partial<StillState>) => void;
  onToggleApp: (pkg: string) => void;
  onOpenMediaSheet: () => void;
  onEditTimeline: () => void;
  onShowToast: (msg: string) => void;
}

export function MainTabs({
  state,
  pal,
  apps,
  weeklyHistory,
  totals,
  onUpdate,
  onToggleApp,
  onOpenMediaSheet,
  onEditTimeline,
  onShowToast,
}: MainTabsProps) {
  if (state.tab === 'Today') {
    const h = String(Math.floor(totals.totalSeconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((totals.totalSeconds % 3600) / 60)).padStart(2, '0');
    const s = String(totals.totalSeconds % 60).padStart(2, '0');
    const remainSec = Math.max(0, 86400 - totals.totalSeconds);

    return (
      <View style={styles.todayLayout}>
        <View style={styles.timerBlock}>
          <Text style={[styles.timerText, { color: pal.ink }]}>
            {h}
            <Text style={[styles.timerUnit, { color: pal.muted }]}>h </Text>
            {m}
            <Text style={[styles.timerUnit, { color: pal.muted }]}>m </Text>
            {/* iOS only reports whole quarter-hours, so seconds would be made up */}
            {!IS_IOS && (
              <>
                {s}
                <Text style={[styles.timerUnit, { color: pal.muted }]}>s</Text>
              </>
            )}
          </Text>
          <View style={styles.sublineRow}>
            <View style={[styles.softPill, { backgroundColor: pal.surface, borderColor: pal.border }]}>
              <Text style={[styles.softPillText, { color: pal.ink }]}>{totals.leavesLeft} / 96 leaves left</Text>
            </View>
            <View style={[styles.softPill, { backgroundColor: pal.surface, borderColor: pal.border }]}>
              <Text style={[styles.softPillText, { color: pal.muted }]}>{formatDuration(remainSec)} not scrolled</Text>
            </View>
          </View>
        </View>

        <View style={{ flex: 1 }} />

        {!IS_IOS && (
          <View style={styles.metricPair}>
            <Pressable
              style={[styles.metricCard, { backgroundColor: pal.surface, borderColor: pal.border }]}
              onPress={onOpenMediaSheet}
            >
              <View style={styles.metricTop}>
                <Text style={{ fontSize: 12, color: pal.muted, fontWeight: '500' }}>Reels scrolled</Text>
                <Text style={{ fontSize: 11, color: pal.accent, fontWeight: '600' }}>IG · FB</Text>
              </View>
              <Text style={[styles.metricVal, { color: pal.ink }]}>
                {state.countMedia ? totals.reels : '—'}
              </Text>
              <Text style={{ fontSize: 11.5, color: pal.muted }}>
                {state.countMedia ? 'Tap for breakdown' : 'Counter off'}
              </Text>
            </Pressable>

            <Pressable
              style={[styles.metricCard, { backgroundColor: pal.surface, borderColor: pal.border }]}
              onPress={onOpenMediaSheet}
            >
              <View style={styles.metricTop}>
                <Text style={{ fontSize: 12, color: pal.muted, fontWeight: '500' }}>Shorts watched</Text>
                <Text style={{ fontSize: 11, color: pal.accent, fontWeight: '600' }}>YouTube</Text>
              </View>
              <Text style={[styles.metricVal, { color: pal.ink }]}>
                {state.countMedia ? totals.shorts : '—'}
              </Text>
              <Text style={{ fontSize: 11.5, color: pal.muted }}>
                {state.countMedia ? 'Tap for breakdown' : 'Counter off'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  }

  if (state.tab === 'Lifetime') {
    const filledSegs = Math.max(1, Math.round((totals.lifePercent / 100) * 40));
    const milestones = [
      { label: 'Born', val: String(state.birthYear), accent: false },
      { label: 'First device', val: String(state.phoneYear), accent: false },
      { label: 'First social account', val: String(state.socialYear), accent: true },
      { label: 'Today', val: `${CURRENT_YEAR} · ${totals.connectedYears} yrs connected`, accent: true },
    ];

    return (
      <ScrollView contentContainerStyle={styles.scrollStack} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: pal.surface, borderColor: pal.border }]}>
          <Text style={{ fontSize: 12.5, color: pal.muted, marginBottom: 6 }}>All social media time added up</Text>
          <Text style={[styles.heroNum, { color: pal.ink }]}>
            {totals.lifeYears.toFixed(1)}
            <Text style={{ fontSize: 20, fontWeight: '600', color: pal.muted }}> years</Text>
          </Text>
          <Text style={{ fontSize: 13, color: pal.muted, marginTop: 6 }}>
            ~{Math.round(totals.lifeDays).toLocaleString()} full days across {totals.connectedYears} connected years
            {IS_IOS ? `, at your guess of ${formatDuration(state.dailyEstimateMinutes * 60)} a day` : ''}
          </Text>

          <View style={styles.lifeSegments}>
            {Array.from({ length: 40 }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.lifeSegment,
                  { backgroundColor: i < filledSegs ? pal.accent : pal.track },
                ]}
              />
            ))}
          </View>

          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 12, color: pal.muted }}>{totals.lifePercent.toFixed(1)}% of your life</Text>
            <Text style={{ fontSize: 12, color: pal.muted }}>Age {totals.age}</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: pal.surface, borderColor: pal.border }]}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={{ fontSize: 17, fontWeight: '700', color: pal.ink }}>Life timeline</Text>
              <Text style={{ fontSize: 12, color: pal.muted, marginTop: 2 }}>Used to calculate your total years</Text>
            </View>
            <Pressable
              style={[styles.softPill, { backgroundColor: pal.surface2, borderColor: pal.border }]}
              onPress={onEditTimeline}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: pal.accent }}>Edit</Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 14, gap: 12 }}>
            {milestones.map((m) => (
              <View key={m.label} style={styles.milestoneRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View
                    style={[
                      styles.milestoneDot,
                      { backgroundColor: m.accent ? pal.accent : pal.muted },
                    ]}
                  />
                  <Text style={{ fontSize: 14, color: pal.ink }}>{m.label}</Text>
                </View>
                <Text style={{ fontSize: 13.5, fontWeight: '600', color: pal.muted, fontVariant: ['tabular-nums'] }}>
                  {m.val}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    );
  }

  if (state.tab === 'Insights') {
    const weekData = weeklyHistory.map((d, i) =>
      i === 6 ? { ...d, seconds: totals.totalSeconds } : d
    );
    const maxWeek = Math.max(...weekData.map((w) => w.seconds), 1);
    const recordedDays = weekData.filter((w) => w.recorded !== false);
    const avgWeek = recordedDays.reduce((sum, w) => sum + w.seconds, 0) / Math.max(1, recordedDays.length);
    const selectedDay = weekData[state.selectedWeekIndex] || weekData[6];
    const displayApps = apps.filter((a) => a.enabled || a.seconds > 0 || a.isKnownSocial);
    // Apple does not share per-app time, so iOS only has the week.
    const insightsTab = IS_IOS ? 'Week' : state.insightsTab;
    const allAppsTotal = Math.max(1, displayApps.reduce((sum, a) => sum + a.seconds, 0));

    return (
      <ScrollView contentContainerStyle={styles.scrollStack} showsVerticalScrollIndicator={false}>
        {!IS_IOS && (
          <View style={[styles.segmentControl, { backgroundColor: pal.surface, borderColor: pal.border }]}>
            {(['Week', 'Apps'] as const).map((t) => {
              const active = state.insightsTab === t;
              return (
                <Pressable
                  key={t}
                  style={[styles.segmentBtn, active && { backgroundColor: pal.surface2 }]}
                  onPress={() => onUpdate({ insightsTab: t })}
                >
                  <Text style={{ fontSize: 13.5, fontWeight: '600', color: active ? pal.ink : pal.muted }}>{t}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {insightsTab === 'Week' ? (
          <View style={[styles.card, { backgroundColor: pal.surface, borderColor: pal.border }]}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={{ fontSize: 12.5, color: pal.muted }}>{selectedDay.full}</Text>
                <Text style={{ fontSize: 36, fontWeight: '700', letterSpacing: -1.5, color: pal.ink, marginTop: 2 }}>
                  {selectedDay.recorded === false ? '—' : formatDuration(selectedDay.seconds)}
                </Text>
              </View>
              <View style={[styles.softPill, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: pal.muted }}>
                  Avg {formatDuration(avgWeek)}
                </Text>
              </View>
            </View>

            <View style={styles.weekBars}>
              {weekData.map((d, idx) => {
                const selected = idx === state.selectedWeekIndex;
                const barH = Math.max(14, Math.round((d.seconds / maxWeek) * 124));
                return (
                  <Pressable
                    key={idx}
                    style={styles.weekBarCol}
                    onPress={() => onUpdate({ selectedWeekIndex: idx })}
                  >
                    <View
                      style={[
                        styles.weekBarFill,
                        {
                          height: barH,
                          backgroundColor: selected ? pal.accent : idx === 6 ? pal.leaf2 : pal.track,
                        },
                      ]}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: selected ? '700' : '500',
                        color: selected ? pal.accent : pal.muted,
                        marginTop: 8,
                      }}
                    >
                      {d.day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.weekFooter, { borderTopColor: pal.border }]}>
              <Text style={{ fontSize: 12, color: pal.muted }}>
                {selectedDay.recorded === false
                  ? 'Nothing recorded'
                  : `${Math.min(96, Math.round((selectedDay.seconds / 86400) * 96))} leaves shed`}
              </Text>
              <Text style={{ fontSize: 12, color: pal.muted }}>
                {state.selectedWeekIndex === 6 && !IS_IOS ? `${totals.reels} reels · ${totals.shorts} shorts` : 'Daily total'}
              </Text>
            </View>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {displayApps.map((app) => {
              const pct = Math.min(100, Math.round((app.seconds / allAppsTotal) * 100));
              return (
                <Pressable
                  key={app.packageName}
                  style={[styles.card, { backgroundColor: pal.surface, borderColor: pal.border, padding: 14 }]}
                  onPress={() => onToggleApp(app.packageName)}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
                      <View style={[styles.appIconBox, { backgroundColor: pal.surface2, borderColor: pal.border }]}>
                        <AppIcon packageName={app.packageName} color={pal.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: pal.ink }}>
                          {app.name}{' '}
                          {!app.enabled && (
                            <Text style={{ fontSize: 11.5, color: pal.muted, fontWeight: '500' }}>(Paused)</Text>
                          )}
                        </Text>
                        <Text style={{ fontSize: 12, color: pal.muted }}>
                          {app.reels ? `${app.reels} reels` : app.shorts ? `${app.shorts} shorts` : app.mediaType}
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: pal.ink }}>
                        {formatDuration(app.seconds)}
                      </Text>
                      <Text style={{ fontSize: 11, color: pal.muted }}>{pct}%</Text>
                    </View>
                  </View>

                  <View style={[styles.progressTrack, { backgroundColor: pal.track }]}>
                    <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: pal.accent }]} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    );
  }

  // Widget Tab
  return (
    <ScrollView contentContainerStyle={styles.scrollStack} showsVerticalScrollIndicator={false}>
      <View style={[styles.segmentControl, { backgroundColor: pal.surface, borderColor: pal.border }]}>
        <Pressable
          style={[styles.segmentBtn, !state.widgetCompact && { backgroundColor: pal.surface2 }]}
          onPress={() => onUpdate({ widgetCompact: false })}
        >
          <Text style={{ fontSize: 13.5, fontWeight: '600', color: !state.widgetCompact ? pal.ink : pal.muted }}>
            Detailed (4x2)
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentBtn, state.widgetCompact && { backgroundColor: pal.surface2 }]}
          onPress={() => onUpdate({ widgetCompact: true })}
        >
          <Text style={{ fontSize: 13.5, fontWeight: '600', color: state.widgetCompact ? pal.ink : pal.muted }}>
            Compact (2x2)
          </Text>
        </Pressable>
      </View>

      <HomeScreenMock
        pal={pal}
        compact={state.widgetCompact}
        totalSeconds={totals.totalSeconds}
        leavesLeft={totals.leavesLeft}
        reels={totals.reels}
        shorts={totals.shorts}
      />

      <Pressable
        style={[styles.primaryBtn, { backgroundColor: pal.accent }]}
        onPress={() => {
          const ok = requestPinWidget(state.widgetCompact);
          onShowToast(
            ok
              ? `Pinning ${state.widgetCompact ? 'Compact 2x2' : 'Detailed 4x2'} widget…`
              : 'Long-press your Home Screen → Widgets → still. to add.'
          );
        }}
      >
        <Text style={[styles.primaryBtnText, { color: pal.onAccent }]}>Add Widget to Home Screen</Text>
      </Pressable>
    </ScrollView>
  );
}

/* ------------------------------------------------------------------ */
/* Widget studio: home-screen preview (wallpaper, clock, widget, apps, dock) */
/* ------------------------------------------------------------------ */
const HS_APPS: { id: HomeGlyphId; label: string; tint: 'a' | 'b' | 'c' | 'd' | 'e' }[] = [
  { id: 'photos', label: 'Photos', tint: 'a' },
  { id: 'maps', label: 'Maps', tint: 'b' },
  { id: 'notes', label: 'Notes', tint: 'c' },
  { id: 'music', label: 'Music', tint: 'd' },
];
const HS_DOCK: { id: HomeGlyphId; tint: 'a' | 'b' | 'c' | 'd' | 'e' }[] = [
  { id: 'phone', tint: 'a' },
  { id: 'messages', tint: 'c' },
  { id: 'browser', tint: 'b' },
  { id: 'camera', tint: 'e' },
];
const DISPLAY_FONT = 'Manrope_700Bold';

function useBoxSize() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (Math.abs(prev.w - width) < 0.5 && Math.abs(prev.h - height) < 0.5 ? prev : { w: width, h: height }));
  };
  return [size, onLayout] as const;
}

function HomeIcon({ id, tint, pal }: { id: HomeGlyphId; tint: 'a' | 'b' | 'c' | 'd' | 'e'; pal: ThemePalette }) {
  const color = pal.home.tints[tint];
  return (
    <View style={[styles.hsIcon, { backgroundColor: pal.home.tile, borderColor: pal.home.tileLine }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: 0.22 }]} />
      <HomeGlyph id={id} color={color} />
    </View>
  );
}

function HomeApp({ app, pal }: { app: (typeof HS_APPS)[number]; pal: ThemePalette }) {
  return (
    <View style={styles.hsApp}>
      <HomeIcon id={app.id} tint={app.tint} pal={pal} />
      <Text style={{ fontSize: 10, lineHeight: 12, color: pal.home.muted }}>{app.label}</Text>
    </View>
  );
}

interface WidgetData {
  pal: ThemePalette;
  totalSeconds: number;
  leavesLeft: number;
  reels: number;
  shorts: number;
}

function WidgetCard({ compact, pal, totalSeconds, leavesLeft, reels, shorts }: WidgetData & { compact: boolean }) {
  const [box, onLayout] = useBoxSize();
  const wt = pal.widget;
  const aliveSegs = Math.round(leavesLeft / 4);
  const cardStyle = [
    styles.osWidget,
    {
      backgroundColor: wt.card,
      borderColor: wt.cardBorder,
      boxShadow: pal.mode === 'dark' ? '0px 14px 30px rgba(0, 0, 0, 0.42)' : '0px 14px 30px rgba(52, 66, 44, 0.16)',
    },
  ];

  if (compact) {
    const treeWidth = box.w * 0.59;
    return (
      <View style={[cardStyle, styles.osWidgetCompact]} onLayout={onLayout}>
        <View style={styles.osArt} pointerEvents="none">
          <WidgetTreePreviewSVG
            leavesLeft={leavesLeft}
            pal={pal}
            width={box.w}
            height={box.h}
            treeWidth={treeWidth}
            treeLeft={box.w - treeWidth - 6}
            halo={false}
          />
        </View>
        <View style={[styles.osHead, styles.osAbove]}>
          <Text style={[styles.osBrand, { color: pal.accent, fontSize: 16, lineHeight: 18 }]}>still.</Text>
          <Text style={[styles.osTag, { color: pal.muted }]}>Today</Text>
        </View>
        <View style={styles.osAbove}>
          <Text style={[styles.osNum, { color: pal.ink, fontSize: 25, lineHeight: 27, letterSpacing: -1 }]} numberOfLines={1}>
            {totalSeconds.toLocaleString()}
          </Text>
          <Text style={{ fontSize: 10.5, lineHeight: 14, marginTop: 2, color: pal.muted }}>seconds wasted</Text>
        </View>
        <Text style={[styles.osLeaves, styles.osAbove, { left: 17, bottom: 6, color: wt.onSoilMuted }]} numberOfLines={1}>
          <Text style={{ color: wt.onSoil, fontWeight: '700' }}>{leavesLeft}</Text> / 96 leaves
        </Text>
      </View>
    );
  }

  return (
    <View style={[cardStyle, styles.osWidgetDetailed]} onLayout={onLayout}>
      <View style={styles.osArt} pointerEvents="none">
        <WidgetTreePreviewSVG leavesLeft={leavesLeft} pal={pal} width={box.w} height={box.h} treeWidth={112} treeLeft={14} />
      </View>
      <Text
        style={[styles.osLeaves, { left: 14, width: 112, bottom: 6, textAlign: 'center', color: wt.onSoilMuted }]}
        numberOfLines={1}
      >
        <Text style={{ color: wt.onSoil, fontWeight: '700' }}>{leavesLeft}</Text> / 96 leaves left
      </Text>

      <View style={styles.osHead}>
        <Text style={[styles.osBrand, { color: pal.accent }]}>still.</Text>
        <Text style={[styles.osTag, { color: pal.muted }]} numberOfLines={1}>
          Today · {formatDuration(totalSeconds)}
        </Text>
      </View>
      <View>
        <Text style={[styles.osNum, { color: pal.ink }]} numberOfLines={1}>
          {totalSeconds.toLocaleString()}
        </Text>
        <Text style={{ fontSize: 11.5, lineHeight: 15, marginTop: 3, color: pal.muted }}>seconds wasted today</Text>
      </View>
      <View style={styles.osVitality}>
        {Array.from({ length: 24 }, (_, i) => (
          <View key={i} style={[styles.osVitalitySeg, { backgroundColor: i < aliveSegs ? pal.accent : wt.goldTrack }]} />
        ))}
      </View>
      {/* Foot row is exactly the soil strip: reels / shorts read as labels planted in the soil */}
      <View style={styles.osFoot}>
        <Text style={[styles.osFootText, { color: wt.onSoilMuted }]}>
          <Text style={{ color: wt.onSoil, fontWeight: '700' }}>{reels}</Text> reels
        </Text>
        <Text style={[styles.osFootText, { color: wt.onSoilMuted }]}>
          <Text style={{ color: wt.onSoil, fontWeight: '700' }}>{shorts}</Text> shorts
        </Text>
      </View>
    </View>
  );
}

function HomeScreenMock({ compact, ...data }: WidgetData & { compact: boolean }) {
  const { pal } = data;
  const hs = pal.home;
  const [box, onLayout] = useBoxSize();
  const now = new Date();
  const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const hillsH = box.h * 0.44;

  return (
    <View
      style={[styles.homeMock, { borderColor: pal.border, backgroundColor: hs.skyBottom }]}
      onLayout={onLayout}
      accessibilityLabel="Pixel Home Screen Preview"
    >
      {box.w > 0 && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={box.w} height={box.h}>
            <Defs>
              <LinearGradient id="hsSky" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={hs.skyTop} />
                <Stop offset="1" stopColor={hs.skyBottom} />
              </LinearGradient>
              <RadialGradient id="hsGlowA" cx="0.12" cy="0" rx="1.2" ry="0.7" fx="0.12" fy="0" gradientUnits="objectBoundingBox">
                <Stop offset="0" stopColor={hs.glowA} stopOpacity={1} />
                <Stop offset="0.62" stopColor={hs.glowA} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="hsGlowB" cx="1" cy="0.18" rx="0.9" ry="0.6" fx="1" fy="0.18" gradientUnits="objectBoundingBox">
                <Stop offset="0" stopColor={hs.glowB} stopOpacity={1} />
                <Stop offset="0.6" stopColor={hs.glowB} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width={box.w} height={box.h} fill="url(#hsSky)" />
            <Rect width={box.w} height={box.h} fill="url(#hsGlowB)" />
            <Rect width={box.w} height={box.h} fill="url(#hsGlowA)" />
          </Svg>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: hillsH }}>
            <Svg width={box.w} height={hillsH} viewBox="0 0 360 150" preserveAspectRatio="none">
              <Path d="M0 78C60 46 120 44 190 70C250 92 300 84 360 54V150H0Z" fill={hs.hill1} />
              <Path d="M0 112C70 82 150 88 220 108C280 124 320 118 360 100V150H0Z" fill={hs.hill2} />
            </Svg>
          </View>
        </View>
      )}

      <View style={styles.hsClock}>
        <Text style={[styles.hsTime, { color: hs.ink }]}>{time}</Text>
        <Text style={{ fontSize: 12, color: hs.muted }}>{date}</Text>
      </View>

      {compact ? (
        <View style={styles.hsRow}>
          <View style={{ flex: 1 }}>
            <WidgetCard compact {...data} />
          </View>
          <View style={styles.hsAppQuad}>
            <View style={styles.hsRow}>
              <HomeApp app={HS_APPS[0]} pal={pal} />
              <HomeApp app={HS_APPS[1]} pal={pal} />
            </View>
            <View style={styles.hsRow}>
              <HomeApp app={HS_APPS[2]} pal={pal} />
              <HomeApp app={HS_APPS[3]} pal={pal} />
            </View>
          </View>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <WidgetCard compact={false} {...data} />
          <View style={styles.hsRow}>
            {HS_APPS.map((app) => (
              <HomeApp key={app.id} app={app} pal={pal} />
            ))}
          </View>
        </View>
      )}

      <View style={[styles.hsDock, { backgroundColor: hs.tile, borderColor: hs.tileLine }]}>
        {HS_DOCK.map((app) => (
          <View key={app.id} style={{ flex: 1, alignItems: 'center' }}>
            <HomeIcon id={app.id} tint={app.tint} pal={pal} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  todayLayout: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 92,
    justifyContent: 'space-between',
  },
  timerBlock: {
    alignItems: 'center',
    paddingTop: 10,
  },
  timerText: {
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
  },
  timerUnit: {
    fontSize: 22,
    fontWeight: '500',
  },
  sublineRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  softPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  softPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricPair: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
  },
  metricTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -1,
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  scrollStack: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 106,
    gap: 12,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },
  heroNum: {
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  lifeSegments: {
    flexDirection: 'row',
    gap: 2.5,
    marginTop: 16,
    marginBottom: 10,
  },
  lifeSegment: {
    flex: 1,
    height: 10,
    borderRadius: 3,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  milestoneDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  segmentControl: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 155,
    marginTop: 18,
    paddingHorizontal: 4,
  },
  weekBarCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  weekBarFill: {
    width: 24,
    borderRadius: 8,
  },
  weekFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  appIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  homeMock: {
    borderRadius: 30,
    borderWidth: 1,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 14,
    overflow: 'hidden',
  },
  hsClock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 4,
  },
  hsTime: {
    fontFamily: DISPLAY_FONT,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  hsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hsAppQuad: {
    flex: 1,
    gap: 12,
    justifyContent: 'center',
  },
  hsApp: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  hsIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hsDock: {
    flexDirection: 'row',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 24,
    borderWidth: 1,
  },
  osWidget: {
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
  },
  // Detailed 4x2: tree column left (112px art -> 24px soil strip), readout right
  osWidgetDetailed: {
    minHeight: 142,
    paddingTop: 18,
    paddingRight: 20,
    paddingLeft: 134,
    gap: 9,
  },
  // Compact 2x2: readout top-left, tree rooted bottom-right
  osWidgetCompact: {
    aspectRatio: 1,
    paddingTop: 16,
    paddingHorizontal: 17,
    gap: 7,
  },
  osAbove: {
    zIndex: 1,
  },
  osArt: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  },
  osHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  osBrand: {
    fontFamily: DISPLAY_FONT,
    fontSize: 18,
    lineHeight: 20,
    letterSpacing: -1,
    includeFontPadding: false,
  },
  osTag: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  osNum: {
    fontFamily: DISPLAY_FONT,
    fontSize: 34,
    lineHeight: 36,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
  osLeaves: {
    position: 'absolute',
    fontSize: 10.5,
    lineHeight: 13.5,
    fontVariant: ['tabular-nums'],
  },
  osVitality: {
    flexDirection: 'row',
    gap: 2,
  },
  osVitalitySeg: {
    flex: 1,
    height: 6,
    borderRadius: 2,
  },
  osFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    height: 24,
    marginTop: 1,
  },
  osFootText: {
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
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
});
