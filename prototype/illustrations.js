// Botanical illustration + animation engine and icon set for `still.`
//
// One crisp, vector-style <canvas> scene (DPR aware) that tells the whole story:
//   seed drop -> tender shoot -> watering can pour -> lush tree -> mature crown -> shed leaves.
// Every shape is sculpted from bezier ribbons / lobed masses (no blurry stamps) and
// re-coloured live for Dark (#171b17) and Light (#f4f5ee) canvases.

export const LEAF_COLORS = ['#bbcf90', '#9dbb75', '#cedba8', '#859d62'];

const TAU = Math.PI * 2;
const SHED_TOTAL = 96;

/* ------------------------------------------------------------------ */
/* Math + easing                                                      */
/* ------------------------------------------------------------------ */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a || 1e-4));
  return t * t * (3 - 2 * t);
};
const ease = {
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inQuad: (t) => t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inCubic: (t) => t * t * t,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
};

function seeded(index, salt = 1) {
  const x = Math.sin((index + 1) * 19.31 + salt * 73.17) * 43758.5453;
  return x - Math.floor(x);
}

function mulberry32(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rgbCache = new Map();
function hexToRgb(hex) {
  let c = rgbCache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache.set(hex, c);
  }
  return c;
}
function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const k = clamp(t);
  return `rgb(${Math.round(lerp(ca[0], cb[0], k))},${Math.round(lerp(ca[1], cb[1], k))},${Math.round(lerp(ca[2], cb[2], k))})`;
}

function cubicPt(c, t) {
  const m = 1 - t;
  const a = m * m * m;
  const b = 3 * m * m * t;
  const d = 3 * m * t * t;
  const e = t * t * t;
  return {
    x: a * c[0].x + b * c[1].x + d * c[2].x + e * c[3].x,
    y: a * c[0].y + b * c[1].y + d * c[2].y + e * c[3].y,
  };
}
function cubicTan(c, t) {
  const m = 1 - t;
  const x = 3 * m * m * (c[1].x - c[0].x) + 6 * m * t * (c[2].x - c[1].x) + 3 * t * t * (c[3].x - c[2].x);
  const y = 3 * m * m * (c[1].y - c[0].y) + 6 * m * t * (c[2].y - c[1].y) + 3 * t * t * (c[3].y - c[2].y);
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}

/* ------------------------------------------------------------------ */
/* Palettes                                                           */
/* ------------------------------------------------------------------ */
const PALETTES = {
  dark: {
    haloA: 'rgba(170, 206, 148, 0.2)',
    haloB: 'rgba(124, 164, 112, 0.07)',
    haloC: 'rgba(124, 164, 112, 0)',
    bloom: '190, 222, 160',
    foliage: ['#1f3626', '#2c4a2e', '#3f6638', '#598546', '#7ea65a', '#abc97a'],
    leafFresh: ['#8db863', '#a8cc79', '#c6e096'],
    leafRib: 'rgba(38, 66, 34, 0.55)',
    leafShadow: 'rgba(8, 14, 8, 0.34)',
    leafDry: ['#d8b45e', '#c9944c', '#e3c878'],
    leafDryRib: 'rgba(96, 62, 24, 0.55)',
    bark: '#6b5442',
    barkShade: '#43332a',
    barkLight: '#96795f',
    barkLine: 'rgba(36, 25, 18, 0.5)',
    stem: '#79a556',
    stemShade: '#557d40',
    stemLight: '#a8cf7c',
    sproutLeaf: '#6f9f50',
    sproutLeafLight: '#9bc873',
    sproutRib: 'rgba(42, 72, 36, 0.6)',
    soilTop: '#4b3a2d',
    soilMid: '#34281f',
    soilDeep: '#1e1814',
    soilRim: '#7a604a',
    soilLine: 'rgba(12, 8, 6, 0.3)',
    pebbleLight: '#6c5747',
    pebbleDark: '#241c17',
    moss: '#3f5c33',
    mossLight: '#5f8646',
    grass: '#6d974d',
    grassDark: '#47693a',
    seed: '#b98a56',
    seedShade: '#7c5532',
    seedLight: '#e6c08e',
    water: '#a9dcec',
    waterCore: '#f1fbff',
    sparkle: '#ffffff',
    ripple: '206, 236, 244',
    wet: 'rgba(8, 6, 5, 0.26)',
    can: '#c98a5c',
    canLight: '#f0c49d',
    canShade: '#8f5a39',
    canDark: '#5d3a26',
    canInside: '#33201a',
    mote: '216, 234, 184',
    shadow: 'rgba(0, 0, 0, 0.34)',
  },
  light: {
    haloA: 'rgba(255, 255, 250, 0.96)',
    haloB: 'rgba(226, 234, 200, 0.4)',
    haloC: 'rgba(226, 234, 200, 0)',
    bloom: '136, 176, 96',
    foliage: ['#23492e', '#2f5d35', '#41773e', '#5a934a', '#7bae5a', '#a2c974'],
    leafFresh: ['#86ba5a', '#a1cf70', '#c0e08c'],
    leafRib: 'rgba(30, 66, 34, 0.6)',
    leafShadow: 'rgba(20, 46, 24, 0.3)',
    leafDry: ['#ecc95e', '#dd9f45', '#f3dc8c'],
    leafDryRib: 'rgba(110, 66, 20, 0.6)',
    bark: '#7b5b41',
    barkShade: '#553c2b',
    barkLight: '#a47d5a',
    barkLine: 'rgba(60, 38, 24, 0.5)',
    stem: '#5f9443',
    stemShade: '#467434',
    stemLight: '#8cbf63',
    sproutLeaf: '#5a8f41',
    sproutLeafLight: '#85bb5c',
    sproutRib: 'rgba(32, 70, 30, 0.6)',
    soilTop: '#a27f5e',
    soilMid: '#7c5d45',
    soilDeep: '#5a4130',
    soilRim: '#c9ab87',
    soilLine: 'rgba(70, 46, 28, 0.26)',
    pebbleLight: '#c2a688',
    pebbleDark: '#6a4f3a',
    moss: '#5f8a43',
    mossLight: '#86b35e',
    grass: '#5c8a40',
    grassDark: '#44702f',
    seed: '#b07d47',
    seedShade: '#7a502b',
    seedLight: '#e2b780',
    water: '#4f9fc4',
    waterCore: '#d6f0fa',
    sparkle: '#2f86ad',
    ripple: '255, 255, 255',
    wet: 'rgba(58, 36, 20, 0.26)',
    can: '#c5855a',
    canLight: '#edbf96',
    canShade: '#8a5535',
    canDark: '#5a3722',
    canInside: '#3a2419',
    mote: '120, 156, 84',
    shadow: 'rgba(64, 44, 26, 0.26)',
  },
};

/* ------------------------------------------------------------------ */
/* Tree blueprint (unit space: root collar = 0,0; mature crown top ≈ -1) */
/* ------------------------------------------------------------------ */
const BRANCHES = [
  { parent: -1, t: 0.88, end: [-0.31, -0.56], r0: 0.03, r1: 0.008, s: 0.26, e: 0.54 }, // 0 left limb
  { parent: -1, t: 0.92, end: [0.3, -0.6], r0: 0.028, r1: 0.008, s: 0.28, e: 0.56 }, // 1 right limb
  { parent: -1, t: 1.0, end: [-0.12, -0.79], r0: 0.027, r1: 0.007, s: 0.25, e: 0.58 }, // 2 left leader
  { parent: -1, t: 1.0, end: [0.13, -0.81], r0: 0.025, r1: 0.007, s: 0.27, e: 0.6 }, // 3 right leader
  { parent: -1, t: 0.66, end: [-0.25, -0.36], r0: 0.014, r1: 0.004, s: 0.76, e: 0.93 }, // 4 low left
  { parent: -1, t: 0.74, end: [0.27, -0.41], r0: 0.013, r1: 0.004, s: 0.78, e: 0.95 }, // 5 low right
  { parent: 0, t: 0.5, end: [-0.27, -0.71], r0: 0.013, r1: 0.004, s: 0.4, e: 0.66 }, // 6
  { parent: 0, t: 0.82, end: [-0.42, -0.51], r0: 0.01, r1: 0.004, s: 0.44, e: 0.7 }, // 7
  { parent: 1, t: 0.5, end: [0.26, -0.75], r0: 0.013, r1: 0.004, s: 0.42, e: 0.68 }, // 8
  { parent: 1, t: 0.82, end: [0.42, -0.56], r0: 0.01, r1: 0.004, s: 0.46, e: 0.72 }, // 9
  { parent: 2, t: 0.5, end: [-0.23, -0.85], r0: 0.011, r1: 0.004, s: 0.44, e: 0.7 }, // 10
  { parent: 2, t: 0.75, end: [-0.03, -0.94], r0: 0.009, r1: 0.003, s: 0.76, e: 0.92 }, // 11
  { parent: 3, t: 0.5, end: [0.23, -0.87], r0: 0.011, r1: 0.004, s: 0.46, e: 0.72 }, // 12
  { parent: 3, t: 0.72, end: [0.07, -0.95], r0: 0.009, r1: 0.003, s: 0.78, e: 0.94 }, // 13
];

const ROOTS = [
  { dx: -0.2, s: 0.42, e: 0.9 },
  { dx: 0.21, s: 0.44, e: 0.92 },
  { dx: -0.115, s: 0.5, e: 0.94 },
  { dx: 0.125, s: 0.52, e: 0.96 },
];

// z: 0 = back (deep tones, behind the limbs), 1 = mid, 2 = front (sunlit)
const CLUSTER_DEFS = [
  { x: -0.19, y: -0.63, rx: 0.21, ry: 0.15, z: 0, br: 0, bt: 0.6, s: 0.26, e: 0.62 },
  { x: 0.19, y: -0.66, rx: 0.21, ry: 0.15, z: 0, br: 1, bt: 0.6, s: 0.28, e: 0.64 },
  { x: 0.0, y: -0.8, rx: 0.23, ry: 0.16, z: 0, br: 2, bt: 0.8, s: 0.32, e: 0.68 },
  { x: -0.34, y: -0.55, rx: 0.14, ry: 0.105, z: 1, br: 7, bt: 1, s: 0.4, e: 0.74 },
  { x: 0.34, y: -0.59, rx: 0.14, ry: 0.105, z: 1, br: 9, bt: 1, s: 0.42, e: 0.76 },
  { x: -0.16, y: -0.8, rx: 0.17, ry: 0.125, z: 1, br: 10, bt: 0.8, s: 0.42, e: 0.76 },
  { x: 0.17, y: -0.82, rx: 0.17, ry: 0.125, z: 1, br: 12, bt: 0.8, s: 0.44, e: 0.78 },
  { x: 0.01, y: -0.63, rx: 0.15, ry: 0.1, z: 1, br: 2, bt: 0.35, s: 0.36, e: 0.7 },
  { x: -0.27, y: -0.69, rx: 0.13, ry: 0.095, z: 2, br: 6, bt: 1, s: 0.46, e: 0.8 },
  { x: 0.28, y: -0.73, rx: 0.13, ry: 0.095, z: 2, br: 8, bt: 1, s: 0.48, e: 0.82 },
  { x: 0.02, y: -0.9, rx: 0.16, ry: 0.11, z: 2, br: 13, bt: 1, s: 0.78, e: 0.96 },
  { x: -0.25, y: -0.39, rx: 0.095, ry: 0.068, z: 2, br: 4, bt: 1, s: 0.82, e: 0.97 },
  { x: 0.27, y: -0.44, rx: 0.095, ry: 0.068, z: 2, br: 5, bt: 1, s: 0.84, e: 0.98 },
  { x: 0.1, y: -0.71, rx: 0.12, ry: 0.085, z: 2, br: 3, bt: 0.6, s: 0.8, e: 0.97 },
  { x: -0.1, y: -0.58, rx: 0.11, ry: 0.08, z: 2, br: 0, bt: 0.3, s: 0.84, e: 1.0 },
];

