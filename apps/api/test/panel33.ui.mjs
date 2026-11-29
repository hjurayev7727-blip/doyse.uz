// Doyse v33 — C2 panel (ustoz/admin) UI sinovi va skrinshotlar: headless Chrome (CDP, kutubxonasiz).
// node test/panel33.ui.mjs [port]   (oldindan: test/reset.sh; wrangler dev --local --port <port>; .dev.vars TG_API — soxta, xabar chiqmaydi)
// To'liq seminar: konstruktor → «Lobbini ochish» → lobbi (QR, kirish so'rovi) → pult (Keyingi / Javobni ochish, javob bermaganlar, 👀) → yakun → dars hisoboti.
// Skrinshotlar: dizayn/v33/c2/<rol>-<tab>-<390|1280>-<light|dark>.png. CHROME= — Chrome yo'li (standart: macOS).
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
const PORT = process.argv[2] || '8787',
  BASE = 'http://127.0.0.1:' + PORT + '/api',
  O = 'http://127.0.0.1:' + (Number(PORT) + 1); // O — site/ + /api proksi (test/devserver.mjs kabi)
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = decodeURIComponent(new URL('../../web/dizayn/v33/c2/', import.meta.url).pathname);
fs.mkdirSync(OUT, { recursive: true });
const VARS = Object.fromEntries(
  fs
    .readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8')
    .split('\n')
    .filter(l => /^\w+=/.test(l))
    .map(l => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()]),
);
let pass = 0;
const fails = [],
  errs = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
function initData(user) {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify(user),
  });
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  p.set(
    'hash',
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(VARS.BOT_TOKEN).digest()).update(dcs).digest('hex'),
  );
  return p.toString();
}
// soxta Telegram API (bot xabarlari shu yerga)
const http = await import('node:http');
const tgSrv = http.createServer((q, s) => {
  q.resume();
  q.on('end', () => {
    s.writeHead(200, { 'content-type': 'application/json' });
    s.end('{"ok":true,"result":{"message_id":1}}');
  });
});
await new Promise(r =>
  tgSrv.listen(Number(new URL(VARS.TG_API || 'http://127.0.0.1:9913').port), '127.0.0.1', r),
).catch(() => {});

// site/ fayllari + /api (HTTP va WebSocket) → wrangler dev
const net = await import('node:net'),
  path = await import('node:path'),
  SITE = process.env.SITE || decodeURIComponent(new URL('../../web/site', import.meta.url).pathname);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};
const CSP = (await import('./csp.mjs')).cspFor(SITE);
const web = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/api')) {
    const b = [];
    req.on('data', c => b.push(c));
    req.on('end', () => {
      const p = http.request(
        {
          host: '127.0.0.1',
          port: PORT,
          path: req.url,
          method: req.method,
          headers: { ...req.headers, host: '127.0.0.1:' + PORT, origin: 'https://doyse.uz' },
        },
        r => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      p.on('error', () => {
        res.writeHead(502);
        res.end();
      });
      p.end(Buffer.concat(b));
    });
    return;
  }
  let f = u.pathname === '/' ? '/index.html' : u.pathname;
  if (!path.extname(f)) f += '.html';
  f = path.join(SITE, f);
  if (!f.startsWith(SITE) || !fs.existsSync(f)) {
    res.writeHead(404);
    return res.end('nf');
  }
  const csp = path.extname(f) === '.html' && CSP(u.pathname); // 17.11: prod CSP — inline handler bloklansa test yiqiladi
  res.writeHead(200, {
    'content-type': MIME[path.extname(f)] || 'application/octet-stream',
    'cache-control': 'no-store',
    ...(csp ? { 'content-security-policy': csp } : {}),
  });
  fs.createReadStream(f).pipe(res);
});
web.on('upgrade', (req, sock, head) => {
  const up = net.connect(Number(PORT), '127.0.0.1', () => {
    const h = Object.entries({ ...req.headers, host: '127.0.0.1:' + PORT, origin: 'https://doyse.uz' })
      .map(([k, v]) => k + ': ' + v)
      .join('\r\n');
    up.write(`GET ${req.url} HTTP/1.1\r\n${h}\r\n\r\n`);
    if (head?.length) up.write(head);
    up.pipe(sock);
    sock.pipe(up);
  });
  up.on('error', () => sock.destroy());
  sock.on('error', () => up.destroy());
});
await new Promise(r => web.listen(Number(PORT) + 1, '127.0.0.1', r));

