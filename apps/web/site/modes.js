/* DOYSE v21 (08.10 poll, docs/QARORLAR-v21.md): «Tayyorlov» rejimlari — Diagnostika, Aqlli mashq, Blits (10 × 30 s), Imtihon variantlari;
   bosh sahifa: «Keyingi qadam», Premium nishoni/muddati, imtiyoz (grace) va limit kartalari; test paytida ilova yopilishidan himoya.
   Server: src/modes.mjs (mode.home, blitz/diag/smart), src/center.mjs (var.start → imtihon mexanizmi). */
let MH = null,
  MD = null; // MH: mode.home javobi; MD: joriy mashq {k,qs,i,ok,res,t,left}
const MODE_T = {
  b: ['⚡', 'Blits', '10 savol · har biriga 30 soniya'],
  d: ['🧭', 'Diagnostika', 'Har mavzudan 2 savol — darajangiz va zaif mavzular'],
  s: ['🎯', 'Aqlli mashq', 'Zaif mavzular va xatolaringiz asosida 10 savol'],
  v: ['📋', 'Imtihon variantlari', '10 ta tayyor variant · 30 savol · 32 daqiqa'],
  t: ['📘', 'Darslik testi', 'Rustambayev, Nurmuhammedova «Jinoyat huquqi» (2026) · 10 savol'],
  n: ['🕵️', 'NurPay ishi', 'Bitta tergov · 15 bob · har bobda 8–10 savol'],
  q: ['📝', 'Quiz vazifasi', 'Darslik banki · har savolga vaqt'],
};
const mPrem = () => !!((MH && MH.prem) || (CST && CST.prem));
const sum = n => Number(n).toLocaleString('ru-RU');

async function modeLoad() {
  if (!cId()) return null;
  try {
    const r = await api(Object.assign({ a: 'mode.home' }, cId()), 10000, 0, true);
    if (r && r.ok) {
      MH = r;
      return r;
    }
  } catch (e) {}
  return null;
}
function modeHub(h) {
  const m = { blitz: 'b', diag: 'd', smart: 's', var: 'v', modes: '' }[h];
  if (m === undefined) return false;
  setTimeout(() => (m ? modeStart(m) : modesSheet()), 500);
  return true;
}

