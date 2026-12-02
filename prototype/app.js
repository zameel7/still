import {
  renderAppIconSVG,
  renderGrowthRingsSVG,
  renderShieldLeafSVG,
  renderWidgetTreeSVG,
  syncBotanicalStage,
} from './illustrations.js';

const STORAGE_KEY = 'still-prototype-v3';
const CURRENT_YEAR = new Date().getFullYear();

const DEFAULT_APPS = [
  { id: 'instagram', name: 'Instagram', seconds: 4380, reels: 64, shorts: 0, supportsMedia: 'Reels', enabled: true },
  { id: 'youtube', name: 'YouTube', seconds: 2925, reels: 0, shorts: 38, supportsMedia: 'Shorts', enabled: true },
  { id: 'whatsapp', name: 'WhatsApp', seconds: 1273, reels: 0, shorts: 0, supportsMedia: 'Messages', enabled: true },
  { id: 'facebook', name: 'Facebook', seconds: 680, reels: 12, shorts: 0, supportsMedia: 'Reels', enabled: true },
  { id: 'tiktok', name: 'TikTok', seconds: 0, reels: 0, shorts: 0, supportsMedia: 'Short videos', enabled: false },
];

const WEEK_HISTORY = [
  { day: 'M', full: 'Monday', seconds: 10800, reels: 58, shorts: 31 },
  { day: 'T', full: 'Tuesday', seconds: 9000, reels: 46, shorts: 25 },
  { day: 'W', full: 'Wednesday', seconds: 14400, reels: 89, shorts: 44 },
  { day: 'T', full: 'Thursday', seconds: 12240, reels: 71, shorts: 39 },
  { day: 'F', full: 'Friday', seconds: 10080, reels: 52, shorts: 29 },
  { day: 'S', full: 'Saturday', seconds: 13680, reels: 84, shorts: 48 },
  { day: 'S', full: 'Today', seconds: 9258, reels: 76, shorts: 38 },
];

const HS_GLYPHS = {
  photos: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="m4.5 16 4-4 3.5 3.5 3-3 4.5 4.5"/><circle cx="15.5" cy="9.5" r="1.2"/>',
  maps: '<path d="M12 21s6-5.5 6-10a6 6 0 1 0-12 0c0 4.5 6 10 6 10Z"/><circle cx="12" cy="11" r="2"/>',
  notes: '<rect x="6" y="4" width="12" height="16" rx="2.5"/><path d="M9 9h6M9 12h6M9 15h3"/>',
  music: '<path d="M9 17V6l10-2v11"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="15" r="2"/>',
  phone: '<path d="M6.5 4h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 6a2 2 0 0 1 2-2Z"/>',
  messages: '<path d="M5 6h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/>',
  browser: '<circle cx="12" cy="12" r="8"/><path d="m15 9-1.8 4.2L9 15l1.8-4.2Z"/>',
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3v10H4Z"/><circle cx="12" cy="13" r="3"/>',
};
const HS_APPS = [
  { id: 'photos', label: 'Photos', tint: 'a' },
  { id: 'maps', label: 'Maps', tint: 'b' },
  { id: 'notes', label: 'Notes', tint: 'c' },
  { id: 'music', label: 'Music', tint: 'd' },
];
const HS_DOCK = [
  { id: 'phone', tint: 'a' },
  { id: 'messages', tint: 'c' },
  { id: 'browser', tint: 'b' },
  { id: 'camera', tint: 'e' },
];

function renderHomeIcon(app) {
  return `<span class="hs-icon hs-icon--${app.tint}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${HS_GLYPHS[app.id]}</svg></span>`;
}

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch { /* ignore */ }
  return {
    onboardingDone: false,
    onboardingStep: 0,
    theme: 'dark',
    birthYear: 1998,
    phoneYear: 2011,
    socialYear: 2013,
    activeYearField: 'phoneYear',
    screenTimeGranted: false,
    countMedia: true,
    running: true,
    activeAppId: 'instagram',
    tab: 'Today',
    insightsTab: 'Week',
    selectedWeekIndex: 6,
    widgetCompact: false,
    accountEmail: '',
    apps: DEFAULT_APPS.map((a) => ({ ...a })),
  };
}

let state = loadState();
let snapshotReady = false;
let toastTimer = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

function attachLightDismissFallback() {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && isOutside(e)) dialog.close(); });
  });
}

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

function getTotals() {
  const enabledApps = state.apps.filter((a) => a.enabled);
  const totalSeconds = enabledApps.reduce((sum, a) => sum + a.seconds, 0);
  const reels = state.countMedia ? enabledApps.reduce((sum, a) => sum + a.reels, 0) : 0;
  const shorts = state.countMedia ? enabledApps.reduce((sum, a) => sum + a.shorts, 0) : 0;
  const age = Math.max(1, CURRENT_YEAR - state.birthYear);
  const connected = Math.max(0, CURRENT_YEAR - state.socialYear);
  const lifeDays = (connected * 365.25 * totalSeconds) / 86400;
  const lifeYears = lifeDays / 365.25;
  const lifePercent = age > 0 ? Math.min(100, (lifeDays / (age * 365.25)) * 100) : 0;
  const shedLeaves = Math.min(96, Math.round((totalSeconds / 86400) * 96));
  const leavesLeft = Math.max(0, 96 - shedLeaves);
  return { totalSeconds, reels, shorts, age, connected, lifeDays, lifeYears, lifePercent, shedLeaves, leavesLeft };
}

function showToast(msg) {
  const el = document.getElementById('toast-pill');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function applyTheme() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  meta.content = state.theme === 'light' ? 'light' : 'dark';
  const btn = document.getElementById('proto-theme-toggle');
  if (btn) btn.textContent = state.theme === 'light' ? 'Dark mode' : 'Light mode';
  syncBackdrop();
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const clock = document.getElementById('status-clock');
  if (clock) clock.textContent = `${hh}:${mm}`;
  const homeClock = document.getElementById('hs-time');
  if (homeClock) homeClock.textContent = `${hh}:${mm}`;
}

// ==================== BOTANICAL BACKDROP ====================
// One continuous scene. `scene` names the screen; the engine eases growth, layout and leaf
// shedding between scenes, and `cue` fires the two one-shot story beats (plant / water).
let backdropScene = null;
let backdropReady = false;

function backdropSceneKey() {
  if (!state.onboardingDone) {
    if (state.onboardingStep === 1) return state.activeYearField === 'socialYear' ? 'ob1-social' : 'ob1-device';
    return `ob${state.onboardingStep}`;
  }
  return state.tab === 'Today' ? 'today' : 'hidden';
}

