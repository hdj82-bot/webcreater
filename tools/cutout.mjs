// Cut a foreground object out of a scene plate by comparing it with a "clean" edit of the
// same plate in which that object was removed (made in Sunburst). Outputs:
//   - fg: the object with the ORIGINAL pixels and a feathered alpha (exact registration)
//   - bg: the original plate with only the object's area filled from the clean edit
//   - previews: mask overlay and a shifted composite to check what parallax reveals
//
// Usage:
//   node tools/cutout.mjs --orig work/s1_scene_raw.png --clean work/s1_clean_raw.png \
//     --roi 1250,1150,2350,2160 --name s1 [--threshold 28] [--min-area 4000]
import { createRequire } from 'node:module';
import os from 'node:os';
import { parseArgs } from 'node:util';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');

const { values: a } = parseArgs({
  options: {
    orig: { type: 'string' }, clean: { type: 'string' }, roi: { type: 'string' }, name: { type: 'string' },
    threshold: { type: 'string', default: '28' }, 'min-area': { type: 'string', default: '4000' },
    'fill-grow': { type: 'string', default: '14' },
    // Optional color cues (B - R of the original): add cool pixels the diff missed (e.g. a navy
    // chair against a dark fill), and drop warm pixels the edit changed around the object.
    'cool-min': { type: 'string' }, 'cool-roi': { type: 'string' }, 'warm-max': { type: 'string' }, 'warm-roi': { type: 'string' },
    // Optional polygons forced into the object, 'x,y x,y ...;x,y ...' (thin rigid parts the diff misses).
    'add-poly': { type: 'string' },
    // Optional polygons: roi-poly limits the object to inside them, exclude-poly removes areas.
    'roi-poly': { type: 'string' }, 'exclude-poly': { type: 'string' },
    // Optional rect where everything the edit changed also goes into the background fill.
    'fill-diff-roi': { type: 'string' },
  },
});
const T = Number(a.threshold), MIN_AREA = Number(a['min-area']), GROW = Number(a['fill-grow']);
const [rx0, ry0, rx1, ry1] = a.roi.split(',').map(Number);

const om = await sharp(a.orig).metadata();
const W = om.width, H = om.height, N = W * H;
const orig = await sharp(a.orig).removeAlpha().raw().toBuffer();
const cm = await sharp(a.clean).metadata();
let cleanPipe = sharp(a.clean).removeAlpha();
if (cm.width !== W || cm.height !== H) {
  console.warn(`clean is ${cm.width}x${cm.height}, resizing to ${W}x${H}`);
  cleanPipe = cleanPipe.resize(W, H, { fit: 'fill' });
}
const clean = await cleanPipe.raw().toBuffer();
const inRoi = (x, y) => x >= rx0 && x < rx1 && y >= ry0 && y < ry1;

// 1. How much did the edit change outside the ROI? Large values mean a re-render or a shift.
// Also fit a per-channel linear color correction (clean -> orig) on those untouched pixels.
const st = [0, 1, 2].map(() => ({ so: 0, sc: 0, soo: 0, scc: 0, soc: 0 }));
let outDiff = 0, outN = 0;
for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) {
  if (inRoi(x, y)) continue;
  const i = (y * W + x) * 3;
  for (let c = 0; c < 3; c++) {
    const o = orig[i + c], k = clean[i + c], s = st[c];
    s.so += o; s.sc += k; s.soo += o * o; s.scc += k * k; s.soc += o * k;
    outDiff += Math.abs(o - k);
  }
  outN++;
}
const fit = st.map((s) => {
  const mo = s.so / outN, mc = s.sc / outN;
  const vc = s.scc / outN - mc * mc, cov = s.soc / outN - mo * mc;
  const g = vc > 1 ? cov / vc : 1;
  return { g, b: mo - g * mc };
});
console.log(`mean |orig-clean| outside ROI: ${(outDiff / outN / 3).toFixed(2)} (under ~6 is a faithful edit)`);
console.log('color fit clean->orig:', fit.map((f) => `x${f.g.toFixed(3)}${f.b >= 0 ? '+' : ''}${f.b.toFixed(1)}`).join('  '));
const cc = Buffer.alloc(N * 3);
for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) {
  cc[i * 3 + c] = Math.max(0, Math.min(255, Math.round(fit[c].g * clean[i * 3 + c] + fit[c].b)));
}

