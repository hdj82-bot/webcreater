// Crop a region and overlay a labelled pixel grid (full-image coordinates).
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');
const [src, out, l, t, w, h, step = '50'] = process.argv.slice(2);
const [left, top, width, height, st] = [l, t, w, h, step].map(Number);
let lines = '';
for (let x = Math.ceil(left / st) * st; x < left + width; x += st) {
  const strong = x % (st * 2) === 0;
  lines += `<line x1="${x - left}" y1="0" x2="${x - left}" y2="${height}" stroke="${strong ? '#00e5ff' : '#00e5ff66'}" stroke-width="1"/>`;
  if (strong) lines += `<text x="${x - left + 2}" y="14" font-size="13" fill="#00e5ff">${x}</text>`;
}
for (let y = Math.ceil(top / st) * st; y < top + height; y += st) {
  const strong = y % (st * 2) === 0;
  lines += `<line x1="0" y1="${y - top}" x2="${width}" y2="${y - top}" stroke="${strong ? '#ff00d4' : '#ff00d466'}" stroke-width="1"/>`;
  if (strong) lines += `<text x="2" y="${y - top - 2}" font-size="13" fill="#ff00d4">${y}</text>`;
}
const svg = `<svg width="${width}" height="${height}">${lines}</svg>`;
await sharp(src).extract({ left, top, width, height }).composite([{ input: Buffer.from(svg), left: 0, top: 0 }]).png().toFile(out);