// offsetTop chain (not getBoundingClientRect): unaffected by the step-enter translate animation
function offsetWithin(el, root) {
  const sum = (node) => {
    let y = 0;
    while (node && node !== root) {
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { y, hitRoot: node === root };
  };
  const a = sum(el);
  if (a.hitRoot) return a.y;
  return a.y - sum(root).y;
}

/**
 * Where the tree may live: `topPx` (crown clearance under the title / timer) and `groundPx`
 * (soil crest, kept above the tray / sheet / metric cards so seed, water and fallen leaves stay visible).
 */
function measureStageBand(scene) {
  const viewport = document.getElementById('app-viewport');
  if (!viewport) return {};
  const find = (sel) => {
    const el = viewport.querySelector(sel);
    return el && el.offsetParent !== null ? el : null;
  };
  let ceil = null;
  let floor = null;
  let gap = 46;
  if (scene === 'today') {
    ceil = find('.today-timer-block');
    floor = find('.metric-pair');
  } else if (scene === 'ob0' || scene === 'ob1-device' || scene === 'ob1-social') {
    ceil = find('#ob-stage .ob-step > :first-child');
    floor = find('#ob-stage .ob-compact-tray');
    gap = 40;
  } else if (scene === 'ob3') {
    ceil = find('#ob-stage .ob-step > :first-child');
    floor = find('#ob-stage .ob-sheet');
  } else if (scene === 'ob2' || scene === 'ob4') {
    ceil = find('.onboarding__top');
    floor = find('#ob-stage .ob-step > :last-child');
    gap = 30;
  }
  const band = {};
  if (ceil) band.topPx = offsetWithin(ceil, viewport) + ceil.offsetHeight + 8;
  if (floor) {
    const floorTop = offsetWithin(floor, viewport);
    if (ceil && floorTop - band.topPx < 190) gap = 34;
    band.groundPx = floorTop - gap;
  }
  return band;
}

function syncBackdrop(extra = {}) {
  const backdrop = document.getElementById('botanical-backdrop');
  if (!backdrop || !backdropReady) return;
  const totals = getTotals();
  const scene = backdropSceneKey();
  const prev = backdropScene;
  backdropScene = scene;

  if (scene === 'hidden') {
    backdrop.style.opacity = '0';
    syncBotanicalStage(backdrop, { paused: true });
    return;
  }

  // Beat 1: a seed is planted whenever the story (re)starts. Beat 2: water arrives on Continue.
  let cue = null;
  if (scene === 'ob0' && prev !== 'ob0' && prev !== 'ob1-device' && prev !== 'ob1-social') cue = 'plant';
  else if (scene === 'ob1-device' && prev === 'ob0') cue = 'water';

  const options = { scene, cue, theme: state.theme, animate: true, shedCount: 0, ...measureStageBand(scene), ...extra };
  let opacity = '1';

  if (scene === 'ob0') {
    // tender sprout: a few more leaves and a little more height for every year lived
    options.growth = 0.082 + Math.min(1, totals.age / 65) * 0.11;
  } else if (scene === 'ob1-device') {
    // watered: the sprout has surged into a big, lush tree
    const deviceAge = Math.min(1, Math.max(0, state.phoneYear - state.birthYear) / 30);
    options.growth = 0.7 + deviceAge * 0.06;
  } else if (scene === 'ob1-social') {
    // matured by every year spent online
    const socialRatio = totals.age > 0 ? Math.min(1, totals.connected / totals.age) : 0.4;
    options.growth = 0.88 + socialRatio * 0.12;
  } else if (scene === 'ob2') {
    // Beat 4 prelude: the first leaves let go as soon as the user moves past 1st Social
    options.growth = 0.97;
    options.shedCount = Math.min(3, totals.shedLeaves);
    options.animate = false;
    opacity = '0.26';
  } else if (scene === 'ob3') {
    options.growth = 0.97;
    options.shedCount = totals.shedLeaves;
  } else if (scene === 'ob4') {
    options.growth = 0.97;
    options.shedCount = totals.shedLeaves;
    options.animate = false;
    opacity = '0.22';
  } else {
    // Today: one leaf per 15 minutes of screen time; the next one yellows as its quarter-hour fills
    const quarter = (totals.totalSeconds / 900 + 0.5) % 1;
    options.growth = 1;
    options.shedCount = totals.shedLeaves;
    options.nextLeaf = totals.shedLeaves < 96 ? Math.max(0, (quarter - 0.55) / 0.45) : 0;
    options.animate = state.running;
  }

  backdrop.style.opacity = opacity;
  syncBotanicalStage(backdrop, options);
}

function buildYearRulerMarkup(minYear, selectedYear) {
  const ticks = [];
  for (let y = minYear; y <= CURRENT_YEAR; y++) {
    const isDecade = y % 5 === 0;
    ticks.push(`
      <button type="button" class="ruler-tick ${isDecade ? 'ruler-tick--decade' : ''} ${y === selectedYear ? 'is-selected' : ''}"
        data-year="${y}" aria-label="${y}">
        <span class="ruler-tick__bar"></span>
        <span class="ruler-tick__label">${isDecade ? y : ''}</span>
      </button>
    `);
  }
  return ticks.join('');
}

// ==================== ONBOARDING RENDERING ====================
function renderOnboarding() {
  renderOnboardingStep();
  syncBackdrop();
}

function renderOnboardingStep() {
  const obView = document.getElementById('onboarding-view');
  const mainShell = document.getElementById('main-shell');
  obView.classList.remove('hidden');
  mainShell.classList.add('hidden');
  obView.style.background = 'transparent';

  const step = state.onboardingStep;
  const topBar = document.querySelector('.onboarding__top');
  const dots = document.getElementById('ob-dots');
  const skipBtn = document.getElementById('ob-skip');
  topBar.classList.toggle('hidden', step === 0);
  dots.classList.toggle('hidden', step === 0);
  skipBtn.classList.toggle('hidden', step === 0);
  dots.innerHTML = [0, 1, 2, 3, 4]
    .map((i) => `<span class="onboarding__dot ${i === step ? 'is-active' : i < step ? 'is-done' : ''}"></span>`)
    .join('');

  const stage = document.getElementById('ob-stage');
  const totals = getTotals();

  // STEP 0: Birth Year -> seed is planted, sprout stage with compact bottom tray
  if (step === 0) {
    const minYear = 1945;
    stage.innerHTML = `
      <div class="ob-step step-enter">
        <div class="ob-header" style="padding-top:10px;">
          <h1 class="ob-title">When were you born?</h1>
        </div>

        <div class="ob-spacer-stage"></div>

        <div class="ob-compact-tray">
          <div class="ob-tray-header">
            <span class="ob-tray-year" id="ruler-year-val">${state.birthYear}</span>
            <span class="ob-tray-meta" id="ruler-year-meta">${totals.age} years · ${totals.age} rings</span>
          </div>
          <div class="ruler-viewport">
            <div class="ruler-center-needle"></div>
            <div class="ruler-fade-left"></div>
            <div class="ruler-fade-right"></div>
            <div class="ruler-track" id="ruler-track">${buildYearRulerMarkup(minYear, state.birthYear)}</div>
          </div>
          <div class="ob-tray-actions">
            <button type="button" class="btn-primary" id="ob-next-birth">Continue</button>
          </div>
        </div>
      </div>
    `;
    wireRuler('birthYear', minYear, state.birthYear, (val) => {
      const age = CURRENT_YEAR - val;
      const meta = document.getElementById('ruler-year-meta');
      if (meta) meta.textContent = `${age} years · ${age} rings`;
      syncBackdrop();
    });
    document.getElementById('ob-next-birth').onclick = () => {
      state.onboardingStep = 1;
      state.activeYearField = 'phoneYear';
      saveState();
      renderOnboarding();
    };
    return;
  }

  // STEP 1: First Device & First Social -> watered tree stage + compact bottom tray
  if (step === 1) {
    const field = state.activeYearField === 'socialYear' ? 'socialYear' : 'phoneYear';
    const minYear = state.birthYear;
    const selectedYear = state[field];
    const metaLabel =
      field === 'phoneYear'
        ? `${Math.max(0, state.phoneYear - state.birthYear)} yrs old at 1st device`
        : `${totals.connected} yrs on social media`;

    stage.innerHTML = `
      <div class="ob-step step-enter">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:4px;">
          <h1 class="ob-title" style="font-size:26px;">When did you<br>go online?</h1>
          <span class="soft-pill" id="online-yrs-pill" style="color:var(--accent);flex-shrink:0;">${totals.connected} yrs online</span>
        </div>

        <div class="ob-spacer-stage"></div>

        <div class="ob-compact-tray">
          <div class="year-tabs" role="tablist" aria-label="Online milestones">
            <button type="button" role="tab" aria-selected="${field === 'phoneYear'}" class="year-tab ${field === 'phoneYear' ? 'is-active' : ''}" data-year-tab="phoneYear">
              <span class="year-tab__k">1st Device</span>
              <span class="year-tab__v">${state.phoneYear}</span>
            </button>
            <button type="button" role="tab" aria-selected="${field === 'socialYear'}" class="year-tab ${field === 'socialYear' ? 'is-active' : ''}" data-year-tab="socialYear">
              <span class="year-tab__k">1st Social</span>
              <span class="year-tab__v">${state.socialYear}</span>
            </button>
          </div>

          <div class="ob-tray-header ob-tray-header--meta">
            <span class="ob-tray-meta" id="ruler-year-meta">${metaLabel}</span>
          </div>

          <div class="ruler-viewport">
            <div class="ruler-center-needle"></div>
            <div class="ruler-fade-left"></div>
            <div class="ruler-fade-right"></div>
            <div class="ruler-track" id="ruler-track">${buildYearRulerMarkup(minYear, selectedYear)}</div>
          </div>

          <div class="ob-tray-actions">
            <button type="button" class="btn-secondary" id="ob-back">Back</button>
            <button type="button" class="btn-primary" id="ob-next">Continue</button>
          </div>
        </div>
      </div>
    `;

    wireRuler(field, minYear, selectedYear, (val) => {
      const connected = Math.max(0, CURRENT_YEAR - state.socialYear);
      const meta = document.getElementById('ruler-year-meta');
      if (meta) {
        meta.textContent =
          field === 'phoneYear'
            ? `${Math.max(0, val - state.birthYear)} yrs old at 1st device`
            : `${connected} yrs on social media`;
      }
      const tabVal = document.querySelector(`[data-year-tab="${field}"] .year-tab__v`);
      if (tabVal) tabVal.textContent = String(val);
      const pill = document.getElementById('online-yrs-pill');
      if (pill) pill.textContent = `${connected} yrs online`;
      syncBackdrop();
    });

    document.querySelectorAll('[data-year-tab]').forEach((tabBtn) => {
      tabBtn.onclick = () => {
        state.activeYearField = tabBtn.dataset.yearTab;
        saveState();
        renderOnboarding();
      };
    });

    document.getElementById('ob-back').onclick = () => {
      state.onboardingStep = 0;
      saveState();
      renderOnboarding();
    };

    document.getElementById('ob-next').onclick = () => {
      if (field === 'phoneYear') {
        state.activeYearField = 'socialYear';
        saveState();
        renderOnboarding();
      } else {
        state.onboardingStep = 2;
        saveState();
        renderOnboarding();
      }
    };
    return;
  }

  // STEP 2: Connect Screen Time / Digital Wellbeing (Skip Menu inspired)
  if (step === 2) {
    stage.innerHTML = `
      <div class="ob-step step-enter">
        <div class="permission-hero">
          <div class="permission-badge">${renderShieldLeafSVG()}</div>
          <h1 class="ob-title">See where today’s<br>leaves went.</h1>
          <p class="ob-subtitle" style="max-width:300px;">
            Connect Digital Wellbeing / Screen Time to map your real daily minutes onto your 96-leaf tree.
          </p>
          <div class="privacy-note">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
            On-device only · Login optional
          </div>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
          <button type="button" class="btn-primary" id="connect-screentime-btn" style="max-width:250px;">Connect Screen Time</button>
          <button type="button" class="btn-ghost" id="ob-preview-data">Use sample screen time for now</button>
        </div>
      </div>
    `;
    document.getElementById('connect-screentime-btn').onclick = () => {
      document.getElementById('os-permission-dialog').showModal();
    };
    document.getElementById('ob-preview-data').onclick = () => {
      state.screenTimeGranted = false;
      state.onboardingStep = 3;
      saveState();
      renderOnboarding();
    };
    return;
  }

  // STEP 3: Tap + to add apps (ThingsIn inspired) -> leaves detach, flutter down and settle on the soil
  if (step === 3) {
    stage.innerHTML = `
      <div class="ob-step step-enter">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <h1 class="ob-title" style="font-size:27px;">Which apps drain<br>your tree?</h1>
          <div class="ob-tree-counter" style="flex-shrink:0;">${totals.shedLeaves} / 96 shed</div>
        </div>

        <div class="ob-tree-backdrop" id="ob-tree-drop-target"></div>

        <div class="ob-sheet">
          ${state.apps.slice(0, 4).map((app) => `
            <div class="app-pick-row ${app.enabled ? 'is-added' : ''}">
              <div class="app-pick-row__left">
                <div class="app-icon-box">${renderAppIconSVG(app.id)}</div>
                <div>
                  <div class="app-pick-row__name">${app.name}</div>
                  <div class="app-pick-row__sub">${app.seconds > 0 ? `${formatDuration(app.seconds)} today` : 'Tap + to add'} · ${app.supportsMedia}</div>
                </div>
              </div>
              <button type="button" class="add-circle-btn ${app.enabled ? 'is-added' : ''}" data-toggle-app="${app.id}"
                aria-pressed="${app.enabled}" aria-label="${app.enabled ? `Remove ${app.name}` : `Add ${app.name}`}">
                ${app.enabled ? '✓' : '+'}
              </button>
            </div>
          `).join('')}

          <div class="reels-permission-row">
            <div>
              <div style="font-size:13px;font-weight:600;">Count Reels & Shorts</div>
              <div style="font-size:11.5px;color:var(--muted);">Count scrolled reels & shorts while open</div>
            </div>
            <button type="button" class="switch-btn" id="ob-media-toggle" aria-label="Count Reels and Shorts" aria-pressed="${state.countMedia}">
              <span class="switch-btn__thumb"></span>
            </button>
          </div>

          <button type="button" class="btn-primary" id="ob-to-snapshot" style="margin-top:2px;">Calculate my snapshot</button>
        </div>
      </div>
    `;
    wireAppPickerStep();
    return;
  }

  // STEP 4: Shimmer -> Lifetime Snapshot Reveal (Skip Menu inspired)
  if (step === 4) {
    if (!snapshotReady) {
      stage.innerHTML = `
        <div class="ob-step step-enter">
          <div class="ob-header">
            <h1 class="ob-title">Adding up your<br>social media life...</h1>
          </div>
          <div class="snapshot-card" style="margin:auto 0;">
            <div class="shimmer-line" style="width:48%;height:12px;"></div>
            <div class="shimmer-line" style="width:72%;height:42px;margin-top:14px;border-radius:14px;"></div>
            <div class="snapshot-grid">
              <div class="snapshot-stat"><div class="shimmer-line" style="width:65%;height:26px;"></div><div class="shimmer-line" style="width:80%;height:11px;margin-top:10px;"></div></div>
              <div class="snapshot-stat"><div class="shimmer-line" style="width:65%;height:26px;"></div><div class="shimmer-line" style="width:80%;height:11px;margin-top:10px;"></div></div>
            </div>
          </div>
          <button type="button" class="btn-primary" disabled>Preparing…</button>
        </div>
      `;
      setTimeout(() => {
        if (state.onboardingStep === 4) {
          snapshotReady = true;
          renderOnboarding();
        }
      }, 950);
      return;
    }

    stage.innerHTML = `
      <div class="ob-step step-enter">
        <div class="ob-header">
          <h1 class="ob-title">Here is what<br>your tree sees.</h1>
        </div>

        <div class="snapshot-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="soft-pill">${state.screenTimeGranted ? 'Screen Time connected' : 'Preview data'}</span>
            <span style="font-size:12px;color:var(--muted);">${totals.connected} yrs online</span>
          </div>

          <div style="margin-top:18px;">
            <div style="font-size:12px;color:var(--muted);">Estimated lifetime on social media</div>
            <div style="font-family:var(--font-display);font-size:48px;font-weight:700;letter-spacing:-2.2px;line-height:1.05;margin-top:4px;color:var(--accent);">
              ${totals.lifeYears.toFixed(1)} <span style="font-size:20px;color:var(--ink);letter-spacing:-0.5px;">years</span>
            </div>
            <div style="font-size:13px;color:var(--muted);margin-top:4px;">~${Math.round(totals.lifeDays).toLocaleString()} full 24h days (${totals.lifePercent.toFixed(1)}% of life)</div>
          </div>

          <div class="snapshot-grid">
            <div class="snapshot-stat">
              <div class="snapshot-stat__v">${formatDuration(totals.totalSeconds)}</div>
              <div class="snapshot-stat__k">Today (${totals.shedLeaves} leaves shed)</div>
            </div>
            <div class="snapshot-stat">
              <div class="snapshot-stat__v">${totals.reels + totals.shorts}</div>
              <div class="snapshot-stat__k">Reels & Shorts today</div>
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
          <button type="button" class="btn-primary" id="ob-finish-btn" style="max-width:250px;">Enter still.</button>
          <button type="button" class="btn-ghost" id="ob-optional-login">
            ${state.accountEmail ? `Backup active · ${state.accountEmail}` : 'Sign in to back up (Optional)'}
          </button>
        </div>
      </div>
    `;

    document.getElementById('ob-finish-btn').onclick = () => {
      state.onboardingDone = true;
      state.tab = 'Today';
      saveState();
      renderApp();
    };
    document.getElementById('ob-optional-login').onclick = () => {
      document.getElementById('account-dialog').showModal();
    };
  }
}

function wireRuler(field, minYear, selectedYear, onUpdate) {
  const track = document.getElementById('ruler-track');
  const yearVal = document.getElementById('ruler-year-val');
  const tickWidth = 28;
  track.scrollLeft = (selectedYear - minYear) * tickWidth;

  let scrollTimer = null;
  function commitYear(y) {
    const clamped = Math.max(minYear, Math.min(CURRENT_YEAR, y));
    state[field] = clamped;
    if (field === 'birthYear') {
      state.phoneYear = Math.max(clamped, state.phoneYear);
      state.socialYear = Math.max(clamped, state.socialYear);
    } else if (field === 'phoneYear') {
      state.socialYear = Math.max(clamped, state.socialYear);
    }
    if (yearVal) yearVal.textContent = String(clamped);
    document.querySelectorAll('.ruler-tick').forEach((el) => {
      el.classList.toggle('is-selected', Number(el.dataset.year) === clamped);
    });
    if (onUpdate) onUpdate(clamped);
  }

  track.addEventListener(
    'scroll',
    () => {
      const idx = Math.round(track.scrollLeft / tickWidth);
      commitYear(minYear + idx);
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => saveState(), 140);
    },
    { passive: true }
  );

  track.querySelectorAll('[data-year]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const y = Number(btn.dataset.year);
      track.scrollTo({ left: (y - minYear) * tickWidth, behavior: 'smooth' });
      commitYear(y);
      saveState();
    });
  });
}