// 2. Difference inside the ROI, smoothed, thresholded. Besides the per-channel difference, weigh
// the change in warmth (R - B) double, so a gray object over a fill of similar brightness but
// different hue (a black armrest against a brown desk panel) still stands out.
const diff = Buffer.alloc(N);
for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) {
  const p = y * W + x, i = p * 3;
  const chan = Math.max(Math.abs(orig[i] - cc[i]), Math.abs(orig[i + 1] - cc[i + 1]), Math.abs(orig[i + 2] - cc[i + 2]));
  const warmth = Math.abs((orig[i] - orig[i + 2]) - (cc[i] - cc[i + 2]));
  diff[p] = Math.min(255, Math.max(chan, 2 * warmth));
}
const dsm = await sharp(diff, { raw: { width: W, height: H, channels: 1 } }).blur(2).toColourspace('b-w').raw().toBuffer();
const br = Buffer.alloc(N);
for (let p = 0; p < N; p++) br[p] = Math.max(0, Math.min(255, 128 + orig[p * 3 + 2] - orig[p * 3]));
const brs = await sharp(br, { raw: { width: W, height: H, channels: 1 } }).blur(2).toColourspace('b-w').raw().toBuffer();
const coolMin = a['cool-min'] !== undefined ? Number(a['cool-min']) : null;
const warmMax = a['warm-max'] !== undefined ? Number(a['warm-max']) : null;
const [cx0, cy0, cx1, cy1] = (a['cool-roi'] || a.roi).split(',').map(Number);
const [wx0, wy0, wx1, wy1] = (a['warm-roi'] || a.roi).split(',').map(Number);
let mask = new Uint8Array(N);
for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) {
  const p = y * W + x, hue = brs[p] - 128;
  let on = dsm[p] >= T;
  if (on && warmMax !== null && hue <= warmMax && x >= wx0 && x < wx1 && y >= wy0 && y < wy1) on = false;
  if (!on && coolMin !== null && hue >= coolMin && x >= cx0 && x < cx1 && y >= cy0 && y < cy1) on = true;
  if (on) mask[p] = 1;
}

// 3. Morphology helpers (square structuring element, limited to the ROI box).
function morph(src, r, dilate) {
  const tmp = new Uint8Array(N), out = new Uint8Array(N);
  for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) {
    let v = dilate ? 0 : 1;
    for (let k = -r; k <= r; k++) { const xx = x + k; const s = xx >= rx0 && xx < rx1 ? src[y * W + xx] : 0; if (dilate ? s : !s) { v = dilate ? 1 : 0; break; } }
    tmp[y * W + x] = v;
  }
  for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) {
    let v = dilate ? 0 : 1;
    for (let k = -r; k <= r; k++) { const yy = y + k; const s = yy >= ry0 && yy < ry1 ? tmp[yy * W + x] : 0; if (dilate ? s : !s) { v = dilate ? 1 : 0; break; } }
    out[y * W + x] = v;
  }
  return out;
}
mask = morph(morph(mask, 6, true), 6, false); // close small gaps
mask = morph(morph(mask, 2, false), 2, true); // open: drop specks