/* ---------- minimal CDP ---------- */
const DP = 9300 + Math.floor(Math.random() * 400),
  UD = fs.mkdtempSync('/tmp/c2chrome-');
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--remote-debugging-port=' + DP,
    '--user-data-dir=' + UD,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--font-render-hinting=none',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
let wsUrl;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    wsUrl = (await (await fetch('http://127.0.0.1:' + DP + '/json/version')).json()).webSocketDebuggerUrl;
  } catch {
    await sleep(250);
  }
}
const ws = new WebSocket(wsUrl);
await new Promise(r => (ws.onopen = r));
let mid = 0;
const pend = new Map(),
  evs = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) {
    const [res, rej] = pend.get(m.id);
    pend.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result);
  } else if (m.method) {
    evs.push(m);
    if (m.method === 'Runtime.exceptionThrown')
      errs.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
      errs.push('console: ' + m.params.args.map(x => x.value || x.description).join(' '));
  }
};
const cdp = (method, params = {}, sessionId) =>
  new Promise((res, rej) => {
    const id = ++mid;
    pend.set(id, [res, rej]);
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
async function page() {
  const { browserContextId } = await cdp('Target.createBrowserContext');
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId: S } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const P = { S, w: 390, h: 844, dark: 0 };
  await cdp('Page.enable', {}, S);
  await cdp('Runtime.enable', {}, S);
  await cdp(
    'Page.addScriptToEvaluateOnNewDocument',
    {
      source: `document.addEventListener('securitypolicyviolation',e=>console.error('CSP buzildi: '+e.violatedDirective+' '+(e.sourceFile||'')+':'+e.lineNumber+' '+(e.sample||'')))`,
    },
    S,
  ); // 17.11
  P.size = async (w, h, mob) => {
    P.w = w;
    P.h = h;
    await cdp(
      'Emulation.setDeviceMetricsOverride',
      { width: w, height: h, deviceScaleFactor: mob ? 2 : 1, mobile: !!mob },
      S,
    );
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: !!mob }, S);
  };
  P.theme = async d => {
    P.dark = d;
    await cdp(
      'Emulation.setEmulatedMedia',
      { features: [{ name: 'prefers-color-scheme', value: d ? 'dark' : 'light' }] },
      S,
    );
  };
  P.go = async url => {
    await cdp('Page.navigate', { url }, S);
    await P.wait('document.readyState==="complete"');
  };
  P.ev = async expr => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, S);
    if (r.exceptionDetails)
      throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  P.wait = async (expr, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      try {
        if (await P.ev('!!(' + expr + ')')) return true;
      } catch {}
      await sleep(150);
    }
    return false;
  };
  // matni bo'yicha bosish (eng ichki mos element)
  P.click = async (txt, sel = 'button,.chip,.tab,.li,.pr,.sa,.pb,a') =>
    P.ev(
      `(()=>{const L=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent!==null&&e.textContent.includes(${JSON.stringify(txt)}));const e=L.sort((a,b)=>a.textContent.length-b.textContent.length)[0];if(!e)return false;e.click();return true})()`,
    );
  P.idle = async () => {
    await P.wait('!document.querySelector("#view .sk")', 15000);
    await sleep(450);
  };
  P.shot = async name => {
    const h = await P.ev('Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)');
    await cdp(
      'Emulation.setDeviceMetricsOverride',
      { width: P.w, height: Math.min(Math.max(P.h, h), 6000), deviceScaleFactor: P.w < 700 ? 2 : 1, mobile: P.w < 700 },
      S,
    );
    await sleep(350);
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, S);
    fs.writeFileSync(OUT + name + '.png', Buffer.from(data, 'base64'));
    await cdp(
      'Emulation.setDeviceMetricsOverride',
      { width: P.w, height: P.h, deviceScaleFactor: P.w < 700 ? 2 : 1, mobile: P.w < 700 },
      S,
    );
  };
  return P;
}
async function asUser(tok, view) {
  const P = await page();
  await P.size(390, 844, 1);
  await P.theme(0);
  await P.go(O + '/panel');
  await P.ev(
    `localStorage.setItem('dyT_tok',JSON.stringify({t:${JSON.stringify(tok)},exp:Date.now()+36e5}));localStorage.setItem('dyT_pnView','"${view}"');sessionStorage.clear();1`,
  );
  await P.go(O + '/panel');
  await P.wait('document.getElementById("app").style.display===""');
  await P.idle();
  return P;
}

