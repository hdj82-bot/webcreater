// Build occlusion masks for screens that are partly covered by hands or objects.
// Mask = inside the screen quad AND not an occluder pixel (warm skin tones or
// anything much darker than the blank screen), cleaned and feathered.
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');

const quads = JSON.parse(fs.readFileSync('screens/quads.json', 'utf8'));
const SEEDS = {
  's0-display': [3189, 1267], 's3-display': [2450, 800], 's4-phone': [1880, 1480],
  's0-display@m': [1192, 2131], 's3-display@m': [1200, 1600], 's4-phone@m': [1505, 2608],
};
const only = process.argv.slice(2);
const TARGETS = Object.fromEntries(Object.entries(quads)
  .filter(([id, v]) => v.mask && (!only.length || only.includes(id)))
  .map(([id, v]) => [id, { file: v.file, seed: SEEDS[id] }]));

const inside = (x, y, q) => { // convex quad, consistent winding
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (c !== 0) { if (sign === 0) sign = Math.sign(c); else if (Math.sign(c) !== sign) return false; }
  }
  return true;
};

for (const [id, t] of Object.entries(TARGETS)) {
  const { data, info } = await sharp(t.file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const lum = (i) => 0.2126 * data[i * 3] + 0.7152 * data[i * 3 + 1] + 0.0722 * data[i * 3 + 2];
  const seedLum = lum(t.seed[1] * W + t.seed[0]);
  const q = quads[id].quad;
  const mask = Buffer.alloc(W * H);
  let on = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y, q)) continue;
    const i = y * W + x, r = data[i * 3], b = data[i * 3 + 2];
    const occluder = r - b > 22 || lum(i) < seedLum - 70;
    if (!occluder) { mask[i] = 255; on++; }
  }
  // Clean speckles (median), then feather the edge slightly.
  const alpha = await sharp(mask, { raw: { width: W, height: H, channels: 1 } }).median(5).blur(1.2).toColourspace('b-w').raw().toBuffer();
  const rgba = Buffer.alloc(W * H * 4, 255);
  for (let i = 0; i < W * H; i++) rgba[i * 4 + 3] = alpha[i];
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`assets/screens/masks/${id}.png`);
  console.log(id, 'screen pixels', on, '->', `screens/masks/${id}.png`);
}