/* ---------- Tayyorlov menyusi ---------- */
async function modesSheet() {
  if (!needId()) return;
  cLoad();
  await modeLoad();
  const u = (MH && MH.used) || {},
    p = mPrem();
  const row = k => {
    const t = MODE_T[k],
      lock = !p && u[k] && !(k === 'd' && !(MH && MH.diag));
    return (
      '<div class="card glass" onclick="modeStart(\'' +
      k +
      '\')" style="cursor:pointer;display:flex;gap:12px;align-items:center;margin:8px 0' +
      (lock ? ';opacity:.6' : '') +
      '"><div style="font-size:30px">' +
      t[0] +
      '</div><div style="flex:1"><div class="t2">' +
      t[1] +
      '</div><div class="dim" style="font-size:12.5px">' +
      t[2] +
      '</div></div>' +
      '<div style="font-size:11.5px;font-weight:800;color:' +
      (p ? 'var(--gold)' : lock ? 'var(--bad)' : 'var(--ok)') +
      '">' +
      (p ? '∞' : lock ? '🔒 ertaga' : k === 'd' && !(MH && MH.diag) ? 'bepul' : 'bugun 1') +
      '</div></div>'
    );
  };
  const dg = MH && MH.diag;
  cSheet(
    '<h2 style="margin:0 0 4px">🎯 Tayyorlov</h2><div class="dim" style="font-size:13px">' +
      (p ? 'Premium: barcha rejimlar cheksiz.' : 'Bepul: har rejim kuniga 1 marta. Premium — cheksiz.') +
      '</div>' +
      (dg
        ? '<div class="card glass mt" style="font-size:13px"><b>Darajangiz: ' +
          esc(dg.level) +
          '</b> · ' +
          dg.pct +
          '% ' +
          (dg.weak && dg.weak.length
            ? '<div class="dim" style="margin-top:4px">Zaif: ' + dg.weak.map(x => esc(mName(x.t))).join(', ') + '</div>'
            : '') +
          '</div>'
        : '') +
      ['d', 's', 'b', 'v'].map(row).join('') +
      '<div class="card glass" onclick="npSheet()" style="cursor:pointer;display:flex;gap:12px;align-items:center;margin:8px 0"><div style="font-size:30px">🕵️</div><div style="flex:1"><div class="t2">NurPay ishi</div><div class="dim" style="font-size:12.5px">' +
      MODE_T.n[2] +
      '</div></div></div>' +
      '<button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}

/* ---------- limit / taklif ---------- */
function limitSheet(r) {
  const o = r && r.offer;
  cSheet(
    '<h2 style="margin:0">⏳ Bugungi bepul urinish tugadi</h2><div class="dim" style="font-size:13.5px;line-height:1.55;margin:8px 0 12px">Bepul rejada har mashq rejimi kuniga 1 marta. Premium bilan — cheksiz, ustiga xatolar jildi, shaxsiy tahlil va imtihon.</div>' +
      (o
        ? '<div class="card glass" style="border-color:var(--gold)"><div style="color:var(--gold);font-weight:900">🔥 Siz uchun −20%: ' +
          sum(o.price) +
          ' so‘m</div><div class="dim" style="font-size:12.5px">Taklif ' +
          fmtDate(o.until) +
          ' ' +
          new Date(o.until).toTimeString().slice(0, 5) +
          ' gacha amal qiladi</div></div>'
        : '') +
      '<button class="btn mt" onclick="premSheet()">⭐ Premium olish</button><button class="btn ghost mt" onclick="closeSheet()">Ertaga davom etaman</button>',
  );
  vib(30);
}

/* ---------- mashq ijrochisi (Blits / Diagnostika / Aqlli) ---------- */
async function modeStart(k, mid) {
  if (!needId()) return;
  if (k === 't' && !mid) mid = MD && MD.mid;
  if (k === 'v') return varGrid();
  if (MD && !MD.end && !(await xConfirm('Boshlangan mashq yakunlanmagan. Yangisini boshlaysizmi?'))) return;
  cLoad();
  let r;
  try {
    r = await api(
      Object.assign(
        {
          a: { b: 'blitz.start', d: 'diag.start', s: 'smart.start', t: 'dars.start', n: 'np.start', q: 'qvz.start' }[k],
          mid,
          id: mid,
        },
        cId(),
      ),
      12000,
      0,
      true,
    );
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q — qayta urining.</div>');
  }
  if (r && r.err === 'limit') return limitSheet(r);
  if (r && r.err === 'lock') return npSheet();
  if (!r || !r.ok || !r.qs || !r.qs.length) return cSheet('<div class="dim">Savollar topilmadi.</div>');
  MD = { k, mid, qs: r.qs, i: 0, ok: 0, res: [], sec: r.sec || 0, weak: r.weak || [], np: k === 'n' ? r : null };
  if (k === 'n') return npIntro();
  modeQ();
}
function modeHead() {
  const t = MODE_T[MD.k];
  return (
    '<div style="display:flex;justify-content:space-between;align-items:center" class="dim"><span style="font-size:12px;letter-spacing:1px">' +
    t[0] +
    ' ' +
    t[1].toUpperCase() +
    ' · ' +
    (MD.i + 1) +
    '/' +
    MD.qs.length +
    '</span>' +
    (MD.sec || (MD.qs[MD.i] && MD.qs[MD.i].sec)
      ? '<b id="mdT" style="color:var(--gold);font-size:15px">' + (MD.qs[MD.i].sec || MD.sec) + '</b>'
      : '') +
    '</div>' +
    '<div style="height:4px;border-radius:4px;background:var(--glass2);margin:8px 0"><div style="height:4px;border-radius:4px;background:var(--gold);width:' +
    Math.round((MD.i * 100) / MD.qs.length) +
    '%"></div></div>'
  );
}
function modeQ() {
  clearInterval(MD.tm);
  const q = MD.qs[MD.i];
  if (!q) return modeEnd();
  if (MD.i >= 3 && window.yChnOk && !yChnOk()) return yGate(modeQ); // 13.10 (qaror 56): 3-savoldan keyin kanal a'zoligi
  fSheet(
    modeHead() +
      (q.why === 'x'
        ? '<div style="font-size:11.5px;color:var(--bad);font-weight:800">🔁 Avval xato qilgansiz</div>'
        : q.why === 'w'
          ? '<div style="font-size:11.5px;color:var(--gold);font-weight:800">📉 Zaif mavzu: ' +
            esc(mName(q.t)) +
            '</div>'
          : '') +
      '<div class="notr" style="font-weight:800;font-size:16px;line-height:1.45;margin:10px 0">' +
      esc(q.q) +
      '</div>' +
      (q.s ? lSrc(q.s) : '') +
      q.o
        .map(
          (o, j) =>
            '<button class="pill notr" id="mo' +
            j +
            '" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px" onclick="modeAns(' +
            j +
            ')">' +
            (MD.k === 't' ? '<b>' + 'ABCD'[j] + ')</b> ' : '') +
            esc(o) +
            '</button>',
        )
        .join('') +
      '<div id="mExp"></div>',
  );
  const S0 = q.sec || MD.sec;
  if (S0) {
    MD.left = S0;
    MD.tm = setInterval(() => {
      MD.left--;
      const e = $('mdT');
      if (e) {
        e.textContent = MD.left;
        if (MD.left <= 5) {
          e.style.color = 'var(--bad)';
          if (MD.left > 0) vib(15);
        }
      }
      if (MD.left <= 0) {
        clearInterval(MD.tm);
        modeAns(-1);
      }
    }, 1000);
  }
}
function modeAns(j) {
  const q = MD.qs[MD.i];
  if (!q || q._a !== undefined) return;
  clearInterval(MD.tm);
  q._a = j;
  const ok = j === q.c;
  if (ok) MD.ok++;
  MD.res.push({ id: q.id, ok: ok ? 1 : 0 });
  actTrack(ok);
  if (!'dtnq'.includes(MD.k))
    try {
      api(Object.assign({ a: 'weak.ans', id: q.id, ok: ok ? 1 : 0 }, cId()), 8000, 0, true);
    } catch (e) {}
  q.o.forEach((_, k) => {
    const b = $('mo' + k);
    if (!b) return;
    b.disabled = true;
    b.style.borderColor = k === q.c ? 'var(--ok)' : k === j ? 'var(--bad)' : '';
    b.style.opacity = k === q.c || k === j ? 1 : 0.5;
  });
  const last = MD.i + 1 >= MD.qs.length;
  if (MD.k === 'b') {
    ok ? sOK() : sBAD();
    setTimeout(
      () => {
        if (MD && MD.qs[MD.i] === q) {
          MD.i++;
          modeQ();
        }
      },
      ok ? 700 : 1600,
    );
    return;
  } // blits — izohsiz, tez
  $('mExp').innerHTML =
    '<div class="card glass mt" style="font-size:13px;line-height:1.5"><b>' +
    (ok ? '✅ To‘g‘ri' : j < 0 ? '⏱ Vaqt tugadi' : '❌ Noto‘g‘ri') +
    '</b> — <span class="notr">' +
    esc(q.e || '') +
    '</span><div style="text-align:right;margin-top:6px"><a href="#" class="dim" style="font-size:12px" onclick="event.preventDefault();qReport(MD.qs[MD.i],MODE_T[MD.k][1])">⚠️ Savolda xato bormi?</a></div></div><button class="btn mt" onclick="MD.i++;modeQ()">' +
    (last ? 'Natija' : 'Keyingisi') +
    '</button>';
  ok ? sOK() : sBAD();
}
async function modeEnd() {
  if (MD.end) return;
  MD.end = 1;
  clearInterval(MD.tm);
  const n = MD.qs.length,
    pct = Math.round((MD.ok * 100) / n),
    t = MODE_T[MD.k];
  if (MD.k === 'n') return npEnd(pct);
  if (MD.k === 'q') return qvzEnd();
  if (pct >= 80) confetti(40);
  else if (pct >= 50) confetti(15);
  let extra = '';
  if (MD.k === 'd') {
    cLoad();
    try {
      const r = await api(Object.assign({ a: 'diag.finish', res: MD.res }, cId()), 12000, 0, true);
      if (r && r.ok) {
        extra =
          '<div style="font-size:15px;margin:6px 0">Darajangiz: <b style="color:var(--gold);font-size:22px">' +
          esc(r.level) +
          '</b></div>' +
          Object.entries(r.per || {})
            .sort()
            .map(([tp, x]) => {
              const p = Math.round((x[1] * 100) / x[0]),
                c = p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--gold)' : 'var(--bad)';
              return (
                '<div style="display:flex;justify-content:space-between;font-size:13px;margin:4px 0"><span>' +
                esc(mName(tp)) +
                '</span><b style="color:' +
                c +
                '">' +
                x[1] +
                '/' +
                x[0] +
                '</b></div>'
              );
            })
            .join('') +
          (r.weak && r.weak.length
            ? '<div class="card glass mt" style="font-size:13px">🎯 Tavsiya: «Aqlli mashq» zaif mavzularingizdan boshlaydi — ' +
              r.weak.map(x => esc(mName(x.t))).join(', ') +
              '.</div>'
            : '');
      }
    } catch (e) {}
  }
  MH = null;
  fSheet(
    '<h2 style="margin:0">' +
      t[0] +
      ' ' +
      t[1] +
      ' yakunlandi</h2><div style="font-size:42px;font-weight:900;margin:10px 0">' +
      MD.ok +
      ' / ' +
      n +
      ' <span class="dim" style="font-size:18px">(' +
      pct +
      '%)</span></div>' +
      extra +
      (MD.k === 'd'
        ? '<button class="btn mt" onclick="modeStart(\'s\')">🎯 Aqlli mashqni boshlash</button>'
        : '<button class="btn mt" onclick="modeStart(\'' + MD.k + '\')">↻ Yana</button>') +
      ((MD.k === 'b' || MD.k === 'd') && typeof v3ShareSheet === 'function'
        ? '<button class="btn ghost mt" onclick="v3ShareSheet({fan:\'jh\',tag:\'' +
          (MD.k === 'b' ? '⚡ Blits' : '🧭 Diagnostika') +
          "',big:'" +
          MD.ok +
          '/' +
          n +
          "',sub:'" +
          pct +
          "%',cap:'⚖ <b>Jinoyat huquqi</b> " +
          (MD.k === 'b' ? 'Blits' : 'diagnostikasi') +
          ': <b>' +
          MD.ok +
          '/' +
          n +
          '</b> (' +
          pct +
          "%)\\nSen nechta topasan? 👇',btn:'" +
          (MD.k === 'b' ? '⚡ Men ham yechaman' : '🧭 Darajamni bilish') +
          '\'})">📤 Natijani ulashish</button>'
        : '') /* v30 */ +
      '<button class="btn ghost mt" onclick="modesSheet()">Tayyorlov</button><button class="btn ghost mt" onclick="closeSheet();centerCard(1)">Yopish</button>',
  );
}

/* ---------- imtihon variantlari (V1–V10) ---------- */
async function varGrid() {
  cLoad();
  if (!MH) await modeLoad();
  const vb = (MH && MH.vars) || {},
    lock = !mPrem() && MH && MH.used && MH.used.v;
  cSheet(
    '<h2 style="margin:0">📋 Imtihon variantlari</h2><div class="dim" style="font-size:13px;margin:6px 0 10px">Butun kurs bo‘yicha 10 ta tayyor variant. Har birida 30 savol, 32 daqiqa. ' +
      (mPrem() ? '' : 'Bepul — kuniga 1 variant.') +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px">' +
      Array.from({ length: 10 }, (_, i) => {
        const n = i + 1,
          b = vb[n],
          c = b == null ? 'var(--line)' : b >= 86 ? 'var(--ok)' : b >= 56 ? 'var(--gold)' : 'var(--bad)';
        return (
          '<button class="pill" style="padding:12px 0;border:2px solid ' +
          c +
          ';text-align:center' +
          (lock ? ';opacity:.55' : '') +
          '" onclick="varStart(' +
          n +
          ')"><b style="font-size:17px">V' +
          n +
          '</b><div style="font-size:11px" class="dim">' +
          (b == null ? '—' : b + '%') +
          '</div></button>'
        );
      }).join('') +
      '</div>' +
      (lock
        ? '<div class="dim" style="font-size:12.5px;margin-top:10px;color:var(--bad)">🔒 Bugungi bepul variant ishlatildi — ertaga yoki Premium bilan.</div>'
        : '') +
      '<button class="btn ghost mt" onclick="modesSheet()">Orqaga</button>',
  );
}
async function varStart(n) {
  if (EX && !EX.fin && !(await xConfirm('Boshlangan imtihon bekor qilinadi. Yangisini boshlaysizmi?'))) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'var.start', n }, cId()), 12000, 0, true);
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (r && r.err === 'limit') return limitSheet(r);
  if (!r || !r.ok) return cSheet('<div class="dim">Xatolik: ' + esc(r && r.err) + '</div>');
  MH = null;
  if (EX) clearInterval(EX.tm);
  EX = {
    id: r.id,
    v: r.v,
    qs: r.qs,
    ans: Array(r.qs.length).fill(null),
    i: 0,
    end: Date.now() + r.min * 60e3,
    x: [],
    xn: 0,
  };
  exAC();
  examQ();
  exTimer();
}

