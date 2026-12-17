// 16.12 (Sultan: «hamma o'yinda bir xil quiz chiqmasin»): har o'yinda javob variantlari o'yinning o'zi ichida chiqadi.
// Sharlar — 4 shar, vaqt tugaganda xatolari yoriladi, to'g'risi osmonga uchadi. Poyga — 4 yo'lak, to'g'ri yo'lakdagi mashina marraga yetadi.
// Poyezd (Ish yo'li) — 4 vagon, vaqt tugaganda faqat to'g'ri vagon tunnelga kiradi. Samolyot — 4 bulut, samolyot to'g'ri bulutga uchadi. Baliq ovi — 4 baliq, qarmoq to'g'ri baliqni tortadi.
// Harakat savol vaqtiga bog'langan (CSS: --jami, --otgan), kech ochilgan doska ham to'g'ri joydan davom etadi.
import './doska-oyinjavob.css';
import { h } from '../core/dom.js';
import { savolTuri } from './doska-turlar.js';
import { avatar, avatarRang } from './doska-sahna.js';

const RASM = '/rasm/oyin/el/';
const ICHI = {
  bal: 'shar', race: 'yolak', plane: 'bulut', fish: 'baliq', yol: 'poyezd', mole: 'urur', maze: 'labirint', gold: 'sandiq', tower: 'qala',
  // 17.12 (Sultan 23 karta): qolgan 14 o'yin ham real rasmda — javob rasmdagi oq joyda
  quiz: 'podium', mill: 'taxta', norma: 'varaq', byuro: 'papka', court: 'quti', surv: 'arqon', dalil: 'konvert', kodeks: 'kitob',
  juft: 'karta', xot: 'xotira', tas: 'savat', ana: 'yogoch', hang: 'bordoska', ord: 'zina',
};
/** 16.12: kirish ekrani uchun bir qatorli qoida (o'yin ichidagi variantlar bilan mos). */
export const OYIN_QOIDA = {
  bal: 'To‘g‘ri sharni tanlang — u osmonga uchadi',
  race: 'To‘g‘ri yo‘lakni tanlang — o‘sha mashina marraga yetadi',
  plane: 'To‘g‘ri bulutni tanlang — samolyot o‘sha bulutga uchadi',
  fish: 'To‘g‘ri baliqni tanlang — qarmoq uni tortib oladi',
  yol: 'To‘g‘ri vagonni tanlang — faqat u tunnelga kiradi',
  mole: 'To‘g‘ri ko‘rsichqonni tanlang — bolg‘a o‘shani uradi',
  maze: 'To‘g‘ri darvozani tanlang — yuguruvchi o‘sha yo‘ldan chiqadi',
  gold: 'To‘g‘ri sandiqni tanlang — faqat u oltin bilan ochiladi',
  tower: 'To‘g‘ri minorani tanlang — u bayroq ko‘taradi',
  quiz: 'To‘g‘ri podiumni tanlang — projektor o‘shani yoritadi',
  mill: 'To‘g‘ri oltin taxtani tanlang — u yonadi',
  norma: 'Kodeks varag‘iga to‘g‘ri so‘zni tanlang',
  byuro: 'Mijozga to‘g‘ri papkani bering',
  court: 'To‘g‘ri dalil qutisini tanlang — sudya bolg‘asi uradi',
  surv: 'To‘g‘ri arqonni tanlang — xatolari uzilib tushadi',
  dalil: 'To‘g‘ri konvertni tanlang — u ochiladi',
  kodeks: 'To‘g‘ri kitobni tanlang — u minoraga qo‘shiladi',
  juft: 'To‘g‘ri kartani tanlang',
  xot: 'To‘g‘ri kartani tanlang — xatolari ag‘dariladi',
  tas: 'To‘g‘ri savatni tanlang',
  ana: 'To‘g‘ri taxtachani tanlang',
  hang: 'To‘g‘ri doskani tanlang — xatolarning shari yoriladi',
  ord: 'To‘g‘ri zinani tanlang — yuguruvchi o‘sha pog‘onaga chiqadi',
};
/** Variantlari o'yin ichida chiqadigan o'yinlar. */
export const oyinJavobli = k => k in ICHI;
/** 16.12 (vau): o'yin kaliti → sahna turi (shar, yolak, bulut, baliq, poyezd). */
export const oyinIchi = k => ICHI[k] || '';

