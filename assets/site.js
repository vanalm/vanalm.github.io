/* vanalm.github.io — small, dependency-free behaviors. Everything degrades to a readable page without JS. */
(function () {
  'use strict';

  var root = document.documentElement;
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var themeListeners = [];

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode: fine */ }
  }
  function resolvedTheme() {
    var t = root.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return darkQuery.matches ? 'dark' : 'light';
  }
  function onTheme(fn) { themeListeners.push(fn); }
  function themeChanged() { themeListeners.forEach(function (fn) { fn(resolvedTheme()); }); }
  function listen(query, fn) {
    if (query.addEventListener) query.addEventListener('change', fn);
    else if (query.addListener) query.addListener(fn);
  }

  /* ---------- Theme toggle ---------- */
  (function initTheme() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    function label(t) { btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'); }
    label(resolvedTheme());
    onTheme(label);
    btn.addEventListener('click', function () {
      var next = resolvedTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store('theme', next);
      themeChanged();
    });
    listen(darkQuery, function () { if (!root.hasAttribute('data-theme')) themeChanged(); });
  })();

  /* ---------- Fig. 1: the path map ---------- */
  // org/role feed the tooltip; short/roleShort are the labels drawn on the map.
  var ROLES = [
    { id: 'cornell', org: 'Cornell University', role: 'B.S., Plant Sciences', years: '2007–2012', place: 'Ithaca, NY', stream: 'ag', start: 2007.6, end: 2012.4, label: 'above' },
    { id: 'cornell-cs', target: 'cornell', org: 'Cornell coursework', role: 'MATLAB and engineering', short: 'MATLAB & engineering', roleShort: 'Cornell coursework', years: '2007–2012', place: 'Ithaca, NY', stream: 'ai', start: 2007.6, end: 2012.4, label: 'below', style: 'study' },
    { id: 'cayuga', org: 'Cayuga Medical Center', role: 'Clinical assistant, project team leader', roleShort: 'Clinical project lead', years: '2013–2014', place: 'Ithaca, NY', stream: 'health', start: 2013.1, end: 2014.45, label: 'below' },
    { id: 'southland', org: 'Southland Sod Farms', role: 'Production manager', years: '2014–2016', place: 'Oxnard, CA', stream: 'ag', start: 2014.6, end: 2016.9, label: 'above' },
    { id: 'sim', org: 'Modeling & simulation', role: 'Studied in 2016; built simulations in MATLAB that led into MIT coursework and AI', roleShort: 'MATLAB, 2016–2020', years: '2016–2020', place: 'Self-directed', stream: 'ai', dy: -54, start: 2016.0, end: 2019.8, label: 'above', style: 'dashed' },
    { id: 'lfms', org: 'Low Field Magnetic Stimulation Group', short: 'LFMS Group', role: 'Principal', roleShort: 'Principal · Harvard / McLean', years: '2017–2020', place: 'Harvard · McLean Hospital', stream: 'health', start: 2017.5, end: 2020.0, label: 'above' },
    { id: 'mit', org: 'MIT coursework', role: 'Data science, probability and machine learning', roleShort: 'Data science & ML', years: '2020–2021', place: 'Self-directed', stream: 'ai', start: 2020.1, end: 2021.0, label: 'below', style: 'study' },
    { id: 'mfh', org: 'Maui Farm and Home', role: 'Owner-operator', years: '2021–now', place: 'Maui, HI', stream: 'ag', start: 2021.0, end: null, label: 'above' },
    { id: 'coco', org: 'CocoWireless', role: 'Founder, principal AI/ML engineer', roleShort: 'Founder · AI/ML', years: '2023–now', place: 'Maui, HI', stream: 'ai', dy: -20, start: 2023.6, end: null, label: 'above' },
    { id: 'libr', org: 'Laureate Institute for Brain Research', role: 'AI consultant', years: '2024–now', place: 'Tulsa, OK · remote', stream: 'health', start: 2024.45, end: null, label: 'above' },
    { id: 'bluedot', org: 'The Blue Dot AI', role: 'AI consultant, engineering lead', years: '2025–now', place: 'Hawaiʻi', stream: 'ai', start: 2025.0, end: null, label: 'left' },
    { id: 'edi', org: 'EDI Holdings · GPS', role: 'Co-founder & inventor', years: '2025–now', place: 'Denver, CO · remote', stream: 'ai', dy: 20, start: 2025.35, end: null, label: 'below' }
  ];

  function goToRole(id) {
    var entry = document.getElementById('role-' + id);
    if (!entry) return;
    if (entry.hidden) {
      var all = document.querySelector('[data-stream="all"]');
      if (all) all.click();
    }
    entry.scrollIntoView({ behavior: reduceQuery.matches ? 'auto' : 'smooth', block: 'center' });
    entry.classList.remove('is-flash');
    void entry.offsetWidth;
    entry.classList.add('is-flash');
    if (history.replaceState) history.replaceState(null, '', '#role-' + id);
  }

  (function initPathMap() {
    var svg = document.getElementById('pathmap-svg');
    var fig = document.getElementById('pathmap');
    if (!svg || !fig) return;
    var scroller = fig.querySelector('.pathmap__scroll');
    var tip = fig.querySelector('.pathmap__tip');
    var NS = 'http://www.w3.org/2000/svg';

    function node(name, attrs, parent, text) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
      if (text != null) n.textContent = text;
      if (parent) parent.appendChild(n);
      return n;
    }

    var today = new Date();
    var yearStart = new Date(today.getFullYear(), 0, 1);
    var NOW = Math.max(2026.92, today.getFullYear() + (today - yearStart) / (365.25 * 864e5));
    var T0 = 2007.4, TAU = 4, X0 = 168, X1 = 1068;
    var K = Math.log(1 + (NOW - T0) / TAU);
    function x(yr) { return X1 - (X1 - X0) * Math.log(1 + Math.max(0, NOW - yr) / TAU) / K; }
    function f(n) { return Math.round(n * 10) / 10; }
    var LANES = [['health', 72, 'HEALTH & NEURO'], ['ag', 152, 'AGRICULTURE'], ['ai', 258, 'AI & SOFTWARE']];
    var laneY = { health: 72, ag: 152, ai: 258 };
    var TY = 170, RY = 338;
    var END_ACTIVE = x(NOW - 0.5);
    var byId = {};
    ROLES.forEach(function (r) { byId[r.id] = r; });
    function yOf(r) { return laneY[r.stream] + (r.dy || 0); }
    function curve(x1, y1, x2, y2) {
      var dx = x2 - x1;
      return 'M' + f(x1) + ' ' + y1 + 'C' + f(x1 + dx * 0.55) + ' ' + y1 + ' ' + f(x2 - dx * 0.55) + ' ' + y2 + ' ' + f(x2) + ' ' + y2;
    }
    function lineClass(r) {
      return 'pm-line ' + r.stream + (r.style === 'study' ? ' is-study' : '') + (r.style === 'dashed' ? ' is-dashed' : '');
    }

    // Time slices, as GPS draws them: translucent discs seen edge-on.
    var slices = node('g', { 'class': 'pm-slices' }, svg);
    [2012.7, 2020.5, 2025.15].forEach(function (yr) {
      node('ellipse', { 'class': 'pm-slice', cx: f(x(yr)), cy: 178, rx: 10, ry: 150 }, slices);
    });

    var lanes = node('g', { 'class': 'pm-lanes' }, svg);
    LANES.forEach(function (l) {
      node('line', { 'class': 'pm-lane', x1: X0 - 12, x2: X1 - 16, y1: l[1], y2: l[1] }, lanes);
      node('circle', { 'class': 'pm-lane-dot ' + l[0], cx: 18, cy: l[1], r: 4 }, lanes);
      node('text', { 'class': 'pm-lane-label', x: 30, y: l[1] + 3.5 }, lanes, l[2]);
    });

    var ruler = node('g', { 'class': 'pm-ruler' }, svg);
    node('line', { 'class': 'pm-axis', x1: X0, x2: X1, y1: RY, y2: RY }, ruler);
    var labeled = [2008, 2010, 2012, 2014, 2016, 2018, 2020, 2022, 2024, 2025, 2026];
    for (var yr = 2008; yr <= Math.floor(NOW); yr++) {
      var on = labeled.indexOf(yr) !== -1 || yr > 2026;
      node('line', { 'class': 'pm-tick', x1: f(x(yr)), x2: f(x(yr)), y1: RY, y2: RY + (on ? 6 : 3) }, ruler);
      if (on && NOW - yr > 0.35) node('text', { 'class': 'pm-tick-label', x: f(x(yr)), y: RY + 19, 'text-anchor': 'middle' }, ruler, String(yr));
    }
    node('line', { 'class': 'pm-tick', x1: X1, x2: X1, y1: RY - 4, y2: RY + 8 }, ruler);
    node('text', { 'class': 'pm-tick-label pm-tick-today', x: X1, y: RY + 19, 'text-anchor': 'middle' }, ruler, 'TODAY');

    var links = node('g', { 'class': 'pm-links' }, svg);
    // The study thread: one dotted line of technical learning, from Cornell to MIT.
    node('path', { 'class': 'pm-line ai is-study pm-thread', d: 'M' + f(x(2012.4)) + ' ' + laneY.ai + 'H' + f(x(2020.1)) }, links);
    [['cornell', 'cayuga'], ['cayuga', 'southland'], ['southland', 'lfms'], ['lfms', 'mit'], ['sim', 'mit'], ['mit', 'mfh']].forEach(function (p) {
      var a = byId[p[0]], b = byId[p[1]];
      node('path', { 'class': 'pm-conn', d: curve(x(a.end), yOf(a), x(b.start), yOf(b)) }, links);
    });
    // MIT carries on into the AI work: a dashed continuation into CocoWireless.
    node('path', { 'class': 'pm-line ai is-dashed pm-thread', d: curve(x(byId.mit.end), yOf(byId.mit), x(byId.coco.start), yOf(byId.coco)) }, links);
    [['southland', 2015.3, 'sim'], ['mfh', 2023.25, 'coco'], ['coco', 2024.75, 'bluedot']].forEach(function (p) {
      var a = byId[p[0]], b = byId[p[2]];
      node('path', { 'class': 'pm-conn', d: curve(x(p[1]), yOf(a), x(b.start), yOf(b)) }, links);
    });
    ROLES.forEach(function (r) {
      if (r.end !== null) return;
      node('path', { 'class': 'pm-conv ' + r.stream, d: curve(END_ACTIVE, yOf(r), X1 - 11, TY) }, links);
    });

    var segs = node('g', { 'class': 'pm-segs' }, svg);
    ROLES.forEach(function (r) {
      var y = yOf(r);
      var xs = x(r.start);
      var xe = r.end === null ? END_ACTIVE : x(r.end);
      var d = 'M' + f(xs) + ' ' + y + 'H' + f(xe);
      var target = r.target || r.id;
      var a = node('a', { 'class': 'pm-seg', href: '#role-' + target, 'data-id': r.id, 'aria-label': r.org + ', ' + r.role + ', ' + r.years }, segs);
      node('path', { 'class': 'pm-hit', d: d }, a);
      node('path', { 'class': lineClass(r), d: d }, a);
      node('circle', { 'class': 'pm-start ' + r.stream, cx: f(xs), cy: y, r: 4.5 }, a);
      if (r.label === 'left') {
        node('text', { 'class': 'pm-org', x: f(xs - 11), y: y + 4.5, 'text-anchor': 'end' }, a, r.short || r.org);
      } else {
        var above = r.label === 'above';
        node('text', { 'class': 'pm-org', x: f(xs - 3), y: above ? y - 25 : y + 22 }, a, r.short || r.org);
        node('text', { 'class': 'pm-role', x: f(xs - 3), y: above ? y - 12 : y + 35 }, a, r.roleShort || r.role);
      }
    });

    // Today: the datum mark GPS uses for "now".
    var td = node('g', { 'class': 'pm-today' }, svg);
    node('circle', { 'class': 'pm-today-ring', cx: X1, cy: TY, r: 10 }, td);
    node('circle', { 'class': 'pm-today-disc', cx: X1, cy: TY, r: 4.2 }, td);
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (v) {
      node('line', { 'class': 'pm-today-tick', x1: X1 + v[0] * 13, y1: TY + v[1] * 13, x2: X1 + v[0] * 18, y2: TY + v[1] * 18 }, td);
    });
    node('text', { 'class': 'pm-today-label', x: X1 + 25, y: TY - 2 }, td, 'Today');
    var stamp = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
    node('text', { 'class': 'pm-today-date', x: X1 + 26, y: TY + 13 }, td, stamp);
    node('path', { 'class': 'pm-ghost', d: 'M' + (X1 + 80) + ' ' + (TY - 8) + 'H' + (X1 + 112) }, td);
    node('circle', { 'class': 'pm-ghost-ring', cx: X1 + 118, cy: TY - 8, r: 4.5 }, td);

    // Interaction. A mouse hovers for details and clicks through to the role.
    // A tap shows the details with a link instead, and swiping the map never
    // opens them, so a stray touch doesn't send you down the page.
    var active = null, pinned = false, tipFor = '', lastPointer = 'mouse';
    function segOf(el) { return el && el.closest ? el.closest('.pm-seg') : null; }
    function fillTip(r) {
      tip.textContent = '';
      var b = document.createElement('b'); b.textContent = r.org;
      var s = document.createElement('span'); s.textContent = r.role;
      var m = document.createElement('small'); m.textContent = r.years + ' · ' + r.place;
      tip.appendChild(b); tip.appendChild(s); tip.appendChild(m);
      if (pinned) {
        var a = document.createElement('a');
        a.className = 'pathmap__tip-link';
        a.href = '#role-' + (r.target || r.id);
        a.textContent = 'Read the full entry ↓';
        a.addEventListener('click', function (e) {
          e.preventDefault();
          deactivate();
          goToRole(r.target || r.id);
        });
        tip.appendChild(a);
      }
    }
    function placeTip(evt) {
      var fr = fig.getBoundingClientRect();
      var px, py;
      if (evt && typeof evt.clientX === 'number' && evt.clientX > 0) {
        px = evt.clientX - fr.left; py = evt.clientY - fr.top;
      } else {
        var br = active.querySelector('.pm-line').getBoundingClientRect();
        px = Math.max(0, br.left - fr.left) + 12; py = br.top - fr.top;
      }
      var tw = tip.offsetWidth, th = tip.offsetHeight;
      var left = px + 16, top = py - th - 14;
      if (left + tw > fr.width - 4) left = Math.max(4, px - tw - 16);
      if (top < 0) top = py + 20;
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    }
    function activate(seg, evt, pin) {
      if (active !== seg) {
        if (active) active.classList.remove('is-active');
        active = seg;
        seg.classList.add('is-active');
        fig.classList.add('has-active');
      }
      pinned = !!pin;
      var key = seg.getAttribute('data-id') + (pinned ? ':pinned' : '');
      if (key !== tipFor) {
        tipFor = key;
        fillTip(byId[seg.getAttribute('data-id')]);
        tip.classList.toggle('is-pinned', pinned);
      }
      tip.hidden = false;
      placeTip(evt);
    }
    function deactivate() {
      if (!active) return;
      active.classList.remove('is-active');
      fig.classList.remove('has-active');
      active = null;
      pinned = false;
      tipFor = '';
      tip.hidden = true;
      tip.classList.remove('is-pinned');
    }
    svg.addEventListener('pointerdown', function (e) { lastPointer = e.pointerType || 'mouse'; });
    svg.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || pinned) return;
      var seg = segOf(e.target);
      if (seg) activate(seg, e); else deactivate();
    });
    svg.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse' && !pinned) deactivate();
    });
    svg.addEventListener('focusin', function (e) {
      var seg = segOf(e.target);
      if (seg && !pinned) activate(seg);
    });
    svg.addEventListener('focusout', function () { if (!pinned) deactivate(); });
    svg.addEventListener('click', function (e) {
      var seg = segOf(e.target);
      if (!seg) { if (pinned) deactivate(); return; }
      e.preventDefault();
      // detail is 0 for a keyboard Enter, which should go straight to the role.
      if (e.detail !== 0 && lastPointer !== 'mouse') {
        if (pinned && active === seg) deactivate(); else activate(seg, e, true);
        return;
      }
      deactivate();
      var r = byId[seg.getAttribute('data-id')];
      goToRole(r.target || r.id);
    });
    // Swiping the map or touching anywhere else closes a tapped role's details.
    scroller.addEventListener('scroll', function () { if (pinned) deactivate(); }, { passive: true });
    document.addEventListener('pointerdown', function (e) {
      if (pinned && !fig.contains(e.target)) deactivate();
    });
  })();

  /* ---------- Fig. 2: the GPS video ---------- */
  (function initVideo() {
    var video = document.getElementById('gps-video');
    var btn = document.getElementById('gps-video-toggle');
    if (!video) return;
    var userPaused = reduceQuery.matches;
    var inView = false;
    var loaded = false;

    function srcFor(t) { return t === 'dark' ? video.getAttribute('data-dark') : video.getAttribute('data-light'); }
    function posterFor(t) { return t === 'dark' ? video.getAttribute('data-poster-dark') : video.getAttribute('data-poster-light'); }
    function shouldPlay() { return inView && !userPaused && !document.hidden; }
    function syncButton() {
      if (!btn) return;
      var paused = userPaused || video.paused;
      btn.classList.toggle('is-paused', paused);
      btn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    }
    function update() {
      if (shouldPlay()) {
        if (!loaded) { video.src = srcFor(resolvedTheme()); loaded = true; }
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        video.pause();
      }
      syncButton();
    }
    video.poster = posterFor(resolvedTheme());
    onTheme(function (t) {
      video.poster = posterFor(t);
      if (!loaded) return;
      var time = video.currentTime;
      video.src = srcFor(t);
      video.addEventListener('loadedmetadata', function () {
        try { video.currentTime = time; } catch (e) {}
        update();
      }, { once: true });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        update();
      }, { threshold: 0.25 }).observe(video);
    } else {
      inView = true;
    }
    video.addEventListener('play', syncButton);
    video.addEventListener('pause', syncButton);
    document.addEventListener('visibilitychange', update);
    listen(reduceQuery, function () { userPaused = reduceQuery.matches; update(); });
    if (btn) btn.addEventListener('click', function () { userPaused = !userPaused; update(); });
    syncButton();
  })();

  /* ---------- Lab: the music-stack info-graphic (drawn, not a screenshot) ---------- */
  (function initMusicArt() {
    var svg = document.getElementById('music-art');
    if (!svg) return;
    var NS = 'http://www.w3.org/2000/svg';
    function add(name, attrs, text, parent) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (text) n.textContent = text;
      (parent || svg).appendChild(n);
      return n;
    }
    var L = 62, R = 460;
    add('text', { 'class': 'art-label', x: 20, y: 22 }, 'voice memo · 1:14');
    add('text', { 'class': 'art-label', x: R, y: 22, 'text-anchor': 'end' }, 'practice room →');
    // Waveform
    var g = add('g', { 'class': 'art-wave' });
    for (var i = 0, xw = 20; xw <= R; i++, xw += 4) {
      var t = i / 110;
      var env = 0.35 + 0.65 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.6) * (t > 0.4 && t < 0.62 || t > 0.82 ? 1 : 0.72);
      var amp = 3 + 15 * env * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.37)));
      add('rect', { x: xw, y: (54 - amp).toFixed(1), width: 2.2, height: (amp * 2).toFixed(1), rx: 1 }, null, g);
    }
    // Sections
    var secs = [['intro', 20, 74], ['verse', 74, 200], ['chorus', 200, 300], ['verse', 300, 380], ['chorus', 380, R]];
    secs.forEach(function (s) {
      add('rect', { 'class': 'art-sec' + (s[0] === 'chorus' ? ' is-chorus' : ''), x: s[1], y: 82, width: s[2] - s[1] - 2, height: 13, rx: 2 });
      add('text', { 'class': 'art-sec-label', x: s[1] + 5, y: 91.5 }, s[0]);
    });
    // Loop bracket and playhead
    add('path', { 'class': 'art-accent art-thin', d: 'M200 33V27H298V33' });
    add('text', { 'class': 'art-loop-label', x: 249, y: 22, 'text-anchor': 'middle' }, 'loop · 0.75×');
    // Stems
    var stems = [['vox', 'stem-vox', [[86, 150], [160, 196], [206, 290], [312, 372], [388, 452]]],
                 ['gtr', 'stem-gtr', [[62, 196], [200, 298], [300, 378], [380, 460]]],
                 ['bass', 'stem-bass', [[120, 196], [200, 298], [330, 378], [380, 460]]]];
    stems.forEach(function (st, k) {
      var y = 106 + k * 15;
      add('text', { 'class': 'art-label', x: 20, y: y + 7.5 }, st[0]);
      st[2].forEach(function (seg) { add('rect', { 'class': 'stem ' + st[1], x: seg[0], y: y, width: seg[1] - seg[0], height: 8, rx: 2 }); });
    });
    // Chords
    add('text', { 'class': 'art-label', x: 20, y: 167 }, 'chords');
    var chords = ['G', 'D/F#', 'Em7', 'Cadd9', 'G', 'D', 'C', 'G'];
    var cw = (R - L) / chords.length;
    chords.forEach(function (c, k) {
      add('rect', { 'class': 'art-chord', x: (L + k * cw).toFixed(1), y: 156, width: (cw - 3).toFixed(1), height: 18, rx: 2 });
      add('text', { 'class': 'art-chord-label', x: (L + k * cw + 6).toFixed(1), y: 168.5 }, c);
    });
    // Staff and melody
    add('text', { 'class': 'art-label', x: 20, y: 212 }, 'score');
    for (var l = 0; l < 5; l++) add('path', { 'class': 'art-staff', d: 'M' + L + ' ' + (194 + l * 8) + 'H' + R });
    var melody = [3, 4, 5, 5, 4, 2, 3, 6, 7, 6, 5, 4, 5, 3, 2, 4, 5, 6, 5, 3];
    melody.forEach(function (step, k) {
      var nx = L + 14 + k * ((R - L - 24) / (melody.length - 1));
      var ny = 226 - step * 4;
      add('ellipse', { 'class': 'art-note', cx: nx.toFixed(1), cy: ny, rx: 4.2, ry: 3, transform: 'rotate(-20 ' + nx.toFixed(1) + ' ' + ny + ')' });
      add('path', { 'class': 'art-note-stem', d: 'M' + (nx + 3.8).toFixed(1) + ' ' + ny + 'V' + (ny - 18) });
    });
    // Synced lyrics, abstracted as word marks
    add('text', { 'class': 'art-label', x: 20, y: 254 }, 'lyrics');
    var wx = L;
    [22, 14, 30, 18, 26, 12, 34, 20, 16, 28, 22, 18, 30, 14].forEach(function (w, k) {
      add('rect', { 'class': 'art-word' + (k === 5 ? ' is-now' : ''), x: wx, y: 247, width: w, height: 7, rx: 3.5 });
      wx += w + 6;
    });
    add('path', { 'class': 'art-playhead', d: 'M236 34V262' });
    add('path', { 'class': 'art-playhead-cap', d: 'M231 30h10l-5 6z' });
    add('text', { 'class': 'art-label', x: 20, y: 286 }, 'chords · tab · score · stems · synced lyrics · runs on-device');
  })();

  /* ---------- Lab filters ---------- */
  (function initLabFilters() {
    var chips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-filter]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('#lab-grid .card'));
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-filter');
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        cards.forEach(function (card) {
          var tags = (card.getAttribute('data-tags') || '').split(/\s+/);
          card.hidden = !(f === 'all' || tags.indexOf(f) !== -1);
        });
      });
    });
    // A link to a project the current filter hides (the swell stat's, say) shows all first.
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      var target = a && a.getAttribute('href').length > 1 && document.getElementById(a.getAttribute('href').slice(1));
      if (target && target.hidden && target.classList.contains('card')) {
        var all = document.querySelector('.chip[data-filter="all"]');
        if (all) all.click();
      }
    });
    // The sewing table opens on hover with a mouse; a tap (or Enter) toggles it.
    Array.prototype.forEach.call(document.querySelectorAll('.card__media--swap'), function (btn) {
      btn.addEventListener('click', function () {
        btn.setAttribute('aria-pressed', btn.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      });
    });
  })();

  /* ---------- Path tabs ---------- */
  (function initPathTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.chip[data-stream]'));
    var entries = Array.prototype.slice.call(document.querySelectorAll('#path-list .entry'));
    entries.forEach(function (entry) {
      var when = entry.querySelector('.entry__when');
      if (!when) return;
      var dots = document.createElement('span');
      dots.className = 'entry__dots';
      dots.setAttribute('aria-hidden', 'true');
      (entry.getAttribute('data-streams') || '').split(/\s+/).forEach(function (s) {
        if (!s) return;
        var d = document.createElement('span');
        d.className = 'dot dot--' + s;
        dots.appendChild(d);
      });
      when.appendChild(dots);
    });
    function select(tab, focus) {
      var s = tab.getAttribute('data-stream');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      if (focus) tab.focus();
      entries.forEach(function (entry) {
        var streams = (entry.getAttribute('data-streams') || '').split(/\s+/);
        entry.hidden = !(s === 'all' || streams.indexOf(s) !== -1);
      });
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  })();

  /* ---------- Field-trial plot art (a seeded, randomized complete block design) ---------- */
  (function initPlotArt() {
    var svg = document.getElementById('plot-art');
    if (!svg) return;
    var NS = 'http://www.w3.org/2000/svg';
    var seed = 42;
    function rand() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    var fills = ['var(--ag)', 'color-mix(in srgb, var(--ag) 45%, var(--card))', 'var(--ai)', 'color-mix(in srgb, var(--ai) 35%, var(--card))'];
    function add(name, attrs, text) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (text) n.textContent = text;
      svg.appendChild(n);
      return n;
    }
    add('text', { 'class': 'art-label', x: 22, y: 22 }, 'Plot map · 4 treatments × 4 reps');
    add('text', { 'class': 'art-label', x: 300, y: 22, 'text-anchor': 'end' }, 'seed 42');
    for (var rep = 0; rep < 4; rep++) {
      var row = [0, 0, 1, 1, 2, 2, 3, 3];
      for (var i = row.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var tmp = row[i]; row[i] = row[j]; row[j] = tmp; }
      add('text', { 'class': 'art-label', x: 22, y: 50 + rep * 32 }, 'R' + (rep + 1));
      row.forEach(function (t, k) {
        var r = add('rect', { 'class': 'art-plot', x: 50 + k * 31, y: 34 + rep * 32, width: 29, height: 26, rx: 2 });
        r.style.fill = fills[t];
      });
    }
  })();

  /* ---------- Bookshelf ---------- */
  (function initShelf() {
    var shelf = document.getElementById('shelf');
    var note = document.getElementById('shelf-note');
    if (!shelf || !note) return;
    var FORMATIVE = 'One of my all-time formative books.';
    var BOOKS = [
      { t: 'Complexity', a: 'M. Mitchell Waldrop', n: 'Absolutely inspiring, and hard to believe it was published in 1992. I finished it hungry to discover and create, inspired by the roots of the AI field I love, and newly curious about economics.', c: '#2f3e4e', w: 40, h: 200 },
      { t: 'This Is Marketing', a: 'Seth Godin', n: 'I recommend it to everyone. To me it’s a manifesto for human connection and empathy-driven innovation.', c: '#b5452c', w: 34, h: 186 },
      { t: 'Getting Past No', a: 'William Ury', n: 'I started it to become a smarter negotiator and got more than I expected: another reminder that leading with empathy is the most effective route forward in any situation.', c: '#e6dfcc', tc: '#1a1915', w: 32, h: 178 },
      { t: 'Build', a: 'Tony Fadell', n: 'Full of invaluable insights into the journey of entrepreneurship.', c: '#26303a', w: 38, h: 208 },
      { t: 'The Lean Startup', a: 'Eric Ries', n: 'Eye-opening. What we’re driven to build and what we want aren’t always lined up; this is a guide to aligning daily activities with end goals.', c: '#4b6a3a', w: 33, h: 194 },
      { t: 'Drive', a: 'Daniel H. Pink', n: 'Reinforcing insights into what motivates, and demotivates, me and the people I work with.', c: '#c7b48a', tc: '#1a1915', w: 30, h: 172 },
      { t: 'Principles of Neural Science', a: 'Kandel, Schwartz, Jessell, Siegelbaum & Hudspeth', n: FORMATIVE, c: '#6b2f3f', w: 60, h: 224 },
      { t: 'Principles', a: 'Ray Dalio', n: FORMATIVE, c: '#8c8778', w: 40, h: 202 },
      { t: 'Skin in the Game', a: 'Nassim Nicholas Taleb', n: FORMATIVE, c: '#2b2a27', w: 34, h: 190 },
      { t: 'Range', a: 'David Epstein', n: FORMATIVE, c: '#a2522d', w: 34, h: 196 },
      { t: 'Biology and Human Behavior', a: 'Robert Sapolsky', n: FORMATIVE, c: '#33606b', w: 36, h: 212 },
      { t: 'Phantoms in the Brain', a: 'V. S. Ramachandran & Sandra Blakeslee', n: FORMATIVE, c: '#5a4a6e', w: 34, h: 192 },
      { t: 'Introduction to Probability', a: 'Dimitri Bertsekas & John Tsitsiklis', n: FORMATIVE, c: '#45556b', w: 44, h: 214 },
      { t: 'The Checklist Manifesto', a: 'Atul Gawande', n: FORMATIVE, c: '#efe9da', tc: '#b3351f', w: 30, h: 184 },
      { t: 'See No Stranger', a: 'Valarie Kaur', n: FORMATIVE, c: '#814f2a', w: 34, h: 196 },
      { t: 'The Fear & Anxiety Solution', a: 'Friedemann Schaub', n: FORMATIVE, c: '#3d4b38', w: 32, h: 218 }
    ];
    var buttons = BOOKS.map(function (b, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spine';
      btn.setAttribute('role', 'listitem');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', b.t + ' by ' + b.a);
      btn.textContent = b.t;
      btn.style.setProperty('--c', b.c);
      btn.style.setProperty('--w', b.w + 'px');
      btn.style.setProperty('--h', b.h + 'px');
      if (b.tc) btn.style.setProperty('--t', b.tc);
      btn.addEventListener('click', function () { pick(i); });
      shelf.appendChild(btn);
      return btn;
    });
    function pick(i) {
      var b = BOOKS[i];
      buttons.forEach(function (btn, j) { btn.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      note.textContent = '';
      var title = document.createElement('b'); title.textContent = b.t;
      note.appendChild(title);
      note.appendChild(document.createTextNode(', ' + b.a + '. ' + b.n));
    }
    pick(0);
  })();

  /* ---------- Reveal on scroll (only what starts below the fold) ---------- */
  (function initReveal() {
    if (!('IntersectionObserver' in window) || reduceQuery.matches) return;
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    var vh = window.innerHeight || 800;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    els.forEach(function (el) {
      if (el.getBoundingClientRect().top > vh * 0.92) {
        var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.transitionDelay = Math.min(sibs % 4, 3) * 70 + 'ms';
        el.classList.add('reveal-pending');
        io.observe(el);
      }
    });
  })();

  /* ---------- Scroll spy for the nav ---------- */
  (function initSpy() {
    if (!('IntersectionObserver' in window)) return;
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var a = byId[e.target.id];
        if (a) {
          a.setAttribute('aria-current', 'true');
          var strip = a.parentElement;
          if (strip.scrollWidth > strip.clientWidth) {
            var left = a.offsetLeft - strip.offsetLeft, right = left + a.offsetWidth;
            if (left < strip.scrollLeft + 16 || right > strip.scrollLeft + strip.clientWidth - 16) {
              strip.scrollTo({ left: Math.max(0, left - (strip.clientWidth - a.offsetWidth) / 2), behavior: 'smooth' });
            }
          }
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) io.observe(s);
    });
  })();

  /* ---------- Small things ---------- */
  (function initMisc() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-print]'), function (b) {
      b.addEventListener('click', function () { window.print(); });
    });
    var year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
    var clock = document.getElementById('clock');
    if (clock && window.Intl) {
      var fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Pacific/Honolulu', hour: 'numeric', minute: '2-digit' });
      var tick = function () { clock.textContent = 'Makawao, Hawaiʻi · ' + fmt.format(new Date()) + ' HST'; };
      tick();
      setInterval(tick, 30000);
    }
  })();
})();