/* ---------- bosh sahifa: Keyingi qadam + Premium holati ---------- */
function nextStep() {
  const s = CST || {},
    td = Math.min(10, s.today || 0),
    kd = (s.kd && s.day === tkDay()) || ld('kd_' + tkDay(), 0),
    due = typeof dueMist === 'function' ? dueMist().length : 0;
  const cur = MISSIONS.find(m => OPEN.includes(m.id) && !mStars(m.id).doneAll);
  if (MH && !MH.diag)
    return [
      '🧭',
      'Darajangizni aniqlang',
      'Diagnostika: har mavzudan 2 savol, ~10 daqiqa. Shundan keyin mashq siz uchun moslashadi.',
      "modeStart('d')",
    ];
  if (due >= 3)
    return [
      '🔁',
      'Xatolarni takrorlang',
      due + ' ta savol takrorga tayyor — eslab qolishning eng tez yo‘li.',
      "go('mist')",
    ];
  if (!kd) return ['🕵️', 'Kunning ishi', 'Bugungi detektiv ish: dalillarni o‘rganing, aybdorni toping.', 'kiOpen()'];
  if (td < 10)
    return [
      '🎯',
      'Aqlli mashq',
      'Kunlik maqsadga yana ' + (10 - td) + ' ta savol — zaif mavzularingizdan.',
      "modeStart('s')",
    ];
  if (cur) return ['▶', 'Davom ettirish', Number(cur.n) + '-mavzu. ' + cur.nom, "openSheet('" + cur.id + "')"];
  return ['⚡', 'Blits', '10 savol × 30 soniya — tezlikni sinang.', "modeStart('b')"];
}
function nextCard() {
  const n = nextStep();
  return (
    '<div class="card glass nxC" onclick="' +
    n[3] +
    '" style="cursor:pointer;border:1px solid var(--gold);display:flex;gap:12px;align-items:center"><div style="font-size:30px">' +
    n[0] +
    '</div><div style="flex:1"><div style="font-size:11px;letter-spacing:2px;color:var(--gold);font-weight:900">KEYINGI QADAM</div><div class="t2" style="margin:2px 0">' +
    n[1] +
    '</div><div class="dim" style="font-size:12.5px;line-height:1.45">' +
    n[2] +
    '</div></div><b style="font-size:22px;color:var(--gold)">›</b></div>'
  );
}
function premHome() {
  const s = CST;
  if (!s || s.free) return '';
  const now = Date.now(),
    dl = t => Math.max(0, Math.ceil((t - now) / 864e5));
  if (s.premTemp)
    return '<div class="card glass" style="font-size:13px;border-color:var(--gold)">⏳ <b>Chekingiz tekshirilmoqda.</b> Premium vaqtincha ochiq — tasdiqlangach muddat qo‘shiladi.</div>';
  if (s.premGrace)
    return (
      '<div class="card glass" onclick="premSheet()" style="cursor:pointer;border:1px solid var(--bad)"><div style="color:var(--bad);font-weight:900">⚠️ Premium ' +
      fmtDate(s.premUntil) +
      ' da tugadi</div><div class="dim" style="font-size:12.5px;margin:4px 0 8px">Siz uchun yana ' +
      dl(s.premGrace) +
      ' kun ochiq. Uzaytirsangiz — natijalar va xatolar jildi joyida qoladi.</div><button class="btn">⭐ Uzaytirish</button></div>'
    );
  if (s.prem && s.premUntil) {
    const d = dl(s.premUntil);
    if (d <= 3 && !s.premTrial)
      return (
        '<div class="card glass" onclick="premSheet()" style="cursor:pointer;border:1px solid var(--gold)"><div style="color:var(--gold);font-weight:900">⭐ Premium · ' +
        d +
        ' kun qoldi</div><div class="dim" style="font-size:12.5px;margin:4px 0 8px">' +
        fmtDate(s.premUntil) +
        ' gacha. Hozir uzaytirsangiz — <b>+3 kun bonus</b>.</div><button class="btn">Uzaytirish</button></div>'
      );
    return (
      '<div class="premB" onclick="premSheet()">⭐ Premium' +
      (s.premTrial ? ' (sinov)' : '') +
      ' · ' +
      fmtDate(s.premUntil) +
      ' gacha</div>'
    );
  }
  if (!s.prem && MH && MH.total && MH.n / MH.total >= 0.7) {
    const o = MH.offer;
    return (
      '<div class="card glass" onclick="premSheet()" style="cursor:pointer;border-color:var(--gold)"><div class="t2">Bugungi bepul mashqlar: ' +
      MH.n +
      '/' +
      MH.total +
      '</div><div class="dim" style="font-size:12.5px;margin:4px 0 8px">Premium bilan — cheksiz mashq, xatolar jildi va shaxsiy tahlil.' +
      (o ? ' <b style="color:var(--gold)">−20% ' + fmtDate(o.until) + ' gacha.</b>' : '') +
      '</div><button class="btn">⭐ Premium</button></div>'
    );
  }
  return '';
}
// v32 (audit B3): premHome — Boshdagi yagona Premium kartasi ichida (v30.js v3OfferPaint); bu yerda faqat MH yuklanadi
function homeExtras() {
  if (!ME || MH || homeExtras.ld) return;
  homeExtras.ld = 1;
  modeLoad().then(r => {
    homeExtras.ld = 0;
    if (r)
      try {
        v3TopPaint();
      } catch (e) {}
  });
}
(function () {
  const st = document.createElement('style');
  st.textContent =
    '.premB{display:inline-block;margin:0 0 10px;padding:6px 12px;border-radius:99px;background:rgba(245,184,61,.12);border:1px solid rgba(245,184,61,.45);color:var(--gold);font-weight:800;font-size:12.5px;cursor:pointer}.nxC{margin-bottom:12px}';
  document.head.appendChild(st);
})();

