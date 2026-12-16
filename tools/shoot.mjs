// Quick review captures: node tools/shoot.mjs <width>x<height> p1,p2,... [out-prefix]
import { createRequire } from 'node:module';
import os from 'node:os';
const require = createRequire(os.homedir() + '/.claude/skills/nano-banana-parallax/scripts/package.json');
const { chromium } = require('playwright');
const [size, ps, prefix = 'shot'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
for (const p of ps.split(',')) {
  await page.goto(`http://127.0.0.1:8124/?screenshot=1&p=${p}`);
  await page.waitForSelector('#screenshot-ready', { state: 'attached', timeout: 45000 });
  const out = `work/previews/${prefix}_${size}_p${p}.png`;
  await page.screenshot({ path: out });
  console.log('shot', out);
}
if (errors.length) console.log('page errors:', [...new Set(errors)].join(' | '));
await browser.close();