function wireAppPickerStep() {
  document.querySelectorAll('[data-toggle-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleApp;
      const app = state.apps.find((a) => a.id === id);
      if (!app) return;
      const enabling = !app.enabled;
      app.enabled = enabling;

      if (enabling && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const target = document.getElementById('ob-tree-drop-target');
        if (target) {
          const bRect = btn.getBoundingClientRect();
          const tRect = target.getBoundingClientRect();
          const token = document.createElement('div');
          token.className = 'flying-leaf-token';
          token.style.left = `${bRect.left + 8}px`;
          token.style.top = `${bRect.top + 8}px`;
          token.style.setProperty('--tx', `${tRect.left + tRect.width / 2 - bRect.left}px`);
          token.style.setProperty('--ty', `${tRect.top + tRect.height / 2 - bRect.top}px`);
          token.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M19 4C10 2 3 6 4 13c1 7 13 9 15-9Z" fill="var(--accent)"/></svg>`;
          document.body.appendChild(token);
          setTimeout(() => token.remove(), 700);
        }
      }

      saveState();
      renderOnboarding();
    });
  });

  document.getElementById('ob-media-toggle').onclick = () => {
    state.countMedia = !state.countMedia;
    saveState();
    renderOnboarding();
  };

  document.getElementById('ob-to-snapshot').onclick = () => {
    snapshotReady = false;
    state.onboardingStep = 4;
    saveState();
    renderOnboarding();
  };
}

