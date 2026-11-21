import { chromium } from 'playwright';
import { ready, close } from './devserver.mjs';
await ready;
const O = 'http://127.0.0.1:8788';
const errs = [];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
const T = await (
  await b.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 860 }, acceptDownloads: true })
).newPage();
T.on('pageerror', e => errs.push(e.message));
await T.goto(O + '/#panel');
await T.waitForURL(/shtab/);
await T.fill('#pinIn', 'testparol1');
await T.click('#pinBtn');
await T.waitForFunction(() => document.getElementById('pinGate').style.display === 'none', null, { timeout: 20000 });
await T.click('text=Server');
await T.waitForSelector('#srvBody table, #srvBody .grid', { timeout: 10000 });
await new Promise(r => setTimeout(r, 1200));
await T.screenshot({ path: '/tmp/ui_srv.png', fullPage: true });
const [dl] = await Promise.all([T.waitForEvent('download'), T.click('text=To‘liq zaxirani yuklab olish')]);
const p = await dl.path();
const fs = await import('node:fs');
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
console.log('zaxira:', d.app, d.kv.length, d.arch.length, d.prog.length, dl.suggestedFilename());
// fayldan tiklash
await T.setInputFiles('input[type=file]', p);
await T.waitForSelector('#uiWrap.on');
await T.screenshot({ path: '/tmp/ui_import.png' });
await T.click('#uaOk');
await T.waitForFunction(() => /Tiklandi|to‘xtadi/.test(document.getElementById('bkMsg').textContent), null, {
  timeout: 20000,
});
console.log('import:', await T.textContent('#bkMsg'));
await T.click('div.tab[title="Parolni o\'zgartirish"]');
await T.waitForSelector('#uiWrap.on');
await T.fill('#ua_old', 'x');
await T.click('#uaOk');
await T.screenshot({ path: '/tmp/ui_pw.png' });
console.log('pw err:', await T.textContent('#uaErr'));
await T.click('#uaNo');
await T.click('text=Guruhlar');
await new Promise(r => setTimeout(r, 500));
await T.screenshot({ path: '/tmp/ui_gr.png' });
const S = await (
  await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
).newPage();
S.on('pageerror', e => errs.push('S ' + e.message));
await S.goto(O + '/talaba');
await S.waitForSelector('#obGr .pill');
await S.click('#obGr .pill >> nth=0');
await S.waitForSelector('#obTm .pill');
await S.click('#obTm .pill >> nth=0');
await S.fill('#obName', 'Ali');
await S.click('#obPickBtn');
console.log('ob err:', await S.textContent('#obErr2'));
await S.screenshot({ path: '/tmp/ui_onb.png' });
await S.fill('#obName', 'Aliyev Vali');
await S.fill('#obPin', '4321');
await S.click('#obPickBtn');
await new Promise(r => setTimeout(r, 1500));
await S.evaluate(() => {
  try {
    introDone();
  } catch (e) {}
  go('stat');
});
await new Promise(r => setTimeout(r, 1500));
await S.screenshot({ path: '/tmp/ui_stat.png' });
console.log('errs', errs);
await b.close();
close();