const SPROUT_LEAVES = [
  { cot: true, side: -1, angle: -2.82, len: 0.066, wid: 1.25, s: 0.012, e: 0.045, phase: 0.4 },
  { cot: true, side: 1, angle: -0.32, len: 0.066, wid: 1.25, s: 0.016, e: 0.05, phase: 1.9 },
  { t: 1.0, angle: -1.12, len: 0.135, wid: 1, s: 0.05, e: 0.1, phase: 2.7 },
  { t: 0.8, angle: -2.52, len: 0.126, wid: 1, s: 0.075, e: 0.125, phase: 0.9 },
  { t: 0.64, angle: -0.46, len: 0.118, wid: 1, s: 0.1, e: 0.15, phase: 3.6 },
  { t: 0.9, angle: -2.05, len: 0.104, wid: 1, s: 0.125, e: 0.175, phase: 5.1 },
];

const GRASS_TUFTS = [-0.9, -0.74, -0.58, -0.43, -0.3, 0.27, 0.4, 0.55, 0.71, 0.88].map((n, i) => ({
  n: n + (seeded(i, 61) - 0.5) * 0.05,
  blades: 3 + Math.floor(seeded(i, 62) * 3),
  h: 9 + seeded(i, 63) * 11,
  phase: seeded(i, 64) * TAU,
  s: 0.0 + seeded(i, 65) * 0.3,
}));

const PEBBLES = Array.from({ length: 12 }, (_, i) => ({
  n: -0.95 + seeded(i, 71) * 1.9,
  dy: 8 + seeded(i, 72) * 26,
  rx: 1.6 + seeded(i, 73) * 3.2,
  rot: (seeded(i, 74) - 0.5) * 0.8,
  light: seeded(i, 75) > 0.55,
}));

const MOTES = Array.from({ length: 9 }, (_, i) => ({
  nx: -0.46 + seeded(i, 9) * 0.92,
  ny: -0.25 - seeded(i, 10) * 0.75,
  radius: 1.1 + seeded(i, 11) * 1.3,
  phase: seeded(i, 12) * TAU,
  speed: 0.5 + seeded(i, 13) * 0.5,
}));

let SHAPES = null;
function getShapes() {
  if (SHAPES) return SHAPES;
  const leaf = new Path2D('M0 0C0.24 -0.33 0.68 -0.31 1 0C0.7 0.27 0.26 0.31 0 0Z');
  const leafRib = new Path2D('M0.06 0Q0.5 -0.03 0.9 0');
  const bigLeaf = new Path2D('M0 0C0.16 -0.37 0.66 -0.4 1 0C0.7 0.31 0.2 0.37 0 0Z');
  const bigLeafLit = new Path2D('M0 0C0.16 -0.37 0.66 -0.4 1 0Q0.5 0.04 0 0Z');
  const bigLeafRib = new Path2D(
    'M0.02 0Q0.5 0.04 0.96 0M0.24 0.02L0.4 -0.2M0.44 0.03L0.61 -0.2M0.64 0.025L0.79 -0.13M0.24 0.02L0.4 0.19M0.44 0.03L0.61 0.18M0.64 0.025L0.79 0.12'
  );
  const star = new Path2D('M0 -1Q0.13 -0.13 1 0Q0.13 0.13 0 1Q-0.13 0.13 -1 0Q-0.13 -0.13 0 -1Z');
  const seedPath = new Path2D('M0 -0.5C0.43 -0.38 0.41 0.3 0 0.5C-0.41 0.3 -0.43 -0.38 0 -0.5Z');
  SHAPES = { leaf, leafRib, bigLeaf, bigLeafLit, bigLeafRib, star, seedPath };
  return SHAPES;
}

function addEllipse(path, cx, cy, rx, ry, rot) {
  path.moveTo(cx + rx * Math.cos(rot), cy + rx * Math.sin(rot));
  path.ellipse(cx, cy, rx, ry, rot, 0, TAU);
  path.closePath();
}

/**
 * A foliage clump: four stacked lobed silhouettes (underside shade -> body -> lit top -> glint)
 * so each mass reads with a scalloped rim, a dark belly and a sun-struck crown.
 */
function buildCluster(def, idx) {
  const rnd = mulberry32(idx * 977 + 31);
  const { rx, ry } = def;
  const m = Math.min(rx, ry);
  const count = Math.round(8 + rx * 22);
  const lobes = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + (rnd() - 0.5) * 0.34;
    const up = -Math.sin(a);
    const r = m * lerp(0.4, 0.62, (up + 1) / 2) * lerp(0.86, 1.14, rnd());
    lobes.push({ a, up, x: Math.cos(a) * rx * 0.7, y: Math.sin(a) * ry * 0.66, r });
  }
  const layer = (filter, tx, ty, sc, coreRx, coreRy) => {
    const p = new Path2D();
    addEllipse(p, tx, ty, coreRx * sc, coreRy * sc, 0);
    lobes.forEach((l) => {
      if (!filter(l)) return;
      addEllipse(p, l.x * sc + tx, l.y * sc + ty, l.r * sc * 1.08, l.r * sc * 0.93, l.a);
    });
    return p;
  };
  const lit = (l) => l.up * 0.8 - Math.cos(l.a) * 0.45;
  const paths = [
    layer(() => true, 0, 0, 1, rx * 0.8, ry * 0.76),
    layer(() => true, -rx * 0.04, -ry * 0.17, 0.93, rx * 0.8, ry * 0.76),
    layer((l) => lit(l) > 0.02, -rx * 0.1, -ry * 0.31, 0.8, rx * 0.52, ry * 0.42),
    layer((l) => lit(l) > 0.58, -rx * 0.16, -ry * 0.47, 0.56, rx * 0.3, ry * 0.2),
  ];

  const rim = [];
  const rimCount = Math.round(8 + rx * 30);
  for (let j = 0; j < rimCount; j++) {
    const a = (j / rimCount) * TAU + (rnd() - 0.5) * 0.4;
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    const vx = cos * 0.72;
    const vy = sin * 0.72 + 0.42;
    rim.push({
      x: cos * rx * 0.97,
      y: sin * ry * 0.95 + (sin < -0.4 ? -ry * 0.16 : 0),
      angle: Math.atan2(vy, vx) + (rnd() - 0.5) * 0.5,
      len: 0.032 + rnd() * 0.016,
      tone: sin > 0.25 ? 0 : sin < -0.45 ? 2 : 1,
      phase: rnd() * TAU,
    });
  }
  return { ...def, paths, rim, leaves: [], phase: rnd() * TAU };
}

function buildCanopy() {
  const clusters = CLUSTER_DEFS.map(buildCluster);
  const weights = clusters.map((c) => c.rx * c.ry * [0.55, 1, 1.3][c.z]);
  const total = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (w / total) * SHED_TOTAL);
  const counts = raw.map(Math.floor);
  let left = SHED_TOTAL - counts.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => ({ i, f: v - Math.floor(v) }))
    .sort((a, b) => b.f - a.f)
    .forEach(({ i }) => {
      if (left > 0) {
        counts[i] += 1;
        left -= 1;
      }
    });

  const leaves = [];
  clusters.forEach((c, ci) => {
    const rnd = mulberry32(ci * 613 + 7);
    const n = counts[ci];
    const spin = rnd() * TAU;
    for (let k = 0; k < n; k++) {
      const r = Math.sqrt((k + 0.6) / n);
      const th = k * 2.39996 + spin;
      const lx = Math.cos(th) * r * c.rx * 0.93;
      const ly = Math.sin(th) * r * c.ry * 0.86 - c.ry * 0.12;
      const o = Math.atan2(ly / c.ry + 0.12, lx / c.rx);
      const vx = Math.cos(o) * 0.66;
      const vy = Math.sin(o) * 0.66 + 0.48;
      const lightScore = (-lx / c.rx) * 0.4 - (ly / c.ry) * 0.75 + (rnd() - 0.5) * 0.5;
      const i = leaves.length;
      const leaf = {
        cluster: ci,
        lx,
        ly,
        angle: Math.atan2(vy, vx) + (rnd() - 0.5) * 0.7,
        len: 0.04 + rnd() * 0.013,
        tone: lightScore > 0.35 ? 2 : lightScore > -0.15 ? 1 : 0,
        phase: rnd() * TAU,
        order: k,
        // fall choreography (deterministic per leaf)
        swayAmp: 0.036 + seeded(i, 81) * 0.04,
        swayFreq: 1.35 + seeded(i, 82) * 1.1,
        swayPhase: seeded(i, 83) * TAU,
        spinFreq: 0.9 + seeded(i, 84) * 1.3,
        durJitter: seeded(i, 85) * 0.6,
        restRot: (seeded(i, 86) - 0.5) * 1.5 + (seeded(i, 87) > 0.5 ? Math.PI : 0),
        slotN: (seeded(i, 88) > 0.5 ? 1 : -1) * (0.09 + seeded(i, 89) * 0.78),
        slotF: seeded(i, 90),
        dry: i % 3,
      };
      leaves.push(leaf);
      c.leaves.push(i);
    }
  });

  // rank -> leaf index: a seeded shuffle so shedding is spread across the crown
  const order = leaves.map((_, i) => i);
  const rnd = mulberry32(4242);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((leafIdx, rank) => {
    leaves[leafIdx].rank = rank;
  });
  return { clusters, leaves, order };
}

let CANOPY = null;
function getCanopy() {
  if (!CANOPY) CANOPY = buildCanopy();
  return CANOPY;
}

const scaleOf = (g) => lerp(0.74, 1, smoothstep(0.25, 1, g));
const SPROUT_TIP = 0.37;
const tipHeightOf = (g) =>
  g < 0.22 ? SPROUT_TIP * ease.outQuad(g / 0.22) : lerp(SPROUT_TIP, 0.4 * scaleOf(g), smoothstep(0.22, 0.5, g));

/* Cue timelines (seconds) — every cue is a pure function of time since it started */
const PLANT = { appear: 0.22, drop: 0.56, impact: 1.0, settle: 1.34, release: 1.3, end: 2.2 };
const WATER = { in: 0.8, tiltA: 0.62, tiltB: 1.08, pourA: 1.0, pourB: 2.55, release: 1.3, untiltA: 2.5, untiltB: 2.95, outA: 2.85, end: 3.65 };
/** Moments inside each cue that the host may mirror: `window.__stillBeat(name)` is called once per beat. */
const CUE_BEATS = {
  plant: [{ name: 'seed-impact', at: PLANT.impact }],
  water: [
    { name: 'pour-start', at: WATER.pourA },
    { name: 'tree-grown', at: WATER.end - 0.35 },
  ],
};