// ==================== MAIN APP RENDERING ====================
function renderApp() {
  if (!state.onboardingDone) {
    renderOnboarding();
    return;
  }
  document.getElementById('onboarding-view').classList.add('hidden');
  document.getElementById('main-shell').classList.remove('hidden');

  const activeApp = state.apps.find((a) => a.id === state.activeAppId) || state.apps[0];
  const pill = document.getElementById('live-pill-text');
  const dot = document.getElementById('live-dot');
  const liveActive = state.running && activeApp.enabled;
  pill.textContent = liveActive ? `${activeApp.name} · live` : state.running ? `${activeApp.name} · paused` : 'Paused';
  dot.style.opacity = liveActive ? '1' : '0.35';

  renderMainTab();
  renderFloatingDock();
  syncBackdrop();
}

function renderMainTab() {
  const main = document.getElementById('main-content');
  const totals = getTotals();

  if (state.tab === 'Today') {
    const h = String(Math.floor(totals.totalSeconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((totals.totalSeconds % 3600) / 60)).padStart(2, '0');
    const s = String(totals.totalSeconds % 60).padStart(2, '0');
    const remainSec = Math.max(0, 86400 - totals.totalSeconds);

    main.innerHTML = `
      <div class="today-layout">
        <div class="today-timer-block">
          <div class="today-timer" id="today-timer-display" aria-label="Today's screen time ${h} hours ${m} minutes ${s} seconds">
            <span>${h}<span class="today-timer__unit">h</span></span>
            <span>${m}<span class="today-timer__unit">m</span></span>
            <span>${s}<span class="today-timer__unit">s</span></span>
          </div>
          <div class="today-subline">
            <span class="soft-pill">${totals.leavesLeft} / 96 leaves left</span>
            <span class="soft-pill">${formatDuration(remainSec)} left in day</span>
          </div>
        </div>

        <div class="tree-stage"></div>

        <div class="metric-pair">
          <button type="button" class="metric-card" data-open-media="reels">
            <div class="metric-card__top">
              <span>Reels scrolled</span>
              <span style="color:var(--accent);">IG · FB</span>
            </div>
            <div class="metric-card__val" id="today-reels-val">${state.countMedia ? totals.reels : '—'}</div>
            <div class="metric-card__hint">${state.countMedia ? 'Tap for breakdown' : 'Counter off'}</div>
          </button>

          <button type="button" class="metric-card" data-open-media="shorts">
            <div class="metric-card__top">
              <span>Shorts watched</span>
              <span style="color:var(--accent);">YouTube</span>
            </div>
            <div class="metric-card__val" id="today-shorts-val">${state.countMedia ? totals.shorts : '—'}</div>
            <div class="metric-card__hint">${state.countMedia ? 'Tap for breakdown' : 'Counter off'}</div>
          </button>
        </div>
      </div>
    `;

    main.querySelectorAll('[data-open-media]').forEach((btn) => {
      btn.onclick = () => openMediaSheet();
    });
    return;
  }

  if (state.tab === 'Lifetime') {
    const filledSegs = Math.max(1, Math.round((totals.lifePercent / 100) * 40));
    main.innerHTML = `
      <div class="screen-stack">
        <div class="hero-stat-card">
          <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">All social media time added up</div>
          <div class="hero-stat-card__num">${totals.lifeYears.toFixed(1)}<span class="hero-stat-card__unit">years</span></div>
          <div style="margin-top:8px;font-size:13px;color:var(--muted);">
            ~${Math.round(totals.lifeDays).toLocaleString()} full days across ${totals.connected} connected years
          </div>

          <div class="life-segments" role="img" aria-label="${totals.lifePercent.toFixed(1)}% of your life spent on social media">
            ${Array.from({ length: 40 }, (_, i) => `<span class="life-segment ${i < filledSegs ? 'is-filled' : ''}"></span>`).join('')}
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);">
            <span>${totals.lifePercent.toFixed(1)}% of your life</span>
            <span>Age ${totals.age}</span>
          </div>
        </div>

        <div class="elevated-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div>
              <h2 style="margin:0;font-family:var(--font-display);font-size:17px;font-weight:700;">Life timeline</h2>
              <p style="margin:2px 0 0;font-size:12px;color:var(--muted);">Used to calculate your total years</p>
            </div>
            <button type="button" class="soft-pill" id="edit-timeline-btn" style="color:var(--accent);">Edit</button>
          </div>

          <div class="milestone-list">
            ${[
              { label: 'Born', val: state.birthYear, accent: false },
              { label: 'First device', val: state.phoneYear, accent: false },
              { label: 'First social account', val: state.socialYear, accent: true },
              { label: 'Today', val: `${CURRENT_YEAR} · ${totals.connected} yrs connected`, accent: true },
            ].map((item) => `
              <div class="milestone-row">
                <div class="milestone-row__left">
                  <span class="milestone-dot ${item.accent ? 'milestone-dot--accent' : ''}"></span>
                  <span style="font-size:14px;">${item.label}</span>
                </div>
                <span style="font-size:14px;font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums;">${item.val}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    document.getElementById('edit-timeline-btn').onclick = () => {
      state.onboardingDone = false;
      state.onboardingStep = 0;
      saveState();
      renderOnboarding();
    };
    return;
  }

  if (state.tab === 'Insights') {
    const weekData = WEEK_HISTORY.map((w, i) => (i === 6 ? { ...w, seconds: totals.totalSeconds, reels: totals.reels, shorts: totals.shorts } : w));
    const maxWeek = Math.max(...weekData.map((w) => w.seconds), 1);
    const avgWeek = weekData.reduce((sum, w) => sum + w.seconds, 0) / weekData.length;
    const selectedDay = weekData[state.selectedWeekIndex] || weekData[6];

    main.innerHTML = `
      <div class="screen-stack">
        <div class="segment-control" role="tablist" aria-label="Insights view">
          <button type="button" role="tab" aria-selected="${state.insightsTab === 'Week'}" class="segment-btn ${state.insightsTab === 'Week' ? 'is-active' : ''}" data-ins-tab="Week">Week</button>
          <button type="button" role="tab" aria-selected="${state.insightsTab === 'Apps'}" class="segment-btn ${state.insightsTab === 'Apps' ? 'is-active' : ''}" data-ins-tab="Apps">Apps</button>
        </div>

        ${state.insightsTab === 'Week' ? `
          <div class="elevated-card">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
              <div>
                <div style="font-size:12px;color:var(--muted);">${selectedDay.full}</div>
                <div style="font-family:var(--font-display);font-size:38px;font-weight:700;letter-spacing:-1.8px;line-height:1.1;margin-top:4px;">${formatDuration(selectedDay.seconds)}</div>
              </div>
              <span class="soft-pill">Avg ${formatDuration(avgWeek)}</span>
            </div>

            <div class="week-bars">
              ${weekData.map((d, idx) => `
                <button type="button" class="week-bar-col ${idx === state.selectedWeekIndex ? 'is-selected' : ''} ${idx === 6 ? 'is-today' : ''}"
                  data-week-idx="${idx}" aria-label="${d.full}: ${formatDuration(d.seconds)}">
                  <div class="week-bar-col__fill" style="height:${Math.max(12, Math.round((d.seconds / maxWeek) * 124))}px;"></div>
                  <span class="week-bar-col__day">${d.day}</span>
                </button>
              `).join('')}
            </div>

            <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);display:flex;justify-content:space-between;font-size:12px;color:var(--muted);">
              <span>${Math.min(96, Math.round((selectedDay.seconds / 86400) * 96))} leaves shed</span>
              <span>${selectedDay.reels} reels · ${selectedDay.shorts} shorts</span>
            </div>
          </div>
        ` : `
          <div class="screen-stack">
            ${(() => {
              const allAppsTotal = Math.max(1, state.apps.reduce((sum, a) => sum + a.seconds, 0));
              return state.apps.map((app) => {
                const pct = Math.min(100, Math.round((app.seconds / allAppsTotal) * 100));
                return `
                  <div class="elevated-card" style="padding:13px 15px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                      <div style="display:flex;align-items:center;gap:11px;">
                        <div class="app-icon-box">${renderAppIconSVG(app.id)}</div>
                        <div>
                          <div style="font-size:14px;font-weight:600;">${app.name}${!app.enabled ? ' <span style="font-size:11px;color:var(--muted);font-weight:500;">(Paused)</span>' : ''}</div>
                          <div style="font-size:12px;color:var(--muted);">${app.reels ? `${app.reels} reels` : app.shorts ? `${app.shorts} shorts` : app.supportsMedia}</div>
                        </div>
                      </div>
                      <div style="text-align:right;">
                        <div style="font-family:var(--font-display);font-size:16px;font-weight:700;">${formatDuration(app.seconds)}</div>
                        <div style="font-size:11px;color:var(--muted);">${pct}%</div>
                      </div>
                    </div>
                    <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
                  </div>
                `;
              }).join('');
            })()}
          </div>
        `}
      </div>
    `;

    main.querySelectorAll('[data-ins-tab]').forEach((b) => {
      b.onclick = () => { state.insightsTab = b.dataset.insTab; saveState(); renderMainTab(); };
    });
    main.querySelectorAll('[data-week-idx]').forEach((b) => {
      b.onclick = () => { state.selectedWeekIndex = Number(b.dataset.weekIdx); renderMainTab(); };
    });
    return;
  }

  if (state.tab === 'Widget') {
    main.innerHTML = `
      <div class="screen-stack">
        <div class="segment-control" role="tablist" aria-label="Widget size">
          <button type="button" role="tab" aria-selected="${!state.widgetCompact}" class="segment-btn ${!state.widgetCompact ? 'is-active' : ''}" data-widget-size="detailed">Detailed</button>
          <button type="button" role="tab" aria-selected="${state.widgetCompact}" class="segment-btn ${state.widgetCompact ? 'is-active' : ''}" data-widget-size="compact">Compact</button>
        </div>

        <div class="phone-homescreen-mock">
          <svg class="hs-hills" viewBox="0 0 360 150" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 78C60 46 120 44 190 70C250 92 300 84 360 54V150H0Z" fill="var(--hs-hill-1)"/>
            <path d="M0 112C70 82 150 88 220 108C280 124 320 118 360 100V150H0Z" fill="var(--hs-hill-2)"/>
          </svg>

          <div class="hs-clock" aria-hidden="true">
            <span class="hs-clock__time" id="hs-time">${document.getElementById('status-clock')?.textContent || '9:41'}</span>
            <span class="hs-clock__date">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
          </div>

          <div class="hs-grid">
            ${state.widgetCompact ? `
              <div class="os-widget os-widget--compact" data-shed="${totals.shedLeaves}" aria-label="still. compact widget preview">
                <div class="os-widget__head">
                  <span class="brand-wordmark os-widget__brand">still.</span>
                  <span class="os-widget__tag">Today</span>
                </div>
                <div class="os-widget__stat">
                  <div class="os-widget__num" id="widget-seconds-val">${totals.totalSeconds.toLocaleString()}</div>
                  <div class="os-widget__cap">seconds wasted</div>
                </div>
                <div class="os-widget__art">${renderWidgetTreeSVG(totals.leavesLeft)}</div>
                <div class="os-widget__leaves"><strong>${totals.leavesLeft}</strong> / 96 leaves</div>
              </div>
            ` : `
              <div class="os-widget os-widget--detailed" data-shed="${totals.shedLeaves}" aria-label="still. detailed widget preview">
                <div class="os-widget__art">
                  ${renderWidgetTreeSVG(totals.leavesLeft)}
                  <div class="os-widget__leaves"><strong>${totals.leavesLeft}</strong> / 96 leaves left</div>
                </div>
                <div class="os-widget__body">
                  <div class="os-widget__head">
                    <span class="brand-wordmark os-widget__brand">still.</span>
                    <span class="os-widget__tag">Today · <span id="widget-duration-val">${formatDuration(totals.totalSeconds)}</span></span>
                  </div>
                  <div>
                    <div class="os-widget__num" id="widget-seconds-val">${totals.totalSeconds.toLocaleString()}</div>
                    <div class="os-widget__cap">seconds wasted today</div>
                  </div>
                  <div class="os-widget__vitality" role="img" aria-label="${totals.leavesLeft} of 96 leaves left">
                    ${Array.from({ length: 24 }, (_, i) => `<span class="${i < Math.round(totals.leavesLeft / 4) ? 'is-alive' : ''}"></span>`).join('')}
                  </div>
                  <div class="os-widget__foot">
                    <span><strong id="widget-reels-val">${totals.reels}</strong> reels</span>
                    <span><strong id="widget-shorts-val">${totals.shorts}</strong> shorts</span>
                  </div>
                </div>
              </div>
            `}
            ${HS_APPS.map((app) => `<div class="hs-app" aria-hidden="true">${renderHomeIcon(app)}<span>${app.label}</span></div>`).join('')}
          </div>

          <div class="hs-dock" aria-hidden="true">
            ${HS_DOCK.map((app) => renderHomeIcon(app)).join('')}
          </div>
        </div>

        <button type="button" class="btn-primary" id="save-widget-btn">Save Widget Style</button>
      </div>
    `;
    main.querySelectorAll('[data-widget-size]').forEach((b) => {
      b.onclick = () => { state.widgetCompact = b.dataset.widgetSize === 'compact'; saveState(); renderMainTab(); };
    });
    document.getElementById('save-widget-btn').onclick = () => showToast('Home widget style saved.');
  }
}