try {
  /* ---------- tayyorlov: ustoz, talabalar (Telegram), DHN ---------- */
  const AT = (await api({ a: 'login', pw: 'testparol1' })).tok,
    A = o => api({ tok: AT, ...o });
  await A({ a: 'dhn.setup' });
  ok(
    (await A({ a: 'tch.set', name: 'Rahimov Akmal', groups: ['103', 'DHN'], pw: 'ustozc2parol' })).ok,
    'ustoz yaratildi',
  );
  const TT = (await api({ a: 'login', pw: 'ustozc2parol' })).tok,
    T = o => api({ tok: TT, ...o });
  ok(!!TT, 'ustoz paroli bilan kirdi');
  const NM = [
    ['Abdullayeva Madina', 'BAYT'],
    ['Toshmatov Sardor', 'BAYT'],
    ['Karimova Nilufar', 'LOGOS'],
    ['Ergashev Javohir', 'LOGOS'],
    ['Rustamova Dilnoza', 'SIGMA'],
    ['Qodirov Aziz', 'SIGMA'],
  ];
  const base = 9100000 + Math.floor(Math.random() * 1e5) * 10,
    ST = [];
  const L103 = await A({ a: 'grp.link', gr: '103' });
  for (let i = 0; i < NM.length; i++) {
    await A({ a: 'roster.addOne', gr: '103', name: NM[i][0], team: NM[i][1] });
    await api({ a: 'tg.reg', init: initData({ id: base + i, first_name: 'S' }), name: NM[i][0] });
    const j = await api({ a: 'tg.join', init: initData({ id: base + i, first_name: 'S' }), code: L103.code });
    const au = await api({ a: 'tg.auth', init: initData({ id: base + i, first_name: 'S' }) });
    ST.push({ n: NM[i][0], t: NM[i][1], stok: au.stok, sid: 'c2sid' + i + 'xxxxxxxxxxxx' });
    if (!j.ok) fails.push('tg.join ' + NM[i][0] + ' ' + JSON.stringify(j));
  }
  ok(
    ST.every(s => s.stok),
    'JH talabalari (103)',
    ST.map(s => !!s.stok),
  );
  // havola so'rovi (Guruhim → So'rovlar): ro'yxatda yo'q talaba
  await api({ a: 'tg.reg', init: initData({ id: base + 50, first_name: 'Y' }), name: 'Yo‘ldosheva Kamola' });
  await api({ a: 'tg.join', init: initData({ id: base + 50, first_name: 'Y' }), code: L103.code });
  const DS = [];
  for (let i = 0; i < 3; i++) {
    const r = await api({
      a: 'tg.reg',
      init: initData({ id: base + 70 + i, first_name: 'D' }),
      gr: 'DHN',
      name: ['Islomov Shahzod', 'Saidova Gulnoza', 'Hamidova Zarina'][i],
    });
    DS.push({ stok: r.stok, n: r.name, sid: 'c2dsid' + i + 'xxxxxxxxxx' });
  }
  ok(
    DS.every(s => s.stok),
    'DHN talabalari',
  );

  // avvalgi (yakunlangan) seminar — xarita, jurnal va vazifa uchun ma'lumot (API orqali)
  {
    const r = await T({
      a: 'ses.open',
      gr: '103',
      mid: 'm02',
      plan: [
        { k: 'a', n: 3 },
        { k: 'z', n: 1 },
      ],
      drv: 1,
    });
    const R = r.room;
    for (const s of ST) await api({ a: 'join', room: R, sid: s.sid, stok: s.stok, name: s.n, team: s.t });
    for (let k = 0; k < 30; k++) {
      const st = await api({ a: 'st', room: R });
      if (st.ph === 'q' && !st.reveal && st.q)
        for (const [i, s] of ST.entries())
          if (i < 5) await api({ a: 'ans', room: R, sid: s.sid, q: st.q.id, v: (i + k) % 2 });
      const c = await T({ a: 'ses.cmd', room: R, c: 'next' });
      if (!c.ok || c.st?.ended) break;
    }
    const e = await T({ a: 'ses.cmd', room: R, c: 'end' });
    ok(true, 'avvalgi seminar');
  }

  /* ---------- USTOZ: Bugun, konstruktor ---------- */
  const P = await asUser(TT, 't');
  ok(
    (await P.ev('document.querySelectorAll("#tabs .tab").length')) === 5,
    'ustoz: 5 tab',
    await P.ev('location.href+" | "+document.body.innerText.slice(0,300)'),
  );
  ok(
    (await P.ev('document.getElementById("tabs").textContent')).replace(/\d/g, '') ===
      'BugunSeminarGuruhimJurnalVazifa',
    'ustoz tablari',
    await P.ev('document.getElementById("tabs").textContent'),
  );
  ok((await P.ev('document.querySelectorAll("#roles button").length')) === 2, 'ustoz: Talaba · Ustoz');
  ok(await P.ev('/Bir bosishda/.test(document.body.textContent)'), 'Bugun: bir bosishda seminar kartasi');
  await P.click('Seminar', '.tab');
  await P.idle();
  ok(await P.ev('/Seminar konstruktori/.test(document.body.textContent)'), 'Seminar: konstruktor');
  await P.click('Klassik', '.chip');
  await sleep(300);
  const n0 = await P.ev('document.querySelectorAll("#stg .stg").length');
  ok(
    n0 >= 3 && (await P.ev('document.querySelector("#stg .stg:last-child").classList.contains("fix")')),
    'Klassik: bosqichlar, Verdikt qulflangan oxirida',
    n0,
  );
  await P.ev('document.querySelector("#stg .stg .stp button:last-child").click()');
  await sleep(200);
  const plus = await P.ev('document.querySelector("#stg .stg .stp b").textContent');
  ok(Number(plus) > 0, '+ tugmasi', plus);
  // sudrab joylash (pointer hodisalari): 1-bosqichni 2-o'ringa
  const k0 = await P.ev(
    '[...document.querySelectorAll("#stg .stg .t1")].map(e=>e.textContent.replace(/^\\d+\\. /,"")).join("|")',
  );
  await P.ev(`(()=>{const h=document.querySelector('#stg .stg .hd'),r=h.getBoundingClientRect(),n=document.querySelectorAll('#stg .stg')[1].getBoundingClientRect(),o={bubbles:true,pointerId:1,clientX:r.x+5,clientY:r.y+10};
   h.dispatchEvent(new PointerEvent('pointerdown',o));h.onpointermove(new PointerEvent('pointermove',{...o,clientY:n.y+n.height*0.9}));h.onpointermove(new PointerEvent('pointermove',{...o,clientY:n.y+n.height*0.95}));h.onpointerup(new PointerEvent('pointerup',o));return 1})()`);
  await sleep(200);
  const k1 = await P.ev(
    '[...document.querySelectorAll("#stg .stg .t1")].map(e=>e.textContent.replace(/^\\d+\\. /,"")).join("|")',
  );
  ok(
    k0.split('|')[0] === k1.split('|')[1] && k0.split('|')[1] === k1.split('|')[0],
    'sudrab joylash: tartib almashdi',
    [k0, k1],
  );
  await P.ev('document.querySelector("#stg .rmx").click()');
  await sleep(400);
  await P.click('Bosqich qo‘shish');
  await sleep(350);
  ok(await P.ev('document.getElementById("sheet").classList.contains("open")'), 'bosqich qo‘shish varag‘i');
  await P.click('Juftlash', '.sa');
  await sleep(350);
  ok(/Juftlash/.test(await P.ev('document.getElementById("stg").textContent')), 'Juftlash qo‘shildi');
  // light/dark, 390/1280 — barcha ustoz tablari
  for (const [w, h, mob] of [
    [390, 844, 1],
    [1280, 800, 0],
  ])
    for (const d of [0, 1]) {
      await P.size(w, h, mob);
      await P.theme(d);
      for (const t of ['Bugun', 'Seminar', 'Guruhim', 'Jurnal', 'Vazifa']) {
        await P.click(t, '.tab');
        await P.idle();
        await P.shot('ustoz-' + t.toLowerCase() + '-' + w + '-' + (d ? 'dark' : 'light'));
      }
    }
  await P.size(390, 844, 1);
  await P.theme(0);
  ok(
    /So‘rovlar/.test(
      await (async () => {
        await P.click('Guruhim', '.tab');
        await P.idle();
        return P.ev('document.body.textContent');
      })(),
    ),
    'Guruhim: havola so‘rovi ko‘rinadi',
  );
  await P.click('Jurnal', '.tab');
  await P.idle();
  ok(
    await P.ev('!!document.querySelector(".tbl")&&!!document.querySelector(".hm")'),
    'Jurnal: jadval + zaif mavzular xaritasi',
  );
  await P.click('Vazifa', '.tab');
  await P.idle();
  ok(/Joriy vazifalar/.test(await P.ev('document.body.textContent')), 'Vazifa tabi');
  await P.click('Guruhga berish');
  await sleep(1200);
  ok(
    /vazifa allaqachon|Vazifa \d+ talabaga|javob bergan talaba/.test(await P.ev('document.body.textContent')),
    'Vazifa: hw.make (ustoz huquqi)',
    await P.ev(
      'document.getElementById("toast").textContent+"|"+document.getElementById("sheet").textContent.slice(0,80)',
    ),
  );
  await P.ev('closeSh&&closeSh(false)');

  /* ---------- USTOZ: to'liq seminar (UI) ---------- */
  await P.click('Seminar', '.tab');
  await P.idle();
  await P.click('Tezkor', '.chip');
  await sleep(250);
  await P.click('Lobbini ochish');
  ok(
    await P.wait(
      '/Lobbi/.test(document.getElementById("view").textContent)&&!!document.querySelector("#lqr img,#lqr canvas")',
      20000,
    ),
    'lobbi ochildi (QR)',
  );
  const room = await P.ev('SEM.room');
  ok(/^[A-Z0-9]{5}$/.test(room), 'xona kodi', room);
  for (const s of ST.slice(0, 5)) await api({ a: 'join', room, sid: s.sid, stok: s.stok, name: s.n, team: s.t });
  // ro'yxatda yo'q talaba — lobbida kutadi
  await api({ a: 'tg.reg', init: initData({ id: base + 60, first_name: 'M' }), name: 'Mirzayev Otabek' });
  const g6 = await api({ a: 'tg.auth', init: initData({ id: base + 60, first_name: 'M' }) });
  const pj = await api({
    a: 'join',
    room,
    sid: 'c2pendxxxxxxxxxxxx',
    stok: g6.stok,
    name: 'Mirzayev Otabek',
    team: 'BAYT',
  });
  ok(pj.err === 'pend', 'mehmon kutmoqda', pj);
  ok(
    await P.wait(
      '/Mirzayev Otabek/.test(document.getElementById("view").textContent)&&/5<\\/span> kirdi|>5</.test(document.getElementById("view").innerHTML)',
      12000,
    ),
    'lobbi: kirganlar soni va kutayotgan (jonli yangilanish)',
  );
  await P.idle();
  await P.shot('ustoz-lobbi-390-light');
  await P.click('Bugungi seminarga');
  ok(
    await P.wait('!/Mirzayev Otabek/.test(document.getElementById("view").textContent)', 8000),
    'ses.approve (Bugungi seminarga)',
  );
  await P.click('Seminarni boshlash');
  ok(await P.wait('/Javob bermaganlar/.test(document.getElementById("view").textContent)', 15000), 'pult: 1-savol');
  const s1 = await api({ a: 'st', room });
  for (const s of ST.slice(0, 3)) await api({ a: 'ans', room, sid: s.sid, q: s1.q.id, v: 0 });
  ok(
    await P.wait('document.getElementById("pans")&&document.getElementById("pans").textContent==="3"', 8000),
    'pult: javob berganlar soni jonli (ba)',
    await P.ev('(document.getElementById("pans")||{}).textContent'),
  );
  await api({ a: 'exit', room, sid: ST[4].sid, q: s1.open });
  ok(
    await P.wait('/Ilovadan chiqqanlar/.test(document.getElementById("view").textContent)', 8000),
    'pult: ilovadan chiqqanlar',
  );
  await P.idle();
  await P.shot('ustoz-pult-390-light');
  await P.theme(1);
  await sleep(300);
  await P.shot('ustoz-pult-390-dark');
  await P.theme(0);
  await P.ev('document.querySelector(".nch button").click()');
  ok(
    await P.wait('/yuborildi|ilovada emas/.test(document.getElementById("toast").textContent)', 5000),
    '👀 kuzatyapti signali',
    await P.ev('document.getElementById("toast").textContent'),
  );
  await P.click('Javobni ochish', '.pb');
  ok(await P.wait('/👁 ochiq/.test(document.getElementById("view").textContent)', 8000), 'pult: javob ochildi');
  await P.click('Keyingi', '.pb');
  ok(await P.wait('/2-savol/.test(document.getElementById("view").textContent)', 8000), 'pult: keyingi savol');
  await P.click('Pauza', '.pb');
  ok(await P.wait('/Pauza/.test(document.querySelector("#view .chip.gold")?.textContent||"")', 6000), 'pauza');
  await P.click('Davom', '.pb');
  await sleep(500);
  await P.click('Effektlar', '.li');
  await P.ev('document.querySelector("#view .tg").click()');
  ok(await P.wait('/🔇/.test(document.querySelector(".pstat").textContent)', 6000), 'effektlar o‘chdi (ses.cmd snd)');
  // ekran «uxladi»: sahifa yopiladi, server o'zi davom etadi; qayta ochilganda pult tiklanadi
  const before = (await api({ a: 'st', room })).qi;
  await P.go(O + '/panel');
  await P.wait('document.getElementById("app").style.display===""');
  await P.click('Seminar', '.tab');
  ok(
    await P.wait('/Javob bermaganlar|Bosqich yakuni/.test(document.getElementById("view").textContent)', 15000),
    'qayta ochildi → pult tiklandi (sessionStorage + ses.pult)',
  );
  await P.click('Seminarni yakunlash');
  await sleep(350);
  await P.click('Yakunlash', '#sheet button');
  ok(await P.wait('/Dars hisoboti/.test(document.getElementById("view").textContent)', 20000), 'yakun → dars hisoboti');
  await P.idle();
  await P.shot('ustoz-hisobot-390-light');
  await P.theme(1);
  await sleep(300);
  await P.shot('ustoz-hisobot-390-dark');
  await P.theme(0);
  ok(
    /davomat/.test(await P.ev('document.getElementById("view").textContent')) &&
      /Telegram’ga yuborildi/.test(await P.ev('document.getElementById("view").textContent')),
    'hisobot: davomat, Telegram',
  );
  if ((await P.click('Maqtash')) || (await P.click('Eslatish'))) {
    ok(
      await P.wait('document.getElementById("ndT")&&document.getElementById("ndT").value.length>10', 8000),
      'maqtov: tayyor matn (dry)',
    );
    await P.shot('ustoz-maqtov-390-light');
    await P.click('Yuborish', '#sheet button');
    ok(
      await P.wait('/Yuborildi|limit|6 soat/.test(document.getElementById("toast").textContent)', 6000),
      'maqtov: yuborildi yoki limit xabari',
      await P.ev('document.getElementById("toast").textContent'),
    );
  } else fails.push('Maqtash tugmasi yo‘q');
  // doska: Telegram'siz zaxira (havola/kod) — dk.qr → dk.pair {scan}
  const q = await api({ a: 'dk.qr', dev: 'c2devxxxxxxxxxxxxxxxxxxxxxxxxxx' });
  await P.click('Seminar', '.tab');
  await P.idle();
  await P.click('Yangi seminar');
  await P.idle();
  await P.click('Doskani ulash');
  await sleep(350);
  await P.ev(`document.getElementById('dkC').value=${JSON.stringify(q.q)};1`);
  await P.click('Ulash', '#sheet button');
  ok(
    await P.wait('/ulandi/.test(document.getElementById("sheet").textContent)', 8000),
    'doska QR havolasi bilan ulandi',
  );
  await P.shot('ustoz-doska-ulandi-390-light');
  await P.ev('closeSh()');
  // rol: Talaba → «Talaba ko'zi bilan» varag'i
  await P.click('Talaba', '#roles button');
  await sleep(350);
  ok(/Talaba sifatida/.test(await P.ev('document.getElementById("sheet").textContent')), 'rol: Talaba varag‘i');
  await P.ev('closeSh()');

  /* ---------- ADMIN ---------- */
  await api({ a: 'pay.new', stok: ST[0].stok, method: 'manual', days: 30 }).catch(() => {});
  const Q = await asUser(AT, 'a');
  ok(
    (await Q.ev('document.getElementById("tabs").textContent')).replace(/\d/g, '') === 'BugunPulOdamlarKontentYana',
    'admin tablari',
    await Q.ev('document.getElementById("tabs").textContent'),
  );
  ok((await Q.ev('document.querySelectorAll("#roles button").length')) === 3, 'admin: Talaba · Ustoz · Admin');
  for (const [w, h, mob] of [
    [390, 844, 1],
    [1280, 800, 0],
  ])
    for (const d of [0, 1]) {
      await Q.size(w, h, mob);
      await Q.theme(d);
      for (const t of ['Bugun', 'Pul', 'Odamlar', 'Kontent', 'Yana']) {
        await Q.click(t, '.tab');
        await Q.idle();
        await Q.shot('admin-' + t.toLowerCase() + '-' + w + '-' + (d ? 'dark' : 'light'));
      }
    }
  await Q.size(390, 844, 1);
  await Q.theme(0);
  await Q.click('Yana', '.tab');
  await Q.idle();
  ok(
    (await Q.ev('document.querySelectorAll("#view .card")[0].querySelectorAll(".li").length')) === 5,
    'Yana: aynan 5 ta',
  );
  await Q.click('Texnik');
  await sleep(400);
  ok(await Q.ev('document.querySelector(".collapse").classList.contains("open")'), 'Texnik ochildi');
  await Q.shot('admin-yana-texnik-390-light');
  await Q.click('Odamlar', '.tab');
  await Q.idle();
  await Q.click('103-guruh', '.chip');
  await Q.idle();
  await Q.ev('document.querySelector("#plist .ib").click()');
  ok(
    await Q.wait(
      'document.getElementById("sheet").classList.contains("open")&&/Premium berish/.test(document.getElementById("sheet").textContent)',
      8000,
    ),
    'Odamlar: «⋯» varag‘i',
  );
  await Q.shot('admin-odamlar-varaq-390-light');
  await Q.ev('closeSh()');
  await Q.click('Ustozlar', '.seg button');
  await Q.idle();
  ok(/Rahimov Akmal/.test(await Q.ev('document.getElementById("view").textContent')), 'Odamlar: Ustozlar');
  await Q.click('Guruhlar', '.seg button');
  await Q.idle();
  ok(/103-guruh/.test(await Q.ev('document.getElementById("view").textContent')), 'Odamlar: Guruhlar');
  await Q.click('Ustoz', '#roles button');
  await Q.idle();
  ok(
    (await Q.ev('document.getElementById("tabs").textContent')).replace(/\d/g, '') ===
      'BugunSeminarGuruhimJurnalVazifa',
    'admin → Ustoz ko‘rinishi',
  );
} catch (e) {
  fails.push('XATO: ' + (e.stack || e));
} finally {
  try {
    chrome.kill();
  } catch {}
  tgSrv.close();
  web.close();
}
errs.filter(Boolean).forEach(e => {
  fails.push('JS xato: ' + String(e).slice(0, 200));
});
console.log(`panel33 UI: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
