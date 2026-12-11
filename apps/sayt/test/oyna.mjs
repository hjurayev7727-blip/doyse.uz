// Dvigatel oynalari tekshiruvi (N2/N4): node test/oyna.mjs /oyna/oyin/blits ... — iframe ichidagi eski sahifa matni va skrinshot (/tmp)
import { chromium } from 'playwright-core';
const Y = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const [w, hh, nom] of [[1440, 900, 'k'], [390, 844, 't']]) {
  const ctx = await b.newContext({ viewport: { width: w, height: hh } });
  await ctx.addInitScript(() => localStorage.setItem('dy_web', 'SOXTA'));
  const p = await ctx.newPage();
  for (const y of Y) {
    await p.goto('http://localhost:5173' + y);
    await p.waitForTimeout(3000);
    const fr = p.frames()[1];
    const t = fr ? await fr.evaluate(() => (document.querySelector('#vw')?.innerText || '').replace(/\s+/g, ' ').slice(0, 100)).catch(e => 'X ' + e.message) : '(iframe yo‘q)';
    console.log(nom, y.padEnd(32), '|', t);
    await p.screenshot({ path: `/tmp/oyna-${nom}-${y.replace(/\W/g, '_')}.png` });
  }
}
await b.close();
