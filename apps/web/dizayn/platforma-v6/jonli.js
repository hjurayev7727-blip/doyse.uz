/* jonli.js — jonli xonaning umumiy qismi: xonaga kirish, guruhga bog'langan xona tugmasi, jurnal, «Jonli o'tkazish» oynasi.
   14.11: rejimli xonalar (Oltin ovi, Poyga, Sud zali, Omon qolish; 5/7/10 daqiqa) olib tashlandi — o'rnida zanjir xonasi:
   doska — zanjir.js, o'yinchi — oyin3core.js (live3), server — src/zanjir.mjs. Savol-javob xonasi («Birga, savolma-savol») — ustoz.js liveTick + shoh.js. */
const LVSIDE = ['Ayblov', 'Himoya'];
const LVNAME = { chain: 'Zanjir', gold: 'Oltin ovi', race: 'Poyga', court: 'Sud zali', survive: 'Omon qolish' }; // jurnaldagi eski yozuvlar nomi ham o'qilsin
// biome-ignore lint/correctness/noUnusedVariables: LVG — oyin3.js va lvJoin ishlatadi (fayllar bitta skriptga yig'iladi)
let LVG = {},
  LVN = {}; // LVG — o'yinchi holati (xonaga kirganda tozalanadi); LVN — «Jonli o'tkazish» oynasi
const lvNum = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
// Guruhga bog'lash (12.11): xona guruhga ochilsa, talaba saytda «Jonli o'yin boshlandi» tugmasini ko'radi (kod termaydi), natija guruh jurnaliga yoziladi
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick chaqiradi
const lvGrNote = s =>
  s.gr
    ? `<p class="sub2" style="margin-top:10px"><b>${esc(s.gr)}-guruh</b> talabalari saytni ochsa, «Jonli o‘yin boshlandi» tugmasi chiqadi — kod kerak emas. Natija guruh jurnaliga yoziladi.</p>`
    : '';
let LVMY = null,
  LVMYT = 0;