/** 17.12 (23 karta, 18A): har sahna turining foni — doska, telefon va O'yinlar bo'limida bir xil. */
export const SAHNA_FON = Object.fromEntries(
  Object.entries({
    shar: 'fon-osmon', bulut: 'fon-osmon', yolak: 'trek', baliq: 'fon-suv', poyezd: 'fon-temir', urur: 'fon-bog', labirint: 'fon-labirint', sandiq: 'fon-xazina', qala: 'fon-qala',
    podium: 'fon-studiya', taxta: 'fon-millioner', varaq: 'fon-kutubxona', papka: 'fon-ofis', quti: 'fon-sud', arqon: 'fon-tog', konvert: 'fon-tergov',
    kitob: 'fon-kodeks', karta: 'fon-karta', xotira: 'fon-xotira', savat: 'fon-ombor', yogoch: 'fon-ustaxona', bordoska: 'fon-sinf', zina: 'fon-zina',
  }).map(([k, v]) => [k, RASM + v + '.webp']),
);
/** 17.12: yangi 14 o'yin sahnasi (rasm nomi = sahna turi). */
const YANGI = ['podium', 'taxta', 'varaq', 'papka', 'quti', 'arqon', 'konvert', 'kitob', 'karta', 'xotira', 'savat', 'yogoch', 'bordoska', 'zina'];
const RNOM = { xotira: 'karta' }; // rasm nomi sahna turidan farq qilsa
const rs = (nom, cls = '') => h('img' + cls, { src: RASM + nom + '.webp', alt: '', draggable: false });
// har javob rasmi ustidagi qo'shimcha: xotirada kartaning orqasi (xatosi ag'dariladi), so'z topda shar
const QOSH = {
  xotira: () => rs('karta-4', '.oj-orqa'),
  bordoska: j => h('i.oj-bshar', rs('shar-' + (j % 4))),
};
// sahna bezagi: sud bolg'asi, tartiblada yuguruvchi, podiumda projektor
const BEZAK = {
  quti: () => h('div.oj-bolga.oj-bolga--sud', rs('bolga')),
  zina: () => h('div.oj-yuguruvchi', rs('yuguruvchi')),
  podium: () => h('i.oj-nur'),
};

