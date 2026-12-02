import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ReelActionIcon } from './Icons';

interface ReelSlide {
  bgTop: string;
  bgMid: string;
  bgBot: string;
  orbColor: string;
  accentTint: string;
  handle: string;
  caption: string;
  audio: string;
  likes: string;
  comments: string;
}

const REELS: ReelSlide[] = [
  {
    bgTop: '#1d162b',
    bgMid: '#372852',
    bgBot: '#100d17',
    orbColor: 'rgba(181, 201, 159, 0.14)',
    accentTint: '#8e6bd6',
    handle: '@wander.days',
    caption: 'Late train through the misty valley — kept my phone in my pocket.',
    audio: 'Original audio · wander.days',
    likes: '18.4K',
    comments: '312',
  },
  {
    bgTop: '#122934',
    bgMid: '#1f4959',
    bgBot: '#0c151a',
    orbColor: 'rgba(227, 200, 120, 0.15)',
    accentTint: '#59a6be',
    handle: '@slowkitchen',
    caption: 'Morning pour-over & rain on the windowpane before checking messages.',
    audio: 'Rainy Morning · Lo-fi Session',
    likes: '42.1K',
    comments: '684',
  },
  {
    bgTop: '#322316',
    bgMid: '#553a24',
    bgBot: '#140f0a',
    orbColor: 'rgba(232, 198, 106, 0.18)',
    accentTint: '#d6995c',
    handle: '@northlight',
    caption: 'Golden hour walk under the oaks. One scroll turns into twenty.',
    audio: 'Quiet Pines · Ambient',
    likes: '9.7K',
    comments: '149',
  },
  {
    bgTop: '#1d162b',
    bgMid: '#372852',
    bgBot: '#100d17',
    orbColor: 'rgba(181, 201, 159, 0.14)',
    accentTint: '#8e6bd6',
    handle: '@wander.days',
    caption: 'Late train through the misty valley — kept my phone in my pocket.',
    audio: 'Original audio · wander.days',
    likes: '18.4K',
    comments: '312',
  },
];

export interface FullScreenReelsPreviewProps {
  /** Camera-dot pill switch: sample pill shows when on. */
  pillOn: boolean;
  /** Reels & Shorts +1 switch: sample pill pulses +1 reel on every swipe when on. */
  countOn: boolean;
  /** Whether the permission sheet is currently visible at the bottom. */
  controlsVisible: boolean;
  /** Allow tapping to show controls early while watching. */
  onRevealControls: () => void;
}

/**
 * Full-screen realistic Instagram Reels demonstration with a live Camera-Dot Pill at the top.
 * Measures its exact viewport height so each swipe snaps cleanly edge-to-edge without black seams,
 * and reveals the bottom permission sheet only after the swipe -> +1 pill flow is seen.
 */
