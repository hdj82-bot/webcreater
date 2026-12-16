// Cut the bright desk-counter band along the bottom of a scene into its own RGBA layer.
// For each column, find where the dark row above (seats, people) turns into the bright counter,
// smooth that edge across columns, and keep everything below it with a soft 1-2px edge.
// The layer is meant to move UP faster than the scene, so nothing behind it is ever revealed.
// Usage: node tools/cut-band.mjs s3 [--from 1820] [--to 2040] [--min-lum 150]
import { createRequire } from 'node:module';
import os from 'node:os';
import { parseArgs } from 'node:util';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');

const { values: a, positionals } = parseArgs({
  allowPositionals: true,
  options: { from: { type: 'string', default: '1820' }, to: { type: 'string', default: '2040' }, 'min-lum': { type: 'string', default: '150' } },
});
const s = positionals[0];
const Y0 = Number(a.from), Y1 = Number(a.to), MIN = Number(a['min-lum']);
const src = `work/${s}_scene_raw.png`;
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const lum = (x, y) => { const i = (y * W + x) * 3; return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; };

// Raw edge per column: first y where this row and the next 24 rows are all bright.
const raw = new Float64Array(W);
for (let x = 0; x < W; x++) {
  let edge = Y1;
  for (let y = Y0; y < Y1; y++) {
    let ok = true;
    for (let k = 0; k < 24; k += 3) if (lum(x, y + k) < MIN) { ok = false; break; }
    if (ok) { edge = y; break; }
  }
  raw[x] = edge;
}
// The counter edge is one smooth curve across the frame. Columns where something bright sits just
// above it (a laptop, a light sweater, the next desk) read too high, so keep only columns near the
// overall median and fit a quadratic y = c0 + c1*u + c2*u^2 (u = x / W) through them.
const sorted = [...raw].sort((p, q) => p - q), M = sorted[W >> 1];
const pts = [];
for (let x = 0; x < W; x++) if (Math.abs(raw[x] - M) <= 25) pts.push([x / W, raw[x]]);
const S = Array.from({ length: 5 }, (_, k) => pts.reduce((acc, [u]) => acc + u ** k, 0));
const T3 = Array.from({ length: 3 }, (_, k) => pts.reduce((acc, [u, y]) => acc + y * u ** k, 0));
const A = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]];
const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
const D = det3(A);
const coef = [0, 1, 2].map((k) => det3(A.map((row, r) => row.map((v, c) => (c === k ? T3[r] : v)))) / D);
const edge = new Float64Array(W);
for (let x = 0; x < W; x++) { const u = x / W; edge[x] = coef[0] + coef[1] * u + coef[2] * u * u; }
console.log(`median edge ${M}, fitted on ${pts.length}/${W} columns`);
const rgba = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 3, o = (y * W + x) * 4;
  const t = y - edge[x] - 5; // 0..3 px ramp starting 5 px inside the edge (safe: the band only moves up)
  const al = t <= 0 ? 0 : t >= 3 ? 255 : Math.round((t / 3) * 255);
  rgba[o] = data[i]; rgba[o + 1] = data[i + 1]; rgba[o + 2] = data[i + 2]; rgba[o + 3] = al;
}
await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).png().toFile(`work/${s}_near.png`);
const ys = [...edge].map((v) => Math.round(v));
console.log('edge every 160px:', ys.filter((_, i) => i % 160 === 0).join(' '));
console.log(`${s}: counter edge y from ${Math.min(...ys)} to ${Math.max(...ys)} (left ${ys[0]}, centre ${ys[W >> 1]}, right ${ys[W - 1]}) -> work/${s}_near.png`);

// Preview: the band moved up by 4% over the untouched scene, plus a close crop of the edge.
const shift = Math.round(0.04 * H);
const tall = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extend({ bottom: shift, extendWith: 'copy' }).png().toBuffer();
const band = await sharp(tall).extract({ left: 0, top: shift, width: W, height: H }).png().toBuffer();
const moved = await sharp(src).composite([{ input: band, left: 0, top: 0 }]).png().toBuffer();
await sharp(moved).resize(1600).jpeg({ quality: 86 }).toFile(`work/previews/${s}_band_moved.jpg`);
const top = Math.max(0, Math.min(...ys) - 260);
await sharp(moved).extract({ left: 1200, top, width: 1400, height: H - top }).jpeg({ quality: 88 }).toFile(`work/previews/${s}_band_detail.jpg`);
console.log(`wrote work/previews/${s}_band_moved.jpg, ${s}_band_detail.jpg`);
