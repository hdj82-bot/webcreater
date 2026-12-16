// Visualize where a "clean" edit differs from the original plate (after a global color fit),
// to choose the cut-out ROI. Usage: node tools/diff-map.mjs s0 [s2 ...]
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');

for (const s of process.argv.slice(2)) {
  const o = await sharp(`work/${s}_scene_raw.png`).removeAlpha().resize(960, 540).raw().toBuffer();
  const c = await sharp(`work/${s}_clean_raw.png`).removeAlpha().resize(960, 540).raw().toBuffer();
  const n = 960 * 540, d = Buffer.alloc(n);
  let sum = 0;
  for (let p = 0; p < n; p++) {
    const i = p * 3;
    const v = Math.max(Math.abs(o[i] - c[i]), Math.abs(o[i + 1] - c[i + 1]), Math.abs(o[i + 2] - c[i + 2]));
    d[p] = Math.min(255, v * 3); sum += v;
  }
  const heat = await sharp(d, { raw: { width: 960, height: 540, channels: 1 } }).blur(1.5).toColourspace('b-w').png().toBuffer();
  const orig = await sharp(`work/${s}_scene_raw.png`).resize(960, 540).toBuffer();
  await sharp({ create: { width: 1930, height: 540, channels: 3, background: '#ffffff' } })
    .composite([{ input: orig, left: 0, top: 0 }, { input: heat, left: 970, top: 0 }]).jpeg({ quality: 85 }).toFile(`work/previews/${s}_diffmap.jpg`);
  console.log(s, 'mean diff (whole frame):', (sum / n).toFixed(2));
}