/** s — xona holati ('q' yoki 'rev'), k — o'yin (mexanika) kaliti. Mos kelmasa null — oddiy javob plitalari qoladi. */
export function oyinJavob(s, k) {
  const q = s.q || {};
  const tur = savolTuri(q);
  if (!oyinJavobli(k) || (tur !== 'test' && tur !== 'tf') || !q.o?.length || q.o.length > 4) return null;
  const rev = s.ph === 'rev';
  const dist = s.dist || [];
  const kes = new Set(s.cut || []);
  const jami = (q.t || s.o?.tm || 20) * 1000;
  const qoldi = s.ends ? Math.max(0, s.ends - Date.now()) : jami;
  const n = q.o.length;
  // oz — javob matni rasm ICHIDA turadigan o'yinlar (16.12, Sultan 3-karta: «doskada B»): yozuvni rasm o'ramiga qo'yadi
  const el = (j, v, ichi, oz) => {
    const yoz = h('div.oj-yozuv', h('span', v), rev && s.dist ? h('b.oj-son', String(dist[j] || 0)) : null);
    return h(
      'div.oj-el',
      { class: 'oj-r' + (j % 4) + (rev ? (j === q.c ? ' oj-el--togri' : ' oj-el--xato') : '') + (kes.has(j) ? ' oj-el--kesik' : '') + (String(v).length > 40 ? ' oj-el--uzun' : String(v).length > 14 ? ' oj-el--orta' : ''), style: { '--j': String(j) } },
      oz ? oz(yoz) : [ichi, yoz],
    );
  };
  const img = (nom, cls = '') => h('img' + cls, { src: RASM + nom + '.webp', alt: '', draggable: false });
  const T = {
    // 16.12 (Sultan: «baliq, shar, poyezd mashinalardek real»): Gemini 3D sharlar, javob shar ichidagi oq doirada
    shar: () => q.o.map((v, j) => el(j, v, null, y => h('div.oj-shar', img('shar-' + (j % 4)), y))),
    // 16.12 (Sultan kartalari 3-4): Gemini 3D mashinalar, eshikdagi oq doirada variant shakli; trek foni — tribuna va asfalt
    yolak: () => [q.o.map((v, j) => el(j, v, h('i.oj-iz', h('i.oj-mashina', h('img', { src: RASM + 'mashina-' + (j % 4) + '.webp', alt: '', draggable: false }))))), h('i.oj-marra')],
    // 16.12 (kartalar 1-2, 14): javob matni bulut ichida, Gemini 3D samolyot; samolyot izi — o'yin ichidagi taymer
    bulut: () => [h('i.oj-osmon-iz'), h('img.oj-samolyot', { src: RASM + 'samolyot.webp', alt: '', draggable: false }), q.o.map((v, j) => el(j, v, null))],
    // vagon ochiq: javob taxtasi — vagondagi yuk, belgi vagon yonidagi oq panelda; tunnel — fon rasmining o'zi (niqob bilan oldinga chiqadi)
    poyezd: () => [h('i.oj-tunnel'), h('div.oj-tarkib', img('lokomotiv', '.oj-lokomotiv'), q.o.map((v, j) => el(j, v, null, y => h('div.oj-vagon', y, img('vagon-' + (j % 4))))))],
    baliq: () => [h('i.oj-qarmoq'), q.o.map((v, j) => el(j, v, null, y => h('div.oj-baliq', img('baliq-' + (j % 4)), y)))],
    // 16.12 (Sultan: «Oltin, Qal'a, Labirint, Ur-ur ham real»): Gemini 3D rasmlar, javob rasmdagi oq taxtada
    // Ur-ur: ko'rsichqonlar taxta ko'taradi; ochilganda bolg'a to'g'risini uradi, xatolari iniga kiradi
    urur: () => q.o.map((v, j) => el(j, v, null, y => h('div.oj-urur', img('korsichqon-' + (j % 4)), y, rev && j === q.c ? h('div.oj-bolga', img('bolga')) : null))),
    // Labirint: 4 darvoza; ochilganda yuguruvchi to'g'ri darvozaga yuguradi
    labirint: () => [q.o.map((v, j) => el(j, v, null, y => h('div.oj-darvoza', img('darvoza-' + (j % 4)), y))), h('div.oj-yuguruvchi', img('yuguruvchi'))],
    // Oltin: 4 sandiq; ochilganda to'g'risi oltin bilan ochiladi
    sandiq: () => q.o.map((v, j) => el(j, v, null, y => h('div.oj-sandiq', img('sandiq-' + (j % 4)), img('sandiq-ochiq', '.oj-ochiq-rasm'), y))),
    // Qal'a: 4 minora; ochilganda to'g'risi ko'tarilib bayroq hilpiraydi, xatolari pasayadi
    qala: () => q.o.map((v, j) => el(j, v, null, y => h('div.oj-minora', img('minora-' + (j % 4)), y))),
    // 17.12 (23 karta): qolgan 14 o'yin — bitta qolip: rasm + javob rasmdagi oq joyda; o'yinga xos qo'shimcha bezak
    ...Object.fromEntries(YANGI.map(t => [t, () => [q.o.map((v, j) => el(j, v, null, y => h('div.oj-rs', img((RNOM[t] || t) + '-' + (j % 4)), QOSH[t]?.(j), y))), BEZAK[t]?.()]])),
  };
  return h(
    'div.oj',
    {
      class: 'oj--' + ICHI[k] + (rev ? ' oj--ochiq' : ''),
      style: { '--jami': jami + 'ms', '--otgan': Math.min(0, qoldi - jami) + 'ms', '--n': String(n), '--c': String(q.c ?? 0) },
    },
    T[ICHI[k]](),
  );
}

