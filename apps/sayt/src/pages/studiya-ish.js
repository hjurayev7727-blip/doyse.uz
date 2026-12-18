// Studio «Ishlarim» (16.12.2026, Sultan 47 karta: 5A, 6A, 7B, 8A, 9A, 10A, 11A, 12A, 13A, 14A, 46A):
// darslar va o'yinlar bitta ro'yxatda, ixcham kartalar. Kartada: o'yinlarning mini rasmlari, nom, farqlovchi qator
// (bosqich soni · o'yinlar · sana), qisqa belgi (Yangi / 2× o'tkazildi / Davom etmoqda). Tugmalar: [Guruh ▾] Boshlash ⋯.
// «⋯» ichida: Tahrir, Ulashish, Nusxa olish, Natijalar, Yakunlash, O'chirish — alohida sahifalar yo'q.
import { h, mount, sana } from '../core/dom.js';
import { S } from '../core/sessiya.js';
import { api, xatoMatni } from '../core/api.js';
import { bor } from '../core/router.js';
import { tugma, bosh, skelet, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { ulashishOch } from '../ui/ulashish.js';
import { darsUlashOldin } from '../ui/dars-ulash.js';
import { DOSKA_NOM, oyinNomi } from '../core/darsQurish.js';

const CLS_K = 'dy_ef_cls';
/** Bosqich → rasm kaliti (/rasm/oyin/<k>.webp) va qisqa nom. */
const RASM_T = { kazus: 'dalil', taqdim: 'kodeks', notes: 'kodeks', qoida: 'kodeks', video: 'kodeks', uy: 'kodeks', belgi: 'dalil', jadval: 'tas', sorov: 'quiz', nazorat: 'quiz', sem: 'court' };
export const bosqichRasm = s => (s.t === 'zanjir' ? s.k || 'quiz' : s.t === 'doska' ? DOSKA_NOM.find(([g]) => g === s.g)?.[2] || 'race' : RASM_T[s.t] || 'quiz');
const bosqichNom = s => (s.t === 'zanjir' ? oyinNomi(s.k) : s.t === 'doska' ? DOSKA_NOM.find(([g]) => g === s.g)?.[1] : null);
const yagona = L => [...new Set(L.filter(Boolean))];

// 17.12 (Sultan karta 8/13): har ishning O'Z rasmi — bitta katta rasm (ma'ruzada 1-slayd, darsda birinchi o'yin), 3 ta bir xil kollaj emas
const miniRasm = src => h('span.ish__rasm.ish__rasm--bir', { 'aria-hidden': 'true' }, h('img', { src, alt: '', loading: 'lazy', width: 96, height: 54, onerror: e => (e.target.src = '/rasm/oyin/quiz.webp') }));
// 18.12 (Sultan): karta fan rangi + belgisi va Ma'ruza/Seminar yorlig'i bilan farqlanadi
const FAN_HUE = { jh: 6, dhn: 218, fh: 280, kh: 32, mah: 152 };
const fanHue = f => FAN_HUE[f] ?? [...f].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const darsTur = l => ((l.sg || []).some(s => s.t === 'taqdim') || /ma['’‘]?ruza/i.test(l.nm || '') ? 'maruza' : 'seminar');
const fanTile = (f, tur) => h('span.ish__rasm.ish__fan', { 'aria-hidden': 'true', style: { '--h': String(fanHue(f)) } }, h('b', (f || '?').toUpperCase()), h('i', tur === 'maruza' ? 'MA’RUZA' : 'SEMINAR'));
const OYIN_T = new Set(['zanjir', 'doska']);
const darsRasm = sg => '/rasm/oyin/' + bosqichRasm(sg.find(s => OYIN_T.has(s.t)) || sg.find(s => s.t !== 'taqdim' && s.t !== 'notes') || sg[0] || { t: 'sorov' }) + '.webp';

/** «⋯» menyu: tashqarida bosilsa yopiladi; bir vaqtda bittasi ochiq. */
function kop(...amallar) {
  const d = h('details.ish-kop', h('summary', { 'aria-label': 'Boshqa amallar', title: 'Boshqa amallar' }, h('span', '⋯')), h('div.ish-kop__menyu', { role: 'menu' }, ...amallar.filter(Boolean)));
  d.addEventListener('toggle', () => {
    if (!d.open) return;
    for (const x of document.querySelectorAll('.ish-kop[open]')) if (x !== d) x.open = false;
    const yop = e => (d.contains(e.target) ? null : ((d.open = false), removeEventListener('pointerdown', yop, true)));
    addEventListener('pointerdown', yop, true);
  });
  return d;
}
const band = (nom, ik, o) => h(o.href ? 'a.ish-kop__b' : 'button.ish-kop__b', { role: 'menuitem', ...(o.href ? { href: o.href } : { type: 'button', onclick: e => (e.currentTarget.closest('details').open = false, o.onclick(e)) }), class: o.xavf ? 'ish-kop__b--xavf' : '' }, ikon(ik, { o: 18 }), h('span', nom));

function guruhTanlov(G) {
  if (!G.length) return null; // 14A: guruh yo'q — so'ralmaydi, darhol «Ochiq seminar»
  const eski = localStorage.getItem(CLS_K);
  const sel = h(
    'select.kiritma.kiritma--kichik.ish-guruh',
    { 'aria-label': 'Guruh', title: 'Dars qaysi guruh bilan o‘tadi', onchange: e => localStorage.setItem(CLS_K, e.target.value) },
    ...G.map(g => h('option', { value: g.c, selected: g.c === eski }, g.nom)),
    h('option', { value: '0', selected: eski === '0' }, 'Ochiq seminar'),
  );
  return sel;
}

/** 17.12: tayyor ma'ruzalar (M11, M12, M13) — «Boshlash» bosilganda ustoz hisobida saqlanadi va darhol doska ochiladi. */
const TAYYOR = [
  { tpl: 'dhn13', dir: 'dhn13', set: 'dhn-d13', nm: "Huquqning shakli (manbalari) · ma'ruza", iz: '23 so‘rov · 45 slayd · Duel turnir' },
  { tpl: 'm13', dir: 'm13', set: 'jh-m13', nm: "Jinoiy javobgarlikdan ozod qilish · ma'ruza", iz: '4 video · 37 so‘rov · Duel turnir' },
  { tpl: 'm12', dir: 'm12', set: 'jh-m12', nm: "Jazo tayinlash · ma'ruza", iz: '4 video · 24 so‘rov · Duel turnir' },
  { tpl: 'm11', dir: 'm11', set: 'jh-m11', nm: "Jazoning tushunchasi va jazolar tizimi · ma'ruza", iz: '8 video · 22 so‘rov · Duel turnir' },
];
function tayyorKarta(m, G) {
  const url = (o = {}) => '/studiya/dars/yangi?' + new URLSearchParams({ set: m.set, tpl: m.tpl, ...o });
  const gSel = guruhTanlov(G);
  return h(
    'article.ish', { dataset: { tur: 'maruza' } },
    h('a.ish__bosh', { href: url(), 'aria-label': m.nm + ' — ochish' }, fanTile(m.set.split('-')[0], 'maruza'), h('span.ish__matn', h('strong', m.nm), h('small', m.iz))),
    h('span.ish__belgi', { dataset: { b: 'yangi' } }, 'Tayyor ma’ruza'),
    h(
      'div.ish__amal',
      gSel,
      tugma('Boshlash', { onclick: () => bor(url({ boshla: 1, ...(gSel ? { cls: gSel.value } : {}) })), kichik: true, ikonka: 'oyinlar' }),
      kop(band('Tahrir', 'qalam', { href: url() })),
    ),
  );
}

function darsKarta(l, d, G, qayta) {
  const ot = d.ot?.[l.id];
  const live = d.live?.id === l.id && !d.live.sinov && d.live.codes?.length ? d.live : null;
  const eski = live && Date.now() - live.ts > 3 * 36e5;
  const sg = l.sg || [];
  const oyinlar = yagona(sg.map(bosqichNom)).slice(0, 3);
  const belgi = live ? (eski ? 'Yakunlanmagan' : 'Davom etmoqda') : ot?.n ? ot.n + '× o‘tkazildi' : 'Yangi';
  const efir = '/studiya/dars/' + l.id + '/efir';
  const gSel = live && !eski ? null : guruhTanlov(G);
  const boshla = () => bor(gSel ? efir + '?cls=' + encodeURIComponent(gSel.value) : efir);
  const yakunla = async () => {
    const r = await api('web.dars.live', { token: S.token, id: live.id, end: 1, codes: live.codes, cls: live.cls || '', clsNom: G.find(g => g.c === live.cls)?.nom || '' });
    if (r.ok || r.err === 'tugagan') return (xabarnoma('Dars yakunlandi, natija saqlandi'), qayta());
    xabarnoma('Yakunlanmadi: ' + xatoMatni(r.err), 'xato');
  };
  const nusxa = async () => {
    const u = await api('web.dars.ulash', { token: S.token, id: l.id });
    const n = u.ok ? await api('web.dars.nusxa', { token: S.token, id: l.id }) : u;
    if (n.ok) return (xabarnoma('Nusxa olindi'), qayta());
    xabarnoma(xatoMatni(n.err), 'xato');
  };
  const ochir = async () => {
    if (!confirm('«' + l.nm + '» darsi o‘chirilsinmi?')) return;
    const r = await api('web.dars.del', { token: S.token, id: l.id });
    if (r.ok) return qayta();
    xabarnoma('O‘chirilmadi: ' + xatoMatni(r.err), 'xato');
  };
  return h(
    'article.ish' + (live ? '.ish--jonli' : ''),
    { dataset: { tur: darsTur(l) } },
    h('a.ish__bosh', { href: '/studiya/dars/' + l.id, 'aria-label': l.nm + ' — tahrirlash' }, fanTile((l.set || l.fk || '').split('-')[0], darsTur(l)), h('span.ish__matn', h('strong', l.nm), h('small', [sg.length + ' bosqich', oyinlar.join(', '), l.ts ? sana(l.ts) : ''].filter(Boolean).join(' · ')))),
    h('span.ish__belgi', { dataset: { b: live ? 'jonli' : ot?.n ? 'otdi' : 'yangi' } }, belgi),
    h(
      'div.ish__amal',
      gSel,
      live && !eski ? tugma('Davom ettirish', { onclick: () => bor(efir), kichik: true, ikonka: 'strelka' }) : tugma('Boshlash', { onclick: boshla, kichik: true, ikonka: 'oyinlar' }),
      kop(
        band('Tahrir', 'qalam', { href: '/studiya/dars/' + l.id }),
        band('Ulashish', 'ulash', {
          onclick: ulashishOch(l.nm, '/studiya/dars/' + l.id + '/nusxa', { oldin: darsUlashOldin(l) }),
        }),
        band('Nusxa olish', 'nusxa', { onclick: nusxa }),
        band('Repetitsiya', 'monitor', { href: efir + '?sinov=1' }),
        band('Natijalar', 'grafik', { href: '/studiya/natija' }),
        live ? band('Yakunlash', 'tasdiq', { onclick: yakunla }) : null,
        band('O‘chirish', 'yop', { onclick: ochir, xavf: 1 }),
      ),
    ),
  );
}

function oyinKarta(g, qayta) {
  const ochir = async () => {
    if (!confirm('«' + g.title + '» o‘yini o‘chirilsinmi?')) return;
    const r = await api('web.ug.del', { token: S.token, id: g.id });
    if (r.ok) return qayta();
    xabarnoma('O‘chirilmadi: ' + xatoMatni(r.err), 'xato');
  };
  return h(
    'article.ish',
    h('a.ish__bosh', { href: '/studiya/yarat?id=' + g.id, 'aria-label': g.title + ' — tahrirlash' }, miniRasm([g.type === 'xotira' ? 'juft' : g.type === 'bahs' ? 'court' : 'quiz']), h('span.ish__matn', h('strong', g.title), h('small', ['O‘yin', g.n + ' savol', g.ts ? sana(g.ts) : ''].filter(Boolean).join(' · ')))),
    h('span.ish__belgi', { dataset: { b: g.p ? 'otdi' : 'yangi' } }, g.p ? g.p + '× o‘ynaldi' : 'Yangi'),
    h(
      'div.ish__amal',
      tugma('Boshlash', { href: '/u/' + g.id, kichik: true, ikonka: 'oyinlar' }),
      kop(
        band('Tahrir', 'qalam', { href: '/studiya/yarat?id=' + g.id }),
        band('Ulashish', 'ulash', { onclick: ulashishOch(g.title, '/u/' + g.id) }),
        band('Natijalar', 'grafik', { href: '/studiya/oyin/' + g.id }),
        band('O‘chirish', 'yop', { onclick: ochir, xavf: 1 }),
      ),
    ),
  );
}

/** Ishlarim ro'yxati. son — bosh ekranda nechta (10A: 4 ta), yo'q bo'lsa hammasi. */
export function ishlarim({ son, bosh: boshEkran } = {}) {
  const joy = h('div.ishlar', skelet('qator', son || 3));
  const yukla = () =>
    Promise.all([api('web.dars.list', { token: S.token, ot: 1, guruhlar: 1 }), api('web.ug.mine', { token: S.token, stok: S.stok }).catch(() => ({}))]).then(([d, o]) => {
      const G = d.guruhlar || [];
      const L = [
        ...(d.les || []).map(l => ({ ts: Math.max(l.ts || 0, d.ot?.[l.id]?.ts || 0, d.live?.id === l.id ? 9e15 : 0), node: () => darsKarta(l, d, G, yukla) })),
        ...(o.list || []).map(g => ({ ts: g.ts || 0, node: () => oyinKarta(g, yukla) })),
        // 17.12 (Sultan karta): tayyor ma'ruzalar ustozning Ishlarim'ida o'zi turadi — hali o'zida nusxasi bo'lmasa
        ...(S.ustoz || S.rol === 'admin' ? TAYYOR.filter(m => !(d.les || []).some(l => l.nm === m.nm)).map(m => ({ ts: 5e15, node: () => tayyorKarta(m, G) })) : []),
      ].sort((a, b) => b.ts - a.ts);
      if (!L.length) return boshEkran ? joy.closest('section')?.remove() : mount(joy, bosh({ ikonka: 'studiya', nom: 'Hali ish yo‘q', amal: tugma('Yangi dars', { href: '/studiya?tur=dars', ikonka: 'plus' }) }));
      mount(joy, ...(son ? L.slice(0, son) : L).map(x => x.node()));
    });
  yukla();
  return joy;
}