// Polygons: 'x,y x,y ...;x,y ...'. Calls fn(p) for every ROI pixel inside any of them (even-odd rule).
function eachInPolys(spec, fn) {
  for (const poly of (spec || '').split(';').map((t) => t.trim()).filter(Boolean)) {
    const pts = poly.split(/\s+/).map((pt) => pt.split(',').map(Number));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    for (let y = Math.max(ry0, Math.min(...ys)); y < Math.min(ry1, Math.max(...ys) + 1); y++) {
      for (let x = Math.max(rx0, Math.min(...xs)); x < Math.min(rx1, Math.max(...xs) + 1); x++) {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) fn(y * W + x);
      }
    }
  }
}
if (a['roi-poly']) { // keep only what lies inside the polygon(s)
  const inPoly = new Uint8Array(N);
  eachInPolys(a['roi-poly'], (p) => { inPoly[p] = 1; });
  for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) { const p = y * W + x; if (!inPoly[p]) mask[p] = 0; }
}
eachInPolys(a['exclude-poly'], (p) => { mask[p] = 0; });
eachInPolys(a['add-poly'], (p) => { mask[p] = 1; });

// 4. Keep components larger than MIN_AREA, then fill interior holes.
const label = new Int32Array(N).fill(-1);
const keep = new Uint8Array(N);
let comps = 0, kept = 0;
for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) {
  const p0 = y * W + x;
  if (!mask[p0] || label[p0] >= 0) continue;
  const stack = [p0], members = []; label[p0] = comps;
  while (stack.length) {
    const p = stack.pop(); members.push(p);
    const px = p % W, py = (p / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = px + dx, ny = py + dy;
      if (!inRoi(nx, ny)) continue;
      const q = ny * W + nx;
      if (mask[q] && label[q] < 0) { label[q] = comps; stack.push(q); }
    }
  }
  if (members.length >= MIN_AREA) { for (const p of members) keep[p] = 1; kept++; }
  comps++;
}
const outside = new Uint8Array(N), q = [];
for (let x = rx0; x < rx1; x++) for (const y of [ry0, ry1 - 1]) { const p = y * W + x; if (!keep[p] && !outside[p]) { outside[p] = 1; q.push(p); } }
for (let y = ry0; y < ry1; y++) for (const x of [rx0, rx1 - 1]) { const p = y * W + x; if (!keep[p] && !outside[p]) { outside[p] = 1; q.push(p); } }
while (q.length) {
  const p = q.pop(), px = p % W, py = (p / W) | 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = px + dx, ny = py + dy;
    if (!inRoi(nx, ny)) continue;
    const r = ny * W + nx;
    if (!keep[r] && !outside[r]) { outside[r] = 1; q.push(r); }
  }
}
let area = 0;
for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) { const p = y * W + x; if (!outside[p]) { keep[p] = 1; area++; } }
console.log(`components: ${comps}, kept: ${kept}, object area: ${area} px (${(area / N * 100).toFixed(2)}% of frame)`);
// Morphology and feathering shave a few rows off where the object meets the frame edge. Where the
// ROI touches an edge, copy the object state from 12 px inside out to that edge so it stays anchored.
const IN = 12;
if (ry1 >= H) for (let x = rx0; x < rx1; x++) if (keep[(H - 1 - IN) * W + x]) for (let y = H - IN; y < H; y++) keep[y * W + x] = 1;
if (ry0 <= 0) for (let x = rx0; x < rx1; x++) if (keep[IN * W + x]) for (let y = 0; y < IN; y++) keep[y * W + x] = 1;
if (rx0 <= 0) for (let y = ry0; y < ry1; y++) if (keep[y * W + IN]) for (let x = 0; x < IN; x++) keep[y * W + x] = 1;
if (rx1 >= W) for (let y = ry0; y < ry1; y++) if (keep[y * W + W - 1 - IN]) for (let x = W - IN; x < W; x++) keep[y * W + x] = 1;

