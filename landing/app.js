/* still. — landing interactions (no dependencies) */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var TOTAL = 96;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function seeded(i, salt) {
    var x = Math.sin((i + 1) * 19.31 + (salt || 1) * 73.17) * 43758.5453;
    return x - Math.floor(x);
  }
  function fmtDuration(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    if (!h) return m + 'm';
    return m ? h + 'h ' + m + 'm' : h + 'h';
  }

  /* ------------------------------------------------------------ */
  /* Theme                                                         */
  /* ------------------------------------------------------------ */
  var root = document.documentElement;
  var toggle = $('#theme-toggle');
  var metaTheme = $('meta[name="theme-color"]');
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    var light = t === 'light';
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(light));
      toggle.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    }
    if (metaTheme) metaTheme.setAttribute('content', light ? '#f4f5ee' : '#171b17');
  }
  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem('still-theme', next); } catch (e) { /* storage unavailable */ }
    });
  }

  /* ------------------------------------------------------------ */
  /* Tree builder (shared by hero + widget)                        */
  /* ------------------------------------------------------------ */
  var LEAF_D = 'M-10 0C-5.5-6.4 5.5-6.4 10 0 5.5 6.4-5.5 6.4-10 0Z';
  var LEAF_VARS = ['--leaf-1', '--leaf-2', '--leaf-3', '--leaf-4'];

  function el(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  // 96 leaf slots spread over a three-lobed crown using a jittered sunflower spiral.
  var SLOTS = (function () {
    var out = [];
    var golden = Math.PI * (3 - Math.sqrt(5));
    var i = 0, n = 0;
    while (out.length < TOTAL && n < 2000) {
      var r = Math.sqrt((n + 0.5) / 150);
      var a = n * golden;
      var x = 200 + Math.cos(a) * r * 150 + (seeded(n, 2) - 0.5) * 10;
      var y = 142 + Math.sin(a) * r * 108 + (seeded(n, 3) - 0.5) * 10;
      n++;
      // inside the union of three lobes?
      var inLobe = function (cx, cy, rx, ry) { var dx = (x - cx) / rx, dy = (y - cy) / ry; return dx * dx + dy * dy <= 1; };
      if (!(inLobe(200, 112, 92, 78) || inLobe(138, 162, 78, 64) || inLobe(262, 162, 78, 64))) continue;
      out.push({ x: x, y: y, rot: seeded(i, 5) * 180 - 90, s: 0.85 + seeded(i, 7) * 0.35, c: LEAF_VARS[Math.floor(seeded(i, 11) * 4)], order: seeded(i, 13) });
      i++;
    }
    // shed order: outer + random-ish leaves go first
    var ranked = out.map(function (s, idx) { return { idx: idx, k: s.order * 0.6 + (Math.abs(s.x - 200) / 160) * 0.4 + (s.y < 120 ? 0.15 : 0) }; });
    ranked.sort(function (a, b) { return b.k - a.k; });
    ranked.forEach(function (r, rank) { out[r.idx].rank = rank; });
    out.forEach(function (s, idx) {
      s.gx = 70 + seeded(idx, 17) * 260;
      s.gy = 322 + seeded(idx, 19) * 18;
      s.grot = seeded(idx, 23) * 360;
    });
    return out;
  })();

  function buildTree(container, opts) {
    opts = opts || {};
    var svg = el('svg', { viewBox: '0 0 400 368', 'aria-hidden': 'true', focusable: 'false' });
    el('ellipse', { cx: 200, cy: 333, rx: 170, ry: 16, style: 'fill:var(--ground)' }, svg);
    // trunk + branches
    el('path', { d: 'M188 336C192 300 192 262 190 226 175 205 150 192 128 178M190 226C195 205 197 178 198 150M195 186C214 172 240 162 268 158M198 150C188 130 176 116 160 106M198 150C210 128 228 116 246 104M198 160C200 140 202 118 200 92', style: 'fill:none;stroke:var(--bark-hi);stroke-width:7;stroke-linecap:round;stroke-linejoin:round' }, svg);
    el('path', { d: 'M178 338C186 300 186 262 184 226L196 224C198 262 198 300 212 338Z', style: 'fill:var(--bark-hi)' }, svg);
    var g = el('g', {}, svg);
    var leaves = SLOTS.map(function (s) {
      var p = el('path', { d: LEAF_D, class: 'leaf', style: 'fill:var(' + s.c + ')' }, g);
      p.__slot = s;
      return p;
    });
    container.innerHTML = '';
    container.appendChild(svg);
    var api = {
      set: function (shed) {
        leaves.forEach(function (p) {
          var s = p.__slot;
          var off = s.rank < shed;
          p.classList.toggle('is-shed', off);
          p.style.transform = off
            ? 'translate(' + s.gx.toFixed(1) + 'px,' + s.gy.toFixed(1) + 'px) rotate(' + s.grot.toFixed(0) + 'deg) scale(' + (s.s * 0.9).toFixed(2) + ',' + (s.s * 0.5).toFixed(2) + ')'
            : 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) rotate(' + s.rot.toFixed(0) + 'deg) scale(' + s.s.toFixed(2) + ')';
          p.style.transitionDelay = off ? ((s.rank % 12) * 25) + 'ms' : '0ms';
        });
      }
    };
    api.set(opts.shed || 0);
    return api;
  }

  /* ------------------------------------------------------------ */
  /* Hero: 96-leaf slider                                          */
  /* ------------------------------------------------------------ */
  var stage = $('#tree-stage');
  var range = $('#tree-range');
  if (stage && range) {
    var tree = buildTree(stage, { shed: 0 });
    var outTime = $('#tree-time'), outLeft = $('#tree-left'), outShed = $('#tree-shed');
    var update = function () {
      var shed = parseInt(range.value, 10) || 0;
      tree.set(shed);
      range.style.setProperty('--p', (shed / TOTAL * 100) + '%');
      outTime.textContent = fmtDuration(shed * 15);
      outLeft.textContent = (TOTAL - shed) + ' / 96 leaves';
      outShed.textContent = shed === 1 ? '1 leaf' : shed + ' leaves';
      stage.setAttribute('aria-label', 'An oak tree with ' + (TOTAL - shed) + ' of 96 leaves still on the branches');
      range.setAttribute('aria-valuetext', fmtDuration(shed * 15) + ' on social media, ' + shed + ' leaves fallen');
    };
    range.addEventListener('input', update);
    // gentle intro: leaves fall to the default position once the card is visible
    var target = parseInt(range.value, 10);
    range.value = 0; update();
    setTimeout(function () { range.value = target; update(); }, reduceMotion ? 0 : 700);
  }

  /* ------------------------------------------------------------ */
  /* Journey: 4 beats                                               */
  /* ------------------------------------------------------------ */
  var BEATS = [
    { q: '“When were you born?”', d: 'Scroll a year ruler and a seed drops into the soil. Your age becomes the roots of everything the tree shows you.' },
    { q: '“When did you go online?”', d: 'Pick the year of your first device and your first social account. Water pours, and a sapling grows into your years online.' },
    { q: '“Which apps drain your tree?”', d: 'Choose the apps that count — Instagram, YouTube, Facebook, WhatsApp and more — and opt in to counting Reels & Shorts.' },
    { q: '“Here is what your tree sees.”', d: 'Your live oak: 96 leaves for today, one falling for every 15 minutes social media takes. Tomorrow it grows back.' }
  ];
  var ground = '<ellipse cx="160" cy="262" rx="120" ry="14" style="fill:var(--ground)"/>';
  var leafAt = function (x, y, r, c, cls) { return '<path class="' + (cls || '') + '" d="' + LEAF_D + '" transform="translate(' + x + ' ' + y + ') rotate(' + r + ')" style="fill:var(' + c + ')"/>'; };
  function crown(n, scale) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var a = i * 2.39996, r = Math.sqrt((i + 0.5) / n) * 70 * scale;
      s += leafAt((160 + Math.cos(a) * r * 1.25).toFixed(1), (140 + Math.sin(a) * r * 0.9).toFixed(1), Math.round(seeded(i, 31) * 180), LEAF_VARS[i % 4]);
    }
    return s;
  }
  var ART = [
    function () {
      return '<svg viewBox="0 0 320 320">' + ground +
        '<path d="M110 262c10-22 90-22 100 0Z" style="fill:var(--bark)"/>' +
        '<g class="b-seed"><ellipse cx="160" cy="236" rx="11" ry="15" transform="rotate(-18 160 236)" style="fill:var(--gold)"/><path d="M156 226q6 8 4 20" style="fill:none;stroke:var(--gold-deep);stroke-width:2;stroke-linecap:round"/></g>' +
        '<text x="160" y="110" text-anchor="middle" style="font:800 46px Manrope,sans-serif;fill:var(--ink);letter-spacing:-2px">1998</text>' +
        '<path d="M70 140h180" style="stroke:var(--border);stroke-width:2"/>' +
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (k) { return '<path d="M' + (70 + k * 18) + ' 140v' + (k % 5 ? 8 : 16) + '" style="stroke:var(--faint);stroke-width:2;stroke-linecap:round"/>'; }).join('') +
        '</svg>';
    },
    function () {
      return '<svg viewBox="0 0 320 320">' + ground +
        '<g class="b-grow"><path d="M160 262C160 220 158 190 160 160" style="fill:none;stroke:var(--bark-hi);stroke-width:7;stroke-linecap:round"/>' +
        leafAt(140, 178, -30, '--leaf-2') + leafAt(180, 168, 30, '--leaf-1') + leafAt(146, 150, -50, '--leaf-3') + leafAt(174, 140, 50, '--leaf-2') + leafAt(160, 128, 90, '--leaf-1') + '</g>' +
        '<g transform="translate(212 46) rotate(18)"><path d="M0 20h46v34a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" style="fill:var(--moss)"/><path d="M0 28-26 6" style="stroke:var(--moss);stroke-width:8;stroke-linecap:round"/><path d="M46 30q18 0 18 16t-18 12" style="fill:none;stroke:var(--moss);stroke-width:6"/></g>' +
        '<g style="fill:var(--accent-bright)"><circle class="b-drop" cx="184" cy="66" r="4"/><circle class="b-drop" cx="174" cy="72" r="3.5"/><circle class="b-drop" cx="192" cy="78" r="3"/></g>' +
        '</svg>';
    },
    function () {
      var apps = [['R', 58, 70], ['S', 262, 70], ['F', 46, 190], ['W', 274, 190]];
      return '<svg viewBox="0 0 320 320">' + ground +
        apps.map(function (a) { return '<path d="M' + a[1] + ' ' + a[2] + 'L160 150" style="stroke:var(--border);stroke-width:2;stroke-dasharray:4 6"/>'; }).join('') +
        '<path d="M156 262C158 220 158 190 160 160" style="fill:none;stroke:var(--bark-hi);stroke-width:8;stroke-linecap:round"/>' + crown(26, 0.62) +
        apps.map(function (a, i) {
          return '<g class="b-app" style="animation-delay:' + (i * 120) + 'ms;transform-origin:' + a[1] + 'px ' + a[2] + 'px"><rect x="' + (a[1] - 22) + '" y="' + (a[2] - 22) + '" width="44" height="44" rx="12" style="fill:var(--surface);stroke:var(--border)"/><text x="' + a[1] + '" y="' + (a[2] + 6) + '" text-anchor="middle" style="font:800 17px Manrope,sans-serif;fill:var(--accent)">' + a[0] + '</text></g>';
        }).join('') +
        '</svg>';
    },
    function () {
      return '<svg viewBox="0 0 320 320">' + ground +
        '<g class="b-sway"><path d="M152 262C156 222 156 196 158 170M158 196C172 186 186 180 204 176M157 186C144 178 130 170 116 168" style="fill:none;stroke:var(--bark-hi);stroke-width:8;stroke-linecap:round"/>' + crown(48, 1) + '</g>' +
        '<g style="transform:translate(206px,140px)"><path class="b-fall" d="' + LEAF_D + '" style="fill:var(--gold)"/></g>' +
        '<g style="transform:translate(120px,150px)"><path class="b-fall" d="' + LEAF_D + '" style="fill:var(--gold);animation-delay:1.6s"/></g>' +
        '<g transform="translate(222 236)"><rect width="78" height="26" rx="13" style="fill:var(--surface);stroke:var(--border)"/><text x="39" y="17.5" text-anchor="middle" style="font:700 12px DM Sans,sans-serif;fill:var(--ink)">86 / 96</text></g>' +
        '</svg>';
    }
  ];

  var steps = $$('.journey__step');
  var art = $('#beat-art'), qEl = $('#beat-q'), dEl = $('#beat-d'), bar = $('#beat-bar');
  var textBox = qEl ? qEl.parentNode : null;
  var beat = 0, autoplay = !reduceMotion, beatStart = 0, journeyVisible = false;
  var BEAT_MS = 5600;

  function showBeat(i, focus) {
    beat = (i + BEATS.length) % BEATS.length;
    steps.forEach(function (b, k) {
      var on = k === beat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    if (art) art.innerHTML = ART[beat]();
    if (textBox) {
      textBox.classList.add('is-out');
      setTimeout(function () {
        qEl.textContent = BEATS[beat].q;
        dEl.textContent = BEATS[beat].d;
        textBox.classList.remove('is-out');
      }, 180);
    }
    beatStart = performance.now();
  }
  steps.forEach(function (b) {
    b.addEventListener('click', function () { autoplay = false; if (bar) bar.style.width = '0'; showBeat(+b.dataset.beat); });
    b.addEventListener('keydown', function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); autoplay = false; if (bar) bar.style.width = '0'; showBeat(beat + d, true); }
    });
  });
  if (art) showBeat(0);
  function tickJourney(now) {
    if (autoplay && journeyVisible && bar) {
      var p = (now - beatStart) / BEAT_MS;
      if (p >= 1) { showBeat(beat + 1); p = 0; }
      bar.style.width = (p * 100).toFixed(2) + '%';
    } else if (!journeyVisible) {
      beatStart = now - (parseFloat(bar && bar.style.width) || 0) / 100 * BEAT_MS;
    }
    requestAnimationFrame(tickJourney);
  }
  if (art) requestAnimationFrame(tickJourney);

  /* ------------------------------------------------------------ */
  /* Camera-dot pill + +1 counter                                  */
  /* ------------------------------------------------------------ */
  var island = $('#island'), num = $('#island-num'), plus = $('#island-plus'), reel = $('#reel'), appLabel = $('#island-app'), live = $('#pill-live');
  var counts = { Reels: 76, Shorts: 38 }, media = 'Reels', reelIdx = 0, pillTimer = null, userSwiped = false;
  function swipe() {
    counts[media]++;
    reelIdx = (reelIdx + 1) % 3;
    if (reel) reel.style.transform = 'translateY(' + (-100 * reelIdx) + '%)';
    if (num) num.textContent = counts[media];
    if (plus) { plus.classList.remove('is-bump'); void plus.offsetWidth; plus.classList.add('is-bump'); }
    if (live && userSwiped) live.textContent = counts[media] + ' ' + media + ' today';
  }
  var swipeBtn = $('#swipe-btn');
  if (swipeBtn) swipeBtn.addEventListener('click', function () { userSwiped = true; clearInterval(pillTimer); island.classList.add('is-open'); swipe(); });
  $$('[data-media]').forEach(function (b) {
    b.addEventListener('click', function () {
      media = b.dataset.media;
      $$('[data-media]').forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
      if (appLabel) appLabel.textContent = media;
      if (num) num.textContent = counts[media];
      if (swipeBtn) swipeBtn.textContent = media === 'Reels' ? 'Swipe a reel' : 'Swipe a short';
    });
  });

  /* ------------------------------------------------------------ */
  /* Widgets: detailed / compact                                   */
  /* ------------------------------------------------------------ */
  var SAMPLE = { seconds: 9258, reels: 76, shorts: 38 };
  var wShed = Math.min(TOTAL, Math.round(SAMPLE.seconds / 86400 * TOTAL));
  var wLeft = TOTAL - wShed;
  var widget = $('#widget'), wArt = $('#widget-art'), vit = $('#w-vit');
  if (vit) {
    var alive = Math.round(wLeft / 4);
    vit.innerHTML = Array.apply(null, Array(24)).map(function (_, i) { return '<span class="' + (i < alive ? 'is-alive' : '') + '"></span>'; }).join('');
  }
  if (wArt) buildTree(wArt, { shed: wShed });
  function setWidget(kind) {
    if (!widget) return;
    widget.className = 'widget widget--' + kind;
    void widget.offsetWidth; // replay pop animation
    $('#w-cap').textContent = kind === 'compact' ? 'seconds wasted' : 'seconds wasted today';
    $('#w-tag').textContent = kind === 'compact' ? 'Today' : 'Today · ' + fmtDuration(Math.round(SAMPLE.seconds / 60));
    $$('[data-widget]').forEach(function (b) { var on = b.dataset.widget === kind; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
  }
  $$('[data-widget]').forEach(function (b) { b.addEventListener('click', function () { setWidget(b.dataset.widget); }); });
  var sample = $('#w-sample'); if (sample) sample.textContent = fmtDuration(Math.round(SAMPLE.seconds / 60));
  setWidget('detailed');

  /* ------------------------------------------------------------ */
  /* Reveal + visibility-driven demos                              */
  /* ------------------------------------------------------------ */
  var reveals = $$('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function (n) { n.classList.add('is-in'); });
    journeyVisible = true;
    if (island) island.classList.add('is-open');
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  reveals.forEach(function (n) { io.observe(n); });

  var journeyEl = $('.journey');
  if (journeyEl) new IntersectionObserver(function (es) { journeyVisible = es[0].isIntersecting; }, { threshold: 0.25 }).observe(journeyEl);

  var phone = $('#phone');
  if (phone && island) new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) {
      setTimeout(function () { island.classList.add('is-open'); }, 350);
      if (!userSwiped && !reduceMotion && !pillTimer) pillTimer = setInterval(swipe, 2600);
    } else if (pillTimer) { clearInterval(pillTimer); pillTimer = null; }
  }, { threshold: 0.4 }).observe(phone);
})();
