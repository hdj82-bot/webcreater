// Side-by-side check of a cut-out: original | background without the object | object moved.
// Usage: node tools/layer-demo.mjs s5 [dx%] [dy%]   (positive dx moves the object left, dy up)
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');
const [s, dxp = '3.5', dyp = '0'] = process.argv.slice(2);
const { width: W, height: H } = await sharp(`work/${s}_scene_raw.png`).metadata();
const sx = Math.round((Number(dxp) / 100) * W), sy = Math.round((Number(dyp) / 100) * H);
const fg = await sharp(`work/${s}_fg.png`).extract({ left: sx, top: sy, width: W - sx, height: H - sy }).png().toBuffer();
const moved = await sharp(`work/${s}_bg.png`).composite([{ input: fg, left: 0, top: 0 }]).png().toBuffer();
const tw = 800, th = Math.round((H * tw) / W);
const tiles = [];
for (const src of [`work/${s}_scene_raw.png`, `work/${s}_bg.png`, moved]) tiles.push(await sharp(src).resize(tw, th).toBuffer());
await sharp({ create: { width: tw * 3 + 20, height: th, channels: 3, background: '#ffffff' } })
  .composite(tiles.map((t, i) => ({ input: t, left: i * (tw + 10), top: 0 }))).jpeg({ quality: 88 }).toFile(`work/previews/${s}_layers_demo.jpg`);
console.log(`wrote work/previews/${s}_layers_demo.jpg`);