// 5. Feathered alpha for the foreground; grown + feathered weight for the background fill.
const m255 = Buffer.alloc(N); for (let p = 0; p < N; p++) m255[p] = keep[p] ? 255 : 0;
const alpha = await sharp(m255, { raw: { width: W, height: H, channels: 1 } }).blur(1.3).toColourspace('b-w').raw().toBuffer();
// The fill also takes everything the edit changed inside --fill-diff-roi, so structures the edit
// invented behind the object (a desk leg) continue to the floor instead of stopping mid-air.
const fillSeed = new Uint8Array(N);
for (let p = 0; p < N; p++) fillSeed[p] = keep[p];
if (a['fill-diff-roi']) {
  const [fx0, fy0, fx1, fy1] = a['fill-diff-roi'].split(',').map(Number);
  for (let y = fy0; y < fy1; y++) for (let x = fx0; x < fx1; x++) { const p = y * W + x; if (dsm[p] >= T) fillSeed[p] = 1; }
}
const grown = morph(fillSeed, GROW, true);
const g255 = Buffer.alloc(N); for (let p = 0; p < N; p++) g255[p] = grown[p] ? 255 : 0;
const wfill = await sharp(g255, { raw: { width: W, height: H, channels: 1 } }).blur(GROW).toColourspace('b-w').raw().toBuffer();

// Local color match: average orig - clean over a ring just outside the fill, applied to the fill,
// so the filled area does not show as a lighter or darker patch.
const ringOuter = morph(grown, 40, true);
const off = [0, 0, 0]; let ringN = 0;
for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) {
  const p = y * W + x;
  if (!ringOuter[p] || grown[p] || dsm[p] >= T) continue;
  for (let c = 0; c < 3; c++) off[c] += orig[p * 3 + c] - cc[p * 3 + c];
  ringN++;
}
for (let c = 0; c < 3; c++) off[c] = ringN ? off[c] / ringN : 0;
console.log(`ring color offset orig-clean: ${off.map((v) => v.toFixed(1)).join(', ')} (${ringN} px)`);

const fg = Buffer.alloc(N * 4), bg = Buffer.alloc(N * 3);
for (let p = 0; p < N; p++) {
  const w = wfill[p] / 255;
  for (let c = 0; c < 3; c++) {
    fg[p * 4 + c] = orig[p * 3 + c];
    const fill = Math.max(0, Math.min(255, cc[p * 3 + c] + off[c]));
    bg[p * 3 + c] = Math.round(orig[p * 3 + c] * (1 - w) + fill * w);
  }
  fg[p * 4 + 3] = alpha[p];
}
const raw4 = { raw: { width: W, height: H, channels: 4 } }, raw3 = { raw: { width: W, height: H, channels: 3 } };
await sharp(fg, raw4).png().toFile(`work/${a.name}_fg.png`);
await sharp(bg, raw3).png().toFile(`work/${a.name}_bg.png`);

// 6. Previews: tinted mask, and fg shifted 3% up-left over bg to see what parallax reveals.
const tint = Buffer.alloc(N * 4);
for (let p = 0; p < N; p++) { tint[p * 4] = 255; tint[p * 4 + 1] = 40; tint[p * 4 + 2] = 120; tint[p * 4 + 3] = Math.round(alpha[p] * 0.5); }
const tinted = await sharp(orig, raw3).composite([{ input: tint, raw: raw4.raw }]).png().toBuffer(); // composite at full size, then shrink
await sharp(tinted).resize(1600).jpeg({ quality: 85 }).toFile(`work/previews/${a.name}_cut_mask.jpg`);
const sx = Math.round(0.03 * W), sy = Math.round(0.03 * H); // shift up-left by cropping the top-left away
const shifted = await sharp(fg, raw4).extract({ left: sx, top: sy, width: W - sx, height: H - sy }).png().toBuffer();
const moved = await sharp(bg, raw3).composite([{ input: shifted, left: 0, top: 0 }]).png().toBuffer();
await sharp(moved).resize(1600).jpeg({ quality: 85 }).toFile(`work/previews/${a.name}_cut_shift.jpg`);
console.log(`wrote work/${a.name}_fg.png, work/${a.name}_bg.png, work/previews/${a.name}_cut_mask.jpg, ${a.name}_cut_shift.jpg`);