/* ---------- ilova yopilishidan himoya: faqat test/imtihon/musobaqa/duel/seminar paytida ---------- */
let GUARD = 0;
function guardTick() {
  const W = window.Telegram && Telegram.WebApp;
  if (!W || !W.initData) return;
  let on = false;
  try {
    on =
      (typeof cBusy === 'function' && cBusy(1)) ||
      !!(MD && !MD.end && $('sheet').classList.contains('on')) ||
      !!(typeof CR !== 'undefined' && CR && !$('cls').classList.contains('hide')) ||
      !$('play').classList.contains('hide');
  } catch (e) {}
  if (on === !!GUARD) return;
  GUARD = on ? 1 : 0;
  try {
    on ? W.enableClosingConfirmation() : W.disableClosingConfirmation();
  } catch (e) {}
  try {
    if (W.isVersionAtLeast && W.isVersionAtLeast('7.7')) on ? W.disableVerticalSwipes() : W.enableVerticalSwipes();
  } catch (e) {}
}
setInterval(guardTick, 1000);

/* ---------- ilova ichida chek yuklash (karta orqali to'lov) ---------- */
function rcPick() {
  const f = $('rcFile');
  if (f) f.click();
}
async function rcCompress(file) {
  const img = await new Promise((ok, no) => {
    const u = URL.createObjectURL(file),
      i = new Image();
    i.onload = () => {
      URL.revokeObjectURL(u);
      ok(i);
    };
    i.onerror = no;
    i.src = u;
  });
  const m = 1600,
    k = Math.min(1, m / Math.max(img.width, img.height)),
    c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  let q = 0.82,
    d = c.toDataURL('image/jpeg', q);
  while (d.length > 1.3e6 && q > 0.4) {
    q -= 0.12;
    d = c.toDataURL('image/jpeg', q);
  }
  return d;
}
async function rcSend(inp) {
  const f = inp.files && inp.files[0];
  if (!f) return;
  const e = $('payErr');
  if (!/^image\//.test(f.type)) {
    e.textContent = 'Chekning rasmini (skrinshot) tanlang.';
    return;
  }
  e.style.color = 'var(--dim)';
  e.textContent = 'Yuklanmoqda…';
  let img;
  try {
    img = await rcCompress(f);
  } catch (x) {
    e.style.color = 'var(--bad)';
    e.textContent = 'Rasmni o‘qib bo‘lmadi — boshqa rasm tanlang.';
    return;
  }
  // telefon ro'yxatda so'ralmaydi — birinchi to'lovda (ixtiyoriy, rad etsa ham chek ketadi)
  if (rcSend.phone && TGW && TGW.requestContact && !ld('phAsk', 0)) {
    sv('phAsk', 1);
    try {
      await new Promise(r => TGW.requestContact(() => r()));
    } catch (x) {}
  }
  let r;
  try {
    r = await api(Object.assign({ a: 'pay.receipt', img, plan: PREM_K }, progId()), 30000, 0, true);
  } catch (x) {
    r = { err: 'net' };
  }
  if (!r || !r.ok) {
    e.style.color = 'var(--bad)';
    e.textContent =
      {
        net: 'Internet aloqasi yo‘q — qayta urining.',
        big: 'Rasm juda katta.',
        img: 'Rasm o‘qilmadi — skrinshotni qayta yuklang.',
        slow: 'Biroz kuting va qayta yuboring.',
        noadmin: 'Chek qabul qilish vaqtincha ishlamayapti — chekni botga yuboring.',
        tg: 'Telegram’ga yuklab bo‘lmadi — qayta urining yoki chekni botga yuboring.',
        free: 'Guruhingiz uchun Premium bepul.',
      }[r && r.err] || 'Yuborib bo‘lmadi: ' + (r && r.err);
    return;
  }
  sv('payOrder', null);
  await syncCfg(true);
  try {
    sWIN();
  } catch (x) {}
  confetti(30);
  centerCard(1);
  cSheet(
    '<h2 style="margin:0">✅ Chek yuborildi</h2><div class="dim" style="font-size:14px;line-height:1.6;margin:10px 0">Ustoz tekshirib tasdiqlaydi — odatda bir necha soat ichida. Botga xabar keladi.</div>' +
      (r.temp
        ? '<div class="card glass" style="border-color:var(--gold);font-size:13.5px">⭐ Kutish paytida Premium <b>24 soat ochiq</b> — mashqni davom ettiravering!</div>'
        : '') +
      '<button class="btn mt" onclick="closeSheet()">Zo‘r</button>',
  );
}
function cardCopy(t) {
  try {
    navigator.clipboard.writeText(t);
    vib(10);
    const b = $('cpB');
    if (b) {
      b.textContent = '✓ Nusxa olindi';
      setTimeout(() => {
        b.textContent = '📋 Nusxa';
      }, 1500);
    }
  } catch (e) {}
}
// 09.10: Payme — asosiy (tavsiya etilgan) usul: birinchi, oltin hoshiyali karta, asosiy tugma. Sayt va Mini App uchun umumiy.
function payPaymeHtml(r) {
  if (!r.methods || !r.methods.payme) return '';
  return (
    '<div class="card glass mt" style="border:2px solid var(--gold)"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><b style="font-size:16px">✅ Payme</b><span style="background:var(--gold);color:#1a1305;border-radius:99px;padding:3px 10px;font-size:11.5px;font-weight:900;white-space:nowrap">Tavsiya etiladi</span></div>' +
    '<div class="dim" style="font-size:12.5px;line-height:1.5;margin-top:6px">Uzcard / Humo kartasi bilan — chek kutilmaydi, Premium darhol ochiladi.</div><button class="btn mt" onclick="premPay(\'payme\')">Payme orqali to‘lash</button></div>' +
    (r.methods.manual || r.methods.click || r.methods.stars
      ? '<div class="dim" style="font-size:12px;letter-spacing:1px;text-align:center;margin-top:14px">Boshqa usullar</div>'
      : '')
  );
}
// Telegram ichida to'lov tugmalari: 1) Payme (tavsiya etiladi) 2) Karta + chek (ilova ichida) 3) Stars (kichik havola)
function payTgHtml(r) {
  const P = (r.plans || []).find(p => p.k === PREM_K) || {},
    man = P.manual || r.manual || '',
    num = (man.match(/\b\d{4}[\s ]?\d{4}[\s ]?\d{4}[\s ]?\d{4}\b/) || [''])[0];
  rcSend.phone = !!r.needPhone;
  let h = payPaymeHtml(r);
  const pm = !!r.methods.payme;
  if (r.methods.manual) {
    h +=
      '<div class="card glass mt" style="font-size:13.5px;line-height:1.55"><b>💳 Karta orqali</b>' +
      (num
        ? '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0"><b class="notr" style="font-size:17px;letter-spacing:.5px;white-space:nowrap">' +
          esc(num) +
          '</b><button class="pill" id="cpB" style="padding:6px 10px;font-size:12.5px;white-space:nowrap;flex:none" onclick="cardCopy(\'' +
          num.replace(/\s/g, '') +
          '\')">📋 Nusxa</button></div>'
        : '') +
      '<div class="notr dim" style="white-space:pre-line">' +
      esc(man.replace(num, '').trim()) +
      '</div>' +
      (r.pending
        ? '<div style="color:var(--gold);margin-top:8px">⏳ Chekingiz ustozda — tasdiqlanishini kuting. Yana chek qo‘shishingiz mumkin.</div>'
        : '') +
      '<input type="file" id="rcFile" accept="image/*" style="display:none" onchange="rcSend(this)"><button class="btn' +
      (pm ? ' ghost' : '') +
      ' mt" onclick="rcPick()">📎 Chek rasmini yuklash</button><div class="dim" style="font-size:12px;margin-top:6px">To‘lovdan keyin chek skrinshotini yuklang — tekshirilguncha Premium 24 soat ochiq bo‘ladi.</div></div>';
  }
  if (r.methods.stars)
    h +=
      '<div style="text-align:center;margin-top:10px"><a href="#" onclick="event.preventDefault();premPay(\'stars\')" class="dim" style="font-size:12.5px">⭐ yoki Telegram Stars bilan (' +
      r.stars +
      ')</a></div>';
  return h;
}