/* ------------------------------------------------------------------ */
/* Engine                                                             */
/* ------------------------------------------------------------------ */
class BotanicalEngine {
  constructor(container) {
    this.container = container;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'botanical-canvas';
    this.ctx = this.canvas.getContext('2d');

    container.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'botanical-stage';
    stage.appendChild(this.canvas);
    container.appendChild(stage);

    this.W = 390;
    this.H = 800;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.theme = 'dark';

    this.clock = 0;
    this.windT = 0;
    this.booted = false;
    this.paused = false;
    this.scene = null;
    this.ambient = true;

    this.growth = 0;
    this.growthVel = 0;
    this.growthTarget = 0;
    this.growthOmega = 3;
    this.shedLevel = 0; // eased shedTarget / SHED_TOTAL, drives how full the foliage masses look
    this.holdUntil = 0;

    this.top = 100;
    this.ground = 560;
    this.topTarget = 100;
    this.groundTarget = 560;

    this.cue = null;
    this.shedTarget = 0;
    // per-leaf state: 0 on the tree · 1 falling · 2 settled on the soil · 3 returning
    this.leafState = getCanopy().leaves.map(() => ({ state: 0, t0: 0, started: false, sx: 0, sy: 0, sa: 0 }));
    this.leafX = new Float32Array(SHED_TOTAL);
    this.leafY = new Float32Array(SHED_TOTAL);
    this.leafA = new Float32Array(SHED_TOTAL);
    this.leafL = new Float32Array(SHED_TOTAL);

    this.drops = [];
    this.splashes = [];
    this.ripples = [];
    this.emitAcc = 0;
    this.lastRipple = 0;
    this.wet = 0;
    this.bloomT0 = -99;
    this.kickT0 = -99;
    this.kickAmp = 0;
    this.nextLeaf = 0;

    this.rafId = null;
    this.lastTime = 0;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    if (rect.width > 10 && rect.height > 10) {
      this.W = rect.width;
      this.H = rect.height;
    }
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.round(this.W * this.dpr);
    const h = Math.round(this.H * this.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    if (this.booted) this.renderFrame();
  }

  update(o = {}) {
    if (o.paused) {
      this.paused = true;
      this.stopLoop();
      return;
    }
    this.paused = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.theme =
      o.theme || (document.querySelector('meta[name="color-scheme"]')?.content === 'light' ? 'light' : 'dark');
    this.ambient = o.animate !== false && !reduced;
    this.nextLeaf = clamp(Number(o.nextLeaf) || 0);

    // Layout band: tree lives between `topPx` and the soil crest at `groundPx`
    const H = this.H;
    let ground = Number.isFinite(o.groundPx) ? o.groundPx : H * (Number.isFinite(o.groundY) ? o.groundY : 0.74);
    ground = clamp(ground, H * 0.28, H - 6);
    let top = Number.isFinite(o.topPx) ? o.topPx : H * 0.12;
    top = clamp(top, 0, ground - 40);
    this.topTarget = top;
    this.groundTarget = ground;

    let g = o.growth;
    if (!Number.isFinite(g)) g = o.stage === 'sapling' ? 0.12 : o.stage === 'young' ? 0.72 : 1;
    g = clamp(g);
    let shed = Number.isFinite(o.shedCount) ? Math.round(o.shedCount) : Math.round(clamp(o.shedFraction || 0) * SHED_TOTAL);
    shed = clamp(shed, 0, SHED_TOTAL);

    const scene = o.scene ?? o.stage ?? 'default';
    const first = !this.booted;
    const sceneChanged = !first && scene !== this.scene;
    const cue = reduced ? null : o.cue || null;

    if (first || reduced || o.instant) {
      this.top = top;
      this.ground = ground;
    }
    if (first) {
      this.growth = g;
      this.growthVel = 0;
    }
    if (sceneChanged || cue) this.endCue();

    if (cue === 'plant') {
      this.cue = { type: 'plant', t0: this.clock };
      this.growth = 0;
      this.growthVel = 0;
      this.growthOmega = 3.1;
      this.holdUntil = this.clock + PLANT.release;
      this.wet = 0;
      if (!first && this.canvas.animate) {
        this.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });
      }
    } else if (cue === 'water') {
      this.cue = { type: 'water', t0: this.clock };
      this.growthOmega = 2.05;
      this.holdUntil = this.clock + WATER.release;
    } else if (sceneChanged || first) {
      this.holdUntil = 0;
      this.growthOmega = Math.abs(g - this.growth) > 0.3 ? 2.3 : 3.2;
      if (sceneChanged && g > 0.85 && g - this.growthTarget > 0.08) this.bloomT0 = this.clock + 0.25;
    } else if (!this.cue && Math.abs(g - this.growthTarget) > 0.0005) {
      // same scene, value nudged (year ruler): quick spring + a little rustle
      this.growthOmega = 5.2;
      if (this.clock - this.kickT0 > 0.3) {
        this.kickT0 = this.clock;
        this.kickAmp = (g > this.growthTarget ? 1 : -1) * (0.6 + Math.min(0.4, Math.abs(g - this.growthTarget) * 30));
      }
    }
    this.growthTarget = g;
    if (reduced) {
      this.growth = g;
      this.growthVel = 0;
      this.holdUntil = 0;
    }

    this.setShed(shed, {
      instant: reduced || cue === 'plant' || (first && !this.ambient) || o.instant === true,
      delay: sceneChanged || first ? 0.6 : 0.06,
    });

    this.scene = scene;
    this.booted = true;