function renderFloatingDock() {
  const dock = document.getElementById('floating-dock');
  const items = [
    { id: 'Today', label: 'Today', svg: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
    { id: 'Lifetime', label: 'Lifetime', svg: '<path d="M6 3h12M6 21h12M7 3v4l10 10v4M17 3v4L7 17v4"/>' },
    { id: 'Insights', label: 'Insights', svg: '<path d="M5 20v-7M12 20V4M19 20V9"/>' },
    { id: 'Widget', label: 'Widget', svg: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 11h16M11 11v9"/>' },
  ];
  dock.innerHTML = items
    .map((item) => `
      <button type="button" class="dock-item ${state.tab === item.id ? 'is-active' : ''}" data-nav="${item.id}"
        aria-current="${state.tab === item.id ? 'page' : 'false'}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${item.svg}</svg>
        <span>${item.label}</span>
      </button>
    `)
    .join('');

  dock.querySelectorAll('[data-nav]').forEach((b) => {
    b.onclick = () => {
      state.tab = b.dataset.nav;
      saveState();
      renderApp();
    };
  });
}

// ==================== SHEETS & DIALOGS ====================
function openSimSheet() {
  const body = document.getElementById('sim-sheet-body');
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${state.apps.map((app) => `
        <button type="button" class="app-pick-row ${state.activeAppId === app.id ? 'is-added' : ''}" data-pick-active="${app.id}">
          <div class="app-pick-row__left">
            <div class="app-icon-box">${renderAppIconSVG(app.id)}</div>
            <div style="text-align:left;">
              <div class="app-pick-row__name">${app.name}</div>
              <div class="app-pick-row__sub">${app.enabled ? 'Tracking enabled' : 'Permission paused'} · ${formatDuration(app.seconds)}</div>
            </div>
          </div>
          <span class="soft-pill" style="${state.activeAppId === app.id ? 'color:var(--accent);' : ''}">${state.activeAppId === app.id ? 'Open now' : 'Switch'}</span>
        </button>
      `).join('')}

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
        <button type="button" class="btn-secondary" id="sim-toggle-run">${state.running ? 'Pause timer' : 'Resume timer'}</button>
        <button type="button" class="btn-secondary" id="sim-add-15m">+15m (Shed 1 leaf)</button>
      </div>
    </div>
  `;

  body.querySelectorAll('[data-pick-active]').forEach((b) => {
    b.onclick = () => {
      state.activeAppId = b.dataset.pickActive;
      const picked = state.apps.find((a) => a.id === state.activeAppId);
      if (picked && !picked.enabled) picked.enabled = true;
      state.running = true;
      saveState();
      document.getElementById('sim-sheet').close();
      renderApp();
      showToast(`Simulating ${picked.name} open`);
    };
  });

  document.getElementById('sim-toggle-run').onclick = () => {
    state.running = !state.running;
    saveState();
    document.getElementById('sim-sheet').close();
    renderApp();
  };

  document.getElementById('sim-add-15m').onclick = () => {
    const active = state.apps.find((a) => a.id === state.activeAppId) || state.apps[0];
    active.seconds += 900;
    if (active.id === 'instagram' || active.id === 'facebook') active.reels += 14;
    if (active.id === 'youtube') active.shorts += 11;
    saveState();
    document.getElementById('sim-sheet').close();
    renderApp();
    showToast('+15m added · 1 leaf shed');
  };

  document.getElementById('sim-sheet').showModal();
}

function openMediaSheet() {
  const body = document.getElementById('media-sheet-body');
  const mediaApps = state.apps.filter((a) => a.reels > 0 || a.shorts > 0 || a.id === 'tiktok');
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${mediaApps.map((app) => `
        <div class="app-pick-row is-added">
          <div class="app-pick-row__left">
            <div class="app-icon-box">${renderAppIconSVG(app.id)}</div>
            <div>
              <div class="app-pick-row__name">${app.name}</div>
              <div class="app-pick-row__sub">${app.supportsMedia}</div>
            </div>
          </div>
          <div style="font-family:var(--font-display);font-size:18px;font-weight:700;">
            ${app.id === 'youtube' ? `${app.shorts} shorts` : `${app.reels} reels`}
          </div>
        </div>
      `).join('')}
    </div>
  `;
  document.getElementById('media-sheet').showModal();
}

function openSettingsSheet() {
  const body = document.getElementById('settings-sheet-body');
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:14px;">
      <div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">Appearance</div>
        <div class="segment-control">
          <button type="button" class="segment-btn ${state.theme === 'dark' ? 'is-active' : ''}" data-set-theme="dark">Dark</button>
          <button type="button" class="segment-btn ${state.theme === 'light' ? 'is-active' : ''}" data-set-theme="light">Light</button>
        </div>
      </div>

      <div class="elevated-card" style="padding:14px 16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div>
            <div style="font-size:14px;font-weight:600;">Optional Account Backup</div>
            <div style="font-size:12px;color:var(--muted);">${state.accountEmail || 'Not signed in · works offline'}</div>
          </div>
          <button type="button" class="soft-pill" id="settings-open-account" style="color:var(--accent);">${state.accountEmail ? 'Edit' : 'Sign in'}</button>
        </div>
      </div>

      <div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">Tracked Apps & Short-Form Counter</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${state.apps.map((app) => `
            <div class="app-pick-row">
              <div class="app-pick-row__left">
                <div class="app-icon-box">${renderAppIconSVG(app.id)}</div>
                <span class="app-pick-row__name">${app.name}</span>
              </div>
              <button type="button" class="switch-btn" data-perm-app="${app.id}" aria-label="Track ${app.name}" aria-pressed="${app.enabled}">
                <span class="switch-btn__thumb"></span>
              </button>
            </div>
          `).join('')}
          <div class="reels-permission-row">
            <span style="font-size:14px;font-weight:600;">Count Reels & Shorts</span>
            <button type="button" class="switch-btn" id="settings-media-switch" aria-label="Count Reels and Shorts" aria-pressed="${state.countMedia}">
              <span class="switch-btn__thumb"></span>
            </button>
          </div>
        </div>
      </div>

      <button type="button" class="btn-secondary" id="settings-replay-ob">Replay Onboarding Flow</button>
    </div>
  `;

  body.querySelectorAll('[data-set-theme]').forEach((b) => {
    b.onclick = () => {
      state.theme = b.dataset.setTheme;
      applyTheme();
      saveState();
      openSettingsSheet();
    };
  });

  body.querySelectorAll('[data-perm-app]').forEach((b) => {
    b.onclick = () => {
      const app = state.apps.find((a) => a.id === b.dataset.permApp);
      if (app) app.enabled = !app.enabled;
      saveState();
      openSettingsSheet();
      renderApp();
    };
  });

  document.getElementById('settings-media-switch').onclick = () => {
    state.countMedia = !state.countMedia;
    saveState();
    openSettingsSheet();
    renderApp();
  };

  document.getElementById('settings-open-account').onclick = () => {
    document.getElementById('settings-sheet').close();
    document.getElementById('account-dialog').showModal();
  };

  document.getElementById('settings-replay-ob').onclick = () => {
    document.getElementById('settings-sheet').close();
    replayOnboarding();
  };

  document.getElementById('settings-sheet').showModal();
}

function replayOnboarding() {
  snapshotReady = false;
  state.onboardingDone = false;
  state.onboardingStep = 0;
  backdropScene = null;
  saveState();
  renderOnboarding();
}

// ==================== LIVE TICKER (1s) ====================
let tickCounter = 0;
setInterval(() => {
  updateClock();
  if (!state.onboardingDone || !state.running) return;
  const active = state.apps.find((a) => a.id === state.activeAppId);
  if (!active || !active.enabled) return;

  tickCounter++;
  active.seconds += 1;
  if (state.countMedia) {
    if ((active.id === 'instagram' || active.id === 'facebook' || active.id === 'tiktok') && tickCounter % 11 === 0) {
      active.reels += 1;
    }
    if (active.id === 'youtube' && tickCounter % 15 === 0) {
      active.shorts += 1;
    }
  }

  const totals = getTotals();
  const timerEl = document.getElementById('today-timer-display');
  if (timerEl && state.tab === 'Today') {
    const h = String(Math.floor(totals.totalSeconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((totals.totalSeconds % 3600) / 60)).padStart(2, '0');
    const s = String(totals.totalSeconds % 60).padStart(2, '0');
    timerEl.innerHTML = `<span>${h}<span class="today-timer__unit">h</span></span><span>${m}<span class="today-timer__unit">m</span></span><span>${s}<span class="today-timer__unit">s</span></span>`;
    const rVal = document.getElementById('today-reels-val');
    const sVal = document.getElementById('today-shorts-val');
    if (rVal) rVal.textContent = state.countMedia ? String(totals.reels) : '—';
    if (sVal) sVal.textContent = state.countMedia ? String(totals.shorts) : '—';
    syncBackdrop();
  }

  const wSec = document.getElementById('widget-seconds-val');
  if (wSec && state.tab === 'Widget') {
    wSec.textContent = totals.totalSeconds.toLocaleString();
    const wR = document.getElementById('widget-reels-val');
    const wS = document.getElementById('widget-shorts-val');
    if (wR) wR.textContent = String(totals.reels);
    if (wS) wS.textContent = String(totals.shorts);
    const wDur = document.getElementById('widget-duration-val');
    if (wDur) wDur.textContent = formatDuration(totals.totalSeconds);
    const widgetEl = document.querySelector('.os-widget');
    if (widgetEl && widgetEl.dataset.shed !== String(totals.shedLeaves)) renderMainTab();
  }
}, 1000);

// ==================== GLOBAL WIRING ====================
attachLightDismissFallback();
applyTheme();
updateClock();

document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => btn.closest('dialog')?.close());
});

