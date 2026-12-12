// Render each scene plate with its screen overlays to work/previews/sN_screens.png (4K)
// plus a 1600px preview and a committed 4K JPEG in previews/. sNm renders the 9:16 mobile plate. Serves the project over a local HTTP server so CSS masks load.
// Usage: node tools/render-screens.mjs [s0 s3 ...]
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const { chromium } = require('playwright');
const sharp = require('sharp');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' };
const root = process.cwd();
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/screens/screens.html`;

const ALL = ['s0', 's1', 's2', 's3', 's4', 's5', 's0m', 's1m', 's2m', 's3m', 's4m', 's5m'];
const scenes = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
fs.mkdirSync('previews', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 3840, height: 3840 } });
for (const s of scenes) {
  await page.goto(`${base}?scene=${s}`);
  await page.waitForSelector('body#ready', { timeout: 60000 });
  const out = `work/previews/${s}_screens.png`;
  await page.locator('#stage').screenshot({ path: out });
  await sharp(out).resize(s.endsWith('m') ? { height: 1600 } : { width: 1600 }).jpeg({ quality: 85 }).toFile(`work/previews/${s}_screens_small.jpg`);
  await sharp(out).jpeg({ quality: 92, mozjpeg: true }).toFile(`previews/${s}_screens.jpg`); // committed copy
  console.log('rendered', out);
}
await browser.close();
server.close();
