/* DOYSE Doska rejimi (09.10, docs/QARORLAR-DOSKA.md): shtab?dk=XONA — doska.html ichidagi iframe.
   Seminar yurituvchisi (taymer, savollar, natija) noutbukda ishlaydi, lekin ekranda HECH QANDAY boshqaruv tugmasi yo'q:
   buyruqlar telefondan keladi (xona markazi → {t:'rc', c}) va shu yerda tegishli tugma bosiladi.
   Kalit — doska kaliti (localStorage dyD_tok), server faqat seminar amallariga ruxsat beradi (doska.mjs DK_A). */
const DKM = (new URLSearchParams(location.search).get('dk') || '')
  .toUpperCase()
  .replace(/[^A-Z0-9]/g, '')
  .slice(0, 6);
if (DKM) {
  const st = document.createElement('style');
  st.textContent =
    'body.dkm #hdr,body.dkm #setup,body.dkm #liveBox,body.dkm #mBar,body.dkm #pinGate,body.dkm .stepper{display:none!important}' +
    'body.dkm #lobby button,body.dkm #liveWrap button,body.dkm #stageWrap button,body.dkm #voteWrap button,body.dkm #finalWrap button,body.dkm #lobby .pill,body.dkm #lobPlan .btn{display:none!important}' +
    'body.dkm .wrap{padding-top:14px}body.dkm #finStudents{display:none}' +
    'body.dkm [onclick^="kick"],body.dkm [onclick^="unkick"],body.dkm [onclick^="reqOk"],body.dkm [onclick^="reqNo"],body.dkm #lobPend{display:none!important}body.dkm .wrap [onclick]{pointer-events:none}' +
    '#dkWait{position:fixed;inset:0;z-index:200;background:#171614;color:#fff;display:flex;align-items:center;justify-content:center;font:800 22px Inter,system-ui;letter-spacing:1px}';
  document.head.appendChild(st);
  document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('dkm');
    const w = document.createElement('div');
    w.id = 'dkWait';
    w.textContent = 'Seminar yuklanmoqda…';
    document.body.appendChild(w);
  });
}
const dkUp = m => {
  try {
    parent.postMessage(Object.assign({ dk: 1 }, m), location.origin);
  } catch (e) {}
};
// shtab.html → pinInit() boshida chaqiriladi
async function dkBoot() {
  document.body.classList.add('dkm');
  if (!TOK) return dkUp({ e: 'auth' });
  sv('ses6', null); // har ochilishda holat serverdan (resumeRoom) — eskirgan mahalliy nusxa ishlatilmaydi
  window.alert = t => console.warn('alert', t);
  window.confirm = () => true; // doskada oyna chiqmaydi
  try {
    await afterLogin();
  } catch (e) {
    return dkUp({ e: e.message === 'auth' ? 'auth' : 'load' });
  }
  if (!SES || SES.room !== DKM) {
    await resumeRoom(DKM);
    if (!SES || SES.room !== DKM) return dkUp({ e: 'gone' });
  }
  const w = document.getElementById('dkWait');
  if (w) w.remove();
  dkUp({ ok: 1, room: DKM });
  dkStat(true);
  setInterval(() => dkStat(), 2000);
}
// Telefondan buyruq
const DKV = id => {
  const e = document.getElementById(id);
  return e && !e.closest('.hide') && !e.classList.contains('hide') ? e : null;
};
function dkPhase() {
  if (document.getElementById('gIntro') && document.getElementById('gIntro').classList.contains('on')) return 'intro';
  for (const [id, p] of [
    ['lobby', 'lobby'],
    ['liveWrap', 'q'],
    ['stageWrap', 'se'],
    ['voteWrap', 'vote'],
    ['finalWrap', 'end'],
  ])
    if (DKV(id)) return p;
  return '';
}
function dkPrimary() {
  const p = dkPhase();
  if (p === 'intro') return { fn: () => introGo(), l: '▶ Davom etish' };
  if (p === 'lobby') {
    const b = document.getElementById('lobStart');
    return b && { el: b, l: b.textContent.replace(/\s*▶\s*$/, '') };
  }
  if (p === 'q') {
    if (SES && SES.revealed)
      return { fn: () => nextLive(), l: SES.idx >= curList().length - 1 ? '➡ Bosqich natijasi' : '➡ Keyingi savol' };
    const r = document.getElementById('revealBtn');
    return r && { el: r, l: '👁 Javobni ochish' };
  }
  if (p === 'se') {
    const b = document.getElementById('seNext');
    return b && { el: b, l: b.textContent.replace(/\s*▶\s*$/, '') };
  }
  if (p === 'vote') {
    const b = document.getElementById('voteBtn');
    return b && { el: b, l: b.textContent };
  }
  return null;
}
const dkKey = () => {
  const x = dkPrimary(),
    q = document.getElementById('qNum');
  return (x ? x.l.trim().slice(0, 40) : '') + '|' + (dkPhase() === 'q' && q ? q.textContent.trim().slice(0, 60) : '');
};
function dkCmd(c, want) {
  const p = dkPhase();
  if (c === 'go') {
    const x = dkPrimary();
    if (x && (!want || want === dkKey())) {
      x.fn ? x.fn() : !x.el.disabled && x.el.click();
    }
  } else if (c === 'pz' && p === 'q') togglePause();
  else if (c === 't15' && p === 'q') addTime();
  else if (c === 'lock' && p === 'q') toggleLock();
  else if (c === 'qr') {
    const r = document.getElementById('race');
    if (r && r.classList.contains('on')) r.classList.remove('on');
    else showQrBig();
  } else if (c === 'end' && SES && p !== 'end') {
    try {
      endSession();
    } catch (e) {
      console.error(e);
    }
  } else if (c === 'home') dkUp({ e: 'home' });
  setTimeout(() => dkStat(true), 250);
}
// Holat → xona markazi (telefon pulti ko'radi). WebSocket orqali, xabarlar soni cheklangan (2 s da bitta)
let DK_LAST = '';
function dkStat(force) {
  if (!TWS || !TWS.ws || !TWS.auth) return;
  const p = dkPhase(),
    x = dkPrimary(),
    t = id => {
      const e = document.getElementById(id);
      return e ? e.textContent.trim().slice(0, 60) : '';
    };
  const s = {
    ph: p,
    go: x ? x.l.trim().slice(0, 40) : '',
    q: p === 'q' ? t('qNum') : '',
    ans: p === 'q' ? t('ansCnt') : '',
    tm: p === 'q' ? t('timerBig') : '',
    n: p === 'lobby' ? t('lobN') : '',
    pz: SES && SES.paused ? 1 : 0,
    lk: SES && SES.locked ? 1 : 0,
    rev: SES && SES.revealed ? 1 : 0,
    ttl: p === 'se' ? t('seTtl') : '',
  };
  const k = JSON.stringify(s);
  if (!force && k === DK_LAST && Date.now() - (dkStat.t || 0) < 10000) return;
  DK_LAST = k;
  dkStat.t = Date.now();
  try {
    TWS.ws.send(JSON.stringify({ a: 'dkst', s }));
  } catch (e) {}
}
