// Build occlusion masks for screens that are partly covered by a hand, glasses or a head.
// Mask = inside the screen quad AND not an occluder pixel (warm skin/hair tones or anything much
// darker than the blank screen). Occluders are grown by GROW px so light details inside them (a
// white shirt cuff, glints on glasses) stay occluded; only the screen region connected to the
// seed survives. Being conservative is safe: masked-out pixels show the blank screen in the plate.
// Usage: node tools/make-screen-masks.mjs [id ...]   (default: every screen with mask: true)
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');

const quads = JSON.parse(fs.readFileSync('screens/quads.json', 'utf8'));
const SEEDS = {
  's0-display': [3189, 1267], 's0-display@m': [1192, 2131],
  'in-display': [2429, 1043], 'post-monitor': [2682, 968], 'post-monitor@m': [1180, 2220],
};
const GROW = 6;
const only = process.argv.slice(2);
const targets = Object.entries(quads).filter(([id, v]) => v.mask && (!only.length || only.includes(id)));

const inside = (x, y, q) => { // convex quad, consistent winding
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (c !== 0) { if (sign === 0) sign = Math.sign(c); else if (Math.sign(c) !== sign) return false; }
  }
  return true;
};

// Separable box dilation of a 0/1 bitmap.
function dilate(src, W, H, r) {
  const tmp = new Uint8Array(W * H), out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    let run = 0;
    for (let x = -r; x < W; x++) {
      const add = x + r < W ? src[y * W + x + r] : 0;
      const drop = x - r - 1 >= 0 ? src[y * W + x - r - 1] : 0;
      run += add - drop;
      if (x >= 0) tmp[y * W + x] = run > 0 ? 1 : 0;
    }
  }
  for (let x = 0; x < W; x++) {
    let run = 0;
    for (let y = -r; y < H; y++) {
      const add = y + r < H ? tmp[(y + r) * W + x] : 0;
      const drop = y - r - 1 >= 0 ? tmp[(y - r - 1) * W + x] : 0;
      run += add - drop;
      if (y >= 0) out[y * W + x] = run > 0 ? 1 : 0;
    }
  }
  return out;
}

for (const [id, v] of targets) {
  const { data, info } = await sharp(v.file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const lum = (i) => 0.2126 * data[i * 3] + 0.7152 * data[i * 3 + 1] + 0.0722 * data[i * 3 + 2];
  const [sx, sy] = SEEDS[id];
  const seedLum = lum(sy * W + sx);
  const q = v.quad;
  const xs = q.map((c) => c[0]), ys = q.map((c) => c[1]);
  const x0 = Math.max(0, Math.min(...xs) - 2), x1 = Math.min(W - 1, Math.max(...xs) + 2);
  const y0 = Math.max(0, Math.min(...ys) - 2), y1 = Math.min(H - 1, Math.max(...ys) + 2);

  const occ = new Uint8Array(W * H);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x, r = data[i * 3], b = data[i * 3 + 2];
    if (r - b > 22 || lum(i) < seedLum - 70) occ[i] = 1;
  }
  const grown = dilate(occ, W, H, GROW);

  // Flood fill the screen from the seed through non-occluder pixels inside the quad.
  const mask = new Uint8Array(W * H);
  const stack = new Int32Array(W * H);
  let sp = 0, on = 0;
  stack[sp++] = sy * W + sx;
  mask[sy * W + sx] = 1;
  while (sp) {
    const i = stack[--sp], x = i % W, y = (i - x) / W;
    on++;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue;
      const j = ny * W + nx;
      if (mask[j] || grown[j] || !inside(nx, ny, q)) continue;
      mask[j] = 1;
      stack[sp++] = j;
    }
  }
  // Screen seen through an enclosed gap (a glasses lens) is a large separate component; small ones
  // (the white checks of a shirt cuff) stay occluded.
  const seen = new Uint8Array(W * H);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i0 = y * W + x;
    if (mask[i0] || seen[i0] || grown[i0] || !inside(x, y, q)) continue;
    const comp = [];
    sp = 0; stack[sp++] = i0; seen[i0] = 1;
    while (sp) {
      const i = stack[--sp], cx = i % W, cy = (i - cx) / W;
      comp.push(i);
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue;
        const j = ny * W + nx;
        if (seen[j] || mask[j] || grown[j] || !inside(nx, ny, q)) continue;
        seen[j] = 1;
        stack[sp++] = j;
      }
    }
    if (comp.length > 3000) { for (const i of comp) mask[i] = 1; console.log(id, 'enclosed screen region kept:', comp.length, 'px'); }
  }

  let occluded = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y, q) && !mask[y * W + x]) occluded++;

  const bytes = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) bytes[i] = mask[i] ? 255 : 0;
  const alpha = await sharp(bytes, { raw: { width: W, height: H, channels: 1 } }).blur(1.2).toColourspace('b-w').raw().toBuffer();
  const rgba = Buffer.alloc(W * H * 4, 255);
  for (let i = 0; i < W * H; i++) rgba[i * 4 + 3] = alpha[i];
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`assets/screens/masks/${id}.png`);
  console.log(id, 'screen px', on, 'occluded px inside quad', occluded, '->', `assets/screens/masks/${id}.png`);
}
