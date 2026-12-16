// Measure the four corners of each blank screen in the 16:9 scene plates.
// Flood-fills the bright screen area from a seed point, then takes extreme
// points along the diagonals as the quad corners (TL, TR, BR, BL).
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');

const MOBILE = process.argv.includes('--mobile');
const V2 = process.argv.includes('--v2');
const SCREENS = V2 ? [
  { id: 'in-display', file: 'work/in_scene_raw.png', seed: [2429, 1043] },
  { id: 'post-monitor', file: 'work/post_scene_raw.png', seed: [2682, 968] },
  { id: 'pre-laptop', file: 'work/pre_scene_raw.png', seed: [2682, 1043] },
  { id: 'in-display@m', file: 'work/in_scene_mobile_raw.png', seed: [1080, 1620] },
  { id: 'post-monitor@m', file: 'work/post_scene_mobile_raw.png', seed: [1180, 2220] },
  { id: 'pre-laptop@m', file: 'work/pre_scene_mobile_raw.png', seed: [1080, 2130] },
] : MOBILE ? [
  { id: 's0-display@m', file: 'work/s0_scene_mobile_raw.png', seed: [1192, 2131] },
  { id: 's1-laptop@m', file: 'work/s1_scene_mobile_raw.png', seed: [1535, 2667] },
  { id: 's2-tablet@m', file: 'work/s2_scene_mobile_raw.png', seed: [596, 3069] },
  { id: 's3-display@m', file: 'work/s3_scene_mobile_raw.png', seed: [1200, 1600] },
  { id: 's4-phone@m', file: 'work/s4_scene_mobile_raw.png', seed: [1505, 2608] },
  { id: 's5-monitor@m', file: 'work/s5_scene_mobile_raw.png', seed: [1600, 2500] },
  { id: 's5-laptop@m', file: 'work/s5_scene_mobile_raw.png', seed: [969, 2667] },
] : [
  { id: 's0-display', file: 'work/s0_scene_raw.png', seed: [3189, 1267] },
  { id: 's1-laptop', file: 'work/s1_scene_raw.png', seed: [3174, 1252] },
  { id: 's2-tablet', file: 'work/s2_scene_raw.png', seed: [2012, 1505] },
  { id: 's3-display', file: 'work/s3_scene_raw.png', seed: [2450, 800] },
  { id: 's4-phone', file: 'work/s4_scene_raw.png', seed: [1880, 1480] },
  { id: 's5-monitor', file: 'work/s5_scene_raw.png', seed: [3100, 1050] },
  { id: 's5-laptop', file: 'work/s5_scene_raw.png', seed: [2317, 1222] },
];

const cache = new Map();
async function load(file) {
  if (!cache.has(file)) cache.set(file, await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true }));
  return cache.get(file);
}

const out = {};
for (const s of SCREENS) {
  const { data, info } = await load(s.file);
  const W = info.width, H = info.height;
  const seedLum = data[s.seed[1] * W + s.seed[0]];
  const thr = seedLum - 35;
  const seen = new Uint8Array(W * H);
  const stack = [s.seed[1] * W + s.seed[0]];
  seen[stack[0]] = 1;
  let n = 0, tl = null, tr = null, br = null, bl = null;
  while (stack.length) {
    const i = stack.pop(); n++;
    const x = i % W, y = (i / W) | 0;
    if (!tl || x + y < tl[0] + tl[1]) tl = [x, y];
    if (!br || x + y > br[0] + br[1]) br = [x, y];
    if (!tr || x - y > tr[0] - tr[1]) tr = [x, y];
    if (!bl || x - y < bl[0] - bl[1]) bl = [x, y];
    for (const j of [i - 1, i + 1, i - W, i + W]) {
      if (j < 0 || j >= W * H || seen[j]) continue;
      if (Math.abs((j % W) - x) > 1) continue;
      if (data[j] >= thr) { seen[j] = 1; stack.push(j); }
    }
  }
  out[s.id] = { file: s.file, seedLum, area: n, quad: [tl, tr, br, bl] };
  console.log(s.id.padEnd(11), 'seedLum', seedLum, 'area', n, 'TL', tl, 'TR', tr, 'BR', br, 'BL', bl);
}
fs.writeFileSync(V2 ? 'work/previews/quads-v2-raw.json' : MOBILE ? 'work/previews/quads-mobile-raw.json' : 'work/previews/quads-raw.json', JSON.stringify(out, null, 2));
