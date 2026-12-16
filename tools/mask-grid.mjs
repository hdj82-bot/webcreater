// Full-resolution view of a cut-out: tint the fg alpha over the original, crop, and draw a grid.
// Usage: node tools/mask-grid.mjs s5 left top width height [step] [scale]
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');
const [s, l, t, w, h, st = '100', sc = '0.5'] = process.argv.slice(2);
const [left, top, width, height, step, scale] = [l, t, w, h, st, sc].map(Number);
const alpha = await sharp(`work/${s}_fg.png`).extract({ left, top, width, height }).extractChannel(3).toColourspace('b-w').raw().toBuffer();
const tint = Buffer.alloc(width * height * 4);
for (let i = 0; i < width * height; i++) { tint[i * 4] = 255; tint[i * 4 + 1] = 30; tint[i * 4 + 2] = 120; tint[i * 4 + 3] = Math.round(alpha[i] * 0.45); }
let lines = '';
for (let x = Math.ceil(left / step) * step; x < left + width; x += step) {
  lines += `<line x1="${x - left}" y1="0" x2="${x - left}" y2="${height}" stroke="#00e5ff" stroke-width="2"/><text x="${x - left + 4}" y="28" font-size="26" fill="#00e5ff">${x}</text>`;
}
for (let y = Math.ceil(top / step) * step; y < top + height; y += step) {
  lines += `<line x1="0" y1="${y - top}" x2="${width}" y2="${y - top}" stroke="#ffd000" stroke-width="2"/><text x="4" y="${y - top - 4}" font-size="26" fill="#ffd000">${y}</text>`;
}
const base = await sharp(`work/${s}_scene_raw.png`).extract({ left, top, width, height })
  .composite([{ input: tint, raw: { width, height, channels: 4 } }, { input: Buffer.from(`<svg width="${width}" height="${height}">${lines}</svg>`) }]).png().toBuffer();
await sharp(base).resize(Math.round(width * scale)).jpeg({ quality: 85 }).toFile(`work/previews/${s}_mask_grid.jpg`);
console.log('ok');
