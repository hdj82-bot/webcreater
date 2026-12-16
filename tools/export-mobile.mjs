// Export the 9:16 mobile scene plates: node tools/export-mobile.mjs s0 in post pre cycle
// work/<id>_scene_mobile_raw.png -> assets/layers/<id>-scene-mobile.webp (2160x3840)
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');
for (const id of process.argv.slice(2)) {
  const out = `assets/layers/${id}-scene-mobile.webp`;
  await sharp(`work/${id}_scene_mobile_raw.png`).removeAlpha().resize(2160, 3840, { fit: 'fill' }).webp({ quality: 82, effort: 4 }).toFile(out);
  console.log('exported', out);
}
