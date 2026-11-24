// Jonli seminar xonasi — to'liq sessiya simulyatsiyasi (25.11, docs/ESKI-YOPISH.md). Faqat ?sim=1 da; prod dist ga KIRMAYDI (shot-prep.sh).
// Soxta server: WebSocket (/ws) + HTTP (mock.js fetch) bir xil javob beradi. «Ustoz» ssenariysi holatlarni WS orqali yuboradi:
// 2 jamoa (BAYT — biz, LOGOS), jamoa tanlash → lobbi → bosqich ochilishi → savol (maslahat jokeri, javob) → javob ochildi →
// sardor SOYA + anti-cheat → bosqich yakuni (dalil ochildi) → ichki duel (final) → yarim final tomoshasi → pauza → gumon ovozi → yakun → chiqish.
// Ishlatish: sh docs/shot-prep.sh; sahifa …/index.html?room=AB12&sim=1 (375×812); await __SIM.run() → {ok, fail, log}. __SIM.run(n) — n-qadamgacha (skrinshot uchun).
(function () {
  if (!/[?&]sim=1/.test(location.search)) return;
  const R = window.__MOCKR, SIM = (window.__SIM = { log: [], fail: [], step: 0, ans: [], calls: [], ex: 0 });
  const TEAMS = ['BAYT', 'LOGOS'], NAME = 'Saidova Gulnoza';
  const DOCS = {
    m01e1: { id: 'm01e1', n: 'DOYSE 01·1', tur: 'bayonnoma', sana: '03.09.2026', sarlavha: 'Voqea joyini ko‘zdan kechirish', matn: 'Do‘kon eshigi buzilgan, kassa bo‘sh. Guvoh: «Soat 23:40 da qora mashina to‘xtadi».' },
    m01e2: { id: 'm01e2', n: 'DOYSE 01·2', tur: 'konvert', sana: '04.09.2026', sarlavha: 'Kamera yozuvi', matn: 'Yozuvda yuzi yopiq ikki kishi. Biri chap qo‘lida soat taqqan.' },
  };
  const Q = (id, t, o, c, more) => Object.assign({ id, typ: 'mc', t, o, sec: 20, st: 'm01a', s: 'JK 17-m.', iz: 'Umumiy qoida: 16 yosh; og‘ir jinoyatlar uchun 14 yosh (JK 17-m.).' }, more || {}, { _c: c });
  const q1 = Q('m01a_1', 'Jinoyat javobgarligiga umumiy qoida bo‘yicha necha yoshdan tortiladi?', ['14 yosh', '16 yosh', '18 yosh', '13 yosh'], 1);
  const q2 = Q('m01a_2', 'Jinoyat qonuni qaysi vaqtdagi qilmishga qo‘llaniladi?', ['Qilmish sodir etilgan vaqtdagi', 'Hukm chiqarilgan vaqtdagi', 'Tergov boshlangan vaqtdagi', 'Ish sudga yuborilgan vaqtdagi'], 0);
  const q3 = Q('m01c_1', 'Zaruriy mudofaa chegarasidan chiqish — bu…', ['Holat oqlanadi', 'Tajovuz xavfiga mos kelmaydigan zarar', 'Har doim jinoyat emas', 'Faqat qurol bilan'], 1, { st: 'm01c' });
  const q4 = Q('m01c_2', 'Qasddan sodir etilgan jinoyatda motiv…', ['Har doim majburiy belgi', 'Ayrim tarkiblarda majburiy belgi', 'Hech qachon ahamiyatsiz', 'Faqat jazoni yengillashtiradi'], 1, { st: 'm01c' });
  const pkey = () => SEMSCORE.pkey(NAME);
  const base = { mid: 'm01', n: 14, teams: TEAMS, plan: { a: 'a', b: 'b', c: 'D', z: 'z' }, ev: ['m01e1'], evT: {}, tot: [{ n: 'BAYT', p: 0 }, { n: 'LOGOS', p: 0 }] };
  let st = Object.assign({ ph: 'lobby' }, base), qT = 0, joinN = 0;
  const pub = s => { const x = JSON.parse(JSON.stringify(s)); if (x.q) { const el = Date.now() - qT, tot = x.q.sec * 800 + (Number(x.qi) === 0 ? 6000 : 0); x.q.left = Math.max(0, tot - el); if (x.reveal) x.q.c = x.q._c; delete x.q._c; } return x; };
  const srv = b => {
    SIM.calls.push(b.a);
    switch (b.a) {
      case 'room': return { ok: 1, gr: '103', teams: TEAMS };
      case 'join': return ++joinN === 1 ? { err: 'team' } : { ok: 1, team: 'BAYT', ex: 0 };
      case 'tg.team': return { ok: 1 };
      case 'st': return pub(st);
      case 'roomev': return { ok: 1, ev: [...new Set((st.ev || []).concat((st.evT || {}).BAYT || []))].map(id => DOCS[id]).filter(Boolean) };
      case 'ans': SIM.ans.push({ q: b.q, v: b.v, team: b.team, name: b.name }); return { ok: 1 };
      case 'soya': return { ok: 1, o: (st.q._c + 1) % st.q.o.length };
      case 'ses.help': return { ok: 1, hint: 'Javob JK 17-moddasida: umumiy yosh chegarasi.' };
      case 'exit': SIM.ex++; return { ok: 1, n: SIM.ex, lock: SIM.ex >= 3 ? 1 : 0 };
      default: return { err: 'mock' };
    }
  };
  for (const a of ['room', 'join', 'tg.team', 'st', 'roomev', 'ans', 'soya', 'ses.help', 'exit']) R[a] = srv;
  R['v33.home'] = Object.assign({}, R['v33.home'], { inv: { h5: 1, hn: 2 } });
  // soxta WebSocket: so'rov {id,a,…} → {id,r}; ustoz holati — {t:'st',d}
  let WS = null;
  window.WebSocket = class {
    constructor(u) { this.url = u; this.readyState = 0; WS = this; SIM.wsUrl = u; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); }, 30); }
    send(s) { if (s === 'ping') return setTimeout(() => this.onmessage && this.onmessage({ data: 'pong' }), 5); const m = JSON.parse(s); setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify({ id: m.id, r: srv(m) }) }), 20); }
    close() { this.readyState = 3; SIM.wsClosed = 1; if (WS === this) WS = null; }
  };
  const push = s => { st = s; if (s.q && s.open !== (SIM.lastOpen || '')) { qT = Date.now(); SIM.lastOpen = s.open; } if (WS && WS.onmessage) WS.onmessage({ data: JSON.stringify({ t: 'st', d: pub(st) }) }); };
  // yordamchilar
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, ms, msg) => { const t = Date.now(); while (Date.now() - t < (ms || 4000)) { try { if (f()) return true; } catch (e) {} await wait(60); } need(false, 'kutildi: ' + msg); return false; };
  const need = (c, msg) => { SIM.log.push((c ? '✓ ' : '✗ ') + msg); if (!c) SIM.fail.push(msg); };
  const txt = s => ($(s) || {}).textContent || '';
  const pick = t => $$('#lvQ .opt').find(b => b.textContent.endsWith(t));
  const yes = async () => { await until(() => $('[data-y="1"]'), 2000, 'tasdiq oynasi'); $('[data-y="1"]').click(); await wait(150); };
  const qst = (q, qi, more) => Object.assign({}, base, { ph: 'q', stg: q.st.slice(3), qi, qn: 2, open: q.id, q }, more || {});
  const res = { t: { BAYT: { p: 75, o: 1 }, LOGOS: { p: 40, o: 0 } }, th: 50, pct: 58 };
  const STEPS = [
    ['kirish-jamoa', async () => {
      await until(() => $('#k-xn'), 8000, 'xona qatlami (#k-xn) ?room= bilan m6 da ochildi');
      need(!!$('#m6') && !!$('#k-xn'), '?room=AB12 → m6 ichida xona (eski interfeys emas)');
      await until(() => $$('[data-x="team"]').length === 2, 4000, 'jamoa tanlash');
      need(SIM.wsUrl && /\/ws\?room=AB12&sid=/.test(SIM.wsUrl), 'WebSocket /ws?room=AB12&sid=…');
    }],
    ['lobbi', async () => {
      $$('[data-x="team"]')[0].click();
      await until(() => $('#lobCnt'), 4000, 'lobbi');
      need(joinN === 2, 'jamoa tanlangach qayta join (err:team → tanlov → join ok)');
      need(txt('#lobCnt') === '14', 'ulanganlar soni 14');
      await until(() => /Voqea joyini/.test(txt('#clsLive')), 3000, '1-dalil (roomev) lobbida');
      push(Object.assign({}, st, { n: 15 })); await wait(150);
      need(txt('#lobCnt') === '15', 'soni yangilandi (faqat raqam)');
      need(/BAYT — tayyorman/.test(txt('#clsLive')) && !!$('.xtm.me'), 'o‘z jamoasi belgilangan');
      await wait(1100); need(!$(':scope #m6>.dim'), 'lobbidan kirgan — «seminar davom etmoqda» oynasi chiqmaydi (lateRules faqat kech kirganga)');
    }],
    ['bosqich-ochilishi', async () => {
      push(qst(q1, 0));
      await until(() => $('#lvIntro.on'), 3000, 'bosqich ochilishi qatlami');
      need(/BLITS/.test(txt('#lvIntro')), 'ochilishda bosqich nomi BLITS');
    }],
    ['savol-joker', async () => {
      await until(() => !$('#lvIntro.on'), 8000, '3-2-1 tugadi');
      need($$('#lvQ .opt.op').length === 4 && /^A/.test(txt('#lvQ .opt')), '4 variant, m6 harflari bilan');
      need(!!$('#lvT') && /\d:\d\d/.test(txt('#lvT')), 'taymer ishlayapti');
      const h = $('[data-x="help"][data-h="hint"]'); need(!!h, 'maslahat jokeri (inventar 2)');
      if (h) { h.click(); await until(() => /17-moddasida/.test(txt('#lvHelp')), 3000, 'ses.help maslahati'); }
    }],
    ['javob-kutish', async () => {
      pick('16 yosh').click();
      await until(() => /Javob qabul qilindi/.test(txt('#lvWait')), 3000, 'javob qabul qilindi');
      const a = SIM.ans[SIM.ans.length - 1] || {};
      need(a.q === 'm01a_1' && a.v === 1 && a.team === 'BAYT', 'ans: q=m01a_1, v=1 (to‘g‘ri variant asl indeksi), jamoa BAYT');
    }],
    ['javob-ochildi', async () => {
      push(Object.assign(qst(q1, 0), { reveal: 1 }));
      await until(() => $('#lvQ .opt.ok'), 3000, 'to‘g‘ri javob belgilandi');
      need(/16 yosh/.test(txt('#lvQ .opt.ok')) && /To‘g‘ri/.test(txt('#lvQ .izb')), 'natija va izoh');
      need(((window.clsRes || {})[CR] || clsRes[CR] || {})['m01a_1'] === 1, 'shaxsiy natija saqlandi');
    }],
    ['sardor-soya', async () => {
      push(qst(q2, 1, { cap: { BAYT: NAME } }));
      await until(() => $('[data-x="soya"]'), 3000, 'sardor: SOYA tugmasi');
      $('[data-x="soya"]').click(); await yes();
      await until(() => $$('#lvQ .opt.gone').length === 1, 3000, 'SOYA: bitta noto‘g‘ri variant yashirildi');
      need(!pick('Qilmish sodir etilgan vaqtdagi').classList.contains('gone'), 'to‘g‘ri variant yashirilmadi');
    }],
    ['anti-cheat', async () => {
      lvxLeave(true, 'm01a_2'); await wait(150); lvxBack();
      await until(() => $('#lvxOv'), 3000, 'ilovadan chiqish ogohlantirishi');
      need(/1\/3/.test(txt('#lvxOv')) && SIM.calls.includes('exit'), 'exit → 1/3 ogohlantirish');
      need(!!$('#lvxWm') && $('#lvxWm').style.display !== 'none', 'suv belgisi savol paytida');
    }],
    ['bosqich-yakuni', async () => {
      const o = $('#lvxOv'); if (o) o.querySelector('button').click();
      pick('Qilmish sodir etilgan vaqtdagi').click(); await wait(200);
      push(Object.assign({}, base, { ph: 'se', stg: 'a', res: Object.assign({ mvp: { n: NAME, tm: 'BAYT' }, pp: { [pkey()]: [16, 3, 0, 4] } }, res), ne: 'm01e2', evT: { BAYT: ['m01e2'] }, tot: [{ n: 'BAYT', p: 16 }, { n: 'LOGOS', p: 8 }] }));
      await until(() => /75%/.test(txt('.xbig')), 3000, 'bosqich yakuni 75%');
      await until(() => /Kamera yozuvi/.test(txt('#clsLive')), 3000, 'yangi dalil ochildi (roomev)');
      need(/Eng yaxshi ishtirokchi/.test(txt('#clsLive')) && /16/.test(txt('#clsLive')), 'MVP va shaxsiy bosqich bali');
    }],
    ['duel-final', async () => {
      push(qst(q3, 0, { stg: 'c', kind: 'D', duel: { a: 'BAYT', b: 'LOGOS', k: 2 }, tot: [{ n: 'BAYT', p: 16 }, { n: 'LOGOS', p: 8 }] }));
      await until(() => $('.xdu'), 9000, 'duel banneri');
      await until(() => !$('#lvIntro.on'), 8000, '3-2-1 tugadi');
      need(/FINAL/.test(txt('.xdu')) && /maydonda/.test(txt('.xdu')), 'FINAL: BAYT vs LOGOS, jamoa maydonda');
      pick('Tajovuz xavfiga mos kelmaydigan zarar').click();
      await until(() => SIM.ans.some(a => a.q === 'm01c_1'), 3000, 'duel javobi');
    }],
    ['yarim-final-tomosha', async () => {
      push(qst(q4, 1, { stg: 'c', kind: 'D', duel: { sw: 1, ph: 'sf', on: ['LOGOS', 'SIGMA'], p: [['LOGOS', 'SIGMA']] } }));
      await until(() => /Yarim final — tomosha/.test(txt('#clsLive')), 3000, 'TOP-4 emas — tomosha');
      need(!$('#lvQ'), 'tomoshabin javob bermaydi');
    }],
    ['pauza', async () => {
      push(Object.assign({}, st, { pz: 1 }));
      await until(() => /Pauza/.test(txt('#clsLive')), 3000, 'pauza');
    }],
    ['gumon-ovozi', async () => {
      push(Object.assign({}, base, { ph: 'vote', stg: 'z', open: 'v1' }));
      await until(() => $$('[data-x="vote"]').length === 6, 3000, '6 gumonlanuvchi');
      $$('[data-x="vote"]')[1].click(); await yes();
      await until(() => /Ovozingiz qabul qilindi/.test(txt('#clsLive')), 3000, 'ovoz qabul qilindi');
      need(SIM.ans.some(a => a.q === 'v1' && a.v === 1), 'ans: q=v1, v=1');
    }],
    ['yakun', async () => {
      push(Object.assign({}, base, { ph: 'end', ended: 1, fin: { t: [{ n: 'BAYT', p: 58 }, { n: 'LOGOS', p: 41 }], mv: [{ n: NAME, t: 'BAYT', k: 2 }], ps: { [pkey()]: [5, 6, 72, 30] } } }));
      await until(() => $('.xpod'), 3000, 'podium');
      need(/BAYT g‘olib/.test(txt('#clsLive')) && /\+72 ball/.test(txt('#clsLive')), 'g‘olib va shaxsiy hissa');
      await until(() => SIM.wsClosed, 2000, 'yakunda aloqa yopildi');
    }],
    ['chiqish', async () => {
      $('[data-x="close"]').click(); await wait(200);
      need(!$('#k-xn') && !/[?&]room=/.test(location.search) && localStorage.getItem('dy_leftRoom') === '"AB12"', 'chiqish: qatlam yopildi, ?room o‘chdi, leftRoom');
      need(/Seminar/.test(txt('.scr')), 'Dars bo‘limi');
    }],
  ];
  SIM.names = STEPS.map(s => s[0]);
  SIM.run = async n => {
    const to = n == null ? STEPS.length - 1 : n;
    while (SIM.step <= to) { const [nm, f] = STEPS[SIM.step]; SIM.log.push('— ' + SIM.step + ' ' + nm); try { await f(); } catch (e) { need(false, nm + ': ' + e.message); } SIM.step++; }
    return { ok: !SIM.fail.length, step: SIM.step, fail: SIM.fail.slice(), log: SIM.log.slice() };
  };
})();