document.getElementById('ob-skip').onclick = () => {
  state.onboardingDone = true;
  state.tab = 'Today';
  saveState();
  renderApp();
};

document.getElementById('os-perm-allow').onclick = () => {
  state.screenTimeGranted = true;
  state.onboardingStep = 3;
  saveState();
  document.getElementById('os-permission-dialog').close();
  renderOnboarding();
  showToast('Screen Time connected');
};

document.getElementById('os-perm-deny').onclick = () => {
  state.screenTimeGranted = false;
  state.onboardingStep = 3;
  saveState();
  document.getElementById('os-permission-dialog').close();
  renderOnboarding();
};

document.getElementById('account-form').onsubmit = (e) => {
  e.preventDefault();
  const email = document.getElementById('account-email').value.trim();
  if (!email) return;
  state.accountEmail = email;
  saveState();
  document.getElementById('account-dialog').close();
  if (!state.onboardingDone) renderOnboarding();
  showToast('Backup email saved');
};

document.getElementById('brand-home').onclick = () => {
  state.tab = 'Today';
  saveState();
  renderApp();
};

document.getElementById('live-status-pill').onclick = openSimSheet;
document.getElementById('open-settings-btn').onclick = openSettingsSheet;
document.getElementById('proto-replay-ob').onclick = replayOnboarding;
document.getElementById('proto-theme-toggle').onclick = () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  saveState();
};

backdropReady = true;
renderApp();

// keep the soil crest glued to the tray / cards when the frame resizes or webfonts land
if ('ResizeObserver' in window) {
  let lastViewportSize = '';
  new ResizeObserver((entries) => {
    const box = entries[0].contentRect;
    const size = `${Math.round(box.width)}x${Math.round(box.height)}`;
    if (size === lastViewportSize) return;
    const firstRun = lastViewportSize === '';
    lastViewportSize = size;
    if (!firstRun) syncBackdrop({ instant: true });
  }).observe(document.getElementById('app-viewport'));
}
document.fonts?.ready.then(() => syncBackdrop());