export function FullScreenReelsPreview({
  pillOn,
  countOn,
  controlsVisible,
  onRevealControls,
}: FullScreenReelsPreviewProps) {
  const { height: winH } = useWindowDimensions();
  const [pageH, setPageH] = useState(Math.round(winH));
  const [activeIdx, setActiveIdx] = useState(0);
  const scroll = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const overlayFade = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(0.15)).current;
  const [expanded, setExpanded] = useState(false);
  const [reelCount, setReelCount] = useState(8);
  const userInteractedRef = useRef(false);

  // Auto-demonstrate tap-to-enlarge stats card once after first reel swipe, before drawer opens
  useEffect(() => {
    if (!pillOn) {
      setExpanded(false);
      return;
    }
    userInteractedRef.current = false;
    const openTimer = setTimeout(() => {
      if (!userInteractedRef.current) setExpanded(true);
    }, 2300);
    const closeTimer = setTimeout(() => {
      if (!userInteractedRef.current) setExpanded(false);
    }, 4200);
    return () => {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
    };
  }, [pillOn]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 100 && Math.abs(h - pageH) > 2) {
      setPageH(h);
    }
  };

  useEffect(() => {
    if (pageH <= 0) return;
    let active = true;
    let swipeTimers: ReturnType<typeof setTimeout>[] = [];

    const swipeTo = (targetIdx: number, holdMs: number) =>
      Animated.sequence([
        Animated.delay(holdMs),
        Animated.parallel([
          Animated.timing(scroll, {
            toValue: -targetIdx * pageH,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(overlayFade, { toValue: 0.25, duration: 140, useNativeDriver: true }),
            Animated.timing(overlayFade, { toValue: 1, duration: 220, useNativeDriver: true }),
          ]),
          Animated.timing(pulse, { toValue: 1, duration: 160, useNativeDriver: true }),
        ]),
        Animated.delay(950),
        Animated.timing(pulse, { toValue: 0, duration: 260, useNativeDriver: true }),
      ]);

    const scheduleCaptionsAndCounts = () => {
      swipeTimers.forEach(clearTimeout);
      swipeTimers = [];
      setActiveIdx(0);
      progress.setValue(0.08);
      Animated.timing(progress, { toValue: 0.92, duration: 1200, useNativeDriver: false }).start();

      // Swipe 1 happens at 1200ms
      swipeTimers.push(
        setTimeout(() => {
          if (!active) return;
          setActiveIdx(1);
          if (countOn) setReelCount((c) => (c > 24 ? 8 : c + 1));
          progress.setValue(0.08);
          Animated.timing(progress, { toValue: 0.92, duration: 2200, useNativeDriver: false }).start();
        }, 1250),
      );

      // Swipe 2 happens around 1200 + 340 + 950 + 260 + 1100 = 3850ms
      swipeTimers.push(
        setTimeout(() => {
          if (!active) return;
          setActiveIdx(2);
          if (countOn) setReelCount((c) => (c > 24 ? 8 : c + 1));
          progress.setValue(0.08);
          Animated.timing(progress, { toValue: 0.92, duration: 2200, useNativeDriver: false }).start();
        }, 3900),
      );

      // Swipe 3 wraps back smoothly
      swipeTimers.push(
        setTimeout(() => {
          if (!active) return;
          setActiveIdx(0);
          if (countOn) setReelCount((c) => (c > 24 ? 8 : c + 1));
        }, 6550),
      );
    };

    const runLoop = () => {
      if (!active) return;
      scroll.setValue(0);
      pulse.setValue(0);
      scheduleCaptionsAndCounts();
      Animated.sequence([
        swipeTo(1, 1200),
        swipeTo(2, 1100),
        swipeTo(3, 1100),
      ]).start(({ finished }) => {
        if (finished && active) {
          runLoop();
        }
      });
    };

    runLoop();
    return () => {
      active = false;
      swipeTimers.forEach(clearTimeout);
      scroll.stopAnimation();
      pulse.stopAnimation();
      overlayFade.stopAnimation();
      progress.stopAnimation();
    };
  }, [pageH, countOn, overlayFade, progress, pulse, scroll]);

  useEffect(() => {
    if (!expanded) return;
    const t = setTimeout(() => setExpanded(false), 5000);
    return () => clearTimeout(t);
  }, [expanded]);

  useEffect(() => {
    if (!pillOn) setExpanded(false);
  }, [pillOn]);

  const item = REELS[activeIdx % 3];
  const calm = countOn ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) : 1;
  const bottomAnchor = controlsVisible ? 306 : 92;

  return (
    <View style={styles.root} onLayout={handleLayout}>
      {/* Full-screen vertical Reels video layer (exact viewport height per page) */}
      <Animated.View style={{ transform: [{ translateY: scroll }] }}>
        {REELS.map((slide, idx) => (
          <View key={idx} style={[styles.reelPage, { height: pageH, backgroundColor: slide.bgBot }]}>
            <View style={[styles.glowTop, { backgroundColor: slide.bgTop }]} />
            <View style={[styles.glowMid, { backgroundColor: slide.bgMid }]} />
            <View style={[styles.orbCenter, { backgroundColor: slide.orbColor }]} />
            <View style={[styles.horizonBar, { backgroundColor: slide.accentTint }]} />
            <View style={styles.vignetteBottom} />
          </View>
        ))}
      </Animated.View>

      {/* Subtle top dark scrim so camera pill & Reels header read cleanly */}
      <View style={styles.topScrim} pointerEvents="none" />

      {/* Instagram Reels top chrome */}
      <View style={styles.igHeader} pointerEvents="none">
        <Text style={styles.igTitle}>Reels</Text>
        <View style={styles.sampleBadge}>
          <Text style={styles.sampleBadgeText}>Live preview</Text>
        </View>
        <ReelActionIcon id="camera" color="#ffffff" size={22} />
      </View>

      {/* Sample Camera-Dot Pill hugging top cutout */}
      <View style={styles.pillWrap} pointerEvents="box-none">
        <View style={styles.simCameraDot} pointerEvents="none" />
        {pillOn ? (
          <Pressable
            style={styles.pill}
            onPress={() => {
              userInteractedRef.current = true;
              setExpanded((v) => !v);
            }}
            accessibilityRole="button"
            accessibilityLabel="Sample camera-dot pill. Tap to preview stats card."
            hitSlop={10}
          >
            {countOn ? <Animated.View style={[styles.pillGold, { opacity: pulse }]} /> : null}
            <View style={styles.wing}>
              <Animated.Text style={[styles.pillText, { color: '#d8eab8', opacity: calm }]}>12m 18s</Animated.Text>
              {countOn ? (
                <Animated.Text style={[styles.pillText, styles.pillTextOver, { color: '#f2d67c', opacity: pulse }]}>
                  +1 reel
                </Animated.Text>
              ) : null}
            </View>
            <View style={styles.cameraGap} />
            <View style={styles.wing}>
              <Animated.Text style={[styles.pillText, { color: '#f2d67c', opacity: calm }]}>89 leaves</Animated.Text>
              {countOn ? (
                <Animated.Text style={[styles.pillText, styles.pillTextOver, { color: '#f2d67c', opacity: pulse }]}>
                  {reelCount} reels
                </Animated.Text>
              ) : null}
            </View>
          </Pressable>
        ) : null}
      </View>

      {/* Expandable sample card when user taps the camera-dot pill */}
      {expanded && pillOn ? (
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <View style={styles.cardDot} />
            <Text style={styles.cardApp}>Instagram · sample</Text>
            <Pressable onPress={() => setExpanded(false)} hitSlop={8}>
              <Text style={styles.cardClose}>Tap outside</Text>
            </Pressable>
          </View>
          <View style={styles.cardStat}>
            <Text style={styles.cardTime}>12m 18s</Text>
            <Text style={styles.cardLeaves}>89 / 96 leaves left</Text>
          </View>
          <View style={styles.cardBar}>
            {Array.from({ length: 16 }, (_, i) => (
              <View
                key={i}
                style={[styles.cardSeg, { backgroundColor: i < 14 ? '#9ab67e' : '#3a3425' }]}
              />
            ))}
          </View>
          <Text style={styles.cardMedia}>
            {countOn ? `${reelCount} reels · 0 shorts today` : 'Reels counter off'}
          </Text>
        </View>
      ) : null}

      {/* Persistent Instagram Reels engagement rail (anchored cleanly above banner / drawer) */}
      <Animated.View style={[styles.actionRail, { bottom: bottomAnchor + 6, opacity: overlayFade }]} pointerEvents="none">
        <View style={styles.actionItem}>
          <ReelActionIcon id="heart" color="#f3697a" size={27} />
          <Text style={styles.actionNum}>{item.likes}</Text>
        </View>
        <View style={styles.actionItem}>
          <ReelActionIcon id="comment" color="#ffffff" size={25} />
          <Text style={styles.actionNum}>{item.comments}</Text>
        </View>
        <View style={styles.actionItem}>
          <ReelActionIcon id="share" color="#ffffff" size={25} />
          <Text style={styles.actionNum}>Share</Text>
        </View>
        <View style={styles.actionItem}>
          <ReelActionIcon id="bookmark" color="#ffffff" size={22} />
        </View>
      </Animated.View>

      {/* Persistent Instagram Reel creator, caption & audio row */}
      <Animated.View style={[styles.reelMeta, { bottom: bottomAnchor, opacity: overlayFade }]} pointerEvents="none">
        <View style={styles.authorRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.handle.slice(1, 2).toUpperCase()}</Text>
          </View>
          <Text style={styles.handle}>{item.handle}</Text>
          <View style={styles.followPill}>
            <Text style={styles.followText}>Follow</Text>
          </View>
        </View>
        <Text style={styles.caption} numberOfLines={2}>
          {item.caption}
        </Text>
        <View style={styles.audioRow}>
          <ReelActionIcon id="music" color="rgba(255,255,255,0.85)" size={13} />
          <Text style={styles.audioText} numberOfLines={1}>
            {item.audio}
          </Text>
        </View>
      </Animated.View>

      {/* Subtle Reel playback hairline */}
      <View style={[styles.progressTrack, { bottom: bottomAnchor - 14 }]} pointerEvents="none">
        <Animated.View
          style={[
            styles.progressFill,
            {
              width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            },
          ]}
        />
      </View>

      {/* Hint before permission sheet slides up */}
      {!controlsVisible ? (
        <Pressable style={styles.watchBanner} onPress={onRevealControls}>
          <Text style={styles.watchText}>
            {pillOn
              ? 'Watch the pill track reels above · Tap to set up'
              : 'Preview paused · Tap to enable pill'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0c0f0c',
    overflow: 'hidden',
  },
  reelPage: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  glowTop: {
    position: 'absolute',
    width: 460,
    height: 460,
    borderRadius: 230,
    top: -100,
    left: -90,
    opacity: 0.9,
  },
  glowMid: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    right: -110,
    top: '24%',
    opacity: 0.85,
  },
  orbCenter: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    alignSelf: 'center',
    top: '32%',
  },
  horizonBar: {
    position: 'absolute',
    left: '16%',
    right: '16%',
    top: '46%',
    height: 2,
    opacity: 0.14,
    borderRadius: 1,
  },
  vignetteBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '48%',
    backgroundColor: 'rgba(6, 8, 6, 0.42)',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 112,
    backgroundColor: 'rgba(8, 10, 8, 0.55)',
  },
  igHeader: {
    position: 'absolute',
    top: 56,
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 18,
  },
  igTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.4,
  },
  sampleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(17, 22, 17, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(181, 201, 159, 0.4)',
  },
  sampleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#b5c99f',
  },
  actionRail: {
    position: 'absolute',
    right: 14,
    alignItems: 'center',
    gap: 18,
    zIndex: 16,
  },
  actionItem: {
    alignItems: 'center',
    gap: 4,
  },
  actionNum: {
    fontSize: 11.5,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.92)',
  },
  reelMeta: {
    position: 'absolute',
    left: 16,
    right: 78,
    gap: 8,
    zIndex: 16,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(181, 201, 159, 0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  handle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  followPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  followText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#ffffff',
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.92)',
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  audioText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  progressTrack: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    zIndex: 16,
  },
  progressFill: {
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  pillWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 12,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  simCameraDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#2a2f2a',
    zIndex: 27,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 31,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#1e271d',
    borderWidth: 1.5,
    borderColor: 'rgba(198, 224, 150, 0.92)',
    shadowColor: '#b5c99f',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 10,
  },
  pillGold: {
    ...StyleSheet.absoluteFillObject,
    margin: -1.5,
    borderRadius: 16,
    borderWidth: 1.75,
    borderColor: '#f2d67c',
  },
  wing: {
    width: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraGap: {
    width: 24,
  },
  pillText: {
    fontSize: 11.5,
    lineHeight: 14,
    fontWeight: '700',
    includeFontPadding: false,
  },
  pillTextOver: {
    position: 'absolute',
  },
  card: {
    position: 'absolute',
    top: 52,
    alignSelf: 'center',
    width: 256,
    padding: 13,
    borderRadius: 18,
    backgroundColor: '#131913',
    borderWidth: 1,
    borderColor: 'rgba(181, 201, 159, 0.42)',
    zIndex: 35,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#b5c99f',
  },
  cardApp: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#eff1e9',
  },
  cardClose: {
    fontSize: 11,
    color: '#a9b5a4',
  },
  cardStat: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  cardTime: {
    fontSize: 22,
    fontWeight: '700',
    color: '#eff1e9',
  },
  cardLeaves: {
    fontSize: 11.5,
    color: '#a9b5a4',
  },
  cardBar: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 8,
  },
  cardSeg: {
    flex: 1,
    height: 5,
    borderRadius: 2.5,
  },
  cardMedia: {
    fontSize: 11.5,
    color: '#cfd6c8',
    marginTop: 8,
  },
  watchBanner: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(17, 22, 17, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(181, 201, 159, 0.38)',
    zIndex: 20,
  },
  watchText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#eff1e9',
  },
});