/* ---------- savoldagi xato haqida shikoyat (shtab → 🛠 Shikoyatlar) ---------- */
async function qReport(q, mode) {
  if (!q || !cId()) return;
  const txt = await xPrompt('Savolda nima xato? (javob, matn, manba…)', '', { ok: 'Yuborish' });
  if (txt === null) return;
  try {
    const r = await api(
      Object.assign({ a: 'q.report', id: q.id, q: q.q, txt: txt.slice(0, 600), mode: mode || '' }, cId()),
      10000,
      0,
      true,
    );
    alert(
      r && r.ok
        ? 'Rahmat! Shikoyat ustozga yuborildi.'
        : r && r.err === 'limit'
          ? 'Bugun juda ko‘p shikoyat yuborildi.'
          : 'Yuborib bo‘lmadi — keyinroq urining.',
    );
  } catch (e) {
    alert('Internet aloqasi yo‘q.');
  }
}

/* ---------- v21 «Yangiliklar» — mavjud talabalarga bir marta ---------- */
function newsV21() {
  if (ld('news21', 0)) return;
  const iw = $('introW');
  if (iw && !iw.classList.contains('hide')) return setTimeout(newsV21, 3000);
  const M = $('modal'),
    I = $('modalIn');
  if (!M || !I || !M.classList.contains('hide')) return setTimeout(newsV21, 4000);
  sv('news21', 1);
  sv('news20', 1);
  I.innerHTML =
    '<h3 style="margin:0 0 10px">🆕 DOYSE yangilandi!</h3><div style="font-size:14px;line-height:1.65">' +
    '🧭 <b>Diagnostika</b> — darajangiz va zaif mavzularingiz 10 daqiqada<br>' +
    '🎯 <b>Aqlli mashq</b> — xatolaringiz va zaif mavzular asosida<br>' +
    '⚡ <b>Blits</b> — 10 savol, har biriga 30 soniya<br>' +
    '📋 <b>10 ta imtihon varianti</b> — butun kurs bo‘yicha<br>' +
    '💳 <b>To‘lov ilova ichida</b> — chek rasmini shu yerda yuklaysiz, tekshirilguncha Premium 24 soat ochiq<br>' +
    '🏠 Bosh sahifada <b>«Keyingi qadam»</b> — nima qilishni o‘zi ko‘rsatadi</div><button class="btn mt" onclick="closeModal();modesSheet()">Sinab ko‘rish</button><button class="btn ghost mt" onclick="closeModal()">Keyinroq</button>';
  M.classList.remove('hide');
  try {
    sUP();
  } catch (e) {}
}

