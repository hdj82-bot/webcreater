// Overview of the desktop layers in motion: each scene plate with its foreground layer moved the
// way the page will move it (bands up, edge-anchored objects outward). Writes previews/layers-desktop.jpg.
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');
const W = 3840, H = 2160;
const MOVES = [ // [scene, layer, dx% (+ right), dy% (+ down)]
  ['s0', 'near', 0, -4], ['s1', 'mid', -3.5, 0], ['s2', 'mid', 3.5, 0],
  ['s3', 'near', 0, -4], ['s4', 'mid', -3.5, 0], ['s5', 'mid', -3.5, 0],
];
const tiles = [];
for (const [s, layer, dxp, dyp] of MOVES) {
  const dx = Math.round((dxp / 100) * W), dy = Math.round((dyp / 100) * H);
  // Pad by copying edge pixels (stands in for the stage overscan), then crop the moved window.
  const pad = { top: Math.max(0, dy), bottom: Math.max(0, -dy), left: Math.max(0, dx), right: Math.max(0, -dx), extendWith: 'copy' };
  const padded = await sharp(`assets/layers/${s}-${layer}-3840.webp`).extend(pad).png().toBuffer();
  const moved = await sharp(padded).extract({ left: Math.max(0, -dx), top: Math.max(0, -dy), width: W, height: H }).png().toBuffer();
  const comp = await sharp(`assets/layers/${s}-scene-3840.webp`).composite([{ input: moved }]).png().toBuffer();
  tiles.push(await sharp(comp).resize(1280, 720).toBuffer());
}
await sharp({ create: { width: 3 * 1280 + 32, height: 2 * 720 + 16, channels: 3, background: '#ffffff' } })
  .composite(tiles.map((t, i) => ({ input: t, left: (i % 3) * 1296, top: Math.floor(i / 3) * 736 })))
  .jpeg({ quality: 86, mozjpeg: true }).toFile('previews/layers-desktop.jpg');
console.log('wrote previews/layers-desktop.jpg');
