export type ThemeMode = 'dark' | 'light';

export interface ThemePalette {
  mode: ThemeMode;
  canvas: string;
  canvasElevated: string;
  surface: string;
  surface2: string;
  ink: string;
  muted: string;
  accent: string;
  accentBright: string;
  onAccent: string;
  border: string;
  track: string;
  danger: string;
  leaf1: string;
  leaf2: string;
  leaf3: string;
  leaf4: string;
  bark: string;
  barkShade: string;
  barkLight: string;
  stem: string;
  foliage: string[];
  leafFresh: string[];
  leafDry: string[];
  soilTop: string;
  soilMid: string;
  soilDeep: string;
  soilRim: string;
  moss: string;
  mossLight: string;
  seed: string;
  seedShade: string;
  seedLight: string;
  water: string;
  waterCore: string;
  can: string;
  canLight: string;
  canShade: string;
  canInside: string;
  halo: string;
  widget: WidgetPalette;
  home: HomeMockPalette;
  // Controls planted directly in the soil (onboarding trays)
  onSoil: string;
  onSoilMuted: string;
  onSoilLine: string;
  onSoilAccent: string;
  soilBtn: string;
  soilBtnInk: string;
}

/** Mini botanical palette of the home-screen widget (prototype `--wt-*`, shared with the native widget). */
export interface WidgetPalette {
  card: string;
  cardBorder: string;
  foliage: [string, string, string, string];
  leaf: string;
  gold: string;
  goldTrack: string; // gold @ 46% — shed vitality segments
  bark: string;
  barkShade: string;
  soil: string;
  soilDeep: string;
  moss: string;
  halo: string;
  onSoil: string;
  onSoilMuted: string;
}

/** Home-screen preview wallpaper / icon tones (prototype `--hs-*`). */
export interface HomeMockPalette {
  ink: string;
  muted: string;
  tile: string;
  tileLine: string;
  hill1: string;
  hill2: string;
  glowA: string;
  glowB: string;
  skyTop: string;
  skyBottom: string;
  tints: Record<'a' | 'b' | 'c' | 'd' | 'e', string>;
}

