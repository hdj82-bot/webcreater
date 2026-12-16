// Contact sheet of review captures: node tools/sheet.mjs out.jpg cols tileWidth img1 img2 ...
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const sharp = require('sharp');
const [out, colsS, twS, ...files] = process.argv.slice(2);
const cols = Number(colsS), tw = Number(twS);
const meta = await sharp(files[0]).metadata();
const th = Math.round((meta.height * tw) / meta.width), gap = 10;
const comps = [];
for (let i = 0; i < files.length; i++) comps.push({ input: await sharp(files[i]).resize(tw, th).toBuffer(), left: (i % cols) * (tw + gap), top: Math.floor(i / cols) * (th + gap) });
const rows = Math.ceil(files.length / cols);
await sharp({ create: { width: cols * (tw + gap) - gap, height: rows * (th + gap) - gap, channels: 3, background: '#ffffff' } }).composite(comps).jpeg({ quality: 86 }).toFile(out);
console.log('wrote', out);
