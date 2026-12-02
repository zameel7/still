import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { ThemePalette } from '../theme/tokens';
import { BOTANICAL_ENGINE_SOURCE } from './botanicalEngineSource';

export type BotanicalCue = 'plant' | 'water' | null;
/** One-shot moments inside a cue, posted by the engine as they happen on screen. */
export type BotanicalBeat = 'seed-impact' | 'pour-start' | 'tree-grown';

export interface BotanicalStageProps {
  pal: ThemePalette;
  growth: number; // 0..1
  shedCount: number; // 0..96
  cue?: BotanicalCue;
  cueKey?: number; // increment to trigger a new cue
  groundYRatio?: number; // e.g. 0.72
  topYRatio?: number; // e.g. 0.14
  opacity?: number;
  animate?: boolean;
  paused?: boolean;
  nextLeaf?: number; // 0..1 progress toward the next shed leaf (it yellows + trembles)
  onBeat?: (beat: BotanicalBeat) => void;
}

/**
 * The botanical scene is the prototype's canvas engine (prototype/illustrations.js), bundled as a
 * string and run inside a transparent, fully offline WebView. Drawing and the 60fps loop live in the
 * WebView's own renderer, so React re-renders on the JS thread never stutter the animation.
 * React only posts small state patches (growth / shed / cue / layout band) when a prop changes.
 */
const STAGE_HTML = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: transparent; overflow: hidden; }
  * { -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }
  #stage { position: absolute; left: 0; top: 0; right: 0; bottom: 0; overflow: hidden; opacity: 0; transition: opacity 420ms ease; }
  .botanical-stage { position: relative; width: 100%; height: 100%; overflow: hidden; }
  .botanical-canvas { width: 100%; height: 100%; display: block; }
</style>
</head>
<body>
<div id="stage"></div>
<script>${BOTANICAL_ENGINE_SOURCE}</script>
<script>
(function () {
  var stage = document.getElementById('stage');
  var pending = null;
  var sceneN = 0;
  var lastKey = null;
  var lastGrowth = null;
  var wasPaused = false;
  var post = function (msg) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  };

  function apply(o) {
    if (o.paused) {
      stage.style.opacity = '0';
      syncBotanicalStage(stage, { paused: true });
      wasPaused = true;
      return;
    }
    var H = window.innerHeight;
    if (H < 20) { pending = o; return; }
    pending = null;
    // A new layout band / dim level / big growth jump means a new screen: the engine then eases
    // with its slower "scene" spring instead of the quick year-ruler nudge.
    var key = o.groundY + '|' + o.topY + '|' + (o.opacity < 0.5 ? 'dim' : 'full');
    if (wasPaused || (lastKey !== null && (key !== lastKey || Math.abs(o.growth - lastGrowth) > 0.12))) sceneN++;
    wasPaused = false;
    lastKey = key;
    lastGrowth = o.growth;
    syncBotanicalStage(stage, {
      scene: 's' + sceneN,
      cue: o.cue || null,
      theme: o.theme,
      animate: o.animate,
      growth: o.growth,
      shedCount: o.shedCount,
      nextLeaf: o.nextLeaf || 0,
      groundPx: H * o.groundY,
      topPx: H * o.topY
    });
    stage.style.opacity = String(o.opacity);
  }

  window.__stillSync = apply;
  window.__stillBeat = function (name) { post({ type: 'beat', name: name }); };
  window.addEventListener('resize', function () { if (pending) apply(pending); });

  // Optional frame-time probe (enabled from React for profiling only)
  window.__stillPerf = function (on) {
    if (!on || window.__perfOn) return;
    window.__perfOn = true;
    var last = performance.now(), n = 0, worst = 0, slow = 0, t0 = last;
    var tick = function (now) {
      var d = now - last; last = now; n++;
      if (d > worst) worst = d;
      if (d > 20) slow++;
      if (now - t0 >= 2000) {
        post({ type: 'perf', fps: Math.round((n * 1000) / (now - t0)), worstMs: Math.round(worst * 10) / 10, slowFrames: slow });
        n = 0; worst = 0; slow = 0; t0 = now;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  post({ type: 'ready' });
})();
</script>
</body>
</html>`;

const STAGE_SOURCE = { html: STAGE_HTML };
const ORIGIN_WHITELIST = ['*'];
const PERF_PROBE = false;

export function BotanicalStage({
  pal,
  growth,
  shedCount,
  cue = null,
  cueKey = 0,
  groundYRatio = 0.7,
  topYRatio = 0.14,
  opacity = 1,
  animate = true,
  paused = false,
  nextLeaf = 0,
  onBeat,
}: BotanicalStageProps) {
  const webRef = useRef<WebView>(null);
  const readyRef = useRef(false);
  const sentCueKeyRef = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const onBeatRef = useRef(onBeat);
  onBeatRef.current = onBeat;

  // Everything except the one-shot cue; only re-sent when a value really changes.
  const base = useMemo(
    () =>
      JSON.stringify({
        theme: pal.mode,
        growth: Math.round(growth * 10000) / 10000,
        shedCount: Math.round(shedCount),
        groundY: groundYRatio,
        topY: topYRatio,
        opacity,
        animate,
        paused,
        nextLeaf: Math.round(nextLeaf * 100) / 100,
      }),
    [pal.mode, growth, shedCount, groundYRatio, topYRatio, opacity, animate, paused, nextLeaf]
  );

  const latest = useRef({ base, cue, cueKey });
  latest.current = { base, cue, cueKey };

  const flush = useCallback(() => {
    if (!readyRef.current || !webRef.current) return;
    const cur = latest.current;
    // A cue fires exactly once per cueKey; every other update carries no cue so it keeps playing.
    const fireCue = cur.cue && cur.cueKey !== sentCueKeyRef.current ? cur.cue : null;
    sentCueKeyRef.current = cur.cueKey;
    const payload = fireCue ? `${cur.base.slice(0, -1)},"cue":"${fireCue}"}` : cur.base;
    webRef.current.injectJavaScript(`window.__stillSync&&window.__stillSync(${payload});true;`);
  }, []);

  useEffect(() => {
    flush();
  }, [base, cue, cueKey, flush]);

  const onMessage = useCallback(
    (e: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(e.nativeEvent.data);
        if (msg.type === 'ready') {
          readyRef.current = true;
          sentCueKeyRef.current = null;
          if (PERF_PROBE) webRef.current?.injectJavaScript('window.__stillPerf(true);true;');
          flush();
          setReady(true);
        } else if (msg.type === 'beat') {
          onBeatRef.current?.(msg.name as BotanicalBeat);
        } else if (msg.type === 'perf') {
          console.log(`[still-stage] fps=${msg.fps} worst=${msg.worstMs}ms slow=${msg.slowFrames}`);
        }
      } catch {
        // ignore malformed messages
      }
    },
    [flush]
  );

  return (
    <View style={[StyleSheet.absoluteFill, styles.wrap, !ready && styles.hidden]} pointerEvents="none">
      <WebView
        ref={webRef}
        source={STAGE_SOURCE}
        originWhitelist={ORIGIN_WHITELIST}
        onMessage={onMessage}
        style={styles.web}
        containerStyle={styles.web}
        javaScriptEnabled
        domStorageEnabled={false}
        scrollEnabled={false}
        overScrollMode="never"
        bounces={false}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        setBuiltInZoomControls={false}
        textZoom={100}
        cacheEnabled={false}
        androidLayerType="hardware"
        focusable={false}
        importantForAccessibility="no-hide-descendants"
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'transparent',
  },
  hidden: {
    opacity: 0,
  },
  web: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