    if (reduced) {
      this.stopLoop();
      this.renderFrame();
      return;
    }
    this.ensureLoop();
  }

  endCue() {
    this.cue = null;
    this.holdUntil = 0;
    this.drops.length = 0;
    this.splashes.length = 0;
    this.emitAcc = 0;
  }

  setShed(n, { instant = false, delay = 0 } = {}) {
    this.shedTarget = n;
    if (instant) this.shedLevel = n / SHED_TOTAL;
    const { order, leaves } = getCanopy();
    const now = this.clock;
    let fresh = 0;
    for (let rank = 0; rank < n; rank++) {
      const st = this.leafState[order[rank]].state;
      if (st === 0 || st === 3) fresh++;
    }
    const step = Math.min(0.15, 2.4 / Math.max(1, fresh));
    let k = 0;
    let r = 0;
    for (let rank = 0; rank < SHED_TOTAL; rank++) {
      const idx = order[rank];
      const L = this.leafState[idx];
      if (rank < n) {
        if (L.state === 0 || L.state === 3) {
          if (instant) {
            L.state = 2;
          } else {
            L.state = 1;
            L.started = false;
            L.t0 = now + delay + k * step + leaves[idx].durJitter * 0.08;
            k++;
          }
        } else if (instant && L.state === 1) {
          L.state = 2;
        }
      } else if (L.state === 1 || L.state === 2) {
        if (instant || (L.state === 1 && !L.started)) {
          L.state = 0;
        } else {
          L.state = 3;
          L.t0 = now + r * 0.035;
          r++;
        }
      } else if (instant && L.state === 3) {
        L.state = 0;
      }
    }
  }

  ensureLoop() {
    if (this.rafId !== null || this.paused) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = clamp((now - this.lastTime) / 1000, 0.001, 0.05);
      this.lastTime = now;
      this.step(dt);
      this.renderFrame();
      if (this.ambient || !this.isSettled()) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  isSettled() {
    if (this.cue) return false;
    if (Math.abs(this.growthTarget - this.growth) > 0.0006 || Math.abs(this.growthVel) > 0.0006) return false;
    if (Math.abs(this.groundTarget - this.ground) > 0.3 || Math.abs(this.topTarget - this.top) > 0.3) return false;
    if (this.drops.length || this.splashes.length || this.ripples.length) return false;
    if (this.wet > 0.01) return false;
    if (Math.abs(this.shedTarget / SHED_TOTAL - this.shedLevel) > 0.002) return false;
    if (this.clock - this.bloomT0 < 1.6 || this.clock - this.kickT0 < 1.4) return false;
    for (let i = 0; i < SHED_TOTAL; i++) {
      const s = this.leafState[i].state;
      if (s === 1 || s === 3) return false;
    }
    return true;
  }

  step(dt) {
    this.clock += dt;
    if (this.ambient) this.windT += dt;

    // critically damped springs: velocity-continuous, GSAP "power3.out"-like settle
    const kL = 1 - Math.exp(-7 * dt);
    this.ground += (this.groundTarget - this.ground) * kL;
    this.top += (this.topTarget - this.top) * kL;
    // slower than the layout: the crown thins while its leaves are still drifting down
    this.shedLevel += (this.shedTarget / SHED_TOTAL - this.shedLevel) * (1 - Math.exp(-1.6 * dt));
    if (this.shedTarget === SHED_TOTAL && this.shedLevel > 0.998) this.shedLevel = 1;

    if (this.clock >= this.holdUntil) {
      const w = this.growthOmega;
      const x = this.growth - this.growthTarget;
      const ex = Math.exp(-w * dt);
      const tmp = (this.growthVel + w * x) * dt;
      this.growthVel = (this.growthVel - w * tmp) * ex;
      this.growth = clamp(this.growthTarget + (x + tmp) * ex);
    }

    // cue lifetime + one-shot beats the host can mirror (e.g. haptics)
    if (this.cue) {
      const tc = this.clock - this.cue.t0;
      const beats = CUE_BEATS[this.cue.type];
      const fired = this.cue.fired || (this.cue.fired = {});
      for (let i = 0; i < beats.length; i++) {
        const b = beats[i];
        if (tc >= b.at && !fired[b.name]) {
          fired[b.name] = true;
          if (typeof window !== 'undefined' && typeof window.__stillBeat === 'function') window.__stillBeat(b.name);
        }
      }
      if (this.cue.type === 'plant' && tc > PLANT.end) this.cue = null;
      else if (this.cue.type === 'water' && tc > WATER.end) this.cue = null;
    }

    this.stepWater(dt);
  }

  /* ---------------- geometry helpers ---------------- */
  moundY(x) {
    const n = (x - this.cx) / (this.W * 0.5);
    return this.gY + this.sag * n * n + 2.2 * (Math.sin(n * 4.3 + 0.6) - 0.565) + 1.2 * (Math.sin(n * 9.1 + 2.0) - 0.909);
  }

  wind(x, y) {
    const hgt = clamp((this.gY - y) / this.unit, 0, 1.3);
    const t = this.windT;
    const sway =
      Math.pow(hgt, 1.6) * (0.011 * Math.sin(t * 0.85 + x * 0.006) + 0.005 * Math.sin(t * 1.9 + y * 0.013 + 1.7)) +
      hgt * this.flex * 0.03 * Math.sin(t * 1.25 + 0.4);
    return this.unit * (sway + this.kick * hgt * lerp(0.016, 0.1, this.flex));
  }

  canPose() {
    if (!this.cue || this.cue.type !== 'water') return null;
    const tc = this.clock - this.cue.t0;
    const s = clamp(this.W / 390, 0.9, 1.1) * clamp(this.unit / 300, 0.82, 1) * 1.42;
    const hx = this.cx + 84 * s;
    const hy = this.gY - 100 * s;
    const inP = ease.outBack(clamp(tc / WATER.in), 0.9);
    let x = lerp(this.W + 70 * s, hx, inP);
    let y = lerp(hy - 34 * s, hy, ease.outCubic(clamp(tc / WATER.in)));
    const outP = ease.inCubic(clamp((tc - WATER.outA) / (WATER.end - WATER.outA)));
    x = lerp(x, this.W + 90 * s, outP);
    y = lerp(y, hy - 78 * s, outP);
    y += Math.sin(tc * 4.6) * 1.6 * s;
    const tilt =
      -0.8 *
        (ease.inOutCubic(clamp((tc - WATER.tiltA) / (WATER.tiltB - WATER.tiltA))) -
          ease.inOutCubic(clamp((tc - WATER.untiltA) / (WATER.untiltB - WATER.untiltA)))) +
      0.1 * Math.sin(Math.PI * clamp(tc / WATER.in)) +
      0.16 * outP;
    return { x, y, s, tilt, tc };
  }

  stepWater(dt) {
    const pose = this.canPose();
    const pouring = pose && pose.tc > WATER.pourA && pose.tc < WATER.pourB && pose.tilt < -0.5;
    this.wet = pouring ? Math.min(1, this.wet + dt / 0.9) : Math.max(0, this.wet - dt / 3.2);
    if (!this.unit) return;

    if (pouring) {
      const ramp = Math.min(1, (pose.tc - WATER.pourA) / 0.25) * Math.min(1, (WATER.pourB - pose.tc) / 0.2);
      this.emitAcc += dt * 95 * ramp;
      const cos = Math.cos(pose.tilt);
      const sin = Math.sin(pose.tilt);
      while (this.emitAcc >= 1) {
        this.emitAcc -= 1;
        const off = (Math.random() - 0.5) * 11;
        const lx = (-51.1 + 0.574 * off) * pose.s;
        const ly = (-19.3 - 0.819 * off) * pose.s;
        const speed = (96 + Math.random() * 44) * pose.s;
        const jit = (Math.random() - 0.5) * 0.3;
        const dxl = -0.819;
        const dyl = -0.574;
        const dirx = dxl * cos - dyl * sin;
        const diry = dxl * sin + dyl * cos;
        const cj = Math.cos(jit);
        const sj = Math.sin(jit);
        this.drops.push({
          x: pose.x + lx * cos - ly * sin,
          y: pose.y + lx * sin + ly * cos,
          vx: (dirx * cj - diry * sj) * speed,
          vy: (dirx * sj + diry * cj) * speed,
          size: 1.3 + Math.random() * 1.3,
          star: Math.random() < 0.14,
          tw: Math.random() * TAU,
        });
      }
    }

    const G = 980;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.vy += G * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y >= this.moundY(d.x) + 1) {
        this.drops.splice(i, 1);
        if (Math.random() < 0.55) {
          this.splashes.push({
            x: d.x,
            y: this.moundY(d.x),
            vx: (Math.random() - 0.5) * 120,
            vy: -(50 + Math.random() * 110),
            life: 0,
            max: 0.3 + Math.random() * 0.2,
            size: 0.9 + Math.random() * 1.1,
            star: Math.random() < 0.2,
          });
        }
        if (this.clock - this.lastRipple > 0.11) {
          this.lastRipple = this.clock;
          this.ripples.push({ x: d.x, t0: this.clock, max: 0.75 });
        }
      }
    }
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.life += dt;
      s.vy += G * 0.8 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life > s.max) this.splashes.splice(i, 1);
    }
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      if (this.clock - this.ripples[i].t0 > this.ripples[i].max) this.ripples.splice(i, 1);
    }
  }

  /* ---------------- frame ---------------- */
  renderFrame() {
    const ctx = this.ctx;
    const W = this.W;
    const H = this.H;
    const pal = PALETTES[this.theme] || PALETTES.dark;
    const g = clamp(this.growth);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    this.cx = W * 0.5;
    this.gY = this.ground;
    this.sag = clamp(W * 0.066, 18, 30);
    const band = Math.max(60, this.gY - this.top);
    this.unit = clamp(band / 1.07, 108, W * 0.86);
    this.S = scaleOf(g);
    this.flex = 1 - smoothstep(0.15, 0.45, g);
    const kt = this.clock - this.kickT0;
    this.kick = kt >= 0 && kt < 1.5 ? Math.sin(kt * 11) * Math.exp(-kt * 3.6) * this.kickAmp : 0;
    const mound = this.moundPath(0);

    this.drawHalo(ctx, pal, g);
    this.drawMotes(ctx, pal, g);
    this.drawMoundBody(ctx, pal, mound);

    const wood = this.buildWood(g);
    this.drawContactShadow(ctx, pal, wood);
    this.drawClusters(ctx, pal, g, wood, 0);
    this.drawWood(ctx, pal, g, wood);
    this.drawSproutLeaves(ctx, pal, g, wood);
    this.drawClusters(ctx, pal, g, wood, 1);
    this.drawClusters(ctx, pal, g, wood, 2);

    this.drawMoundFront(ctx, pal, g, wood);
    this.drawMoss(ctx, pal);
    this.drawWetPatch(ctx, pal, mound);
    this.drawSeed(ctx, pal, g, mound);
    this.drawGrass(ctx, pal, g);
    this.drawGroundLeaves(ctx, pal);
    this.drawWater(ctx, pal);
    this.drawCan(ctx, pal);
    this.drawFallingLeaves(ctx, pal);
    this.drawBloom(ctx, pal);
  }

  moundPath(offset) {
    const p = new Path2D();
    const W = this.W;
    p.moveTo(-4, this.H + 4);
    for (let x = -4; x <= W + 4; x += 5) p.lineTo(x, this.moundY(x) + offset);
    p.lineTo(W + 4, this.H + 4);
    p.closePath();
    return p;
  }

  soilGradient(ctx, pal) {
    const grad = ctx.createLinearGradient(0, this.gY - 2, 0, this.H);
    const span = Math.max(1, this.H - this.gY);
    grad.addColorStop(0, pal.soilTop);
    grad.addColorStop(clamp(52 / span, 0.05, 0.6), pal.soilMid);
    grad.addColorStop(1, pal.soilDeep);
    return grad;
  }

  drawHalo(ctx, pal, g) {
    const { cx, gY, unit, W, H } = this;
    const reach = smoothstep(0, 0.9, g);
    const cy = gY - unit * lerp(0.2, 0.64, reach) * this.S;
    const r = unit * lerp(0.42, 0.78, reach);
    const halo = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    halo.addColorStop(0, pal.haloA);
    halo.addColorStop(0.55, pal.haloB);
    halo.addColorStop(1, pal.haloC);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);
  }

  drawMotes(ctx, pal, g) {
    const presence = smoothstep(0.3, 0.7, g);
    if (presence < 0.02) return;
    const { cx, gY, unit } = this;
    const t = this.windT;
    MOTES.forEach((m) => {
      const drift = (t * 7 * m.speed + m.phase * 9) % 30;
      const x = cx + m.nx * unit + Math.sin(t * m.speed + m.phase) * 6;
      const y = gY + m.ny * unit - drift;
      const a = presence * (0.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.phase))) * Math.sin((drift / 30) * Math.PI);
      const r = m.radius * 3.4;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, `rgba(${pal.mote}, 0.85)`);
      glow.addColorStop(0.28, `rgba(${pal.mote}, 0.3)`);
      glow.addColorStop(1, `rgba(${pal.mote}, 0)`);
      ctx.globalAlpha = a;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  drawMoundBody(ctx, pal, mound) {
    const { W, H } = this;
    ctx.fillStyle = this.soilGradient(ctx, pal);
    ctx.fill(mound);

    ctx.save();
    ctx.clip(mound);
    // strata
    ctx.strokeStyle = pal.soilLine;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    [19, 35].forEach((off, k) => {
      ctx.beginPath();
      for (let x = -4; x <= W + 4; x += 8) {
        const y = this.moundY(x) * 1 + off + 3 * Math.sin(x * 0.021 + k * 1.7) + off * 0.12 * Math.pow((x - this.cx) / (W * 0.5), 2);
        if (x === -4) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
    // pebbles
    PEBBLES.forEach((pb) => {
      const x = this.cx + pb.n * W * 0.5;
      const y = this.moundY(x) + pb.dy;
      if (y > H) return;
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = pb.light ? pal.pebbleLight : pal.pebbleDark;
      ctx.beginPath();
      ctx.ellipse(x, y, pb.rx, pb.rx * 0.62, pb.rot, 0, TAU);
      ctx.fill();
      if (pb.light) {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = pal.soilRim;
        ctx.beginPath();
        ctx.ellipse(x - pb.rx * 0.25, y - pb.rx * 0.2, pb.rx * 0.45, pb.rx * 0.22, pb.rot, 0, TAU);
        ctx.fill();
      }
    });
    ctx.restore();
    ctx.globalAlpha = 1;

    // crest rim light
    ctx.strokeStyle = pal.soilRim;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = -4; x <= W + 4; x += 5) {
      const y = this.moundY(x) + 0.7;
      if (x === -4) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /* ---------------- wood ---------------- */
  buildWood(g) {
    const { cx, gY, unit, S } = this;
    const b = 1 - this.flex;
    const h = tipHeightOf(g) * unit;
    const woody = smoothstep(0.3, 0.9, g);
    const rBase = unit * lerp(0.0056, 0.058, smoothstep(0.08, 1, g)) * lerp(0.55, 1, smoothstep(0, 0.05, g));
    const tipFrac = lerp(0.5, 0.6, b);
    const trunk = [
      { x: cx, y: gY + 2 + 0.02 * unit * b },
      { x: cx + lerp(-0.17, -0.05, b) * h, y: gY - 0.33 * h },
      { x: cx + lerp(0.16, 0.06, b) * h, y: gY - 0.7 * h },
      { x: cx + lerp(0.03, 0, b) * h, y: gY - h },
    ];
    const trunkRad = (u) => rBase * (lerp(1, tipFrac, Math.pow(u, 0.75)) + 0.78 * woody * Math.exp(-u * 10));
    const thick = lerp(0.62, 1, smoothstep(0.4, 1, g)) * S * unit;

    const branches = [];
    BRANCHES.forEach((bd, i) => {
      const prog = ease.outCubic(clamp((g - bd.s) / (bd.e - bd.s)));
      const parent = bd.parent < 0 ? trunk : branches[bd.parent].c;
      const start = cubicPt(parent, bd.t);
      const pt = cubicTan(parent, bd.t);
      const end = { x: cx + bd.end[0] * S * unit, y: gY + bd.end[1] * S * unit };
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const len = Math.hypot(dx, dy) || 1;
      const ex = dx / len;
      const ey = dy / len;
      let t0x = pt.x * 0.5 + ex * 0.5;
      let t0y = pt.y * 0.5 + ey * 0.5;
      const l0 = Math.hypot(t0x, t0y) || 1;
      t0x /= l0;
      t0y /= l0;
      let t1x = ex;
      let t1y = ey - 0.45;
      const l1 = Math.hypot(t1x, t1y) || 1;
      t1x /= l1;
      t1y /= l1;
      const c = [
        start,
        { x: start.x + t0x * len * 0.36, y: start.y + t0y * len * 0.36 },
        { x: end.x - t1x * len * 0.34, y: end.y - t1y * len * 0.34 },
        end,
      ];
      branches[i] = { c, prog, r0: bd.r0 * thick, r1: bd.r1 * thick };
    });

    const roots = ROOTS.map((rd) => {
      const prog = ease.outCubic(clamp((g - rd.s) / (rd.e - rd.s)));
      const sign = Math.sign(rd.dx);
      const ex = cx + rd.dx * unit * S;
      const start = { x: cx + sign * rBase * 0.45, y: gY - rBase * 1.5 };
      const c = [
        start,
        { x: start.x + rd.dx * unit * S * 0.2, y: gY - rBase * 0.2 },
        { x: start.x + rd.dx * unit * S * 0.62, y: this.moundY(cx + rd.dx * unit * S * 0.62) - 3 },
        { x: ex, y: this.moundY(ex) + 3 },
      ];
      return { c, prog, r0: rBase * 0.52, r1: 0.8 };
    });

    return { trunk, trunkRad, rBase, h, woody, branches, roots };
  }

  sampleRibbon(c, tMax, n, radFn) {
    const pts = [];
    const rads = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = cubicPt(c, tMax * u);
      p.x += this.wind(p.x, p.y);
      pts.push(p);
      rads.push(Math.max(0.3, radFn(u)));
    }
    const nx = [];
    const ny = [];
    for (let i = 0; i <= n; i++) {
      const a = pts[Math.max(0, i - 1)];
      const bb = pts[Math.min(n, i + 1)];
      const tx = bb.x - a.x;
      const ty = bb.y - a.y;
      const l = Math.hypot(tx, ty) || 1;
      nx.push(-ty / l);
      ny.push(tx / l);
    }
    return { pts, rads, nx, ny, n };
  }

  traceRibbon(path, rib, offset = 0, scale = 1, fadeIn = 0) {
    const { pts, rads, nx, ny, n } = rib;
    const L = [];
    const R = [];
    for (let i = 0; i <= n; i++) {
      const fade = fadeIn > 0 ? smoothstep(0, fadeIn, i / n) : 1;
      const r = rads[i] * scale * fade;
      const ox = pts[i].x + nx[i] * rads[i] * offset;
      const oy = pts[i].y + ny[i] * rads[i] * offset;
      L.push([ox + nx[i] * r, oy + ny[i] * r]);
      R.push([ox - nx[i] * r, oy - ny[i] * r]);
    }
    path.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n; i++) {
      path.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2);
    }
    // rounded tip
    const a = pts[n - 1];
    const tipR = rads[n] * scale;
    const tx = pts[n].x - a.x;
    const ty = pts[n].y - a.y;
    const tl = Math.hypot(tx, ty) || 1;
    const ax = pts[n].x + nx[n] * rads[n] * offset + (tx / tl) * tipR * 1.3;
    const ay = pts[n].y + ny[n] * rads[n] * offset + (ty / tl) * tipR * 1.3;
    path.quadraticCurveTo(L[n][0], L[n][1], ax, ay);
    path.quadraticCurveTo(R[n][0], R[n][1], (R[n][0] + R[n - 1][0]) / 2, (R[n][1] + R[n - 1][1]) / 2);
    for (let i = n - 1; i > 0; i--) {
      path.quadraticCurveTo(R[i][0], R[i][1], (R[i][0] + R[i - 1][0]) / 2, (R[i][1] + R[i - 1][1]) / 2);
    }
    path.lineTo(R[0][0], R[0][1]);
    path.closePath();
  }

  drawWood(ctx, pal, g, wood) {
    if (wood.h < 1.2) return;
    const barkMix = smoothstep(0.16, 0.4, g);
    const base = mixHex(pal.stem, pal.bark, barkMix);
    const shade = mixHex(pal.stemShade, pal.barkShade, barkMix);
    const light = mixHex(pal.stemLight, pal.barkLight, barkMix);

    const body = new Path2D();
    const shadeP = new Path2D();
    const lightP = new Path2D();
    const add = (rib, fadeIn) => {
      const mid = Math.floor(rib.n / 2);
      const side = rib.nx[mid] * 0.55 + rib.ny[mid] * 0.83 >= 0 ? 1 : -1;
      this.traceRibbon(body, rib);
      this.traceRibbon(shadeP, rib, 0.42 * side, 0.58, fadeIn);
      this.traceRibbon(lightP, rib, -0.66 * side, 0.17, Math.max(fadeIn, 0.08));
    };

    wood.roots.forEach((r) => {
      if (r.prog < 0.03) return;
      const rib = this.sampleRibbon(r.c, r.prog, 10, (u) => lerp(r.r0, r.r1, Math.pow(u, 0.8)) * (0.5 + 0.5 * r.prog));
      add(rib, 0.25);
    });
    const trunkRib = this.sampleRibbon(wood.trunk, 1, 22, wood.trunkRad);
    add(trunkRib, 0);
    wood.branches.forEach((br) => {
      if (br.prog < 0.02) return;
      const rib = this.sampleRibbon(br.c, br.prog, 12, (u) => lerp(br.r0, br.r1, Math.pow(u, 0.85)) * (0.45 + 0.55 * br.prog));
      add(rib, 0.3);
    });

    ctx.fillStyle = base;
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = shade;
    ctx.globalAlpha = 0.85;
    ctx.fill(shadeP);
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.7;
    ctx.fill(lightP);

    // bark grain on the trunk
    if (wood.woody > 0.05) {
      ctx.globalAlpha = 0.5 * wood.woody;
      ctx.strokeStyle = pal.barkLine;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(0.8, wood.rBase * 0.07);
      const { pts, rads, nx, ny } = trunkRib;
      [
        [-0.5, 1, 8],
        [-0.12, 4, 13],
        [0.22, 0, 6],
        [0.3, 9, 17],
        [0.62, 2, 10],
        [-0.36, 12, 19],
      ].forEach(([off, a, bEnd]) => {
        ctx.beginPath();
        for (let i = a; i <= bEnd; i++) {
          const wob = Math.sin(i * 1.3 + off * 7) * 0.06;
          const x = pts[i].x + nx[i] * rads[i] * (off + wob);
          const y = pts[i].y + ny[i] * rads[i] * (off + wob);
          if (i === a) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawContactShadow(ctx, pal, wood) {
    const r = wood.rBase * 4.2 + 8;
    if (wood.h < 2) return;
    ctx.save();
    ctx.clip(this.moundPath(0));
    const grad = ctx.createRadialGradient(this.cx + r * 0.25, this.gY + 4, 1, this.cx + r * 0.25, this.gY + 4, r);
    grad.addColorStop(0, pal.shadow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.translate(0, this.gY + 4);
    ctx.scale(1, 0.3);
    ctx.translate(0, -(this.gY + 4));
    ctx.fillRect(this.cx - r * 1.5, this.gY + 4 - r * 1.2, r * 3.4, r * 2.4);
    ctx.restore();
  }

  /* ---------------- foliage ---------------- */
  drawLeaf(ctx, x, y, ang, len, wid, fill, rib, centered) {
    const sh = getShapes();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(len, len * wid);
    if (centered) ctx.translate(-0.5, 0);
    ctx.fillStyle = fill;
    ctx.fill(sh.leaf);
    if (rib) {
      ctx.strokeStyle = rib;
      ctx.lineWidth = 0.05;
      ctx.lineCap = 'round';
      ctx.stroke(sh.leafRib);
    }
    ctx.restore();
  }

  drawClusters(ctx, pal, g, wood, z) {
    const { clusters, leaves } = getCanopy();
    const { cx, gY, unit, S } = this;
    const t = this.windT;
    const vitality = 1 - 0.3 * this.shedLevel;
    const left = 1 - this.shedLevel;
    const toneBase = z;

    clusters.forEach((c, ci) => {
      if (c.z !== z) return;
      const raw = clamp((g - c.s) / (c.e - c.s));
      const restX = cx + c.x * S * unit;
      const restY = gY + c.y * S * unit;
      const br = wood.branches[c.br];
      const at = cubicPt(br.c, c.bt);
      const pop = raw <= 0 ? 0 : ease.outBack(raw, 1.25);
      const full = lerp(0.86, 1, smoothstep(c.e, 1, g));
      const scale = S * unit * pop * full * vitality;
      // Past the first third of the day's leaves the masses thin out, slightly out of step with each
      // other, until a tree with none left is bare wood. A thinning mass draws in to its branch so
      // the last leaves hang on twigs instead of floating.
      const lo = (((ci * 7) % clusters.length) / clusters.length) * 0.12;
      const lush = clamp((left - lo) / 0.55);
      const mass = scale * Math.pow(lush, 0.75);
      const spread = scale * lerp(0.3, 1, lush);
      const mv = ease.outCubic(raw) * lerp(0.1, 1, lush);
      let px = lerp(at.x, restX, mv);
      let py = lerp(at.y, restY, mv);
      px += this.wind(px, py) + Math.sin(t * 0.9 + c.phase) * 1.1;
      py += Math.cos(t * 0.7 + c.phase * 1.3) * 0.9;
      const rot = Math.sin(t * 0.8 + c.phase) * 0.028 + this.kick * 0.05;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      if (pop > 0.02 && mass > 0.5) {
        // rim leaves tuck behind the mass so only their tips break the silhouette
        c.rim.forEach((rl) => {
          const lx = rl.x * mass;
          const ly = rl.y * mass;
          const flutter = Math.sin(t * 1.5 + rl.phase) * 0.09;
          this.drawLeaf(
            ctx,
            px + lx * cosR - ly * sinR,
            py + lx * sinR + ly * cosR,
            rl.angle + rot + flutter,
            rl.len * mass,
            1,
            pal.foliage[Math.min(5, toneBase + rl.tone)],
            null,
            false
          );
        });
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.scale(mass, mass);
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = pal.foliage[Math.min(5, toneBase + k)];
          ctx.fill(c.paths[k]);
        }
        ctx.restore();
      }

      // the 96 countable leaves
      const leafBase = S * unit * full;
      c.leaves.forEach((li) => {
        const lf = leaves[li];
        const st = this.leafState[li];
        const lpop = raw <= 0 ? 0 : ease.outBack(clamp((raw - 0.45 - lf.order * 0.012) / 0.4), 1.6);
        const lx = lf.lx * spread;
        const ly = lf.ly * spread;
        const wx = px + lx * cosR - ly * sinR;
        const wy = py + lx * sinR + ly * cosR;
        let ang = lf.angle + rot + Math.sin(t * 1.7 + lf.phase) * 0.1 + this.kick * 0.3;
        let len = lf.len * leafBase * Math.max(0, lpop);
        this.leafX[li] = raw > 0 ? wx : restX;
        this.leafY[li] = raw > 0 ? wy : restY;
        this.leafA[li] = ang;
        this.leafL[li] = lf.len * leafBase;

        let dry = 0;
        if (st.state === 1) {
          if (this.clock >= st.t0) {
            if (!st.started) {
              st.started = true;
              st.sx = this.leafX[li];
              st.sy = this.leafY[li];
              st.sa = ang;
            }
            return;
          }
          // loosening wobble just before it lets go
          const pre = clamp(1 - (st.t0 - this.clock) / 0.45);
          ang += Math.sin(this.clock * 22 + lf.phase) * 0.22 * pre;
          dry = pre * 0.35;
        } else if (st.state === 2) {
          return;
        } else if (st.state === 3) {
          const u = clamp((this.clock - st.t0 - 0.12) / 0.45);
          if (u <= 0) return;
          len *= ease.outBack(u, 2.2);
        } else if (lf.rank === this.shedTarget && this.nextLeaf > 0 && g > 0.9) {
          // the next leaf to go yellows and trembles as the quarter-hour fills
          dry = this.nextLeaf * 0.75;
          ang += Math.sin(t * 6 + lf.phase) * 0.12 * this.nextLeaf;
        }
        if (len < 0.6) return;
        const fill = dry > 0 ? mixHex(pal.leafFresh[lf.tone], pal.leafDry[lf.dry], dry) : pal.leafFresh[lf.tone];
        this.drawLeaf(ctx, wx + 1.1, wy + 1.5, ang, len, 1, pal.leafShadow, null, false);
        this.drawLeaf(ctx, wx, wy, ang, len, 1, fill, pal.leafRib, false);
      });
    });
  }

  drawSproutLeaves(ctx, pal, g, wood) {
    const presence = 1 - smoothstep(0.33, 0.52, g);
    if (presence < 0.01 || wood.h < 2) return;
    const sh = getShapes();
    const { unit } = this;
    const t = this.windT;
    const cotT = lerp(1, 0.5, smoothstep(0.03, 0.1, g));
    SPROUT_LEAVES.forEach((sl) => {
      const raw = clamp((g - sl.s) / (sl.e - sl.s));
      if (raw <= 0) return;
      const pop = ease.outBack(raw, 1.4);
      const at = sl.cot ? cotT : sl.t;
      const p = cubicPt(wood.trunk, at);
      p.x += this.wind(p.x, p.y);
      const folded = -Math.PI / 2 + (Math.cos(sl.angle) > 0 ? 0.2 : -0.2);
      const ang = lerp(folded, sl.angle, ease.outCubic(raw)) + Math.sin(t * 1.4 + sl.phase) * 0.07 + this.kick * 0.28;
      const len = sl.len * unit * pop * presence * (sl.cot ? 1 - 0.35 * smoothstep(0.12, 0.2, g) : 1);
      if (len < 0.8) return;
      const flip = Math.cos(ang) < 0 ? -1 : 1;
      const r = wood.trunkRad(at) * 0.6;
      const bx = p.x + Math.cos(ang) * r;
      const by = p.y + Math.sin(ang) * r;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      ctx.scale(len, len * sl.wid * flip);
      ctx.fillStyle = pal.sproutLeaf;
      ctx.fill(sh.bigLeaf);
      ctx.fillStyle = pal.sproutLeafLight;
      ctx.fill(sh.bigLeafLit);
      if (!sl.cot) {
        ctx.strokeStyle = pal.sproutRib;
        ctx.lineWidth = 0.022;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.8;
        ctx.stroke(sh.bigLeafRib);
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  /* ---------------- ground ---------------- */
  drawMoundFront(ctx, pal, g, wood) {
    if (wood.h < 2) return;
    const R = Math.max(26, 0.25 * this.unit * this.S * smoothstep(0.3, 0.8, g) + wood.rBase * 2.2 + 10);
    const p = new Path2D();
    const x0 = this.cx - R;
    const x1 = this.cx + R;
    p.moveTo(x0, this.H + 4);
    for (let x = x0; x <= x1; x += 4) {
      const edge = smoothstep(0, 14, Math.min(x - x0, x1 - x));
      p.lineTo(x, this.moundY(x) + lerp(0.8, 3.6, edge));
    }
    p.lineTo(x1, this.H + 4);
    p.closePath();
    ctx.fillStyle = this.soilGradient(ctx, pal);
    ctx.fill(p);

    // loose soil gathered at the collar
    if (g > 0.2) {
      const k = smoothstep(0.2, 0.6, g);
      const w = wood.rBase * 2.3;
      ctx.fillStyle = pal.soilTop;
      ctx.beginPath();
      ctx.moveTo(this.cx - w, this.gY + 5);
      ctx.quadraticCurveTo(this.cx - w * 0.5, this.gY - 2 * k, this.cx, this.gY + 2.5);
      ctx.quadraticCurveTo(this.cx + w * 0.55, this.gY - 2.6 * k, this.cx + w, this.gY + 5);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawMoss(ctx, pal) {
    const { W } = this;
    const presence = (x) => smoothstep(0.07, 0.21, Math.abs((x - this.cx) / (W * 0.5)));
    const top = [];
    const bot = [];
    for (let x = -4; x <= W + 4; x += 4) {
      const pr = presence(x);
      const y = this.moundY(x);
      top.push([x, y - 2.6 * pr - 0.8 * pr * Math.sin(x * 0.33)]);
      bot.push([x, y + (4.6 + 2.6 * Math.sin(x * 0.19 + 1) + 1.8 * Math.sin(x * 0.47 + 2.2)) * pr]);
    }
    ctx.fillStyle = pal.moss;
    ctx.beginPath();
    top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = bot.length - 1; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.mossLight;
    ctx.beginPath();
    top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = top.length - 1; i >= 0; i--) {
      const pr = presence(top[i][0]);
      ctx.lineTo(top[i][0], top[i][1] + 2.1 * pr);
    }
    ctx.closePath();
    ctx.fill();
  }

  drawGrass(ctx, pal, g) {
    const { W } = this;
    const t = this.windT;
    GRASS_TUFTS.forEach((tf, i) => {
      const grow = lerp(0.42, 1, smoothstep(tf.s, tf.s + 0.5, g));
      const x0 = this.cx + tf.n * W * 0.5;
      const y0 = this.moundY(x0) - 0.5;
      for (let b = 0; b < tf.blades; b++) {
        const f = tf.blades > 1 ? b / (tf.blades - 1) - 0.5 : 0;
        const h = tf.h * grow * (1 - Math.abs(f) * 0.5) * (0.8 + seeded(i * 7 + b, 66) * 0.4);
        const lean = f * 13 + Math.sin(t * 1.3 + tf.phase + b) * 2.1 + this.kick * 2;
        const bx = x0 + f * 7;
        const w = 1.5 + h * 0.05;
        ctx.fillStyle = b % 2 ? pal.grass : pal.grassDark;
        ctx.beginPath();
        ctx.moveTo(bx - w, y0 + 2);
        ctx.quadraticCurveTo(bx - w * 0.5 + lean * 0.25, y0 - h * 0.55, bx + lean, y0 - h);
        ctx.quadraticCurveTo(bx + w * 0.9 + lean * 0.3, y0 - h * 0.5, bx + w, y0 + 2);
        ctx.closePath();
        ctx.fill();
      }
    });
  }

  drawWetPatch(ctx, pal, mound) {
    if (this.wet < 0.01 && !this.ripples.length) return;
    ctx.save();
    ctx.clip(mound);
    if (this.wet > 0.01) {
      const rx = 26 + 50 * this.wet;
      ctx.globalAlpha = this.wet;
      ctx.fillStyle = pal.wet;
      ctx.beginPath();
      ctx.ellipse(this.cx, this.gY + 5, rx, 7 + 3 * this.wet, 0, 0, TAU);
      ctx.fill();
      // shimmer glints on the damp soil
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.3;
      for (let k = 0; k < 5; k++) {
        const a = this.wet * 0.55 * (0.5 + 0.5 * Math.sin(this.clock * 7 + k * 2.1));
        const x = this.cx + (seeded(k, 91) - 0.5) * rx * 1.5;
        const y = this.moundY(x) + 4 + seeded(k, 92) * 9;
        const w = 4 + seeded(k, 93) * 7;
        ctx.strokeStyle = `rgba(${pal.ripple}, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.quadraticCurveTo(x, y - 1.6, x + w, y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    this.ripples.forEach((rp) => {
      const e = clamp((this.clock - rp.t0) / rp.max);
      const rx = 4 + 30 * ease.outCubic(e);
      ctx.strokeStyle = `rgba(${pal.ripple}, ${((1 - e) * 0.62).toFixed(3)})`;
      ctx.lineWidth = 1.5 * (1 - e) + 0.5;
      ctx.beginPath();
      ctx.ellipse(rp.x, this.moundY(rp.x) + 3.5, rx, rx * 0.24, 0, 0, TAU);
      ctx.stroke();
    });
    ctx.restore();
  }

  /* ---------------- seed (Beat 1) ---------------- */
  drawSeed(ctx, pal, g, mound) {
    const sh = getShapes();
    const { cx, gY, unit } = this;
    const fadeOut = 1 - smoothstep(0.17, 0.26, g);
    if (fadeOut < 0.01) return;
    const seedH = clamp(unit * 0.078, 18, 30);
    const restY = gY + seedH * 0.13;
    const planting = this.cue && this.cue.type === 'plant';
    const tc = planting ? this.clock - this.cue.t0 : 99;

    let y = restY;
    let scale = 1;
    let sx = 1;
    let sy = 1;
    let rot = 0.12;
    let airborne = false;
    let lip = 1;
    if (planting && tc < PLANT.impact) {
      airborne = true;
      lip = 0;
      const startY = Math.max(this.top + seedH, gY - unit * 0.92);
      const appear = clamp((tc - PLANT.appear) / 0.26);
      if (appear <= 0) return;
      scale = ease.outBack(appear, 2.2);
      const f = ease.inQuad(clamp((tc - PLANT.drop) / (PLANT.impact - PLANT.drop)));
      const hover = tc < PLANT.drop ? Math.sin((tc - PLANT.appear) * 9) * 2.2 * (1 - appear * 0.4) : 0;
      y = lerp(startY, gY - seedH * 0.5, f) + hover;
      rot = lerp(-0.5, 0.12, f) + Math.sin(tc * 7) * 0.08 * (1 - f);
      sy = 1 + 0.12 * f;
      sx = 1 - 0.07 * f;

      // soft landing shadow gathers on the soil
      ctx.save();
      ctx.clip(mound);
      ctx.globalAlpha = 0.5 * appear * (0.3 + 0.7 * f);
      ctx.fillStyle = pal.shadow;
      ctx.beginPath();
      ctx.ellipse(cx, gY + 4, lerp(22, 11, f), lerp(6, 3.4, f), 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      // speed lines
      if (f > 0.08) {
        ctx.strokeStyle = pal.seedLight;
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.4;
        [-0.34, 0.3].forEach((o, i) => {
          ctx.globalAlpha = 0.34 * f * (1 - f * 0.4);
          ctx.beginPath();
          ctx.moveTo(cx + o * seedH, y - seedH * 0.6);
          ctx.lineTo(cx + o * seedH, y - seedH * (0.6 + (1.4 + i * 0.5) * f));
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
    } else if (planting) {
      const tau = tc - PLANT.impact;
      const q = clamp(tau / 0.3);
      y = lerp(gY - seedH * 0.5, restY, ease.outCubic(clamp(tau / (PLANT.settle - PLANT.impact))));
      const squash = Math.sin(Math.PI * q) * (1 - q * 0.4);
      sy = 1 - 0.24 * squash;
      sx = 1 + 0.2 * squash;
      lip = ease.outBack(clamp(tau / 0.3), 2.4);

      // soil shock rings + kicked-up crumbs
      ctx.save();
      ctx.clip(mound);
      [0, 0.13].forEach((off) => {
        const e = clamp((tau - off) / 0.6);
        if (e <= 0 || e >= 1) return;
        const rx = 10 + 46 * ease.outCubic(e);
        ctx.strokeStyle = pal.soilRim;
        ctx.globalAlpha = (1 - e) * 0.7;
        ctx.lineWidth = 1.8 * (1 - e) + 0.5;
        ctx.beginPath();
        ctx.ellipse(cx, gY + 4, rx, rx * 0.21, 0, 0, TAU);
        ctx.stroke();
      });
      ctx.restore();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 14; i++) {
        const a = -Math.PI / 2 + (seeded(i, 101) - 0.5) * 2.3;
        const sp = 70 + seeded(i, 102) * 120;
        const px = cx + Math.cos(a) * 6 + Math.cos(a) * sp * tau;
        const py = gY - 2 + Math.sin(a) * sp * tau + 0.5 * 620 * tau * tau;
        if (tau > 0.75 || py > this.moundY(px) + 2) continue;
        ctx.globalAlpha = clamp(1.2 - tau / 0.62);
        ctx.fillStyle = i % 3 === 0 ? pal.soilRim : i % 3 === 1 ? pal.soilTop : pal.soilMid;
        ctx.beginPath();
        ctx.arc(px, py, 1.1 + seeded(i, 103) * 1.7, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // the planting hollow
    if (!airborne) {
      ctx.globalAlpha = 0.55 * fadeOut * clamp(lip);
      ctx.fillStyle = pal.soilDeep;
      ctx.beginPath();
      ctx.ellipse(cx, gY + 2.5, seedH * 0.62, 3.6, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // seed coat: cracks open into two halves as the shoot pushes through
    const crack = airborne ? 0 : smoothstep(0.004, 0.07, g) * 0.34;
    ctx.save();
    if (!airborne) {
      ctx.beginPath();
      ctx.rect(cx - seedH * 2, gY - seedH * 3, seedH * 4, seedH * 3 + 3.2);
      ctx.clip();
    }
    ctx.globalAlpha = fadeOut;
    ctx.translate(cx, y + (1 - fadeOut) * seedH * 0.4);
    ctx.rotate(rot * (airborne ? 1 : 1 - smoothstep(0, 0.05, g)));
    ctx.scale(seedH * scale * sx, seedH * scale * sy);
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(0, 0.5);
      ctx.rotate(side * crack);
      ctx.translate(0, -0.5);
      ctx.beginPath();
      if (side < 0) ctx.rect(-1, -1, 1, 2);
      else ctx.rect(0, -1, 1, 2);
      ctx.clip();
      const grad = ctx.createLinearGradient(-0.4, -0.4, 0.42, 0.42);
      grad.addColorStop(0, pal.seedLight);
      grad.addColorStop(0.45, pal.seed);
      grad.addColorStop(1, pal.seedShade);
      ctx.fillStyle = grad;
      ctx.fill(sh.seedPath);
      ctx.restore();
    });
    // seam + glint
    ctx.strokeStyle = pal.seedShade;
    ctx.globalAlpha = fadeOut * 0.7 * (1 - crack * 2.4);
    ctx.lineWidth = 0.035;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -0.44);
    ctx.quadraticCurveTo(0.07, 0, 0, 0.44);
    ctx.stroke();
    ctx.globalAlpha = fadeOut * 0.55;
    ctx.fillStyle = pal.seedLight;
    ctx.beginPath();
    ctx.ellipse(-0.16, -0.2, 0.06, 0.15, 0.35, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;

    // parted soil lips hugging the seed
    if (lip > 0.01) {
      const k = clamp(lip, 0, 1.25) * fadeOut;
      [-1, 1].forEach((side) => {
        const bx = cx + side * seedH * 0.56;
        const w = seedH * 0.62;
        const hgt = (4.4 + (side > 0 ? 1.2 : 0)) * k;
        ctx.fillStyle = pal.soilTop;
        ctx.beginPath();
        ctx.moveTo(bx - w * 0.75, gY + 3.5);
        ctx.quadraticCurveTo(bx - w * 0.1, gY - hgt * 1.5, bx + w * 0.75, gY + 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.soilRim;
        ctx.globalAlpha = 0.6 * k;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bx - w * 0.5, gY + 0.6);
        ctx.quadraticCurveTo(bx - w * 0.1, gY - hgt * 1.02, bx + w * 0.42, gY + 0.2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
      for (let i = 0; i < 7; i++) {
        const px = cx + (seeded(i, 111) - 0.5) * seedH * 2.6;
        ctx.globalAlpha = 0.85 * fadeOut * clamp(lip);
        ctx.fillStyle = i % 2 ? pal.soilRim : pal.soilMid;
        ctx.beginPath();
        ctx.arc(px, this.moundY(px) + 1.2 + seeded(i, 112) * 3, 0.9 + seeded(i, 113) * 1.2, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- water (Beat 2) ---------------- */
  drawWater(ctx, pal) {
    if (!this.drops.length && !this.splashes.length) return;
    const sh = getShapes();
    ctx.lineCap = 'round';
    this.drops.forEach((d) => {
      const tail = 0.034;
      ctx.strokeStyle = pal.water;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = d.size * 1.5;
      ctx.beginPath();
      ctx.moveTo(d.x - d.vx * tail, d.y - d.vy * tail);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
      ctx.fillStyle = pal.waterCore;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * 0.6, 0, TAU);
      ctx.fill();
      if (d.star) {
        const tw = 0.5 + 0.5 * Math.sin(this.clock * 26 + d.tw);
        ctx.save();
        ctx.translate(d.x + 3, d.y - 2);
        ctx.scale(2.4 + 3 * tw, 2.4 + 3 * tw);
        ctx.globalAlpha = 0.5 + 0.5 * tw;
        ctx.fillStyle = pal.sparkle;
        ctx.fill(sh.star);
        ctx.restore();
      }
    });
    this.splashes.forEach((s) => {
      const a = 1 - s.life / s.max;
      ctx.globalAlpha = a;
      ctx.fillStyle = pal.water;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, TAU);
      ctx.fill();
      if (s.star) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.scale(3.4 * a + 1, 3.4 * a + 1);
        ctx.fillStyle = pal.sparkle;
        ctx.fill(sh.star);
        ctx.restore();
      }
    });
    ctx.globalAlpha = 1;
  }

  drawCan(ctx, pal) {
    const pose = this.canPose();
    if (!pose) return;
    const fade = clamp(pose.tc / 0.18) * clamp((WATER.end - pose.tc) / 0.2);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.tilt);
    ctx.scale(pose.s, pose.s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // handles (behind the body)
    const handle = new Path2D('M17 -12C41 -17 43 13 18 12');
    const topHandle = new Path2D('M-10 -16C-9 -37 14 -37 15 -16');
    [handle, topHandle].forEach((h) => {
      ctx.strokeStyle = pal.canShade;
      ctx.lineWidth = 5.4;
      ctx.stroke(h);
      ctx.strokeStyle = pal.can;
      ctx.lineWidth = 2.6;
      ctx.stroke(h);
    });

    // spout + brace
    ctx.strokeStyle = pal.canShade;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-31, -5.4);
    ctx.lineTo(-18.6, -12.5);
    ctx.stroke();
    const spoutGrad = ctx.createLinearGradient(-36, -14, -28, 4);
    spoutGrad.addColorStop(0, pal.canLight);
    spoutGrad.addColorStop(0.45, pal.can);
    spoutGrad.addColorStop(1, pal.canShade);
    ctx.fillStyle = spoutGrad;
    ctx.beginPath();
    ctx.moveTo(-16, 1);
    ctx.lineTo(-43.7, -16.9);
    ctx.lineTo(-46.3, -13.1);
    ctx.lineTo(-16, 13);
    ctx.closePath();
    ctx.fill();

    // rose (sprinkler head)
    ctx.fillStyle = pal.canShade;
    ctx.beginPath();
    ctx.moveTo(-43.7, -16.9);
    ctx.lineTo(-44.9, -24.7);
    ctx.lineTo(-54.1, -11.6);
    ctx.lineTo(-46.3, -13.1);
    ctx.closePath();
    ctx.fill();
    const roseRot = Math.atan2(-0.819, 0.574);
    ctx.fillStyle = pal.canLight;
    ctx.beginPath();
    ctx.ellipse(-49.7, -18.3, 8.2, 3.1, roseRot, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = pal.canShade;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = pal.canDark;
    [-5, -2.5, 0, 2.5, 5].forEach((o) => {
      ctx.beginPath();
      ctx.arc(-50.1 + 0.574 * o, -18.6 - 0.819 * o, 0.75, 0, TAU);
      ctx.fill();
    });

    // body
    const body = new Path2D('M-20 -15L-17 15Q-17 19 -12 19.6Q0 22 12 19.6Q17 19 17 15L20 -15Z');
    const bodyGrad = ctx.createLinearGradient(-20, 0, 20, 0);
    bodyGrad.addColorStop(0, pal.can);
    bodyGrad.addColorStop(0.2, pal.canLight);
    bodyGrad.addColorStop(0.5, pal.can);
    bodyGrad.addColorStop(1, pal.canShade);
    ctx.fillStyle = bodyGrad;
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    ctx.strokeStyle = pal.canShade;
    ctx.globalAlpha = fade * 0.75;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, -6.5);
    ctx.quadraticCurveTo(0, -2.6, 20, -6.5);
    ctx.moveTo(-18, 9.5);
    ctx.quadraticCurveTo(0, 13.4, 18, 9.5);
    ctx.stroke();
    ctx.globalAlpha = fade * 0.55;
    ctx.fillStyle = pal.canLight;
    ctx.beginPath();
    ctx.ellipse(-11.5, 1, 1.9, 12, 0.05, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = fade;

    // mouth
    ctx.fillStyle = pal.canInside;
    ctx.beginPath();
    ctx.ellipse(0, -15, 20, 4.7, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.water;
    ctx.globalAlpha = fade * 0.55;
    ctx.beginPath();
    ctx.ellipse(-2, -13.6, 14, 2.4, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = pal.canLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -15, 20, 4.7, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  /* ---------------- shed leaves (Beat 4) ---------------- */
  slotOf(lf) {
    const x = this.cx + lf.slotN * this.W * 0.46;
    const n = (x - this.cx) / (this.W * 0.5);
    const visible = Math.max(10, 34 - this.sag * n * n);
    return { x, y: this.moundY(x) + 3 + lf.slotF * (visible - 6) };
  }

  drawGroundLeaves(ctx, pal) {
    const { leaves } = getCanopy();
    for (let i = 0; i < SHED_TOTAL; i++) {
      const st = this.leafState[i];
      if (st.state !== 2 && st.state !== 3) continue;
      const lf = leaves[i];
      const slot = this.slotOf(lf);
      let alpha = 1;
      let lift = 0;
      if (st.state === 3) {
        const u = clamp((this.clock - st.t0) / 0.38);
        alpha = 1 - u;
        lift = ease.outCubic(u) * 12;
        if (this.clock - st.t0 > 0.6) st.state = 0;
        if (alpha <= 0.01) continue;
      }
      const len = Math.max(13, (this.leafL[i] || 14) * 0.95);
      ctx.globalAlpha = alpha * 0.8;
      this.drawLeaf(ctx, slot.x + 1, slot.y + 1.6 - lift, lf.restRot, len, 0.62, pal.leafShadow, null, true);
      ctx.globalAlpha = alpha;
      this.drawLeaf(ctx, slot.x, slot.y - lift, lf.restRot, len, 0.62, pal.leafDry[lf.dry], pal.leafDryRib, true);
    }
    ctx.globalAlpha = 1;
  }

  drawFallingLeaves(ctx, pal) {
    const { leaves } = getCanopy();
    for (let i = 0; i < SHED_TOTAL; i++) {
      const st = this.leafState[i];
      if (st.state !== 1 || !st.started) continue;
      const lf = leaves[i];
      const slot = this.slotOf(lf);
      const dist = Math.max(40, slot.y - st.sy);
      const dur = 1.45 + dist / 235 + lf.durJitter;
      const u = clamp((this.clock - st.t0) / dur);
      if (u >= 1) {
        st.state = 2;
        continue;
      }
      const len0 = this.leafL[i] || 14;
      const len = lerp(len0, Math.max(13.5, len0), smoothstep(0, 0.4, u));
      // drag-dominated fall: a slow release, then a near-constant drift with a pendulum swing
      const e = lerp(u, u * u, 0.5);
      const env = Math.pow(Math.sin(Math.PI * clamp(u * 1.02)), 0.7);
      const swing = TAU * lf.swayFreq * u + lf.swayPhase;
      const amp = lf.swayAmp * this.unit;
      const x = lerp(st.sx + len0 * 0.5 * Math.cos(st.sa), slot.x, ease.inOutSine(u)) + Math.sin(swing) * amp * env;
      const y = lerp(st.sy + len0 * 0.5 * Math.sin(st.sa), slot.y, e) - Math.abs(Math.sin(swing)) * amp * 0.24 * env;
      const rot = lerp(st.sa, lf.restRot, ease.inOutCubic(u)) + Math.cos(swing) * 0.9 * env;
      let flip = lerp(1, Math.cos(TAU * lf.spinFreq * u + lf.swayPhase * 1.7), env);
      flip = lerp(flip, 0.62, smoothstep(0.82, 1, u));
      if (Math.abs(flip) < 0.2) flip = flip < 0 ? -0.2 : 0.2;
      const fill = mixHex(pal.leafFresh[lf.tone], pal.leafDry[lf.dry], smoothstep(0.02, 0.55, u));
      ctx.globalAlpha = 0.5 * smoothstep(0.75, 1, u);
      this.drawLeaf(ctx, slot.x + 1, slot.y + 1.6, lf.restRot, Math.max(13, len0 * 0.95), 0.62, pal.leafShadow, null, true);
      ctx.globalAlpha = 1;
      this.drawLeaf(ctx, x, y, rot, len, flip, fill, u > 0.3 ? pal.leafDryRib : pal.leafRib, true);
    }
    ctx.globalAlpha = 1;
  }

  drawBloom(ctx, pal) {
    const tb = this.clock - this.bloomT0;
    if (tb < 0 || tb > 1.5) return;
    const sh = getShapes();
    const e = tb / 1.5;
    const { cx, gY, unit } = this;
    const cy = gY - unit * 0.68 * this.S;
    const r = unit * (0.24 + 0.46 * ease.outCubic(e));
    const ring = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
    const a = (1 - e) * 0.2;
    ring.addColorStop(0, `rgba(${pal.bloom}, 0)`);
    ring.addColorStop(0.72, `rgba(${pal.bloom}, ${a.toFixed(3)})`);
    ring.addColorStop(1, `rgba(${pal.bloom}, 0)`);
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * TAU + seeded(i, 121) * 0.5;
      const d = unit * (0.2 + 0.4 * ease.outCubic(e)) * (0.7 + seeded(i, 122) * 0.55);
      const size = (2 + seeded(i, 123) * 3.2) * Math.sin(Math.PI * e);
      if (size < 0.3) continue;
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.72);
      ctx.scale(size, size);
      ctx.globalAlpha = Math.sin(Math.PI * e) * 0.9;
      ctx.fillStyle = `rgb(${pal.bloom})`;
      ctx.fill(sh.star);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

const engineMap = new WeakMap();

/**
 * Mounts or updates the botanical scene inside `container`.
 *
 * Options:
 *   scene       string key for the current screen; a change (without a cue) ends any running cue
 *   cue         'plant' (seed drops, soil parts, shoot emerges) | 'water' (can pours, tree surges)
 *   growth      0..1 target (0 bare soil · ~0.1 sprout · ~0.72 lush tree · 1 mature)
 *   shedCount   0..96 leaves shed (integer); leaves detach / flutter / settle to match
 *   nextLeaf    0..1 progress toward the next shed leaf (it yellows + trembles)
 *   topPx/groundPx  layout band in container pixels: crown clearance + soil crest
 *   animate     ambient motion (wind, motes). Transitions always animate.
 *   theme       'dark' | 'light'
 *   paused      stop the render loop entirely (hidden tabs)
 */
export function syncBotanicalStage(container, options = {}) {
  if (!container) return;
  let engine = engineMap.get(container);
  if (!engine || !container.querySelector('.botanical-canvas')) {
    if (options.paused) return;
    engine = new BotanicalEngine(container);
    engineMap.set(container, engine);
  }
  engine.update(options);
}

/**
 * Mini botanical tree for the home-screen widget. The crown thins and leaves move from the canopy to the
 * soil as `leavesLeft` drops, so the widget mirrors the Today tree. Colours come from `--wt-*` CSS variables.
 */
const WIDGET_BLOBS = [
  // [cx, cy, r, tone, vitality needed to keep this clump]
  [39, 54, 17, 0, 0.35], [81, 52, 17, 0, 0.35], [60, 38, 21, 0, 0.04], [60, 56, 16, 0, 0.04],
  [46, 42, 15, 1, 0.2], [74, 41, 15, 1, 0.2], [60, 52, 13, 1, 0.04], [31, 59, 10, 1, 0.6], [89, 58, 10, 1, 0.6], [60, 27, 13, 1, 0.45],
  [43, 37, 9, 2, 0.2], [70, 35, 10, 2, 0.2], [57, 23, 8, 2, 0.45], [56, 48, 8, 2, 0.04], [29, 56, 6, 2, 0.6], [86, 54, 6, 2, 0.6],
  [41, 34, 4.5, 3, 0.2], [68, 31, 5, 3, 0.2], [55, 45, 4, 3, 0.04],
];
const WIDGET_LEAF_COUNT = 24;

export function renderWidgetTreeSVG(leavesLeft, total = 96) {
  const vitality = clamp(total > 0 ? leavesLeft / total : 0);
  const kept = leavesLeft > 0 ? Math.max(1, Math.round(vitality * WIDGET_LEAF_COUNT)) : 0;
  // Soil crest: flat strip that swells into a mound under the trunk. The strip runs far past the
  // viewBox on purpose - the svg overflows and the widget clips it, so soil sits flush to the widget edge.
  const mound = (x) => 106 - 7 * (Math.cos(Math.PI * clamp((x - 60) / 72, -1, 1)) + 1);
  const crest = (dy) => {
    let d = `M-600 ${106 + dy}`;
    for (let x = -12; x <= 132; x += 6) d += `L${x} ${(mound(x) + dy).toFixed(1)}`;
    return `${d}L720 ${106 + dy}`;
  };
  const blobs = WIDGET_BLOBS.filter((b) => vitality >= b[4])
    .map(([cx, cy, r, tone]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--wt-f${tone})"/>`)
    .join('');
  let onTree = '';
  let onSoil = '';
  for (let i = 0; i < WIDGET_LEAF_COUNT; i++) {
    const rot = Math.round(seeded(i, 203) * 360);
    if (i < kept) {
      const r = Math.sqrt((i + 0.6) / WIDGET_LEAF_COUNT) * (0.45 + 0.55 * Math.min(1, vitality + 0.25));
      const th = i * 2.39996 + 0.7;
      const x = (60 + Math.cos(th) * r * 30).toFixed(1);
      const y = (41 + Math.sin(th) * r * 21).toFixed(1);
      onTree += `<path d="M0 0C1.6-2.3 4.6-2.3 6.4 0C4.6 2.3 1.6 2.3 0 0Z" transform="translate(${x} ${y}) rotate(${rot})" fill="var(--wt-leaf)"/>`;
    } else {
      const x = 8 + seeded(i, 201) * 98;
      const y = (mound(x) + 2.2 + seeded(i, 202) * 4.2).toFixed(1);
      onSoil += `<path d="M0 0C1.6-1.8 4.6-1.8 6.4 0C4.6 1.8 1.6 1.8 0 0Z" transform="translate(${x.toFixed(1)} ${y}) rotate(${(rot % 50) - 25})" fill="var(--wt-gold)"/>`;
    }
  }
  return `
    <svg class="widget-tree" viewBox="0 0 120 132" aria-hidden="true">
      <circle class="widget-tree__halo" cx="60" cy="50" r="48" fill="var(--wt-halo)"/>
      <path d="M52 101C56 96 57 88 57 76C57 70 54 64 46.5 57.5L49 55C54 59.5 57.5 63 59 67C59.5 60 59.3 53 59 46H62.2C62.2 54 62.5 61 62.5 66C64 62 67 58 72.5 53.5L75 56C68 62 64.5 68 64 76C64 88 65 96 69 101Z" fill="var(--wt-bark)"/>
      <path d="M61 99C62.3 92 62.3 82 62 72C62.6 66 65 61 69 57L75 56C68 62 64.5 68 64 76C64 88 65 96 69 101Z" fill="var(--wt-bark-shade)" opacity="0.7"/>
      ${blobs}
      ${onTree}
      <path d="${crest(0)}V190H-600Z" fill="var(--wt-soil)"/>
      <path d="${crest(7)}V190H-600Z" fill="var(--wt-soil-deep)"/>
      <path d="${crest(0)}" fill="none" stroke="var(--wt-moss)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      ${onSoil}
    </svg>
  `;
}

/**
 * Concentric tree-ring emblem for Onboarding Step 2 (Years connected vs life age).
 */
export function renderGrowthRingsSVG(age, connectedYears) {
  const totalRings = 6;
  const socialRatio = age > 0 ? Math.min(1, connectedYears / age) : 0.4;
  const activeRings = Math.max(1, Math.round(socialRatio * totalRings));

  const rings = Array.from({ length: totalRings }, (_, i) => {
    const r = 10 + i * 6.5;
    const isSocial = i >= totalRings - activeRings;
    return `<circle cx="48" cy="48" r="${r}" fill="none" stroke="${isSocial ? 'var(--accent)' : 'var(--track)'}" stroke-width="${isSocial ? '2.4' : '1.5'}" opacity="${isSocial ? 0.95 : 0.75}" />`;
  }).join('');

  return `
    <svg viewBox="0 0 96 96" aria-hidden="true">
      <circle cx="48" cy="48" r="45" fill="var(--surface-2)" />
      ${rings}
      <circle cx="48" cy="48" r="4" fill="var(--leaf-2)" />
    </svg>
  `;
}

/**
 * Botanical shield illustration for Onboarding Step 3 (Digital Wellbeing / Screen Time permission).
 */
export function renderShieldLeafSVG() {
  return `
    <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <path d="M28 6L46 13.5V27.5C46 38.7 38.2 47.4 28 50.5C17.8 47.4 10 38.7 10 27.5V13.5L28 6Z" fill="rgba(181,201,159,0.14)" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>
      <path d="M36 18C26 17 20 23 21 32C28 33 35 27 36 18Z" fill="var(--accent)" />
      <path d="M20 37L31 24" stroke="var(--on-accent)" stroke-width="1.8" stroke-linecap="round"/>
    </svg>
  `;
}

export function renderAppIconSVG(id) {
  switch (id) {
    case 'instagram':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e4a8c7" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#e4a8c7" stroke="none"/></svg>`;
    case 'youtube':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e59384" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5L15.5 12L10 14.5Z" fill="#e59384" stroke="none"/></svg>`;
    case 'whatsapp':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9dbb75" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 0 1 7.8 13.5L21 21l-4.6-1.1A9 9 0 1 1 12 3Z"/><path d="M9.5 9.5c.3 2.5 2.5 4.7 5 5l1.2-1.2"/></svg>`;
    case 'facebook':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ebde0" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M14 21v-8h2.5l.5-3H14V8.5c0-.8.5-1.5 1.5-1.5H17V4.3c-.4-.1-1.3-.3-2.2-.3-2.2 0-3.8 1.4-3.8 4V10H8.5v3H11v8"/></svg>`;
    case 'tiktok':
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#cedba8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4v11.5a3.5 3.5 0 1 1-3-3.46"/><path d="M14 4c.8 2.4 2.7 4 5 4.3"/></svg>`;
    default:
      return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>`;
  }
}
