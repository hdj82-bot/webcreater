// Fit straight lines to the visible left/right/top edges of a phone screen partly hidden by hands,
// then extend the side edges under the hands. Usage: node tools/fit-phone.mjs [--mobile]
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');
const MOBILE = process.argv.includes('--mobile');
const P = MOBILE
  ? { id: 's4-phone@m', file: 'work/s4_scene_mobile_raw.png', seed: [1505, 2608], xr: [1250, 1800], left: [2600, 2710], right: [2600, 2790], top: [1480, 1640], ty: [2530, 2640], quadsFile: 'work/previews/quads-mobile-raw.json' }
  : { id: 's4-phone', file: 'work/s4_scene_raw.png', seed: [1880, 1480], xr: [1500, 2100], left: [1420, 1540], right: [1420, 1620], top: [1850, 1970], ty: [1340, 1450], quadsFile: 'screens/quads.json' };
const { data, info } = await sharp(P.file).greyscale().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const seed = P.seed, thr = data[seed[1] * W + seed[0]] - 35;
const mask = new Uint8Array(W * H), st = [seed[1] * W + seed[0]]; mask[st[0]] = 1;
while (st.length) { const i = st.pop(), x = i % W; for (const j of [i - 1, i + 1, i - W, i + W]) { if (j < 0 || j >= W * H || mask[j] || Math.abs((j % W) - x) > 1) continue; if (data[j] >= thr) { mask[j] = 1; st.push(j); } } }
const rowExt = (y) => { let a = -1, b = -1; for (let x = P.xr[0]; x < P.xr[1]; x++) if (mask[y * W + x]) { if (a < 0) a = x; b = x; } return [a, b]; };
const fit = (pts) => { // least squares x = m*y + c
  const n = pts.length, sy = pts.reduce((s, p) => s + p[1], 0), sx = pts.reduce((s, p) => s + p[0], 0);
  const syy = pts.reduce((s, p) => s + p[1] * p[1], 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0);
  const m = (n * sxy - sx * sy) / (n * syy - sy * sy); return { m, c: (sx - m * sy) / n };
};
const left = [], right = [];
for (let y = P.left[0]; y <= P.left[1]; y += 4) left.push([rowExt(y)[0], y]);
for (let y = P.right[0]; y <= P.right[1]; y += 4) right.push([rowExt(y)[1], y]);
const L = fit(left), R = fit(right);
// Top edge: for columns, first white row; fit y = m*x + c
const top = [];
for (let x = P.top[0]; x <= P.top[1]; x += 4) { for (let y = P.ty[0]; y < P.ty[1]; y++) if (mask[y * W + x]) { top.push([x, y]); break; } }
const n = top.length, sx = top.reduce((s, p) => s + p[0], 0), sy = top.reduce((s, p) => s + p[1], 0);
const sxx = top.reduce((s, p) => s + p[0] * p[0], 0), sxy = top.reduce((s, p) => s + p[0] * p[1], 0);
const tm = (n * sxy - sx * sy) / (n * sxx - sx * sx), tc = (sy - tm * sx) / n;
// Intersections of top line with left/right lines
const meet = (E) => { const y = (tm * E.c + tc) / (1 - tm * E.m); return [E.m * y + E.c, y]; };
const TL = meet(L), TR = meet(R);
const width = Math.hypot(TR[0] - TL[0], TR[1] - TL[1]);
const dir = (E) => { const v = [E.m, 1], k = Math.hypot(...v); return [v[0] / k, v[1] / k]; };
// Near end is closer to the camera, so the visible screen runs ~2.5x the far (top) width.
const screenLen = width * 2.49;
const dl = dir(L), dr = dir(R);
const BL = [TL[0] + dl[0] * screenLen, TL[1] + dl[1] * screenLen];
const BR = [TR[0] + dr[0] * screenLen, TR[1] + dr[1] * screenLen];
const r = (p) => p.map(Math.round);
console.log('left x = %s*y + %s', L.m.toFixed(3), L.c.toFixed(1), ' right x = %s*y + %s', R.m.toFixed(3), R.c.toFixed(1), ' top y = %s*x + %s', tm.toFixed(3), tc.toFixed(1));
console.log('TL', r(TL), 'TR', r(TR), 'BR', r(BR), 'BL', r(BL), 'top width', width.toFixed(1), 'len', screenLen.toFixed(1));
const q = JSON.parse(fs.readFileSync(P.quadsFile, 'utf8'));
q[P.id].quad = [r(TL), r(TR), r(BR), r(BL)];
q[P.id].note = 'edges line-fitted on visible pixels; bottom corners extended under the hands';
fs.writeFileSync(P.quadsFile, JSON.stringify(q, null, 2));
fs.writeFileSync('work/previews/quad-phone.json', JSON.stringify({ [P.id]: q[P.id] }));