/** Telefon: variant tugmalari ham o'sha o'yin ko'rinishida (shar, yo'lak, bulut, baliq). */
export const telefonOyin = k => (oyinJavobli(k) ? '.oj-tel.oj-tel--' + ICHI[k] : '');

/* 16.12 (Sultan: «poygada ishtirokchilarni ham shunaqa qilish — raqobat kuchayadi»):
   javob ochilgach pastdan ishtirokchilar poygasi chiqadi — har o'yinchi o'z mashinasi (samolyotda — samolyoti) bilan,
   avvalgi joyidan yangi joyiga haydaydi. Yetakchi marraga savollar ulushicha yaqinlashadi: oxirgi savolda — marrada. */
// 17.12 (Sultan 8 karta, 1B): o'yinchilar transporti javob rasmlaridan boshqa shaklda (o'yinga mos), rangi esa
// javob ranglari (qizil, ko'k, sariq, yashil) emas — binafsha, feruza, pushti, kulrang (.ip-r0..3 / .ts-r0..3 filtri)
// odam (yuguruvchi, ritsar) rangga bo'yalmaydi — yuzi ham bo'yalib qoladi; ritsarlar o'z rangli variantida qoladi
const ULOV_RASM = {
  yolak: 'kart', bulut: 'samolyot', shar: 'samolyot', baliq: 'qayiq', poyezd: 'lokomotiv', urur: 'velosiped', labirint: 'yuguruvchi', sandiq: 'qayiq',
  // 17.12 (23 karta, 17A): qolgan 14 o'yin — javob rasmlaridan boshqa transport
  podium: 'kart', taxta: 'kart', varaq: 'velosiped', papka: 'velosiped', quti: 'kart', arqon: 'yuguruvchi', konvert: 'velosiped',
  kitob: 'yuguruvchi', karta: 'kart', xotira: 'kart', savat: 'velosiped', yogoch: 'velosiped', bordoska: 'samolyot', zina: 'yuguruvchi',
};
const ULOV = { ...Object.fromEntries(Object.entries(ULOV_RASM).map(([k, v]) => [k, () => RASM + v + '.webp'])), qala: i => RASM + 'ritsar-' + (i % 4) + '.webp' };
// rasmning asl rangi (hue): filtr har rasmda bir xil yakuniy rangga olib keladi
const ULOV_BAZA = { samolyot: 55, lokomotiv: 225 };
const ulovRang = (k, r) => (k === 'qala' || ULOV_RASM[k] === 'yuguruvchi' ? null : { class: 'ip-r' + (r % 4), style: { '--baza': (ULOV_BAZA[ULOV_RASM[k]] || 0) + 'deg' } });
// 16.12 (Sultan: «har o'yinda o'z transporti»): rasmi yo'q o'yinlarda transport emoji bilan chiziladi
const BELGI_ULOV = { ustun: '🧗', panjara: '⭐', suzish: '🎈' };
/** Mexanika kaliti → ishtirokchilar poygasi turi (o'yin ichidagi javobli o'yinlar o'z turida, qolganlari sahna joylashuvi bo'yicha). */
export const ipTuri = (k, l) => ICHI[k] || l || 'oddiy';
// 17.12 (Sultan, do'kon 8 karta): coinga olingan transport — hamma poygada o'z rangida (filtrsiz); ustoz Sozlamalarda o'chira oladi
export const DOKON_ULOV = ['velosiped', 'kart', 'delfin', 'qayiq', 'mototsikl', 'ot', 'samolyot', 'vertolyot', 'tank', 'lokomotiv', 'raketa', 'ajdar'];
const dokonRasm = u => (DOKON_ULOV.includes(u) ? RASM + u + '.webp' : '');
const ulovChiz = (k, n, r, orin, u) => {
  if (dokonRasm(u)) return [h('img.ip-dokon', { src: dokonRasm(u), alt: '', draggable: false }), h('i.ip-yuz', avatar(n))];
  if (ULOV[k]) return [h('img', { ...ulovRang(k, r), src: ULOV[k](r), alt: '', draggable: false }), k === 'yolak' ? h('b.ip-raqam', String(orin)) : h('i.ip-yuz', avatar(n))];
  if (BELGI_ULOV[k]) return [h('i.ip-emoji', { 'aria-hidden': 'true' }, BELGI_ULOV[k]), avatar(n, 'ip-av-kichik')];
  return avatar(n);
};
// 16.12 (Sultan: «jonli va memlar bilan»): o'rin almashganda qisqa hazil yozuvlar
const MEM = {
  yetakchi: ['👑 {n} — yetakchi!', '👑 Taxt {n}ga o‘tdi!', '👑 {n} birinchi! Qolganlar, ushlang!'],
  sakradi: ['🚀 {n} +{k} o‘rin!', '🚀 {n} turbo yoqdi!', '😱 {n} hammani quvib o‘tdi!'],
  tushdi: ['😅 {n}, tormoz bosdingizmi?', '🐢 {n} biroz sekinladi', '😬 {n} ortda qoldi'],
  zor: ['🔥 {n} +{b} ball!', '⚡ {n} chaqmoqdek!', '💪 {n} kuchli javob!'],
};
const tanla = (a, i, x) => a[Math.abs(i) % a.length].replace('{n}', x.n ?? '').replace('{k}', x.k ?? '').replace('{b}', x.b ?? '');
/** 17.12 (Sultan: «telda hammasi bir xil»): telefon pastidagi sahna — o'yinchi va yaqin raqiblari o'yin transportida.
    Elementlar ism bo'yicha saqlanadi: ball o'zgarsa transport joyidan silliq siljiydi. Rasmi yo'q o'yinda sahna yashirin. */