export const PALETTES: Record<ThemeMode, ThemePalette> = {
  dark: {
    mode: 'dark',
    canvas: '#171b17',
    canvasElevated: '#1d221d',
    surface: '#232923',
    surface2: '#293225',
    ink: '#eff1e9',
    muted: '#a9b5a4',
    accent: '#b5c99f',
    accentBright: '#cbe0b2',
    onAccent: '#172014',
    border: '#343f31',
    track: '#313b2d',
    danger: '#e59384',
    leaf1: '#bbcf90',
    leaf2: '#9dbb75',
    leaf3: '#cedba8',
    leaf4: '#859d62',
    bark: '#6b5442',
    barkShade: '#43332a',
    barkLight: '#96795f',
    stem: '#79a556',
    foliage: ['#1f3626', '#2c4a2e', '#3f6638', '#598546', '#7ea65a', '#abc97a'],
    leafFresh: ['#8db863', '#a8cc79', '#c6e096'],
    leafDry: ['#d8b45e', '#c9944c', '#e3c878'],
    soilTop: '#4b3a2d',
    soilMid: '#34281f',
    soilDeep: '#1e1814',
    soilRim: '#7a604a',
    moss: '#3f5c33',
    mossLight: '#5f8646',
    seed: '#b98a56',
    seedShade: '#7c5532',
    seedLight: '#e6c08e',
    water: '#a9dcec',
    waterCore: '#f1fbff',
    can: '#c98a5c',
    canLight: '#f0c49d',
    canShade: '#8f5a39',
    canInside: '#33201a',
    halo: 'rgba(170, 206, 148, 0.14)',
    onSoil: '#f1ede2',
    onSoilMuted: 'rgba(241, 237, 226, 0.64)',
    onSoilLine: 'rgba(241, 237, 226, 0.2)',
    onSoilAccent: '#c6dca8',
    soilBtn: '#b5c99f',
    soilBtnInk: '#172014',
    widget: {
      card: 'rgba(31, 37, 31, 0.95)',
      cardBorder: 'rgba(181, 201, 159, 0.2)',
      foliage: ['#24432b', '#37653c', '#5d8f4a', '#93bf68'],
      leaf: '#c1df93',
      gold: '#d8b45e',
      goldTrack: 'rgba(216, 180, 94, 0.46)',
      bark: '#7d624a',
      barkShade: '#4a382c',
      soil: '#4f3d30',
      soilDeep: '#2c221b',
      moss: '#4c7040',
      halo: 'rgba(170, 206, 148, 0.09)',
      onSoil: '#efe6d3',
      onSoilMuted: 'rgba(239, 230, 211, 0.7)',
    },
    home: {
      ink: '#eef1e6',
      muted: 'rgba(238, 241, 230, 0.62)',
      tile: 'rgba(255, 255, 255, 0.07)',
      tileLine: 'rgba(255, 255, 255, 0.09)',
      hill1: 'rgba(74, 104, 62, 0.3)',
      hill2: 'rgba(48, 74, 44, 0.5)',
      glowA: '#2c3b2d',
      glowB: '#24301f',
      skyTop: '#161c16',
      skyBottom: '#0f140f',
      tints: { a: '#a9c88f', b: '#8fc3d2', c: '#e0bb86', d: '#e2a3b4', e: '#b9c0c9' },
    },
  },
  light: {
    mode: 'light',
    canvas: '#f4f5ee',
    canvasElevated: '#ebede3',
    surface: '#ffffff',
    surface2: '#eef1e6',
    ink: '#222b20',
    muted: '#5c6855',
    accent: '#44603b',
    accentBright: '#56764c',
    onAccent: '#ffffff',
    border: '#d8dfd0',
    track: '#dfe5d6',
    danger: '#b44a3e',
    leaf1: '#698552',
    leaf2: '#829766',
    leaf3: '#526f43',
    leaf4: '#8c9c73',
    bark: '#7b5b41',
    barkShade: '#553c2b',
    barkLight: '#a47d5a',
    stem: '#5f9443',
    foliage: ['#23492e', '#2f5d35', '#41773e', '#5a934a', '#7bae5a', '#a2c974'],
    leafFresh: ['#86ba5a', '#a1cf70', '#c0e08c'],
    leafDry: ['#ecc95e', '#dd9f45', '#f3dc8c'],
    soilTop: '#a27f5e',
    soilMid: '#7c5d45',
    soilDeep: '#5a4130',
    soilRim: '#c9ab87',
    moss: '#5f8a43',
    mossLight: '#86b35e',
    seed: '#b07d47',
    seedShade: '#7a502b',
    seedLight: '#e2b780',
    water: '#4f9fc4',
    waterCore: '#d6f0fa',
    can: '#c5855a',
    canLight: '#edbf96',
    canShade: '#8a5535',
    canInside: '#3a2419',
    halo: 'rgba(226, 234, 200, 0.55)',
    onSoil: '#fcf7ea',
    onSoilMuted: 'rgba(252, 247, 234, 0.8)',
    onSoilLine: 'rgba(252, 247, 234, 0.36)',
    onSoilAccent: '#e9f6cc',
    soilBtn: '#f8f4e6',
    soilBtnInk: '#2c4126',
    widget: {
      card: 'rgba(253, 254, 249, 0.95)',
      cardBorder: 'rgba(68, 96, 59, 0.14)',
      foliage: ['#2f5d35', '#4a8442', '#74ab57', '#a6cf78'],
      leaf: '#c9e89b',
      gold: '#dd9f45',
      goldTrack: 'rgba(221, 159, 69, 0.46)',
      bark: '#7b5b41',
      barkShade: '#553c2b',
      soil: '#a27f5e',
      soilDeep: '#7c5d45',
      moss: '#6d9a4b',
      halo: 'rgba(214, 230, 186, 0.5)',
      onSoil: '#fff7e6',
      onSoilMuted: 'rgba(255, 247, 230, 0.84)',
    },
    home: {
      ink: '#26331f',
      muted: 'rgba(38, 51, 31, 0.66)',
      tile: 'rgba(255, 255, 255, 0.6)',
      tileLine: 'rgba(60, 80, 48, 0.12)',
      hill1: 'rgba(142, 176, 112, 0.34)',
      hill2: 'rgba(110, 150, 86, 0.36)',
      glowA: '#fbf3dc',
      glowB: '#dcebd0',
      skyTop: '#eef2e3',
      skyBottom: '#dfe8d2',
      tints: { a: '#4f7a43', b: '#3f7f93', c: '#a8763a', d: '#a8566a', e: '#5c6470' },
    },
  },
};
