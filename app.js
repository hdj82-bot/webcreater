// CLASSAUTO parallax homepage. Every transform, visibility and active state is a pure function of
// scroll progress p (0..1), so any frame can be reproduced with ?p=<value>.
(() => {
  const params = new URLSearchParams(location.search);
  const SCREENSHOT = params.has('screenshot');
  const REDUCED = params.has('reducedMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const FIXED_P = params.has('p') ? clamp01(parseFloat(params.get('p')) || 0) : null;

  // Where the beta form posts its fields as JSON. Empty until a form backend is chosen.
  const BETA_ENDPOINT = '';

  // Foreground layers move only away from the frame edges they are cut along (see PROGRESS.md),
  // in 4K plate pixels: x/y = [at scene start, at scene end].
  const SCENES = [
    { id: 's0', phase: null, push: 0.035, layers: [{ name: 'near', y: [0, -75] }], screens: { 's0-display': 'scene' } },
    { id: 's1', phase: 'pre', push: 0.03, layers: [{ name: 'mid', x: [50, -60], y: [0, 15] }], screens: { 's1-laptop': 'scene' } },
    { id: 's2', phase: 'pre', push: 0.03, layers: [{ name: 'mid', x: [0, 100], y: [0, 20] }], screens: { 's2-tablet': 'scene' } },
    { id: 's3', phase: 'in', push: 0.025, layers: [{ name: 'near', y: [0, -75] }], screens: { 's3-display': 'scene' }, portrait: { anchorX: 0.39, push: 0 } },
    { id: 's4', phase: 'in', push: 0.03, layers: [{ name: 'mid', x: [0, -100] }], screens: { 's4-phone': 'mid' } },
    { id: 's5', phase: 'post', push: 0.03, layers: [{ name: 'mid', x: [40, -50], y: [0, 15] }], screens: { 's5-monitor': 'scene', 's5-laptop': 'scene' } },
  ];
  const N = SCENES.length, T = 0.05, R = (1 - (N - 1) * T) / N;
  const restStart = (i) => i * (R + T);
  const restEnd = (i) => restStart(i) + R;
  const PLATE = { desktop: [3840, 2160], portrait: [2160, 3840] };
  const OVERSCAN = { desktop: 1.08, portrait: 1.03 };

  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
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
    el.className = 'screen';
    el.setAttribute('aria-hidden', 'true');
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.filter = `blur(${tpl.dataset.blur}px)`;
    el.style.transform = quadMatrix(w, h, window.SCREEN_QUADS[id]);
    el.appendChild(tpl.content.cloneNode(true));
    for (const slot of el.querySelectorAll('[data-use]')) slot.replaceWith(document.getElementById(slot.dataset.use).content.cloneNode(true));
    if (!window.SCREEN_MASKS.includes(id)) return el;
    const wrap = document.createElement('div');
    wrap.className = 'mask-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.webkitMaskImage = wrap.style.maskImage = `url("assets/screens/masks/${encodeURIComponent(id)}.png")`;
    wrap.appendChild(el);
    return wrap;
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
    for (const [screenId, layerName] of Object.entries(cfg.screens)) {
      plates.desktop[layerName].appendChild(buildScreen(screenId, screenId));
      plates.portrait.scene.appendChild(buildScreen(screenId, `${screenId}@m`));
    }
    return { cfg, section, frames: { desktop: desk, portrait: port }, plates, copies: [...section.querySelectorAll('.copy, .qcards')] };
  });

  // ---------- Viewport mode and image loading ----------
  let mode = 'desktop';
  const imagesFor = (m, sceneIdx) => [...model[sceneIdx].frames[m].querySelectorAll('img')];
  function ensureSrc(img) { if (!img.getAttribute('src')) img.src = img.dataset.src; }
  function applyMode() {
    mode = innerWidth / innerHeight < 0.85 ? 'portrait' : 'desktop';
    document.body.classList.toggle('is-portrait', mode === 'portrait');
    for (let i = 0; i < N; i++) imagesFor(mode, i).forEach(ensureSrc);
  }

  // ---------- Pointer parallax (fine pointers only) ----------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const finePointer = matchMedia('(pointer: fine)').matches && !REDUCED && !SCREENSHOT;
  if (finePointer) {
    addEventListener('pointermove', (e) => { pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  }

  // ---------- Render one frame for progress p ----------
  const corner = document.getElementById('corner');
  const rail = document.getElementById('phases');
  const railSpans = [...rail.querySelectorAll('span')];

  function render(p) {
    const vw = innerWidth, vh = innerHeight;
    const [PW, PH] = PLATE[mode];
    let current = 0;
    for (let i = 0; i < N; i++) if (p >= restStart(i) - T / 2) current = i;

    model.forEach(({ cfg, section, frames, plates, copies }, i) => {
      const inStart = i === 0 ? -Infinity : restStart(i) - T;
      const outEnd = i === N - 1 ? Infinity : restEnd(i) + T;
      const active = p > inStart && p <= outEnd;
      section.style.visibility = active ? 'visible' : 'hidden';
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

      const pcfg = mode === 'portrait' ? (cfg.portrait || {}) : {};
      const push = REDUCED ? 0 : (pcfg.push ?? cfg.push) * u;
      const anchorX = pcfg.anchorX ?? 0.5;
      const k = Math.max(vw / PW, vh / PH) * OVERSCAN[mode] * (1 + push);
      const tx = (vw - PW * k) * anchorX, ty = (vh - PH * k) * 0.5 + shiftY;
      frames[mode].style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${k})`;

      if (mode === 'desktop') {
        for (const layer of cfg.layers) {
          const near = layer.name === 'near';
          const depth = near ? 22 : 12; // opposing pointer drift, in plate pixels
          let lx = lerp(...(layer.x || [0, 0]), u) - pointer.x * depth;
          let ly = lerp(...(layer.y || [0, 0]), u);
          if (near) ly = Math.min(0, ly - Math.max(0, pointer.y) * depth); // the desk band only ever rises
          if (REDUCED) { lx = 0; ly = 0; }
          plates.desktop[layer.name].style.transform = `translate3d(${lx}px, ${ly}px, 0)`;
        }
      }

      // Copy: the cover title fades as scrolling starts; chapter copy settles in during the rest window.
      let a;
      if (i === 0) a = 1 - smooth(0.012, 0.07, p);
      else a = smooth(restStart(i) - 0.012, restStart(i) + 0.022, p) * (i < N - 1 ? 1 - smooth(restEnd(i) - 0.02, restEnd(i) + 0.004, p) : 1);
      copies.forEach((el, j) => {
        const lag = j * 0.006;
        const aa = i === 0 ? a : smooth(restStart(i) - 0.012 + lag, restStart(i) + 0.022 + lag, p) * (i < N - 1 ? 1 - smooth(restEnd(i) - 0.02, restEnd(i) + 0.004, p) : 1);
        const op = Math.min(a, aa);
        el.style.opacity = op.toFixed(3);
        el.style.transform = REDUCED ? 'none' : `translate3d(0, ${((i === 0 ? -30 : 24) * (1 - op)).toFixed(1)}px, 0)`;
        el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      });
    });

    const headerOn = p > 0.02;
    corner.classList.toggle('is-on', headerOn);
    corner.inert = !headerOn;
    const phase = SCENES[current].phase;
    rail.classList.toggle('is-on', Boolean(phase) && p > 0.06);
    railSpans.forEach((s) => s.classList.toggle('is-now', s.dataset.phase === phase));
  }

  // ---------- Scroll loop ----------
  const spacer = document.getElementById('scroll-spacer');
  const targetP = () => (FIXED_P !== null ? FIXED_P : clamp01(scrollY / Math.max(1, spacer.offsetHeight - innerHeight)));
  let p = targetP();
  function tick() {
    const t = targetP();
    p = SCREENSHOT || REDUCED ? t : p + (t - p) * 0.14;
    if (Math.abs(t - p) < 1e-4) p = t;
    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;
    render(p);
    if (!SCREENSHOT) requestAnimationFrame(tick);
  }

  // ---------- Controls ----------
  document.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: Number(a.dataset.jump) * (spacer.offsetHeight - innerHeight), behavior: REDUCED ? 'auto' : 'smooth' });
  }));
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
    const sel = '.copy h1, .copy h2, .copy p, .copy li, .qcard p, .corner .wordmark, .corner .btn, .phases-rail span';
    for (const el of document.querySelectorAll(sel)) {
      let op = 1;
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.visibility === 'hidden' || cs.display === 'none') { op = 0; break; }
        op *= parseFloat(cs.opacity);
      }
      if (op < 0.25) continue;
      const r = el.getBoundingClientRect();
      const x0 = Math.max(0, Math.round(r.left)), y0 = Math.max(0, Math.round(r.top));
      const x1 = Math.min(vw, Math.round(r.right)), y1 = Math.min(vh, Math.round(r.bottom));
      if (x1 - x0 < 4 || y1 - y0 < 4) continue;
      const cs = getComputedStyle(el);
      boxes.push({
        label: el.dataset.qaLabel || `${el.tagName.toLowerCase()}: ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 36)}`,
        color: cs.color, opacity: op, fontSize: parseFloat(cs.fontSize), fontWeight: parseInt(cs.fontWeight, 10) || 400,
        x0, y0, x1, y1,
        // Chips, pills, buttons and question cards carry their own opaque background, so photo texture
        // behind them is not a legibility risk; headings and body copy keep the strict busy-background check.
        allowBusyBg: Boolean(el.closest('.qcard') || el.matches('.copy li, .phases-rail span, .btn, .wordmark')),
      });
    }
    return boxes;
  }

  // ---------- Boot ----------
  const loader = document.getElementById('stage-loader');
  addEventListener('resize', () => { applyMode(); render(p); });
  applyMode();
  render(p);
  if (SCREENSHOT) { loader.style.display = 'none'; document.documentElement.classList.add('is-shot'); }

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
      render(p);
      window.__QA_TEXT_BOXES__ = collectTextBoxes();
      requestAnimationFrame(() => requestAnimationFrame(() => { document.body.id = 'screenshot-ready'; }));
    } else {
      requestAnimationFrame(tick);
      // Warm-decode the remaining 4K layers so later scenes appear without blank flashes.
      model.flatMap(({ frames }) => [...frames[mode].querySelectorAll('img')]).forEach((img) => img.decode?.().catch(() => {}));
    }
  });
})();