function lvMyDraw() {
  let e = $('lvmy');
  if (!LVMY || onR(/#\/live\//)) {
    e?.remove();
    return;
  }
  if (!e) {
    e = document.createElement('button');
    e.id = 'lvmy';
    e.type = 'button';
    e.className = 'lvmy';
    document.body.appendChild(e);
  }
  e.dataset.lvmy = LVMY.code;
  e.innerHTML = `<span><b>Jonli o‘yin boshlandi</b><small>${esc(LVMY.title)}</small></span><em>Kirish</em>`;
}
// shortcut: doimiy so'rov yo'q (D1 o'qish limiti) — sahifa ochilganda, oynaga qaytganda va sahifa almashganda tekshiriladi; kerak bo'lsa push/SSE ga o'tkaziladi
function lvMyLoad() {
  lvMyDraw();
  if (!SES || document.hidden || Date.now() - LVMYT < 20e3) return;
  LVMYT = Date.now();
  api({ a: 'live.my', token: SES }).then(r => {
    LVMY = r.code ? r : null;
    lvMyDraw();
  });
}
addEventListener('hashchange', lvMyLoad);
addEventListener('focus', lvMyLoad);
document.addEventListener('visibilitychange', lvMyLoad);
setTimeout(lvMyLoad, 2500);
// Mini App (/talaba) sessiyasi shu domen xotirasida: u yerdan kelgan talaba ism yozmaydi va guruh a'zosi sifatida taniladi
const lvStok = () => {
  try {
    return JSON.parse(localStorage.getItem('dy_me') || 'null')?.stok || '';
  } catch {
    return '';
  }
};
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick va «Qo'shilish» tugmasi chaqiradi
const lvKnown = () => !!(SES || lvStok());
// xonaga kirish: sayt sessiyasi → Mini App sessiyasi → ism (mehmon)
function lvJoin(code, name) {
  return api({ a: 'live.join', code, ...(SES ? { token: SES } : lvStok() ? { stok: lvStok() } : { name }) }).then(r => {
    if (!r.ok) {
      toast(
        { name: 'Ism-familiyani yozing.', member: 'Bu xona faqat guruh talabalari uchun.' }[r.err] ||
          'Xonaga kirib bo‘lmadi.',
      );
      return r;
    }
    sset(`lp_${code}`, r.pid);
    LVG = {};
    LV = { code, host: 0, pid: r.pid };
    clearInterval(LVT);
    LVT = setInterval(liveTick, 1500);
    if (onR(/#\/live\//)) liveTick();
    else location.hash = `#/live/${code}`;
    return r;
  });
}
function lvMyGo(t) {
  const c = t.dataset.lvmy;
  if (sget(`lp_${c}`)) {
    LV = null;
    location.hash = `#/live/${c}`;
    return;
  }
  t.disabled = true;
  lvJoin(c).then(() => {
    t.disabled = false;
  });
}
// Jurnal tabi: guruhning jonli o'yinlari (kim qatnashdi, necha ball)
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi Jurnal tabi chaqiradi
function lvJr(g, d) {
  if (!d.lj || Date.now() - d.lj.at > 30e3) {
    const old = d.lj?.list;
    d.lj = { at: Date.now(), list: old };
    api({ a: 'web.live.jr', token: SES, gr: g }).then(r => {
      d.lj.list = r.list || [];
      if (onR(/#\/sinf/)) route();
    });
  }
  const L = d.lj.list;
  if (!L?.length) return '';
  return `<div class="hd"><h2>Jonli o‘yinlar</h2><span class="sub2">Baho jadvalda, 100 ballik ustunda</span></div>${L.map(x => `<div class="cd gl tsk"><div class="tskh"><div><b>${esc(x.title)}</b><small>${LVNAME[x.mode] || 'Birga, savolma-savol'} · ${dd(x.ts)} · ${x.rows.length} talaba</small></div></div><div class="tl">${x.rows.map((r, i) => `<div class="tr"><span class="n">${i + 1}</span>${av(r.n)}<div><b>${esc(r.n)}</b>${r.t != null ? `<small>${LVSIDE[r.t]}</small>` : ''}</div><b>${r.b != null ? `${r.b} ball` : lvNum(r.s)}</b></div>`).join('') || '<p class="sub2">Guruh talabalaridan hech kim qatnashmadi.</p>'}</div></div>`).join('')}`;
}
// «Jonli o'tkazish» (Creator o'yini): savol-javob xonasi — savol doskada, hamma bir vaqtda javob beradi; guruhga bog'lash ixtiyoriy
function lvPick() {
  const N = LVN,
    G = WHO?.groups || [];
  mdl(
    `<h3>Jonli o‘tkazish</h3><p class="sub2" style="margin:0 0 12px">Savol doskada, hamma bir vaqtda javob beradi. Har savolni o‘zingiz ochasiz.</p>${G.length ? `<p class="sub2" style="margin:0 0 6px">Kim uchun</p><div class="mdt" style="margin-bottom:12px">${['', ...G].map(g => `<button data-lvg="${esc(g)}" aria-pressed="${g === N.gr}">${g ? `${esc(g)}-guruh` : 'Kod bilan, hamma'}</button>`).join('')}</div>` : ''}<div class="acts2" style="margin-top:14px"><button class="ghost" data-x>Bekor</button><button class="pill" data-lvnew>Xonani ochish</button></div>`,
  );
}
const LVERR = {
  busy: 'Bu guruhda seminar ochiq. Avval seminarni yakunlang.',
  type: 'Bu o‘yin turi jonli o‘tkazilmaydi.',
  role: 'Bu guruh sizga biriktirilmagan.',
};
document.addEventListener(
  'click',
  e => {
    const t = e.target.closest('[data-live],[data-lvg],[data-lvmy],[data-lvgo],[data-lvnew]');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.live) {
      e.stopImmediatePropagation();
      if (guest) {
        login(1);
        return;
      }
      LVN = { gid: d.live, gr: '' };
      lvPick();
      return;
    }
    if (d.lvg != null) {
      LVN.gr = d.lvg;
      lvPick();
      return;
    }
    if (d.lvmy) {
      lvMyGo(t);
      return;
    }
    if (d.lvgo != null) {
      e.stopImmediatePropagation();
      if (guest) {
        login(1);
        return;
      }
      window.O3S.jonli(d.lvgo);
      location.hash = '#/kashf';
      return;
    } // «Jonli o'yin» (Ustoz sahifasi, Seminar tabi) → zanjir paneli, guruh tanlangan holda
    t.disabled = true;
    api({ a: 'web.live.new', token: SES, gid: LVN.gid, ...(LVN.gr ? { gr: LVN.gr } : {}) }).then(r => {
      if (!r.ok) {
        t.disabled = false;
        toast(LVERR[r.err] || 'Xona ochilmadi.');
        return;
      }
      closeAll();
      LVG = {};
      LV = { code: r.code, host: 1 };
      location.hash = `#/live/${r.code}`;
    });
  },
  true,
);
