import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const c = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
await c.addInitScript(() => localStorage.setItem('dy_web', 'T1'));
const p = await c.newPage();
for (const x of process.argv.slice(2)) {
  await p.goto('http://127.0.0.1:5190/jonli/71' + x + '000', { waitUntil: 'networkidle' });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: '/tmp/tel64-' + x + '.png' });
}
await b.close();
