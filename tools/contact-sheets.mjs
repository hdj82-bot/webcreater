// Build overview sheets of all rendered scenes: previews/sheet-desktop.jpg and previews/sheet-mobile.jpg.
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');

async function sheet(ids, tw, th, cols, out) {
  const comps = [];
  for (let i = 0; i < ids.length; i++) {
    const input = await sharp(`work/previews/${ids[i]}_screens.png`).resize(tw, th).toBuffer();
    comps.push({ input, left: (i % cols) * (tw + 16), top: Math.floor(i / cols) * (th + 16) });
  }
  const rows = Math.ceil(ids.length / cols);
  await sharp({ create: { width: cols * (tw + 16) - 16, height: rows * (th + 16) - 16, channels: 3, background: '#ffffff' } })
    .composite(comps).jpeg({ quality: 90, mozjpeg: true }).toFile(out);
  console.log('wrote', out);
}
await sheet(['s0', 's1', 's2', 's3', 's4', 's5'], 1280, 720, 3, 'previews/sheet-desktop.jpg');
await sheet(['s0m', 's1m', 's2m', 's3m', 's4m', 's5m'], 540, 960, 6, 'previews/sheet-mobile.jpg');
