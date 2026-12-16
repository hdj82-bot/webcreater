// CLASSAUTO parallax homepage. Scene placement, scene changes and the cycle diagram's merge are pure
// functions of scroll progress p (0..1), so any frame can be reproduced with ?p=<value>. The screen
// contents add time-based motion on top: captions and questions loop in CSS, and the dashboard and
// the lecture builder play a short timeline each time their scene comes on stage.
(() => {
  const params = new URLSearchParams(location.search);
  const SCREENSHOT = params.has('screenshot');
  const REDUCED = params.has('reducedMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const FIXED_P = params.has('p') ? clamp01(parseFloat(params.get('p')) || 0) : null;

  // Where the beta form posts its fields as JSON. Empty until a form backend is chosen.
  const BETA_ENDPOINT = '';

  // anchor: which part of an oversized plate stays in view when it is cropped to cover the viewport
  // ([0.5, 1] keeps the bottom edge, [0.8, ...] crops mostly from the left).
  // layers: foreground cut-outs that move in plate pixels, x/y = [at scene start, at scene end].
  const SCENES = [
    { id: 's0', phase: null, push: 0.03, anchor: { desktop: [0.5, 0.5], portrait: [0.5, 0.5] }, layers: [{ name: 'near', y: [0, -75] }], screens: ['s0-display'] },
    { id: 'in', phase: 'in', push: 0.015, anchor: { desktop: [0.8, 1], portrait: [0.5, 0.5] }, layers: [], screens: ['in-display'] },
    { id: 'post', phase: 'post', push: 0.015, anchor: { desktop: [0.5, 1], portrait: [0.5, 0] }, layers: [], screens: ['post-monitor'] },
    { id: 'pre', phase: 'pre', push: 0.015, anchor: { desktop: [0.5, 0.5], portrait: [0.5, 0] }, layers: [], screens: ['pre-laptop'] },
    { id: 'cycle', phase: 'cycle', push: 0.01, anchor: { desktop: [0.5, 0], portrait: [0.5, 0] }, layers: [], screens: [] },
  ];
  const N = SCENES.length, T = 0.05, R = (1 - (N - 1) * T) / N;
  const restStart = (i) => i * (R + T);
  const restEnd = (i) => restStart(i) + R;
  const PLATE = { desktop: [3840, 2160], portrait: [2160, 3840] };
  const OVERSCAN = { desktop: 1.02, portrait: 1.02 };

  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- Screens: project template content onto measured quads ----------
  function quadMatrix(w, h, q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    let a, b, c, d, e, f, g, k;
    if (dx3 === 0 && dy3 === 0) {
      a = x1 - x0; b = x2 - x1; c = x0; d = y1 - y0; e = y2 - y1; f = y0; g = 0; k = 0;
    } else {
      const det = dx1 * dy2 - dx2 * dy1;
      g = (dx3 * dy2 - dx2 * dy3) / det;
      k = (dx1 * dy3 - dx3 * dy1) / det;
      a = x1 - x0 + g * x1; b = x3 - x0 + k * x3; c = x0;
      d = y1 - y0 + g * y1; e = y3 - y0 + k * y3; f = y0;
    }
    return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${k / h},0,0,1,0,${c},${f},0,1)`;
  }

  function buildScreen(baseId, id) {
    const tpl = document.getElementById(baseId);
    const [w, h] = window.SCREEN_SIZES[id] || tpl.dataset.size.split('x').map(Number);
    const el = document.createElement('div');
    el.className = id.endsWith('@m') ? 'screen is-m' : 'screen';
    el.setAttribute('aria-hidden', 'true');
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.filter = `blur(${tpl.dataset.blur}px)`;
    el.style.transform = quadMatrix(w, h, window.SCREEN_QUADS[id]);
    el.appendChild(tpl.content.cloneNode(true));
    if (!window.SCREEN_MASKS.includes(id)) return el;
    const wrap = document.createElement('div');
    wrap.className = 'mask-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.webkitMaskImage = wrap.style.maskImage = `url("assets/screens/masks/${encodeURIComponent(id)}.png")`;
    wrap.appendChild(el);
    return wrap;
  }

  // ---------- Screen timelines (time-based, restarted when their scene comes on stage) ----------
  const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
  const circleLen = (n) => 2 * Math.PI * Number(n.getAttribute('r'));
  const polyLen = (n) => {
    const pts = n.getAttribute('points').trim().split(/\s+/).map((s) => s.split(',').map(Number));
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return len;
  };

  // Dashboard: numbers count up, donuts, the trend line and the bars fill.
  function updateGrow(el, t, st) {
    st.items ||= [...el.querySelectorAll('[data-grow]')].map((n) => ({
      n, kind: n.dataset.grow, v: Number(n.dataset.v) || 0, from: Number(n.dataset.from) || 0, d: Number(n.dataset.d) || 0,
      len: n.dataset.grow === 'arc' ? circleLen(n) : n.dataset.grow === 'draw' ? polyLen(n) : 0,
    }));
    for (const it of st.items) {
      const e = easeOut(clamp01((t - 0.2 - it.d) / 1.5));
      if (it.kind === 'count') setText(it.n, String(Math.round(it.v * e)));
      else if (it.kind === 'bar') it.n.style.width = `${(it.v * e).toFixed(2)}%`;
      else if (it.kind === 'fade') it.n.style.opacity = e.toFixed(3);
      else if (it.kind === 'draw') it.n.style.strokeDasharray = `${(it.len * e).toFixed(1)} ${it.len.toFixed(1)}`;
      else if (it.kind === 'arc') {
        it.n.style.strokeDasharray = `${(it.len * it.v / 100 * e).toFixed(1)} ${it.len.toFixed(1)}`;
        it.n.style.strokeDashoffset = `${(-it.len * it.from / 100 * e).toFixed(1)}`;
      }
    }
  }

  // Lecture builder: upload, then the build bar fills through four steps, then a finished state.
  const BUILD_KEYS = [[1.5, 0], [2.4, 0.16], [2.9, 0.2], [4.6, 0.52], [5.0, 0.56], [6.4, 0.78], [6.9, 0.82], [8.2, 1]];
  const STEP_SPANS = [[0, 0.2], [0.2, 0.56], [0.56, 0.8], [0.8, 1]];
  function buildProgress(t) {
    if (t <= BUILD_KEYS[0][0]) return 0;
    for (let i = 1; i < BUILD_KEYS.length; i++) {
      const [t1, v1] = BUILD_KEYS[i];
      if (t <= t1) { const [t0, v0] = BUILD_KEYS[i - 1]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0); }
    }
    return 1;
  }
  function updateBuild(el, t, st) {
    if (!st.q) {
      const q = (s) => el.querySelector(s);
      st.q = { upFill: q('[data-fill="upload"]'), upLabel: q('[data-upload-label]'), fill: q('[data-fill="build"]'), pct: q('[data-pct]'), eta: q('[data-eta]'),
        state: q('[data-state]'), script: q('[data-script]'), quiz: q('[data-quiz]'), steps: [...el.querySelectorAll('[data-step]')], thumbs: [...el.querySelectorAll('.thumbs > div')],
        pvLabel: q('[data-pv-label]'), pvText: q('[data-pv-text]') };
    }
    const { q } = st;
    const up = clamp01(t / 1.3), prog = buildProgress(t);
    q.upFill.style.width = `${(up * 100).toFixed(1)}%`;
    setText(q.upLabel, up < 1 ? `업로드 중 ${Math.round(up * 100)}%` : '업로드 완료 · 슬라이드 24장');
    q.fill.style.width = `${(prog * 100).toFixed(2)}%`;
    setText(q.pct, String(Math.round(prog * 100)));
    setText(q.eta, prog > 0 && prog < 1 ? `남은 시간 약 ${Math.max(1, Math.ceil((1 - prog) * 5))}분` : '');
    setText(q.state, t < 1.4 ? '파일을 올리는 중입니다' : prog < 1 ? 'AI가 강의를 만들고 있습니다' : '예습 강의가 준비되었습니다');
    setText(q.script, String(Math.round(clamp01((prog - 0.2) / 0.36) * 24)));
    setText(q.quiz, String(Math.round(clamp01((prog - 0.56) / 0.24) * 6)));
    q.steps.forEach((li, i) => {
      const [a, b] = STEP_SPANS[i];
      const cls = prog >= b ? 'done' : t >= 1.5 && prog >= a ? 'now' : '';
      if (li.className !== cls) li.className = cls;
    });
    // What the AI just wrote: a line of the lecture script, then a generated mid-lecture quiz item.
    const pv = prog < 0.2 ? ['슬라이드 분석', '슬라이드 24장의 제목, 본문, 도표를 읽고 있습니다.']
      : prog < 0.56 ? ['스크립트 미리보기 · 슬라이드 7', '이번 시간에는 라이브 커머스, 중국어로 直播带货가 소비 방식을 어떻게 바꾸었는지 살펴보겠습니다.']
        : ['중간 퀴즈 미리보기 · 2번 문항', "중국어 '直播带货'에 해당하는 것은?  ① 라이브 커머스  ② 공동 구매  ③ 해외 직구"];
    setText(q.pvLabel, pv[0]);
    setText(q.pvText, pv[1]);
    const lit = Math.round(clamp01((prog - 0.2) / 0.36) * q.thumbs.length);
    q.thumbs.forEach((d, i) => d.classList.toggle('on', i < lit));
    el.classList.toggle('is-done', prog >= 1);
  }

  // dur: length of one run; loop: start over after dur; shotT / restT: the still frame shown to QA
  // captures and to reduced-motion visitors.
  const TIMELINES = {
    dash: { dur: 3.4, loop: false, shotT: 99, restT: 99, update: updateGrow },
    build: { dur: 12, loop: true, shotT: 5.7, restT: 9.5, update: updateBuild },
  };

  // ---------- Cycle diagram: three circles that turn into one three-part taegeuk ----------
  function setupCycle(svg) {
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); parent.appendChild(n); return n; };
    const rot = svg.querySelector('.cyc-rot'), ring = svg.querySelector('.cyc-ring');
    const blobsG = svg.querySelector('.cyc-blobs'), arrowsG = svg.querySelector('.cyc-arrows'), labelsG = svg.querySelector('.cyc-labels');
    const NP = 180, RF = 420, R0 = 172, D0 = 282, TAU = Math.PI * 2;
    const NAMES = [['InClass', '수업 중'], ['PostClass', '수업 후'], ['PreClass', '수업 전']];

    const resample = (pts) => {
      const cum = [0];
      for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
      const total = cum[pts.length], out = [];
      let j = 0;
      for (let i = 0; i < NP; i++) {
        const s = (total * i) / NP;
        while (cum[j + 1] < s) j++;
        const a = pts[j], b = pts[(j + 1) % pts.length], f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
        out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
      }
      return out;
    };
    const centroid = (pts) => {
      let A = 0, cx = 0, cy = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], c = x0 * y1 - x1 * y0;
        A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
      }
      return [cx / (3 * A), cy / (3 * A)];
    };
    // Region k of the taegeuk: from the centre along a half circle to the rim at angle a, along the
    // rim to a + 120deg, and back to the centre along the next half circle. Every half circle bulges
    // the same way, so the three regions are commas that chase each other clockwise.
    const comma = (a) => {
      const half = (ang) => {
        const cx = (RF / 2) * Math.cos(ang), cy = (RF / 2) * Math.sin(ang), arr = [];
        for (let i = 0; i <= 60; i++) { const u = ang + Math.PI - (Math.PI * i) / 60; arr.push([cx + (RF / 2) * Math.cos(u), cy + (RF / 2) * Math.sin(u)]); }
        return arr;
      };
      const b = a + TAU / 3, pts = half(a);
      for (let i = 1; i < 80; i++) { const u = a + ((b - a) * i) / 80; pts.push([RF * Math.cos(u), RF * Math.sin(u)]); }
      pts.push(...half(b).reverse().slice(0, -1));
      return resample(pts);
    };
    // Turn the whole taegeuk so the InClass comma sits at the top (its centroid at -90deg).
    const c0 = centroid(comma(0));
    const start = -Math.PI / 2 - Math.atan2(c0[1], c0[0]);
    const finals = [0, 1, 2].map((k) => comma(start + (k * TAU) / 3));
    const psis = finals.map((f) => { const c = centroid(f); return Math.atan2(c[1], c[0]); });
    // Each circle starts at its point nearest the centre and runs clockwise, like its comma.
    const circles = psis.map((psi) => {
      const cx = D0 * Math.cos(psi), cy = D0 * Math.sin(psi), pts = [];
      for (let i = 0; i < NP; i++) { const u = psi + Math.PI + (TAU * i) / NP; pts.push([cx + R0 * Math.cos(u), cy + R0 * Math.sin(u)]); }
      return pts;
    });
    const blobs = [0, 1, 2].map((k) => make('path', { class: `b${k}` }, blobsG));
    // Arrows along the orbit, in the gaps between the circles: InClass -> PostClass -> PreClass -> InClass.
    psis.forEach((psi) => {
      const a0 = psi + (40 * Math.PI) / 180, a1 = psi + (74 * Math.PI) / 180;
      const p0 = [D0 * Math.cos(a0), D0 * Math.sin(a0)], p1 = [D0 * Math.cos(a1), D0 * Math.sin(a1)];
      make('path', { d: `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${D0} ${D0} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}` }, arrowsG);
      const tip = [D0 * Math.cos(a1 + 0.12), D0 * Math.sin(a1 + 0.12)];
      const tan = [-Math.sin(a1), Math.cos(a1)], nrm = [Math.cos(a1), Math.sin(a1)];
      const base = [p1[0] - tan[0] * 4, p1[1] - tan[1] * 4];
      const pts = [tip, [base[0] + nrm[0] * 22, base[1] + nrm[1] * 22], [base[0] - nrm[0] * 22, base[1] - nrm[1] * 22]];
      make('polygon', { points: pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ') }, arrowsG);
    });
    // Labels travel from the circle centres into the round head of each comma: the half disc that
    // bulges past the next boundary (centre at half the radius, pushed toward the bulge).
    const starts = psis.map((psi) => [D0 * Math.cos(psi), D0 * Math.sin(psi)]);
    const heads = [0, 1, 2].map((k) => {
      const b = start + ((k + 1) * TAU) / 3, n = b + Math.PI / 2;
      return [(RF / 2) * Math.cos(b) + 0.42 * (RF / 2) * Math.cos(n), (RF / 2) * Math.sin(b) + 0.42 * (RF / 2) * Math.sin(n)];
    });
    const labels = NAMES.map(([en, ko], k) => ({
      en: Object.assign(make('text', { class: `en l${k}` }, labelsG), { textContent: en }),
      ko: Object.assign(make('text', { class: `ko l${k}` }, labelsG), { textContent: ko }),
    }));

    let lastM = -1, cents = [];
    return function update(m, angleDeg) {
      if (m !== lastM) {
        lastM = m;
        const e = ease(m);
        cents = [0, 1, 2].map((k) => {
          const pts = circles[k].map((c, i) => [lerp(c[0], finals[k][i][0], e), lerp(c[1], finals[k][i][1], e)]);
          blobs[k].setAttribute('d', `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`);
          return [lerp(starts[k][0], heads[k][0], e), lerp(starts[k][1], heads[k][1], e)];
        });
        // Mid-morph the outlines fold back on themselves; thin the white edge there so no stray lines show.
        const edge = (7 * (1 - smooth(0.12, 0.3, e) * (1 - smooth(0.94, 1, e)))).toFixed(2);
        blobs.forEach((b) => { b.style.strokeWidth = edge; });
        arrowsG.style.opacity = (1 - smooth(0, 0.3, m)).toFixed(3);
        ring.style.opacity = smooth(0.55, 1, m).toFixed(3);
      }
      rot.setAttribute('transform', `rotate(${angleDeg.toFixed(2)})`);
      const r = (angleDeg * Math.PI) / 180, cos = Math.cos(r), sin = Math.sin(r);
      cents.forEach(([x, y], k) => {
        const X = x * cos - y * sin, Y = x * sin + y * cos;
        labels[k].en.setAttribute('x', X.toFixed(1)); labels[k].en.setAttribute('y', (Y + 2).toFixed(1));
        labels[k].ko.setAttribute('x', X.toFixed(1)); labels[k].ko.setAttribute('y', (Y + 40).toFixed(1));
      });
    };
  }

  // ---------- Build the frames ----------
  const sections = [...document.querySelectorAll('.scene')];
  const model = SCENES.map((cfg, i) => {
    const section = sections[i];
    const plate = (frame, name, src) => {
      const div = document.createElement('div');
      div.className = `plate plate-${name}`;
      const img = document.createElement('img');
      img.alt = '';
      img.dataset.src = src;
      div.appendChild(img);
      frame.appendChild(div);
      return div;
    };
    const desk = section.querySelector('.frame.desktop');
    const port = section.querySelector('.frame.portrait');
    const plates = { desktop: { scene: plate(desk, 'scene', `assets/layers/${cfg.id}-scene-3840.webp`) }, portrait: { scene: plate(port, 'scene', `assets/layers/${cfg.id}-scene-mobile.webp`) } };
    for (const layer of cfg.layers) plates.desktop[layer.name] = plate(desk, layer.name, `assets/layers/${cfg.id}-${layer.name}-3840.webp`);
    for (const screenId of cfg.screens) {
      plates.desktop.scene.appendChild(buildScreen(screenId, screenId));
      plates.portrait.scene.appendChild(buildScreen(screenId, `${screenId}@m`));
    }
    const timelines = ['desktop', 'portrait'].flatMap((m) => [...(m === 'desktop' ? desk : port).querySelectorAll('[data-timeline]')]
      .map((el) => ({ el, mode: m, spec: TIMELINES[el.dataset.timeline], st: {}, last: null })));
    const svg = section.querySelector('.cycle svg');
    return {
      cfg, section, plates, timelines,
      frames: { desktop: desk, portrait: port },
      copies: [...section.querySelectorAll('.copy, .cycle')],
      anchored: [...section.querySelectorAll('[data-box]')],
      cycle: svg ? setupCycle(svg) : null,
    };
  });

  const runTimeline = (tl, t) => { if (tl.last === t) return; tl.last = t; tl.spec.update(tl.el, t, tl.st); };
  const stillT = (tl) => (SCREENSHOT ? tl.spec.shotT : tl.spec.restT);
  model.forEach(({ timelines }) => timelines.forEach((tl) => runTimeline(tl, SCREENSHOT || REDUCED ? stillT(tl) : 0)));

  // ---------- Viewport mode, overlay placement and image loading ----------
  let mode = 'desktop';
  const imagesFor = (m, sceneIdx) => [...model[sceneIdx].frames[m].querySelectorAll('img')];
  function ensureSrc(img) { if (!img.getAttribute('src')) img.src = img.dataset.src; }
  const coverScale = (vw, vh) => { const [PW, PH] = PLATE[mode]; return Math.max(vw / PW, vh / PH) * OVERSCAN[mode]; };

  // Copy blocks and the diagram sit on boxes in plate pixels ("x,y,width"), placed with the plate's
  // resting scale so they stay on the calm part of the photo at any viewport shape.
  function layoutOverlays() {
    const vw = innerWidth, vh = innerHeight, [PW, PH] = PLATE[mode], k0 = coverScale(vw, vh);
    const margin = Math.max(16, vw * 0.04);
    // Copy never starts under the fixed header bar (it sits close to the top edge on phones).
    const minTop = document.getElementById('corner').getBoundingClientRect().bottom + 14;
    model.forEach(({ cfg, anchored }) => {
      const [ax, ay] = cfg.anchor[mode];
      const ox = (vw - PW * k0) * ax, oy = (vh - PH * k0) * ay;
      for (const el of anchored) {
        const box = mode === 'portrait' ? el.dataset.mbox : el.dataset.box;
        const [x, y, w] = box.split(',').map(Number);
        let left = ox + x * k0, width = w * k0;
        let top = oy + y * k0;
        if (el.classList.contains('cycle')) {
          left = Math.min(Math.max(left, margin / 2), vw - width - margin / 2);
          Object.assign(el.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${width}px` });
          continue;
        }
        top = Math.max(top, minTop);
        if (left < margin) { width -= margin - left; left = margin; }
        width = Math.min(width, vw - margin - left);
        Object.assign(el.style, { left: `${left}px`, top: `${top}px`, width: `${width}px` });
      }
    });
  }

  function applyMode() {
    mode = innerWidth / innerHeight < 0.85 ? 'portrait' : 'desktop';
    document.body.classList.toggle('is-portrait', mode === 'portrait');
    for (let i = 0; i < N; i++) imagesFor(mode, i).forEach(ensureSrc);
    layoutOverlays();
  }

  // ---------- Pointer parallax (fine pointers only) ----------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const finePointer = matchMedia('(pointer: fine)').matches && !REDUCED && !SCREENSHOT;
  if (finePointer) {
    addEventListener('pointermove', (e) => { pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  }

  // ---------- Render one frame for progress p ----------
  const corner = document.getElementById('corner');
  const phaseLinks = [...document.querySelectorAll('#phases a')];
  const live = { index: -1, since: 0 };

  function setLive(i, now) {
    if (live.index >= 0 && !SCREENSHOT && !REDUCED) model[live.index].timelines.forEach((tl) => runTimeline(tl, 0));
    live.index = i;
    live.since = now;
  }

  function render(p, now) {
    const vw = innerWidth, vh = innerHeight;
    const [PW, PH] = PLATE[mode];
    let current = 0;
    for (let i = 0; i < N; i++) if (p >= restStart(i) - T / 2) current = i;
    if (current !== live.index) setLive(current, now);

    model.forEach(({ cfg, section, frames, plates, copies, cycle }, i) => {
      const inStart = i === 0 ? -Infinity : restStart(i) - T;
      const outEnd = i === N - 1 ? Infinity : restEnd(i) + T;
      const active = p > inStart && p <= outEnd;
      section.style.visibility = active ? 'visible' : 'hidden';
      section.classList.toggle('is-live', active);
      if (!active) return;

      const u = clamp01((p - (restStart(i) - T)) / (R + 2 * T));
      let clipTop = 0, shiftY = 0;
      if (i > 0 && p < restStart(i)) {
        const k = ease(clamp01((p - inStart) / T));
        clipTop = (1 - k) * 100;
        shiftY = REDUCED ? 0 : (1 - k) * 0.12 * vh;
      } else if (i < N - 1 && p > restEnd(i)) {
        shiftY = REDUCED ? 0 : -ease(clamp01((p - restEnd(i)) / T)) * 0.1 * vh;
      }
      section.style.clipPath = clipTop > 0 ? `inset(${clipTop}% 0 0 0)` : 'none';

      const push = REDUCED ? 0 : cfg.push * u;
      const [ax, ay] = cfg.anchor[mode];
      const k = coverScale(vw, vh) * (1 + push);
      const tx = (vw - PW * k) * ax, ty = (vh - PH * k) * ay + shiftY;
      frames[mode].style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${k})`;

      if (mode === 'desktop') {
        for (const layer of cfg.layers) {
          const depth = layer.name === 'near' ? 22 : 12; // opposing pointer drift, in plate pixels
          let lx = lerp(...(layer.x || [0, 0]), u) - pointer.x * depth;
          let ly = lerp(...(layer.y || [0, 0]), u);
          if (layer.name === 'near') ly = Math.min(0, ly - Math.max(0, pointer.y) * depth); // the desk band only ever rises
          if (REDUCED) { lx = 0; ly = 0; }
          plates.desktop[layer.name].style.transform = `translate3d(${lx}px, ${ly}px, 0)`;
        }
      }

      // The cycle diagram: circles merge into the taegeuk while scrolling through the last scene,
      // and the whole figure keeps turning slowly.
      if (cycle) {
        const m = smooth(0.1, 0.72, clamp01((p - restStart(i)) / R));
        const spin = SCREENSHOT || REDUCED ? 0 : (now / 1000) * 7.2;
        cycle(m, spin + 360 * ease(m)); // one full turn while merging, so InClass ends at the top again
      }

      // Copy: the cover title fades as scrolling starts; chapter copy settles in during the rest window.
      copies.forEach((el, j) => {
        const lag = j * 0.006;
        const op = i === 0
          ? 1 - smooth(0.012, 0.07, p)
          : smooth(restStart(i) - 0.012 + lag, restStart(i) + 0.022 + lag, p) * (i < N - 1 ? 1 - smooth(restEnd(i) - 0.02, restEnd(i) + 0.004, p) : 1);
        el.style.opacity = op.toFixed(3);
        el.style.transform = REDUCED ? 'none' : `translate3d(0, ${((i === 0 ? -30 : 24) * (1 - op)).toFixed(1)}px, 0)`;
        el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      });
    });

    const headerOn = p > 0.02;
    corner.classList.toggle('is-on', headerOn);
    corner.inert = !headerOn;
    const phase = SCENES[current].phase;
    phaseLinks.forEach((a) => a.classList.toggle('is-now', phase === 'cycle' || a.dataset.phase === phase));
  }

  function updateTimelines(now) {
    const scene = model[live.index];
    if (!scene || SCREENSHOT || REDUCED) return;
    const elapsed = (now - live.since) / 1000;
    for (const tl of scene.timelines) {
      if (tl.mode !== mode) continue;
      runTimeline(tl, tl.spec.loop ? elapsed % tl.spec.dur : Math.min(elapsed, tl.spec.dur));
    }
  }

  // ---------- Scroll loop ----------
  const spacer = document.getElementById('scroll-spacer');
  const targetP = () => (FIXED_P !== null ? FIXED_P : clamp01(scrollY / Math.max(1, spacer.offsetHeight - innerHeight)));
  let p = targetP();
  function tick(now) {
    const t = targetP();
    p = SCREENSHOT || REDUCED ? t : p + (t - p) * 0.14;
    if (Math.abs(t - p) < 1e-4) p = t;
    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;
    render(p, now);
    updateTimelines(now);
    if (!SCREENSHOT) requestAnimationFrame(tick);
  }

  // ---------- Controls ----------
  const scrollToScene = (i) => {
    const target = i === 0 ? 0 : restStart(i) + 0.03;
    scrollTo({ top: target * (spacer.offsetHeight - innerHeight), behavior: REDUCED ? 'auto' : 'smooth' });
  };
  document.querySelectorAll('[data-jump-scene]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollToScene(Number(a.dataset.jumpScene)); }));
  const dialog = document.getElementById('beta');
  const note = document.getElementById('beta-note');
  document.querySelectorAll('[data-open="beta"]').forEach((b) => b.addEventListener('click', () => { note.hidden = true; dialog.showModal(); }));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  document.getElementById('beta-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    note.hidden = false;
    if (!BETA_ENDPOINT) { note.textContent = '신청 접수 주소가 아직 연결되지 않았습니다. 잠시 후 다시 시도해 주세요.'; return; }
    try {
      const res = await fetch(BETA_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error(String(res.status));
      note.textContent = '신청이 접수되었습니다. 곧 안내 메일을 보내 드릴게요.';
      e.target.reset();
    } catch {
      note.textContent = '신청을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.';
    }
  });

  // ---------- QA: visible copy boxes for the pixel-contrast audit ----------
  function collectTextBoxes() {
    const vw = innerWidth, vh = innerHeight, boxes = [];
    const sel = '.copy h1, .copy h2, .copy p, .copy li, .copy .kicker, .copy .btn, .corner .wordmark, .corner .btn, .phases a, .cyc-labels text';
    for (const el of document.querySelectorAll(sel)) {
      let op = 1;
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.visibility === 'hidden' || cs.display === 'none') { op = 0; break; }
        op *= parseFloat(cs.opacity);
      }
      if (op < 0.25) continue;
      const r = el.getBoundingClientRect();
      // SVG text boxes hug the glyphs; pad them like an HTML line box so the audit samples real background.
      const pad = el instanceof SVGElement ? r.height * 0.3 : 0;
      const x0 = Math.max(0, Math.round(r.left - pad)), y0 = Math.max(0, Math.round(r.top - pad));
      const x1 = Math.min(vw, Math.round(r.right + pad)), y1 = Math.min(vh, Math.round(r.bottom + pad));
      if (x1 - x0 < 4 || y1 - y0 < 4) continue;
      const cs = getComputedStyle(el);
      boxes.push({
        label: el.dataset.qaLabel || `${el.tagName.toLowerCase()}: ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 36)}`,
        color: el instanceof SVGElement ? cs.fill : cs.color,
        opacity: op, fontSize: parseFloat(cs.fontSize), fontWeight: parseInt(cs.fontWeight, 10) || 400,
        x0, y0, x1, y1,
        // Chips, tabs, buttons and the diagram labels sit on their own solid backgrounds, so photo
        // texture behind them is not a legibility risk; headings and body copy keep the strict check. The
        // in-class strip paragraph sits on a near-opaque (0.94+) band, so only its dense glyph edges vary there.
        allowBusyBg: el.matches('.copy li, .copy .btn, .phases a, .corner .btn, .wordmark, .cyc-labels text, .copy.strip p'),
      });
    }
    return boxes;
  }

  // ---------- Boot ----------
  const loader = document.getElementById('stage-loader');
  addEventListener('resize', () => { applyMode(); render(p, performance.now()); });
  applyMode();
  render(p, performance.now());
  if (SCREENSHOT) { loader.style.display = 'none'; document.documentElement.classList.add('is-shot'); }
  if (REDUCED) document.documentElement.classList.add('is-reduced');

  const loaded = (img) => new Promise((ok) => {
    if (img.complete && img.naturalWidth > 0) return ok();
    img.addEventListener('load', ok, { once: true });
    img.addEventListener('error', ok, { once: true });
    setTimeout(ok, 15000);
  });
  const visibleImages = () => model.filter(({ section }) => section.style.visibility === 'visible').flatMap(({ frames }) => [...frames[mode].querySelectorAll('img')]);
  Promise.all([document.fonts.ready, ...visibleImages().map(loaded)]).then(() => {
    loader.classList.add('is-done');
    if (SCREENSHOT) {
      render(p, performance.now());
      window.__QA_TEXT_BOXES__ = collectTextBoxes();
      requestAnimationFrame(() => requestAnimationFrame(() => { document.body.id = 'screenshot-ready'; }));
    } else {
      requestAnimationFrame(tick);
      // Warm-decode the remaining 4K plates so later scenes appear without blank flashes.
      model.flatMap(({ frames }) => [...frames[mode].querySelectorAll('img')]).forEach((img) => img.decode?.().catch(() => {}));
    }
  });
})();
