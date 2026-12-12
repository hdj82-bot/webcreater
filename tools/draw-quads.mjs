// Debug view: draw the measured screen quads on crops of each scene.
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');
const [quadsPath, outPath] = process.argv.slice(2);
const quads = JSON.parse(fs.readFileSync(quadsPath, 'utf8'));
const tiles = [];
for (const [id, q] of Object.entries(quads)) {
  const { width: W0, height: H0 } = await sharp(q.file).metadata();
  const xs = q.quad.map(p => p[0]), ys = q.quad.map(p => p[1]);
  const pad = 80;
  const left = Math.max(0, Math.min(...xs) - pad), top = Math.max(0, Math.min(...ys) - pad);
  const width = Math.min(W0 - left, Math.max(...xs) - left + pad), height = Math.min(H0 - top, Math.max(...ys) - top + pad);
  const pts = q.quad.map(([x, y]) => `${x - left},${y - top}`).join(' ');
  const svg = `<svg width="${width}" height="${height}"><polygon points="${pts}" fill="none" stroke="red" stroke-width="4"/></svg>`;
  const marked = await sharp(q.file).extract({ left, top, width, height })
    .composite([{ input: Buffer.from(svg), left: 0, top: 0 }]).png().toBuffer();
  const img = await sharp(marked).resize({ height: 300 }).png().toBuffer({ resolveWithObject: true });
  tiles.push(img);
}
const W = tiles.reduce((s, t) => s + t.info.width + 10, 0);
let x = 0; const comps = [];
for (const t of tiles) { comps.push({ input: t.data, left: x, top: 0 }); x += t.info.width + 10; }
await sharp({ create: { width: W, height: 300, channels: 3, background: '#ffffff' } }).composite(comps).png().toFile(outPath);