export function telefonSahna() {
  const bor = new Map(); // ism → { el, r }
  const node = h('div.ts', { hidden: true, 'aria-hidden': 'true' });
  const chiz = (k, yaqin) => {
    const t = ICHI[k];
    node.hidden = !ULOV[t] || !yaqin;
    if (node.hidden) return;
    if (node.dataset.t !== t) (bor.clear(), node.replaceChildren(), (node.dataset.t = t));
    for (const [n, x] of bor) if (!yaqin.some(y => y.n === n)) (x.el.remove(), bor.delete(n));
    yaqin.forEach((y, i) => {
      let x = bor.get(y.n);
      if (x && x.u !== (y.u || '')) (x.el.remove(), bor.delete(y.n), (x = null)); // transport almashgan (ustoz o'chirdi/yoqdi)
      if (!x) {
        const band = [...bor.values()].map(z => z.r);
        const r = y.men ? 0 : [1, 2, 3].find(c => !band.includes(c));
        const dk = dokonRasm(y.u);
        x = {
          r,
          u: y.u || '',
          el: dk
            ? h('div.ts-u.ts-u--dokon', { class: y.men ? 'ts-u--men' : '' }, h('b', y.men ? 'Siz' : y.n), h('img', { src: dk, alt: '', draggable: false }))
            : h('div.ts-u', { class: (ulovRang(t, r) ? 'ts-r' + r : '') + (y.men ? ' ts-u--men' : '') }, h('b', y.men ? 'Siz' : y.n), h('img', { src: ULOV[t](r), alt: '', draggable: false, style: { '--baza': (ULOV_BAZA[ULOV_RASM[t]] || 0) + 'deg' } })),
        };
        bor.set(y.n, x);
        node.append(x.el);
      }
      x.el.style.setProperty('--v', y.v.toFixed(3));
      x.el.style.setProperty('--q', String(i));
    });
  };
  return { node, chiz };
}
/** pl — reyting (ball bo'yicha), eski — Map(ism → {v, s, r, o}), k — ipTuri, ulush — o'tgan savollar ulushi (0..1). */
export function ishtirokchiPoyga(pl, eski, { k, ulush = 1, soni = 6, savol = 0, ul = true } = {}) {
  const top = pl.slice(0, soni);
  const eng = Math.max(1, ...top.map(x => x.s || 0));
  const memlar = [];
  const qator = top.map((x, i) => {
    const v = Math.min(1, ulush * ((x.s || 0) / eng));
    // har o'yinchiga doimiy rang (qizil, ko'k, sariq, yashil — kelish tartibida), o'rni almashsa ham mashinasi o'zgarmaydi
    const a = eski.get(x.n) || { v: 0, s: 0, r: eski.size % 4, o: 0 };
    const qosh = Math.max(0, (x.s || 0) - (a.s || 0));
    let mem = null;
    const tur = a.o && i === 0 && a.o !== 1 ? 'yetakchi' : a.o && a.o - (i + 1) >= 2 ? 'sakradi' : a.o && i + 1 - a.o >= 2 ? 'tushdi' : null;
    // bir paytda ko'pi bilan 2 ta mem (yetakchi birinchi), ikkinchisi keyinroq chiqadi — ekran to'lib ketmasin
    if (tur && memlar.length < 2) memlar.push((mem = tanla(MEM[tur], savol + i, { n: x.n, k: a.o - (i + 1) })));
    const el = h(
      'div.ip-q',
      { style: { '--i': String(i), '--av': avatarRang(x.n) } },
      h('div.ip-ism', h('b.ip-orin', String(i + 1)), avatar(x.n), h('span', x.n)),
      h(
        'div.ip-iz',
        h(
          'div.ip-ulov',
          { style: { '--v0': a.v.toFixed(3), '--v': v.toFixed(3) } },
          ulovChiz(k, x.n, a.r, i + 1, ul && x.u),
          qosh ? h('span.ip-qosh', '+' + qosh.toLocaleString('ru-RU')) : null,
          mem ? h('span.ip-mem', { style: { '--m': String(memlar.length - 1) } }, mem) : null,
        ),
      ),
      h('strong.ip-ball', (x.s || 0).toLocaleString('ru-RU')),
    );
    eski.set(x.n, { v, s: x.s || 0, r: a.r, o: i + 1 });
    return el;
  });
  // hech kim o'rin almashmasa ham eng ko'p ball olgan o'yinchiga bitta maqtov
  if (!memlar.length && top.length) {
    let e = null;
    for (const x of top) {
      const d = (x.s || 0) - ((eski.get(x.n) || {}).s0 ?? 0);
      if (d > 0 && (!e || d > e.d)) e = { n: x.n, d };
    }
    if (e) qator[top.findIndex(x => x.n === e.n)]?.querySelector('.ip-ulov')?.append(h('span.ip-mem', tanla(MEM.zor, savol, { n: e.n, b: e.d.toLocaleString('ru-RU') })));
  }
  for (const x of top) {
    const a = eski.get(x.n);
    if (a) a.s0 = x.s || 0;
  }
  const qolgan = pl.length - top.length;
  const sar = { bulut: 'Osmon poygasi', shar: 'Sharlar poygasi', baliq: 'Suv osti poygasi', poyezd: 'Poyezdlar poygasi' }[k] || 'Ishtirokchilar poygasi';
  return h('section.ip.ip--' + (k || 'oddiy'), { 'aria-label': 'Ishtirokchilar poygasi' }, h('header.ip-sar', h('span', sar), qolgan > 0 ? h('small', '+' + qolgan + ' o‘yinchi') : null), h('div.ip-trek', qator, h('i.ip-marra')));
}