/* ---------- 13.10 NurPay ishi (docs/QARORLAR-QUIZ-NURPAY.md 13–18): 15 bobli tergov, boblar ketma-ket ---------- */
let NPH = null;
async function npSheet() {
  if (!needId()) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'np.home' }, cId()), 12000, 0, true);
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (!r || !r.ok) return cSheet('<div class="dim">Yuklab bo‘lmadi.</div>');
  NPH = r;
  let open = 1;
  cSheet(
    '<h2 style="margin:0">🕵️ ' +
      esc(r.title || 'NurPay ishi') +
      '</h2><div class="dim" style="font-size:13px;margin:4px 0 10px">Siz — tergovchi yordamchisi. Har bob bitta mavzu: avval voqea, keyin 8–10 savol.</div>' +
      '<button class="btn ghost" onclick="npChars()">👥 Qahramonlar</button>' +
      r.ch
        .map((c, i) => {
          const lock = !open,
            res = c.res;
          open = !!res;
          return (
            '<div class="card glass" ' +
            (lock ? '' : "onclick=\"closeSheet();modeStart('n','" + c.t + '\')" ') +
            'style="cursor:pointer;display:flex;gap:12px;align-items:center;margin:8px 0' +
            (lock ? ';opacity:.5' : '') +
            '"><div style="font-size:22px;width:34px;text-align:center">' +
            (lock ? '🔒' : res ? '✅' : '📂') +
            '</div><div style="flex:1"><div class="t2">' +
            (i + 1) +
            '-bob. ' +
            esc(c.nom) +
            '</div><div class="dim" style="font-size:12px">' +
            esc(mName(c.t)) +
            ' · ' +
            c.n +
            ' savol' +
            (res ? ' · natija ' + res.ok + '/' + res.n : '') +
            '</div></div></div>'
          );
        })
        .join('') +
      '<button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}
function npChars() {
  const C = (NPH && NPH.chars) || (MD && MD.np && MD.np.chars) || [];
  cSheet(
    '<h2 style="margin:0 0 8px">👥 Qahramonlar</h2>' +
      C.map(
        c =>
          '<div class="card glass" style="margin:6px 0;font-size:13.5px;line-height:1.45"><b style="color:var(--gold)">' +
          esc(c.kod) +
          '</b> — ' +
          esc(c.ism) +
          '<div class="dim">' +
          esc(c.rol) +
          '</div></div>',
      ).join('') +
      '<button class="btn mt" onclick="' +
      (MD && MD.np && !MD.end ? 'npIntro()' : 'npSheet()') +
      '">Orqaga</button>',
  );
}
function npIntro() {
  const r = MD.np;
  fSheet(
    '<div class="dim" style="font-size:12px;letter-spacing:1px">🕵️ NURPAY ISHI · ' +
      esc(mName(MD.mid)) +
      '</div><h2 style="margin:6px 0 10px">' +
      esc(r.nom) +
      '</h2>' +
      (r.recap
        ? '<div class="card glass" style="font-size:13px;line-height:1.5"><b>Oldingi bobda:</b> ' +
          esc(r.recap) +
          '</div>'
        : '') +
      '<div class="notr" style="font-size:15px;line-height:1.6;margin:12px 0">' +
      esc(r.intro) +
      '</div>' +
      '<button class="btn" onclick="modeQ()">Tergovni boshlash →</button><button class="btn ghost mt" onclick="npChars()">👥 Qahramonlar</button>',
  );
}
async function npEnd(pct) {
  const r = MD.np;
  let nx = null;
  try {
    nx = await api(Object.assign({ a: 'np.done', mid: MD.mid, ok: MD.ok }, cId()), 12000, 0, true);
  } catch (e) {}
  if (pct >= 80) confetti(40);
  fSheet(
    '<h2 style="margin:0">🕵️ Bob yakunlandi</h2><div style="font-size:38px;font-weight:900;margin:8px 0">' +
      MD.ok +
      ' / ' +
      MD.qs.length +
      '</div>' +
      '<div class="notr" style="font-size:14.5px;line-height:1.6;margin:8px 0">' +
      esc(r.outro || '') +
      '</div>' +
      (nx && nx.next && nx.next !== MD.mid
        ? '<button class="btn mt" onclick="modeStart(\'n\',\'' + nx.next + '\')">Keyingi bob →</button>'
        : '') +
      '<button class="btn ghost mt" onclick="npSheet()">Boblar ro‘yxati</button><button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}

/* ---------- 13.10 Moslashtirish (QARORLAR-QUIZ-NURPAY 22): atama ↔ ta'rif, har to'plam 4 juft ---------- */
let MS = null;
async function mosStart(mid) {
  if (!needId()) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'mos.get', mid }, cId()), 12000, 0, true);
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (r && r.err === 'limit') return limitSheet(r);
  if (!r || !r.ok) return cSheet('<div class="dim">Bu mavzuda moslashtirish hali yo‘q.</div>');
  MS = { mid, sets: r.sets, i: 0, ok: 0, n: 0 };
  mosShow();
}
function mosShow() {
  const s = MS.sets[MS.i];
  if (!s) return mosEnd();
  MS.sel = -1;
  MS.done = {};
  fSheet(
    '<div class="dim" style="font-size:12px;letter-spacing:1px">🧩 MOSLASHTIRISH · ' +
      (MS.i + 1) +
      '/' +
      MS.sets.length +
      '</div><div class="dim" style="font-size:12.5px;margin:6px 0 10px">Atamani bosing, keyin uning ta’rifini.</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1.6fr;gap:8px"><div>' +
      s.l
        .map(
          (x, i) =>
            '<button class="pill notr" id="ml' +
            i +
            '" style="display:block;width:100%;text-align:left;margin:0 0 8px;padding:10px;min-height:56px" onclick="mosL(' +
            i +
            ')">' +
            esc(x) +
            '</button>',
        )
        .join('') +
      '</div><div>' +
      s.o
        .map(
          (x, j) =>
            '<button class="pill notr" id="mr' +
            j +
            '" style="display:block;width:100%;text-align:left;margin:0 0 8px;padding:10px;min-height:56px;font-size:13px" onclick="mosR(' +
            j +
            ')">' +
            esc(x) +
            '</button>',
        )
        .join('') +
      '</div></div><div id="mExp"></div>',
  );
}
function mosL(i) {
  if (MS.done[i] != null) return;
  MS.sel = i;
  MS.sets[MS.i].l.forEach((_, k) => {
    const b = $('ml' + k);
    if (b && MS.done[k] == null) b.style.borderColor = k === i ? 'var(--gold)' : '';
  });
}
function mosR(j) {
  const s = MS.sets[MS.i],
    i = MS.sel;
  if (i < 0 || Object.values(MS.done).includes(j)) return;
  const ok = s.c[i] === j;
  MS.n++;
  if (ok) MS.ok++;
  MS.done[i] = j;
  const L = $('ml' + i),
    R = $('mr' + j),
    col = ok ? 'var(--ok)' : 'var(--bad)';
  [L, R].forEach(b => {
    b.disabled = true;
    b.style.borderColor = col;
  });
  ok ? sOK() : sBAD();
  MS.sel = -1;
  if (Object.keys(MS.done).length === s.l.length) {
    s.l.forEach((_, k) => {
      const b = $('mr' + s.c[k]);
      if (b) b.style.borderColor = 'var(--ok)';
    });
    $('mExp').innerHTML =
      '<div class="card glass mt" style="font-size:12.5px;line-height:1.5">' +
      esc(s.iz) +
      '</div><button class="btn mt" onclick="MS.i++;mosShow()">' +
      (MS.i + 1 < MS.sets.length ? 'Keyingi to‘plam' : 'Natija') +
      '</button>';
  }
}
function mosEnd() {
  const p = Math.round((MS.ok * 100) / Math.max(1, MS.n));
  if (p >= 80) confetti(30);
  fSheet(
    '<h2 style="margin:0">🧩 Moslashtirish yakunlandi</h2><div style="font-size:38px;font-weight:900;margin:8px 0">' +
      MS.ok +
      ' / ' +
      MS.n +
      '</div><button class="btn mt" onclick="mosStart(\'' +
      MS.mid +
      '\')">↻ Yana</button><button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}

/* ---------- 13.10 Quiz vazifasi (docs/QARORLAR-QUIZ-NURPAY.md 33, 35–37): Dars tabida «📝 Vazifalar», Boshda eslatma ---------- */
let QVZ = null;
async function qvzLoad() {
  if (!cId()) return null;
  try {
    const r = await api(Object.assign({ a: 'qvz.my' }, cId()), 10000, 0, true);
    if (r && r.ok) {
      QVZ = r.list;
      qvzPaint();
      return QVZ;
    }
  } catch (e) {}
  return null;
}
const qvzDue = t => {
  const d = new Date(t);
  return (
    (d.toDateString() === new Date().toDateString() ? 'bugun ' : d.toLocaleDateString('ru-RU').slice(0, 5) + ' ') +
    d.toTimeString().slice(0, 5)
  );
};
function qvzHtml() {
  if (!QVZ || !QVZ.length) return '';
  return (
    '<div style="margin-top:14px"><div style="font-weight:800;font-size:15px;margin:0 2px 6px">📝 Vazifalar</div>' +
    QVZ.map(
      v =>
        '<div class="card glass" onclick="modeStart(\'q\',\'' +
        v.id +
        '\')" style="cursor:pointer;margin:8px 0;border-left:4px solid var(--gold)"><div style="display:flex;gap:10px;align-items:center"><span style="font-size:24px">🎯</span><div style="flex:1"><div class="t2">Quiz vazifasi · ' +
        v.ts.map(t => Number(t.slice(1))).join(', ') +
        '-mavzu</div><div class="dim" style="font-size:12px">' +
        v.total +
        ' savol · har savolga vaqt</div></div><span style="font-size:11.5px;font-weight:800;color:' +
        (v.open ? 'var(--gold)' : 'var(--dim)') +
        '">' +
        (v.open ? qvzDue(v.until) + ' gacha' : 'muddat o‘tdi') +
        '</span></div>' +
        '<div class="dim" style="font-size:12px;margin-top:8px">' +
        (v.best != null
          ? 'Eng yaxshi natija: <b style="color:var(--ok)">' +
            v.best +
            '/' +
            v.total +
            '</b> · ' +
            v.tries +
            ' urinish · jurnalga eng yaxshisi'
          : 'Hali yechilmagan') +
        (v.open ? '' : ' · endi faqat mashq') +
        '</div></div>',
    ).join('') +
    '</div>'
  );
}
function qvzPaint() {
  const b = document.getElementById('qvzBox');
  if (b) b.innerHTML = qvzHtml();
  if (typeof TAB !== 'undefined' && TAB === 'home' && typeof yHome === 'function')
    try {
      yHome();
    } catch (e) {}
} // 13.10 (qaror 95): Bosh sahifada alohida karta yo'q — Bugungi vazifa ichida (v33.js)
/* Bosh sahifa eslatmasi (qaror 35): ochiq vazifa bo'lsa — bitta qator karta */
function qvzHomeHtml() {
  const v = (QVZ || []).find(x => x.open);
  if (!v) return '';
  return (
    '<div class="card glass" onclick="go(\'cls\')" style="cursor:pointer;display:flex;gap:10px;align-items:center;margin:10px 0;border:1px solid var(--gold)"><span style="font-size:22px">📝</span><div style="flex:1"><div class="t2">Quiz vazifasi · ' +
    qvzDue(v.until) +
    ' gacha</div><div class="dim" style="font-size:12px">' +
    (v.best != null
      ? 'Eng yaxshi: ' + v.best + '/' + v.total + ' · yana urinib ko‘ring'
      : 'Hali yechilmagan · ' + v.total + ' savol') +
    '</div></div><span>›</span></div>'
  );
}
async function qvzEnd() {
  let r = null;
  try {
    r = await api(Object.assign({ a: 'qvz.done', id: MD.mid, ok: MD.ok }, cId()), 12000, 0, true);
  } catch (e) {}
  const n = MD.qs.length;
  if ((MD.ok * 100) / n >= 80) confetti(30);
  qvzLoad();
  cSheet(
    '<h2 style="margin:0">📝 Quiz vazifasi</h2><div style="font-size:42px;font-weight:900;margin:10px 0">' +
      MD.ok +
      ' / ' +
      n +
      '</div>' +
      '<div class="dim" style="font-size:13.5px">' +
      (r && r.late
        ? 'Muddat o‘tgan — natija jurnalga yozilmadi (mashq).'
        : r && r.ok
          ? (r.nb
              ? '🎉 Yangi eng yaxshi natija — ustoz jurnaliga yozildi.'
              : 'Jurnalda eng yaxshi natija qoladi: ' + r.best + '/' + n + '.') +
            ' Urinishlar: ' +
            r.tries
          : '') +
      '</div>' +
      '<button class="btn mt" onclick="modeStart(\'q\',\'' +
      MD.mid +
      '\')">↻ Yana urinish</button><button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}
