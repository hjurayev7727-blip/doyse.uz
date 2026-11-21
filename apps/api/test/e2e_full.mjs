// DOYSE v9 — to'liq sikl E2E (WebSocket bilan): 5 bosqich, ovoz, yakun, liga, arxiv, talaba bo'limlari, yakka mashq
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const SITE = new URL('../site', import.meta.url).pathname,
  API = 'http://127.0.0.1:8787/api',
  PW = 'testparol1';
const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
};
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const SF = process.env.NOWS ? 1.8 : 1; // WebSocketsiz rejimda kutish uzoqroq
const sleep = ms => new Promise(r => setTimeout(r, ms * SF));
const apiErr = [],
  errs = [];
let stHttp = 0,
  wsOpen = 0;
const EXPECT = new Set(['auth']);
import { ready, stats, close } from './devserver.mjs';
await ready;
const ORIG = 'http://127.0.0.1:8788';
async function wire(ctx, tag) {
  ctx.on('response', async r => {
    const u = r.url();
    if (!u.includes('/api') || r.request().method() !== 'POST') return;
    try {
      const j = await r.json();
      let a = '';
      try {
        a = JSON.parse(r.request().postData() || '{}').a;
      } catch {}
      if (j && j.err && !EXPECT.has(j.err)) apiErr.push(tag + ' ' + a + ' -> ' + j.err);
    } catch {}
  });
}
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
async function mk(tag, mobile) {
  const ctx = await browser.newContext({
    serviceWorkers: 'block',
    ...(mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1440, height: 900 } }),
  });
  await wire(ctx, tag);
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(tag + ': ' + e.message));
  pg.on('console', m => {
    if (m.type() === 'error' && !/favicon|404|WebSocket connection/.test(m.text()))
      errs.push(tag + ' console: ' + m.text());
  });
  pg.on('dialog', d => d.accept());
  return pg;
}
// shtab
const T = await mk('shtab');
await T.goto(ORIG + '/#panel');
await T.waitForURL(/shtab/);
await T.waitForSelector('#pinIn', { state: 'visible' });
await T.fill('#pinIn', PW);
await T.click('#pinBtn');
await T.waitForFunction(() => document.getElementById('pinGate').style.display === 'none', null, { timeout: 20000 });
await T.click('text=Sessiya');
await T.click('#selGr .pill:has-text("105")');
await T.evaluate(() => {
  const b = buildStages;
  buildStages = m => {
    const s = b(m);
    for (const k in s) s[k] = s[k].slice(0, 2);
    return s;
  };
});
await T.click('text=Lobbini ochish');
await T.waitForFunction(() => SES && SES.room, null, { timeout: 15000 });
const ROOM = await T.evaluate(() => SES.room);
// boshqa qurilmadagi shtab: ochiq seminarni davom ettirish
{
  const T2 = await mk('shtab2');
  await T2.goto(ORIG + '/#panel');
  await T2.waitForURL(/shtab/);
  await T2.waitForSelector('#pinIn', { state: 'visible' });
  await T2.fill('#pinIn', PW);
  await T2.click('#pinBtn');
  await T2.waitForFunction(() => document.getElementById('pinGate').style.display === 'none', null, { timeout: 20000 });
  const vis = await T2.evaluate(() => {
    const b = document.getElementById('liveBox');
    return b.style.display !== 'none' && b.textContent;
  });
  ok(vis && vis.includes(ROOM), "ochiq seminar qutisi ko'rinadi", vis);
  await T2.click('#liveBox button:has-text("Davom")');
  await sleep(800);
  ok(
    (await T2.evaluate(() => SES && SES.room)) === ROOM &&
      (await T2.evaluate(() => document.getElementById('liveBox').style.display)) === 'none',
    'seminar tiklandi',
  );
  await T2.context().close();
}
// talabalar
async function student(name, i) {
  const S = await mk(name, true);
  await S.goto(ORIG + '/talaba?room=' + ROOM);
  await S.waitForSelector('#obTm .pill', { timeout: 15000 });
  await S.click(`#obTm .pill >> nth=${i}`);
  await S.fill('#obName', name);
  await S.fill('#obPin', String(1000 + i * 111));
  await S.click('#obPickBtn');
  return S;
}
const SS = [await student('Ali Valiyev', 0), await student('Nodira Karimova', 1), await student('Bek Aliyev', 1)];
await sleep(4000);
ok(
  (await T.evaluate(() => SES.students.length)) === 3,
  'lobbida 3 talaba',
  await T.evaluate(() => SES.students.length),
);
async function ansStudent(S, k) {
  return S.evaluate(k => {
    const b = document.getElementById('lvQ');
    if (!b) return 'noq';
    const fr = b.querySelectorAll('.frag:not([disabled])');
    if (fr.length) {
      fr[k % fr.length].click();
      return 'err';
    }
    const num = b.querySelector('.numin:not([disabled])');
    if (num) {
      num.value = String(k + 1);
      b.querySelector('[data-send]').click();
      return 'num';
    }
    const o = b.querySelectorAll('.opt:not([disabled])');
    if (!o.length) return 'none';
    o[k % o.length].click();
    const s = b.querySelector('[data-send]');
    if (s) s.click();
    return 'opt';
  }, k);
}
const STG = ['a', 'b', 'c', 'd', 'z'];
for (let si = 0; si < 5; si++) {
  await T.evaluate(() => startStage());
  await sleep(300);
  let guard = 0;
  while ((await T.evaluate(() => SES.ph)) === 'q' && guard++ < 10) {
    const qid = await T.evaluate(() => curId());
    if (si === 0 && guard === 1) {
      // F5: savol muddatidan oldin ochilib ketmasligi kerak
      await T.reload();
      await T.waitForFunction(() => document.getElementById('pinGate').style.display === 'none', null, {
        timeout: 20000,
      });
      await sleep(1500);
      const rs = await T.evaluate(() => ({
        ph: SES && SES.ph,
        rv: SES && SES.revealed,
        t: document.getElementById('timerBig').textContent,
      }));
      ok(
        rs.ph === 'q' && rs.rv === false && /^\d+$/.test(rs.t),
        'F5 dan keyin savol ochilmagan, taymer davom etadi',
        rs,
      );
    }
    await sleep(2600);
    const kinds = [];
    for (let j = 0; j < SS.length; j++) kinds.push(await ansStudent(SS[j], j));
    ok(
      kinds.every(x => x !== 'noq' && x !== 'none'),
      `talabalar savolni ko'rdi ${STG[si]} ${qid}`,
      kinds,
    );
    await sleep(3000);
    const n = await T.evaluate(q => SES.answers.filter(a => a.q === q).length, qid);
    ok(n === 3, `shtab 3 javob ${qid}`, n);
    await T.evaluate(() => {
      if (!SES.revealed) reveal(true);
    });
    await sleep(2600);
    const rv = await SS[0].evaluate(() => !!(document.getElementById('lvQ') || {}).dataset?.rv);
    ok(rv, `talabada javob ochildi ${qid}`);
    await T.evaluate(() => nextLive());
    await sleep(300);
  }
  ok((await T.evaluate(() => SES.ph)) === 'se', 'bosqich yakuni ' + STG[si]);
  await sleep(2600);
  const txt = await SS[1].textContent('#clsLive');
  ok(/YAKUNLANDI/.test(txt), 'talabada bosqich yakuni ' + STG[si], txt.slice(0, 80));
  if (si < 4) await T.evaluate(() => seNext());
  else await T.evaluate(() => seNext());
}
// ovoz
ok((await T.evaluate(() => SES.ph)) === 'vote', 'ovoz ochildi');
await sleep(2600);
for (let j = 0; j < SS.length; j++) {
  const v = await SS[j].evaluate(j => {
    const b = document.querySelectorAll('#clsLive [data-v]');
    if (!b.length)
      return {
        lk: lastKey,
        ph: META.ph,
        J: JOINED,
        CR,
        txt: (document.getElementById('clsLive') || {}).textContent?.slice(0, 120),
      };
    b[j % b.length].click();
    return 'ok';
  }, j);
  ok(v === 'ok', 'ovoz tugmasi ' + j, v);
}
await sleep(3500);
ok((await T.evaluate(() => voteCounts().n)) === 3, 'shtab 3 ovoz', await T.evaluate(() => voteCounts()));
await T.evaluate(() => voteBtn());
await sleep(500);
await T.evaluate(() => voteBtn());
await sleep(1500);
await T.evaluate(() => addToLiga());
await sleep(2500);
await T.screenshot({ path: '/tmp/full_t_end.png' });
await sleep(1500);
for (const S of SS) {
  const t = await S.textContent('#clsLive');
  ok(/Seminar yakunlandi/.test(t), 'talabada yakun', t.slice(0, 60));
}
await SS[0].screenshot({ path: '/tmp/full_s_end.png' });
// server holati
const api = o => fetch(API, { method: 'POST', body: JSON.stringify(o) }).then(r => r.json());
const tok = await T.evaluate(() => TOK);
const pub = await api({ a: 'pub', gr: '105' });
ok(
  Object.keys(pub.cum || {}).length > 0 && pub.live === '' && pub.open.includes('m01'),
  'liga va ochiq missiya serverda',
  pub,
);
const ar = await api({ a: 'arch.list', tok });
ok(
  ar.list?.length >= 1 && ar.list[0].studs?.length === 3,
  'arxiv serverda',
  ar.list?.[0] && { s: ar.list[0].studs.length },
);
// shtab bo'limlari
for (const t of ['Arxiv', 'Liga', 'Guruhlar', 'Sessiya']) {
  await T.click(`text=${t}`).catch(e => fails.push('tab ' + t));
  await sleep(700);
}
// talaba bo'limlari + yakka mashq
const S = SS[0];
for (const v of ['jild', 'mist', 'stat', 'home']) {
  await S.evaluate(v => go(v), v);
  await sleep(900);
}
await S.screenshot({ path: '/tmp/full_s_stat.png' });
await S.evaluate(() => syncCfg(true));
await sleep(1500);
const nq = await S.evaluate(() => Object.keys(Q).length);
ok(nq > 0, 'yakka bank', nq);
await S.evaluate(() => startStage('m01', 'a'));
await sleep(500);
for (let i = 0; i < 12; i++) {
  const st = await S.evaluate(() => {
    const v = document.getElementById('play');
    return v && !v.classList.contains('hide');
  });
  if (!st) break;
  await S.evaluate(() => {
    const b = document.getElementById('play');
    const fr = b.querySelector('.frag:not([disabled])');
    if (fr) return fr.click();
    const num = b.querySelector('.numin:not([disabled])');
    if (num) {
      num.value = '1';
      return b.querySelector('[data-send]').click();
    }
    const o = b.querySelector('.opt:not([disabled])');
    if (o) {
      o.click();
      const s = b.querySelector('[data-send]:not(.hide)');
      if (s) s.click();
      return;
    }
    const nx = [...b.querySelectorAll('button')].find(x => /Keyingi|Davom|Yakun|Natija/.test(x.textContent));
    if (nx) nx.click();
  });
  await sleep(400);
  await S.evaluate(() => {
    const nx = [...document.querySelectorAll('#play button')].find(
      x => /Keyingi|Davom|Yakun|Natija/.test(x.textContent) && !x.disabled,
    );
    if (nx) nx.click();
  });
  await sleep(300);
}
await S.screenshot({ path: '/tmp/full_s_solo.png' });
// jamoa nomini o'zgartirish: liga ballari ko'chadi, talaba yangi nomga o'tadi
{
  const before = (await api({ a: 'pub', gr: '105' })).cum;
  const old = await SS[0].evaluate(() => ME.team);
  await T.click('text=Guruhlar');
  await sleep(600);
  const idx = await T.evaluate(o => GR['105'].teams.indexOf(o), old);
  await T.fill(`#tm_105_${idx}`, old + '-YANGI');
  await T.press(`#tm_105_${idx}`, 'Enter');
  await sleep(2500);
  const after = (await api({ a: 'pub', gr: '105' })).cum;
  ok(after[old + '-YANGI'] === before[old] && after[old] === undefined, "nom o'zgardi — liga ballari ko'chdi", {
    before,
    after,
  });
  await SS[0].evaluate(() => syncCfg());
  await sleep(1500);
  ok((await SS[0].evaluate(() => ME.team)) === old + '-YANGI', "talaba yangi jamoa nomiga o'tdi");
}
// ochiq qolgan xonani yopish
{
  const tok2 = await T.evaluate(() => TOK);
  const Qa = (await api({ a: 'bank.all', tok: tok2 })).bank.Q;
  const ids = Object.values(Qa)
    .filter(q => q.st === 'm02a')
    .slice(0, 3)
    .map(q => q.id);
  const o = await api({ a: 'ses.open', tok: tok2, gr: '104', mid: 'm02', stages: { a: ids } });
  ok(o.room, 'API xona 104');
  await T.evaluate(() => {
    SES = null;
    sv('ses6', null);
  });
  await T.reload();
  await T.waitForFunction(() => document.getElementById('pinGate').style.display === 'none', null, { timeout: 20000 });
  await T.waitForSelector('#liveBox button:has-text("Yopish")', { timeout: 10000 });
  await T.click('#liveBox button:has-text("Yopish")');
  await sleep(1500);
  ok(
    (await api({ a: 'teams', gr: '104' })).live === '' &&
      (await T.evaluate(() => document.getElementById('liveBox').style.display)) === 'none',
    'ochiq xona yopildi',
  );
}
wsOpen = stats.ws;
stHttp = stats.st;
if (process.env.NOWS) ok(stHttp > 20 && wsOpen === 0, "WebSocketsiz — zaxira so'rov rejimi ishladi", stHttp);
else {
  ok(wsOpen >= 4, 'WebSocket ulanishlari', wsOpen);
  ok(stHttp <= 8, "talabalar HTTP so'rov qilmadi (WebSocket ishladi)", stHttp);
}
ok(errs.length === 0, "JS xatolari yo'q", errs);
ok(apiErr.length === 0, "API xatolari yo'q", apiErr);
await browser.close();
console.log("HTTP st so'rovlari:", stHttp, ' WS ulanishlari:', wsOpen, ' jami API:', stats.api);
close();
console.log(`\nFULL E2E: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
