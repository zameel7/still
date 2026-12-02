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
  function el(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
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
  /* Storybook oak: 8 foliage clumps, 96 leaves (12 per clump)     */
  /* viewBox 0 0 560 520, trunk base sits on y = 520               */
  /* ------------------------------------------------------------ */
  var OAK = { base: '#4f6b3a', mid: '#6f8f4f', hi: '#9dbb75', leaf: '#bdd194', rib: '#5f7d45', bark: '#6b5442', barkHi: '#8a6b52' };
  var CLUMPS = [
    // back layer
    { x: 280, y: 168, r: 86, layer: 0 }, { x: 178, y: 236, r: 74, layer: 0 }, { x: 382, y: 236, r: 74, layer: 0 },
    // middle layer
    { x: 136, y: 330, r: 64, layer: 1 }, { x: 280, y: 282, r: 84, layer: 1 }, { x: 424, y: 330, r: 64, layer: 1 },
    // front layer
    { x: 212, y: 380, r: 58, layer: 2 }, { x: 350, y: 384, r: 58, layer: 2 }
  ];
  var PER = TOTAL / CLUMPS.length; // 12
  var BLADE = 'M-10 0C-5.6-6.2 5.6-6.2 10 0 5.6 6.2-5.6 6.2-10 0Z';

  var LEAVES = (function () {
    var out = [];
    CLUMPS.forEach(function (c, ci) {
      for (var k = 0; k < PER; k++) {
        var i = ci * PER + k;
        var a = seeded(i, 3) * Math.PI * 2;
        var d = c.r * (0.3 + seeded(i, 5) * 0.62);
        var x = c.x + Math.cos(a) * d;
        var y = c.y + Math.sin(a) * d * 0.9;
        var rot = seeded(i, 7) * 360;
        var gx = Math.max(40, Math.min(520, x + (seeded(i, 11) - 0.5) * 160));
        out.push({
          clump: ci, x: x, y: y, rot: rot, s: 0.85 + seeded(i, 13) * 0.45,
          gx: gx, gy: 512 + seeded(i, 17) * 12, grot: rot + 140 + seeded(i, 19) * 160,
          key: c.layer * 0.32 + seeded(i, 23) * 0.68 + (y > c.y ? 0.06 : 0)
        });
      }
    });
    // lower key sheds first: back clumps and lower leaves go early
    out.map(function (l, idx) { return { idx: idx, k: l.key }; })
      .sort(function (a, b) { return a.k - b.k; })
      .forEach(function (r, rank) { out[r.idx].rank = rank; });
    return out;
  })();

  function buildClump(c, ci, parent) {
    var g = el('g', { class: 't-clump', style: 'transform-origin:' + c.x + 'px ' + c.y + 'px' }, parent);
    el('circle', { cx: c.x, cy: c.y, r: (c.r * 0.6).toFixed(1), fill: OAK.base }, g);
    for (var k = 0; k < 6; k++) {
      var a = (k / 6) * Math.PI * 2 + seeded(ci, 31) * 2;
      el('circle', {
        cx: (c.x + Math.cos(a) * c.r * 0.5).toFixed(1), cy: (c.y + Math.sin(a) * c.r * 0.42).toFixed(1),
        r: (c.r * (0.4 + seeded(ci * 7 + k, 37) * 0.12)).toFixed(1), fill: OAK.base
      }, g);
    }
    var mx = c.x - c.r * 0.12, my = c.y - c.r * 0.16;
    for (var j = 0; j < 4; j++) {
      var b = (j / 4) * Math.PI * 2 + seeded(ci, 41) * 3;
      el('circle', {
        cx: (mx + Math.cos(b) * c.r * 0.28).toFixed(1), cy: (my + Math.sin(b) * c.r * 0.22).toFixed(1),
        r: (c.r * (0.32 + seeded(ci * 5 + j, 43) * 0.08)).toFixed(1), fill: OAK.mid
      }, g);
    }
    el('circle', { cx: (c.x - c.r * 0.3).toFixed(1), cy: (c.y - c.r * 0.36).toFixed(1), r: (c.r * 0.2).toFixed(1), fill: OAK.hi }, g);
    el('circle', { cx: (c.x - c.r * 0.08).toFixed(1), cy: (c.y - c.r * 0.44).toFixed(1), r: (c.r * 0.13).toFixed(1), fill: OAK.hi }, g);
    return g;
  }

  function buildOak(container, opts) {
    opts = opts || {};
    var svg = el('svg', { viewBox: '0 0 560 520', 'aria-hidden': 'true', focusable: 'false' });
    var canopy = el('g', { class: 't-canopy' }, svg);
    // trunk with flared roots + highlight
    el('path', { d: 'M226 532Q258 522 262 470C265 430 267 400 268 372L292 372C293 400 295 430 298 470Q302 522 334 532Z', fill: OAK.bark }, canopy);
    el('path', { d: 'M272 520C274 470 276 420 277 380', fill: 'none', stroke: OAK.barkHi, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: '.8' }, canopy);
    // branches to every clump
    var br = el('g', { fill: 'none', stroke: OAK.bark, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, canopy);
    [['M278 392C252 336 222 290 186 250', 15], ['M282 392C308 336 338 290 374 250', 15], ['M280 380C280 330 281 290 280 250', 17],
     ['M274 420C232 392 190 360 142 334', 11], ['M286 420C328 392 370 360 418 334', 11],
     ['M276 412C258 400 238 390 216 382', 9], ['M284 412C302 400 324 392 346 386', 9]]
      .forEach(function (b) { el('path', { d: b[0], 'stroke-width': b[1] }, br); });
    var clumpEls = CLUMPS.map(function (c, ci) { return buildClump(c, ci, canopy); });

    var leafLayer = el('g', {}, svg);
    var leafEls = LEAVES.map(function (l) {
      var g = el('g', { class: 't-leaf' }, leafLayer);
      el('path', { d: BLADE, fill: OAK.leaf, class: 'blade' }, g);
      el('path', { d: 'M-8 0H8', stroke: OAK.rib, 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: '.7' }, g);
      g.__l = l;
      return g;
    });

    if (opts.drift) {
      var dg = el('g', { transform: 'translate(372 300)' }, svg);
      el('path', { d: BLADE, fill: '#d8b45e', class: 't-drift' }, dg);
    }

    container.innerHTML = '';
    container.appendChild(svg);

    return {
      set: function (shed) {
        var left = CLUMPS.map(function () { return 0; });
        leafEls.forEach(function (g) {
          var l = g.__l, off = l.rank < shed;
          if (!off) left[l.clump]++;
          g.classList.toggle('is-shed', off);
          g.classList.toggle('is-gone', off && l.rank < shed - 20);
          g.querySelector('.blade').setAttribute('fill', off ? '#d8b45e' : OAK.leaf);
          g.style.transform = off
            ? 'translate(' + l.gx.toFixed(1) + 'px,' + l.gy.toFixed(1) + 'px) rotate(' + l.grot.toFixed(0) + 'deg) scale(' + (l.s * 0.9).toFixed(2) + ',' + (l.s * 0.55).toFixed(2) + ')'
            : 'translate(' + l.x.toFixed(1) + 'px,' + l.y.toFixed(1) + 'px) rotate(' + l.rot.toFixed(0) + 'deg) scale(' + l.s.toFixed(2) + ')';
          g.style.transitionDelay = off ? ((l.rank % 10) * 40) + 'ms' : '0ms';
        });
        clumpEls.forEach(function (c, ci) {
          var f = left[ci] / PER;
          c.style.opacity = f > 0 ? (0.55 + 0.45 * f).toFixed(2) : '0';
          c.style.transform = 'scale(' + (0.82 + 0.18 * f).toFixed(3) + ')';
        });
      }
    };
  }

  /* ------------------------------------------------------------ */
  /* Hero: scrub the day                                           */
  /* ------------------------------------------------------------ */
  var stage = $('#tree-stage');
  var range = $('#tree-range');
  if (stage && range) {
    var tree = buildOak(stage, { drift: !reduceMotion });
    var outTime = $('#tree-time'), outLeft = $('#tree-left'), outShed = $('#tree-shed');
    var update = function () {
      var shed = parseInt(range.value, 10) || 0;
      tree.set(shed);
      range.style.setProperty('--p', (shed / TOTAL * 100) + '%');
      outTime.textContent = fmtDuration(shed * 15);
      outLeft.textContent = (TOTAL - shed) + ' of 96 leaves left';
      outShed.textContent = shed === 1 ? '1 leaf' : shed + ' leaves';
      stage.setAttribute('aria-label', 'An oak tree with ' + (TOTAL - shed) + ' of 96 leaves still on the branches');
      range.setAttribute('aria-valuetext', fmtDuration(shed * 15) + ' on social media, ' + shed + ' leaves fallen');
    };
    range.addEventListener('input', update);
    var target = parseInt(range.value, 10);
    range.value = 0; update();
    setTimeout(function () { range.value = target; update(); }, reduceMotion ? 0 : 900);
  }

  /* Closing: an evening tree with a few leaves left */
  var closingTree = $('#closing-tree');
  if (closingTree) buildOak(closingTree).set(66);

  /* ------------------------------------------------------------ */
  /* Camera-dot pill + +1 counter                                  */
  /* ------------------------------------------------------------ */
  var island = $('#island'), num = $('#island-num'), plus = $('#island-plus'), reel = $('#reel'), appLabel = $('#island-app'), live = $('#pill-live');
  var counts = { Reels: 9, Shorts: 4 }, media = 'Reels', reelIdx = 0, pillTimer = null, userSwiped = false;
  function unit(n) { return (media === 'Reels' ? 'reel' : 'short') + (n === 1 ? '' : 's'); }
  function renderPill() {
    if (num) num.textContent = counts[media];
    if (appLabel) appLabel.textContent = unit(counts[media]);
    if (plus) plus.textContent = '+1 ' + unit(1);
  }
  function swipe() {
    counts[media]++;
    reelIdx = (reelIdx + 1) % 3;
    if (reel) reel.style.transform = 'translateY(' + (-100 * reelIdx) + '%)';
    renderPill();
    if (plus) { plus.classList.remove('is-bump'); void plus.offsetWidth; plus.classList.add('is-bump'); }
    if (live && userSwiped) live.textContent = counts[media] + ' ' + unit(counts[media]) + ' today';
  }
  var swipeBtn = $('#swipe-btn');
  if (swipeBtn) swipeBtn.addEventListener('click', function () { userSwiped = true; clearInterval(pillTimer); pillTimer = null; if (island) island.classList.add('is-open'); swipe(); });
  $$('[data-media]').forEach(function (b) {
    b.addEventListener('click', function () {
      media = b.dataset.media;
      $$('[data-media]').forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
      renderPill();
    });
  });
  renderPill();

  /* ------------------------------------------------------------ */
  /* Reveal + visibility-driven demos                              */
  /* ------------------------------------------------------------ */
  var reveals = $$('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function (n) { n.classList.add('is-in'); });
    if (island) island.classList.add('is-open');
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  reveals.forEach(function (n) { io.observe(n); });

  var phone = $('#phone');
  if (phone && island) new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) {
      setTimeout(function () { island.classList.add('is-open'); }, 350);
      if (!userSwiped && !reduceMotion && !pillTimer) pillTimer = setInterval(swipe, 2800);
    } else if (pillTimer) { clearInterval(pillTimer); pillTimer = null; }
  }, { threshold: 0.4 }).observe(phone);
})();
