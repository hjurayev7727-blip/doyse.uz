// Studiya · Darslarim va dars muharriri (11.12.2026): eski #/ustoz konstruktori o'rniga yangi dizaynda.
// /studiya/darslar — ro'yxat; /studiya/dars/yangi?set&tpl&n&pre — mavzudan yig'ib saqlaydi; /studiya/dars/:id — muharrir (avtosaqlash).
// Server o'zgarmaydi: web.dars.list / save / del. Har bosqich mazmuni shu yerda (kazus, metodika, video, taqdimot, javob turlari); doska — /studiya/dars/:id/efir.
import './darsmuharrir.css';
import { h, sana, mount } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, xato, tugma, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { DOSKA_NOM, MARUZA_T, TURLAR, OZ_K, oyinTanlovi, oyinNomi, sinovda, daqiqa, jamiDaqiqa, darsYasash, nomYangila, savolliJami, savolSoniMosla, savolYig, raundlarga } from '../core/darsQurish.js';
import { coinYangila } from '../ui/qobiq.js';
import { ulashish } from '../ui/ulashish.js';
import { savolYozish } from './savol-yozish.js';
import { bosqichRasm } from './studiya-ish.js';
import { darsUlashOldin } from '../ui/dars-ulash.js';
import { mavzuSavollari } from './mavzu-select.js';
import { darsTekshir, rasmlar } from '../core/savol-tekshir.js';

const YOL = [
  { nom: 'Bosh', url: '/' },
  { nom: 'Studio', url: '/studiya' },
];
const XATO = { noust: 'Hisobingiz bloklangan. Admin bilan bog‘laning.', max: 'Darslar soni chegaraga yetdi (120). Keraksizini o‘chiring.', mavzu: 'Bu mavzuda savollar topilmadi. Boshqa mavzuni tanlang.' };
const xm = e => XATO[e] || xatoMatni(e);

// takror bo'lmasin: bazada yetmasa AI yangi savol yozadi (18.12, 1-karta); xato bo'lsa — xato kodi
async function aiToldirQ(l, kerak) {
  const t = (l.nm || '').replace(/\s\+\s\d+\s*mavzu$/, '') || l.fanN || 'Huquq';
  for (let u = 0; u < 5 && kerak > 0; u++) {
    const g = await api('web.ug.ai', { token: S.token, type: 'quiz', src: 'free', topic: t, n: Math.min(15, kerak) });
    if (g.err || !g.items?.length) return g.err || 'ai';
    const bor = new Set((l.qs || []).map(x => x.q));
    const yangi = g.items.filter(x => x.q && x.o?.length >= 2 && !bor.has(x.q)).map(x => ({ q: x.q, o: x.o, c: x.c | 0, ...(x.e ? { e: x.e } : {}) }));
    l.qs = [...(l.qs || []), ...yangi].slice(0, 400);
    kerak -= yangi.length;
  }
  return '';
}

export default async function darsMuharrir({ p, query }) {
  if (!kirganmi()) return { title: 'Darslarim', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Darslarim' }), kirishKerak('Dars tuzish')) };
  if (p.id === 'yangi') return yangi(query);
  const r = await api('web.dars.list', { token: S.token });
  if (r.err) return { title: 'Darslarim', node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Darslarim' }), xato(r.err, () => location.reload())) };
  if (!p.id) return (bor('/studiya?tab=mening', { almashtir: true }), { title: 'Ishlarim', node: h('div') }); // 16.12 (47 karta 46A): Darslarim alohida sahifa emas
  const l = nomYangila((r.les || []).find(x => x.id === p.id));
  if (!l) return (await import('./topilmadi.js')).default();
  const F = await fanlar().catch(() => ({ fans: [] }));
  return muharrir(l, F.fans || [], query);
}

/** H12: Studiya «interaktiv» kartasi → shu element qo'shilgan yangi dars. */
const ELEMENT = {
  sorov: () => ({ t: 'sorov', name: "Kirish so'rovi", n: 3 }),
  tekshir: () => ({ t: 'sorov', name: 'Tekshiruv savoli', n: 3 }),
  yakuniy: () => ({ t: 'sorov', name: 'Yakuniy savol', n: 3 }),
  kazus: () => ({ t: 'kazus', name: 'Kazus', n: 12 }),
  notes: () => ({ t: 'notes', name: 'Qoidalar', n: 10 }),
  video: () => ({ t: 'video', name: 'Video', n: 10 }),
  taqdim: () => ({ t: 'taqdim', name: 'Taqdimot', n: 15 }),
  metod: () => ({ t: 'metod', name: 'Metodika', n: 15 }),
  bulut: () => ({ t: 'bulut', name: "So'z buluti", n: 3, q: '' }),
  ovoz: () => ({ t: 'ovoz', name: 'Ovoz berish', n: 2, q: '', o: ['Ha', 'Yo‘q'] }),
  zanjir: () => ({ t: 'zanjir', name: 'Viktorina', n: 10, k: 'quiz' }),
  blits: () => ({ t: 'zanjir', name: 'Blits turnir', n: 10, k: 'race' }),
  nazorat: () => ({ t: 'nazorat', name: 'Nazorat testi', n: 10 }),
  uy: () => ({ t: 'uy', name: 'Uyga vazifa', n: 10 }),
  sem: () => ({ t: 'sem', name: 'Klassik seminar', n: 1 }),
};
const AI_XATO = {
  coins: 'Coin yetmaydi: AI dars — 100 coin (Premium va ustozlarga bepul).',
  off: 'AI hozir o‘chiq. Shablondan yig‘ib ko‘ring.',
  goal: 'Dars maqsadini batafsilroq yozing (kamida 10 belgi).',
  month: 'Bu oylik AI limiti tugadi.',
  budget: 'Bu oy AI byudjeti tugadi. Shablondan yig‘ing.',
  limit: 'Biroz kuting va qayta urining.',
  ai: 'AI javob bermadi, coin qaytarildi. Qayta urinib ko‘ring.',
};

async function yangi(q) {
  const set = q.get('set') || '';
  const goal = q.get('ai') || '';
  const el = q.get('el') || '';
  // S17 (12.12): AI ishlayotganda qadamlar ko'rinadi (bo'sh aylana o'rniga)
  const QADAM = goal ? ['Mavzu o‘rganilmoqda', 'Dars maqsadi yozilmoqda', 'Bosqichlar tuzilmoqda', 'Savollar bazadan tanlanmoqda', 'O‘yinlar joylanmoqda', 'Dars saqlanmoqda'] : ['Savollar olinmoqda', 'Kazus va o‘yinlar tanlanmoqda', 'Dars saqlanmoqda'];
  const qadamlar = h('ol.dm-qadamlar', ...QADAM.map((t, i) => h('li', { class: i ? '' : 'faol' }, h('span.dm-qadamlar__b'), t)));
  let qi = 0;
  const qt = setInterval(() => {
    if (!qadamlar.isConnected && qi) return clearInterval(qt);
    if (qi >= QADAM.length - 2) return;
    qadamlar.children[qi].className = 'tayyor';
    qadamlar.children[++qi].className = 'faol';
  }, goal ? 3500 : 900);
  const kut = h('div.sahifa', sarlavha({ yol: YOL, nom: "Dars yig'ilmoqda" }), h('div.dm-yuk', h('span.dm-aylana'), qadamlar));
  const qayt = (nom, matn, ...t) => kut.replaceChildren(sarlavha({ yol: YOL, nom }), xabarnoma(matn, 'xato'), h('div.qator-amal', ...t, tugma('Studiyaga qaytish', { href: '/studiya?tur=dars#st-gen', tur: 'oq' })));
  (async () => {
    let l;
    if (el && ELEMENT[el]) l = { nm: 'Yangi dars', set: SET_RE.test(set) ? set : '', fanN: '', tags: [], sg: [ELEMENT[el]()] };
    else {
      let sgAI, nom, qsAI;
      if (goal) {
        const a = await api('web.dars.ai', { token: S.token, goal: goal === '-' ? '' : goal, title: q.get('mavzu') || '', dur: Number(q.get('dur')) || 80 });
        if (a.err) return qayt('AI dars tuzilmadi', AI_XATO[a.err] || xm(a.err), a.err === 'coins' ? tugma('Coin olish', { href: '/coin/olish' }) : tugma('Shablondan yig‘ish', { href: '/studiya/dars/yangi?set=' + encodeURIComponent(set) + '&tpl=toliq' }));
        if (a.paid) coinYangila(Math.max(0, (S.tanga || 0) - a.paid));
        sgAI = a.sg;
        nom = a.title;
        // 17.12: ro'yxatda yo'q mavzu — bazada savol yo'q, o'yin savollarini ham AI tuzadi (xatoda coin qaytadi)
        if (!set) {
          const g = await api('web.ug.ai', { token: S.token, type: 'quiz', src: 'free', topic: q.get('mavzu') || nom || '', n: 15 });
          if (g.err) return qayt('AI savollar tuzilmadi', AI_XATO[g.err] || xm(g.err), tugma('«O‘zim yozaman» bilan yaratish', { href: '/studiya?tur=dars#st-gen' }));
          qsAI = (g.items || []).filter(x => x.q && x.o?.length >= 2).map(x => ({ q: x.q, o: x.o, c: x.c | 0, ...(x.e ? { e: x.e } : {}) }));
        }
      } else if (!set) nom = q.get('mavzu') || '';
      // 16.12: konstruktor (kon=1) — tanlangan o'yinlar tartibi, darsga umumiy sozlama (vaqt, reyting, musiqa)
      const o = {};
      for (const k of ['tm', 'lb']) if (q.get(k) != null && q.get(k) !== '') o[k] = Number(q.get(k));
      if (q.get('mus') != null) o.mus = q.get('mus');
      l = await darsYasash({ set, sets: (q.get('sets') || '').split(',').filter(x => /^[a-z0-9]+-[a-z0-9]+$/.test(x)), sn: Number(q.get('sn')) || 0, tpl: q.get('tpl') || 'toliq', oyinlar: (q.get('oyin') || '').split(',').filter(Boolean), qs: q.get('oz') === '1' ? ozOl() : qsAI || null, sgAI, nom, kon: q.get('kon') === '1', o, uy: q.get('uy') !== '0', daq: Number(q.get('dq')) || 0 });
      if (l.err) return qayt("Dars yig'ilmadi", xm(l.err));
      // ustoz so'ragan son bazadagidan ko'p bo'lsa — yetmagan savollarni AI yozadi (takror bo'lmasin), AI bo'lmasa son bazadagicha qoladi
      const sn0 = Number(q.get('sn')) || 0;
      if (sn0 && l.qs?.length && l.qs.length < sn0) {
        await aiToldirQ(l, sn0 - l.qs.length);
        l.sg = raundlarga(savolSoniMosla(l.sg, Math.min(sn0, l.qs.length)));
      }
    }
    const F = await fanlar().catch(() => ({ fans: [] }));
    l.fanN = (F.fans || []).find(f => f.id === l.set.split('-')[0])?.n || '';
    const r = await api('web.dars.save', { token: S.token, les: l });
    if (!r.ok) return qayt('Dars saqlanmadi', xm(r.err));
    // 16.12 (47 karta, 30A): «Yaratish va boshlash» — saqlangach darhol doska
    bor('/studiya/dars/' + r.les.id + (q.get('boshla') === '1' ? '/efir' + (q.get('cls') ? '?cls=' + encodeURIComponent(q.get('cls')) : '') : ''), { almashtir: true });
  })();
  return { title: "Dars yig'ilmoqda", node: kut };
}
function ozOl() {
  try {
    return JSON.parse(sessionStorage.getItem(OZ_K) || '[]');
  } catch {
    return [];
  }
}
const SET_RE = /^[a-z0-9]{1,8}-[a-z0-9_]{1,24}$/;

/** 15.12: darsni boshqa ustozga havola bilan berish — havola faqat shu bosilgach ishlaydi. */
export const darsUlash = l => ulashish(l.nm, '/studiya/dars/' + l.id + '/nusxa', { oldin: darsUlashOldin(l) });

/** Ulashilgan dars: tarkibi va «O'zimga nusxalash». */
export async function nusxaSahifa({ p }) {
  // 17.12: dars ochiq bo'lsa — eski havola yangi doyse.uz/<fan>/<nom> ga o'tadi
  const ye = await apiGet('dars', { id: p.id }, { ttl: 15_000 });
  if (!ye.err && ye.fk && ye.sl) {
    bor('/' + ye.fk + '/' + ye.sl, { almashtir: true });
    return { title: ye.nm, node: h('div') };
  }
  const bosh0 = nom => sarlavha({ yol: YOL, nom });
  if (!kirganmi()) return { title: 'Ulashilgan dars', node: h('div.sahifa', bosh0('Ulashilgan dars'), kirishKerak('Darsni nusxalash')) };
  const r = await api('web.dars.korish', { token: S.token, id: p.id });
  if (r.err) return { title: 'Ulashilgan dars', node: h('div.sahifa', bosh0('Ulashilgan dars'), bosh({ ikonka: 'dars', nom: 'Dars topilmadi', matn: 'Ustoz darsni o‘chirgan bo‘lishi mumkin.', amal: tugma('Studio', { href: '/studiya' }) })) };
  const nusxa = async e => {
    e.currentTarget.disabled = true;
    const n = await api('web.dars.nusxa', { token: S.token, id: p.id });
    if (n.ok) return bor('/studiya/dars/' + n.id);
    e.target.closest('button').disabled = false;
    xabarnoma(xm(n.err), 'xato');
  };
  return {
    title: r.les.nm,
    node: h(
      'div.sahifa',
      bosh0(r.les.nm),
      h(
        'section.dm-karta',
        h('p.dm-meta', [r.by && 'Creator: ' + r.by, r.les.fanN, jamiDaqiqa(r.les) + ' daqiqa', r.les.qs ? r.les.qs + ' ta o‘z savoli' : ''].filter(Boolean).join(' · ')),
        h('ol.dm-ulash', ...r.les.sg.map((s, i) => h('li', h('span.dm-raqam', String(i + 1)), h('strong', s.name), h('small', daqiqa(s) + ' daqiqa')))),
        r.ozi ? tugma('Tahrirlash', { href: '/studiya/dars/' + p.id }) : tugma('O‘zimga nusxalash', { ikonka: 'plus', onclick: nusxa }),
      ),
    ),
  };
}

function royxat(L) {
  const qatorlar = L.map(l =>
    h(
      'a.dm-qator',
      { href: '/studiya/dars/' + l.id },
      h('span.dm-qator__ikon', ikon('dars', { o: 22 })),
      h('span.dm-qator__matn', h('strong', l.nm), h('small', [l.fanN, l.sg.length + ' bosqich', jamiDaqiqa(l) + ' daqiqa'].filter(Boolean).join(' · '))),
      h('span.dm-qator__sana', l.ts ? sana(l.ts) : ''),
      ikon('ong', { o: 18 }),
    ),
  );
  const node = h(
    'div.sahifa',
    sarlavha({ yol: YOL, nom: 'Darslarim', izoh: L.length + ' ta dars', amal: tugma('Yangi dars', { href: '/studiya?tur=dars#st-gen', ikonka: 'plus' }) }),
    L.length ? h('div.dm-royxat', ...qatorlar) : bosh({ ikonka: 'dars', nom: 'Hali dars yo‘q', matn: 'Generatorda mavzu va formatni tanlang — dars bir bosishda yig‘iladi.', amal: tugma("Dars yig'ish", { href: '/studiya?tur=dars#st-gen' }) }),
  );
  return { title: 'Darslarim', node };
}

/** 16.12: boshlashdan oldingi tekshiruv — rasmlar haqiqatan yuklanadimi, shu yerda sinaladi (muharrir va doska uchun bitta). */
export async function tekshiruv(l) {
  const yiq = new Set();
  await Promise.all(
    rasmlar(l).map(
      u =>
        new Promise(ok => {
          const r = new Image();
          r.onload = ok;
          r.onerror = () => (yiq.add(u), ok());
          setTimeout(ok, 5000); // sekin tarmoq — xato emas
          r.src = /^(\/|https?:|data:)/.test(u) ? u : '/api/tq/' + u;
        }),
    ),
  );
  return darsTekshir(l, yiq);
}
export const tekshirRoyxati = (R, och) =>
  h(
    'ul.dm-tek',
    R.map(x => h('li', h(och ? 'button.dm-tek__b' : 'a.dm-tek__b', { class: 'dm-tek__b--' + x.daraja, ...(och ? { type: 'button', onclick: () => och(x) } : { href: x.url }) }, h('span', x.matn), ikon('ong', { o: 18 })))),
  );

function muharrir(l, fans, query) {
  let vaqt;
  let havolaYangila;
  let oqim = Promise.resolve(); // saqlashlar ketma-ket: kechikkan eski so'rov yangisini bosib ketmasin
  const holat = h('span.dm-holat', { 'aria-live': 'polite' }, 'Saqlangan');
  const saqla = () => {
    holat.textContent = 'Saqlanmoqda…';
    clearTimeout(vaqt);
    vaqt = setTimeout(yoz, 600);
    if (tek.childElementCount) tekshir(); // ochiq ro'yxat tuzatish bilan birga qisqaradi
  };
  const yoz = () => {
    clearTimeout(vaqt);
    return (oqim = oqim.then(async () => {
      // 18.12 (5-karta): vaqtinchalik xatoda o'zi qayta urinadi; oxirida xato kodi ham ko'rsatiladi
      let r = await api('web.dars.save', { token: S.token, les: l });
      for (let u = 1; !r.ok && u <= 3 && !['band', 'max', 'noust', 'auth', 'yopiq'].includes(r.err); u++) {
        holat.textContent = 'Saqlanmadi, qayta urinilmoqda…';
        await new Promise(y => setTimeout(y, 900 * u));
        r = await api('web.dars.save', { token: S.token, les: l });
      }
      holat.textContent = r.ok ? 'Saqlandi' : 'Saqlanmadi: ' + (r.err === 'band' ? 'bu havola nomi band' : xm(r.err)) + (r.err ? ' (kod: ' + r.err + ')' : '');
      if (!r.ok) try { localStorage.setItem('dy_zaxira_' + l.id, JSON.stringify(l)); } catch {}
      holat.classList.toggle('dm-holat--xato', !r.ok);
      if (r.ok && r.les) {
        l.sl = r.les.sl;
        l.fk = r.les.fk;
        if (typeof havolaYangila === 'function') havolaYangila();
      }
      if (r.err === 'band' && l.sl0 !== undefined) l.sl = l.sl0;
      return !!r.ok;
    }));
  };
  // 16.12: dars xatosi doskada emas, shu yerda ko'rinadi. Jiddiysi boshlashni to'sadi, har qator o'sha savolga olib boradi.
  const tek = h('section.dm-tek-joy', { 'aria-live': 'polite' });
  let boshla = null; // tekshiruvdan keyin bajariladigan ish: doska, repetitsiya yoki ko'rik
  // tayyor() matnsiz kartochkani tashlab yuboradi — o'rni yo'qolmasin, ro'yxat kartochkalardan yig'iladi
  const kartalar = () => [...ozSavol.node.querySelectorAll('.jy-savol')];
  const hammaSavol = () => {
    const T = ozSavol.tayyor();
    return kartalar().map(k => (k.querySelector('.jy-q').value.trim().length >= 3 ? T.shift() : { q: '', o: [...k.querySelectorAll('.jy-var input.kiritma')].map(x => x.value) }));
  };
  const och = ({ joy, i }) => {
    const el = joy === 'savol' ? kartalar()[i] : ro.children[i];
    if (!el) return;
    if (joy === 'savol') el.closest('details').open = true;
    const d = el.querySelector('details.dm-mazmun');
    if (d) d.open = true;
    el.scrollIntoView({ block: 'center' });
    el.classList.add('dm-tek-nishon');
    setTimeout(() => el.classList.remove('dm-tek-nishon'), 2500);
    (joy === 'savol' ? el.querySelector('.jy-q') : d?.querySelector('input, textarea, select') || el.querySelector('input'))?.focus({ preventScroll: true });
  };
  let tekN = 0;
  async function tekshir() {
    const n = ++tekN;
    const R = await tekshiruv({ ...l, qs: hammaSavol() });
    if (n !== tekN) return null;
    const j = R.filter(x => x.daraja === 'jiddiy').length;
    mount(
      tek,
      R.length
        ? h('div.dm-karta', h('h2.dm-sar', j ? 'Avval tuzating' : 'Boshlashdan oldin qarang'), tekshirRoyxati(R, och), !j && boshla ? h('div.qator-amal', tugma('Baribir boshlash', { onclick: () => boshla() })) : null)
        : null,
    );
    return R;
  }
  const boshlash = ish => async () => {
    boshla = ish;
    if (!(await yoz())) return xabarnoma('Dars saqlanmadi. Internetni tekshiring.', 'xato');
    const R = await tekshir();
    if (R && !R.length) return ish();
    tek.scrollIntoView({ block: 'center' });
  };
  const meta = h('p.dm-meta');
  let svYang = () => {};
  const metaYangila = () => (svYang(), meta.replaceChildren([l.fanN || fans.find(f => f.id === l.set.split('-')[0])?.n, l.sg.length + ' bosqich', jamiDaqiqa(l) + ' daqiqa'].filter(Boolean).join(' · ')));
  const nom = h('input.kiritma.dm-nom', { value: l.nm, maxlength: 80, 'aria-label': 'Dars nomi', oninput: e => ((l.nm = e.target.value.trim() || 'Nomsiz dars'), saqla()) });

  const ro = h('ol.dm-bosqichlar');
  const chiz = () => {
    ro.replaceChildren(...l.sg.map((s, i) => bosqich(s, i)));
    metaYangila();
  };
  const ozgar = () => (chiz(), saqla());
  const bosqich = (s, i) => {
    const [tnom, birlik, min, maks] = TURLAR[s.t] || [s.t, '', 1, 1];
    const qadam = d => () => {
      s.n = Math.max(min, Math.min(maks, s.n + d));
      ozgar();
    };
    const sur = d => () => {
      const j = i + d;
      if (j < 0 || j >= l.sg.length) return;
      [l.sg[i], l.sg[j]] = [l.sg[j], l.sg[i]];
      ozgar();
    };
    const kichik = (ik, label, fn, off, sinf = '') => h('button.dm-kichik' + sinf, { type: 'button', 'aria-label': label, title: label, onclick: fn, disabled: off }, ik.length === 1 ? h('b', ik) : ikon(ik, { o: 18 }));
    return h(
      'li.dm-bosqich',
      h('span.dm-raqam', String(i + 1)),
      // 16.12 (47 karta 32A): bitta qator — mini rasm + bitta nom; o'yin bosqichida bosilsa rasmli katalog ochiladi va o'yin almashadi
      h(
        'div.dm-bosqich__asos.dm-bosqich__asos--bir',
        ['zanjir', 'doska'].includes(s.t)
          ? h('button.dm-almash', { type: 'button', title: 'O‘yinni almashtirish', onclick: () => katalogOyna(x => (Object.assign(s, x, { n: s.n }), s.t === 'zanjir' ? delete s.g : delete s.k, ozgar()), s.t) }, h('img', { src: '/rasm/oyin/' + bosqichRasm(s) + '.webp', alt: '', width: 64, height: 36 }), h('strong', s.name), h('small', 'almashtirish ▾'))
          : h('span.dm-almash.dm-almash--tur', h('img', { src: '/rasm/oyin/' + bosqichRasm(s) + '.webp', alt: '', width: 64, height: 36 }), h('input.kiritma.dm-bosqich__nom', { value: s.name, maxlength: 60, 'aria-label': i + 1 + '-bosqich nomi', oninput: e => ((s.name = e.target.value.trim() || tnom), saqla()) })),
      ),
      birlik
        ? h('div.dm-son' + (birlik === 'savol' ? '.dm-son--sv' : ''), kichik('−', 'Kamaytirish', qadam(-1), s.n <= min), h('span', birlik === 'savol' && maks > 30 ? h('input.dm-son__in', { type: 'number', inputmode: 'numeric', min, max: maks, value: s.n, 'aria-label': 'Savollar soni', onchange: e => ((s.n = Math.max(min, Math.min(maks, Math.round(+e.target.value) || min))), ozgar()) }) : h('b', String(s.n)), ' ' + birlik), kichik('+', 'Ko‘paytirish', qadam(1), s.n >= maks))
        : h('div.dm-son', h('span', daqiqa(s) + ' daqiqa')),
      h(
        'div.dm-amallar',
        MAZMUN[s.t] &&
          kichik(
            'qalam',
            'Mazmunini tahrirlash',
            e => {
              const d = e.currentTarget.closest('li').querySelector('details.dm-mazmun');
              d.open = !d.open;
            },
            false,
            '.dm-qalam',
          ),
        kichik('strelka', 'Yuqoriga', sur(-1), i === 0, '.dm-yuq'),
        kichik('strelka', 'Pastga', sur(1), i === l.sg.length - 1, '.dm-past'),
        kichik('yop', 'O‘chirish', () => (l.sg.splice(i, 1), ozgar())),
      ),
      MAZMUN[s.t] && h('details.dm-mazmun', h('summary', 'Mazmuni'), h('div.dm-mazmun__ichi', MAZMUN[s.t](s, saqla, chiz))),
      // 16.12 (47 karta 34A): savolli bosqichda — shu o'yinga tushadigan savollar shu yerda ochiladi
      ['zanjir', 'sorov', 'doska', 'nazorat'].includes(s.t) && h('details.dm-savollar', { ontoggle: e => e.currentTarget.open && bosqichSavollari(i, e.currentTarget.lastChild) }, h('summary', 'Savollari'), h('ol.dm-savollar__ruy')),
    );
  };
  // shu bosqichga tushadigan savollar: o'z savollari bo'lsa — ulardan, bo'lmasa mavzu bankidan; oldingi bosqichlar olganidan keyingilari
  async function bosqichSavollari(i, joy) {
    const L = l.qs?.length ? l.qs.filter(x => x.tur !== 'og') : await mavzuSavollari(l.set);
    if (!L.length) return mount(joy, h('li.kichik', 'Savol yo‘q. Pastdagi «O‘z savollarim»dan qo‘shing.'));
    const j = l.sg.slice(0, i).reduce((a, x) => a + (['zanjir', 'sorov', 'doska'].includes(x.t) ? x.n : 0), 0) % L.length;
    const T = [...L.slice(j), ...L.slice(0, j)].slice(0, l.sg[i].n);
    mount(joy, ...T.map(x => h('li', x.q)), h('li.dm-savollar__ozgar', h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => ozBlok.querySelector('details').setAttribute('open', '') || ozBlok.scrollIntoView({ block: 'start' }) }, ikon('qalam', { o: 16 }), h('span', l.qs?.length ? 'Savollarni tahrirlash' : 'O‘z savollarimni yozish'))));
  }

  // 16.12 (47 karta 33A): bitta «+ Bosqich qo'shish» — Yaratishdagi rasmli katalog ochiladi
  // 17.12 (Sultan, 15-karta): ma'ruza vositalari — alohida bo'lim, bir bosishda tayyor namunali bosqich
  const vosita = (ikonka, nom, izoh, yasa) =>
    h('button.dm-vosita', { type: 'button', onclick: () => (l.sg.length >= 40 ? (holat.textContent = 'Ko‘pi bilan 40 bosqich') : (l.sg.push(yasa()), ozgar(), setTimeout(() => node.querySelector('.dm-bosqich:last-child details.dm-mazmun')?.setAttribute('open', ''), 50))) }, ikon(ikonka, { o: 22 }), h('strong', nom), h('small', izoh));
  const vositaBolim = (sar, izoh, ...tugmalar) => h('section.dm-karta.dm-vositalar', h('h2.dm-sar', sar), h('p.dm-meta-qator', izoh), h('div.dm-vositalar__q', ...tugmalar));
  const vositalar = h(
    'div.dm-vositalar-ikki',
    vositaBolim(
      'Ma’ruza vositalari',
      'Bosing — darsning oxiriga namunali bosqich qo‘shiladi, «Mazmuni»da o‘zgartirasiz.',
      vosita('monitor', 'Slaydlar', 'M12 ko‘rinishi: rasm fon, vaqt chizig‘i, ag‘darma kartalar, jadval, iqtibos', () => ({ t: 'taqdim', name: 'Ma’ruza slaydlari', n: 15, sl: [{ k: 't', no: 'I QISM', h: 'Sarlavha', txt: 'Birinchi band\nIkkinchi band' }] })),
      vosita('video', 'Video (mp4)', 'Faylni yuklaysiz — saytning o‘zida, reklamasiz', () => ({ t: 'video', name: 'Video', n: 5 })),
      vosita('kubok', 'Duel turnir', '12 savol, 4 bosqich: guruh → chorak → yarim final → final; chempionga sertifikat', () => ({ t: 'turnir', name: 'Duel turnir', n: 12 })),
    ),
    vositaBolim(
      'Seminar vositalari',
      'Talabalar ishlaydigan bosqichlar: bosing — darsning oxiriga qo‘shiladi.',
      vosita('bolga', 'Siz sudyasiz', 'Kazus, 30 soniya taymer, ovozlar foizi va hukm', () => ({ t: 'sudya', name: 'Siz sudyasiz', n: 3, txt: '', q: 'Qanday hukm chiqarasiz?', o: ['', ''], tm: 30, c: 0, e: '' })),
      vosita('ustunlar', 'Qaror daraxti', 'Har tugunda Ha / Yo‘q ovozi, oxirida qaror', () => ({ t: 'daraxt', name: 'Qaror daraxti', n: 6, txt: '', q: 'Qaysi modda qo‘llanadi?', nd: [{ q: '', to: ['', ''] }] })),
    ),
  );
  const qosh = h(
    'div.dm-qosh',
    tugma('Bosqich qo‘shish', {
      tur: 'oq',
      ikonka: 'plus',
      onclick: () => {
        if (l.sg.length >= 40) return (holat.textContent = 'Ko‘pi bilan 40 bosqich');
        katalogOyna(x => (l.sg.push(x), ozgar()));
      },
    }),
  );

  const ochir = async () => {
    if (!confirm('«' + l.nm + '» darsi o‘chirilsinmi?')) return;
    const r = await api('web.dars.del', { token: S.token, id: l.id });
    if (r.ok) bor('/studiya?tab=mening', { almashtir: true });
    else holat.textContent = 'O‘chirilmadi: ' + xm(r.err);
  };

  // 15.12: yozilgan bo'lsa, darsning hamma o'yinlari mavzu banki o'rniga shu savollar bilan o'tadi
  const ozSavol = savolYozish({ saqlangan: l.qs, turlar: ['test', 'tf'], ozgar: () => ((l.qs = ozSavol.tayyor()), saqla()) });
  const efirUrl = '/studiya/dars/' + encodeURIComponent(l.id) + '/efir';
  // 17.12: ochiqlik (Ochiq / Faqat havola / Yopiq) va havola nomi — doyse.uz/<fan>/<nom>
  l.oc = l.oc || 'ochiq';
  const slKir = h('input.kiritma', {
    value: l.sl || '',
    maxlength: 14,
    placeholder: 'havola nomi',
    'aria-label': 'Havola nomi',
    onchange: e => {
      const v = e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14);
      e.target.value = v;
      if (v && v !== l.sl) {
        l.sl0 = l.sl;
        l.sl = v;
        saqla();
      }
    },
  });
  const slOld = h('span.kichik');
  havolaYangila = () => {
    slKir.value = l.sl || '';
    slOld.textContent = l.sl && l.fk ? 'doyse.uz/' + l.fk + '/' + l.sl : 'Birinchi saqlashdan keyin havola paydo bo‘ladi';
  };
  const OC = { ochiq: 'Ochiq — hamma ko‘radi, qidiruvda chiqadi', havola: 'Faqat havola — havolasi borlar ko‘radi', yopiq: 'Yopiq — faqat o‘zingiz' };
  const ocTanla = h('select.kiritma', { 'aria-label': 'Ochiqlik', onchange: e => ((l.oc = e.target.value), saqla()) }, ...Object.entries(OC).map(([k, v]) => h('option', { value: k, selected: k === l.oc }, v)));
  havolaYangila();
  const ckKat = h('input', { type: 'checkbox', checked: !!l.ck, onchange: e => ((l.ck = e.target.checked ? 1 : 0), saqla()) });
  const havolaBlok = h('section.dm-karta.dm-havola', h('div.dm-havola__qator', maydon('Ochiqlik', ocTanla), maydon('Havola nomi', slKir)), slOld, h('label.dm-ck', ckKat, h('span', 'Muallif (Creator) ismini ko‘rsatish')));
  // 18.12 (Sultan): savollar soni — tayyor tugmalar va raqam; vaqt o'zi mos keladi; yetmasa mavzu(lar) bazasidan to'ldiriladi
  const svEl = h('span.dm-sv__jami', { 'aria-live': 'polite' });
  const svHolat = h('small.kichik');
  const svYoz = h('input.kiritma.dm-sv__in', { type: 'number', min: 1, max: 2000, inputmode: 'numeric', placeholder: 'Boshqa son', 'aria-label': 'Savollar soni' });
  // takror bo'lmasin: bazada yetmasa AI yangi savol yozadi (18.12, 1-karta); AI ishlamasa dars bazadagi son bilan qoladi
  const aiToldir = kerak => aiToldirQ(l, kerak);
  const svQoy = async N => {
    N = Math.max(1, Math.min(2000, Math.round(+N) || 0));
    if (!N) return;
    svHolat.textContent = 'Savollar tayyorlanmoqda…';
    const eski = (l.qs || []).length;
    if (N > eski && l.set) {
      const Y = await savolYig(l.ss?.length ? l.ss : [l.set], N).catch(() => null);
      if (Y?.qs?.length) {
        const bor = new Set((l.qs || []).map(x => x.q));
        l.qs = [...(l.qs || []), ...Y.qs.filter(x => !bor.has(x.q))].slice(0, 400);
      }
    }
    let ai = '';
    const yet = N - (l.qs || []).length;
    if (yet > 0 && (l.qs || []).length) {
      svHolat.textContent = 'Bazada ' + (l.qs || []).length + ' ta savol bor, yetmagan ' + yet + ' tasini AI yozmoqda…';
      ai = await aiToldir(yet);
    }
    const jami = (l.qs || []).length;
    const min = (l.sg || []).filter(x => x.t === 'zanjir' || x.t === 'doska').length;
    // takror bo'lmasligi uchun savol soni ustoz tuzgan savollardan oshmaydi
    const Q = jami ? Math.min(N, jami) : N;
    l.sg = raundlarga(savolSoniMosla(l.sg, Math.max(Q, min)));
    ozgar();
    svHolat.textContent = Q < N ? 'Savollar ' + Q + (ai ? ' tada to‘xtadi: AI yozolmadi. Takror bo‘lmasligi uchun shuncha qoldi.' : ' tada to‘xtadi.') : '';
  };
  svYang = () => (svEl.textContent = savolliJami(l.sg) + ' savol · ' + jamiDaqiqa(l) + ' daqiqa');
  const svBlok = h(
    'section.dm-karta.dm-sv',
    h('h2.dm-sar', 'Savollar soni'),
    h('div.dm-sv__qator', svEl, ...[20, 40, 80, 160].map(n => h('button.chip', { type: 'button', onclick: () => svQoy(n) }, String(n))), svYoz, h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => svQoy(svYoz.value) }, 'Qo‘llash')),
    svHolat,
  );
  const ozBlok = h('section.dm-karta', h('details.dm-oz', { open: !!l.qs?.length }, h('summary.dm-sar', 'O‘z savollarim (ixtiyoriy)'), ozSavol.node));
  chiz();
  const node = h(
    'div.sahifa.dm' + (localStorage.getItem('dy_dm_batafsil') === '1' ? '' : '.dm--oddiy'),
    sarlavha({ yol: [...YOL, { nom: 'Ishlarim', url: '/studiya?tab=mening' }], nom: l.nm }),
    h(
      'section.dm-bosh',
      h('div.dm-bosh__chap', nom, h('p.dm-meta-qator', meta, holat), !l.set && !l.qs?.length && mavzuTanla(l, fans, () => (metaYangila(), saqla()))),
      h(
        'div.dm-bosh__amal',
        tugma('Boshlash', { onclick: boshlash(() => bor(efirUrl)), ikonka: 'oyinlar' }),
        tugma('Repetitsiya', { onclick: boshlash(() => bor(efirUrl + '?sinov=1')), tur: 'oq', ikonka: 'monitor' }),
        h(
          'details.dm-yana',
          h('summary.btn.btn--oq', { 'aria-label': 'Boshqa amallar' }, ikon('menyu', { o: 18 }), h('span', 'Yana')),
          h(
            'div.dm-yana__menyu',
            tugma('Talaba ko‘zi bilan', { onclick: boshlash(async () => (await import('./dars-korik.js')).korik(l)), tur: 'oq', ikonka: 'odamlar' }),
            tugma('Uyga vazifa', { href: '/studiya/vazifa?les=' + encodeURIComponent(l.id), tur: 'oq', ikonka: 'vazifa' }),
            tugma('Varaqa (PDF)', { href: '/studiya/varaq?les=' + encodeURIComponent(l.id), tur: 'oq', ikonka: 'hujjat' }),
            tugma('Natijalar', { href: '/studiya/natija', tur: 'oq', ikonka: 'grafik' }),
            darsUlash(l),
            tugma('Darsni o‘chirish', { tur: 'oq', ikonka: 'yop', onclick: ochir }),
          ),
        ),
      ),
    ),
    tek,
    svBlok,
    h('section.dm-karta', h('h2.dm-sar', 'Dars'), ro, qosh),
    h('button.btn.btn--oq.btn--kichik.dm-batafsil', { type: 'button', onclick: e => { const y = !node.classList.toggle('dm--oddiy'); localStorage.setItem('dy_dm_batafsil', y ? '1' : '0'); e.currentTarget.textContent = y ? 'Oddiy ko‘rinish' : 'Batafsil'; } }, localStorage.getItem('dy_dm_batafsil') === '1' ? 'Oddiy ko‘rinish' : 'Batafsil'),
    vositalar,
    havolaBlok,
    ozBlok,
  );
  // doskadagi tekshiruvdan kelgan havola: ?savol=3 yoki ?bosqich=2
  for (const joy of ['savol', 'bosqich']) if (query?.get(joy)) setTimeout(() => och({ joy, i: query.get(joy) - 1 }), 300);
  return { title: l.nm, node };
}

/** 16.12 (47 karta 32A, 33A): rasmli katalog oynasi — o'yin (yoki dars qismi) tanlansa, tayyor bosqich obyekti qaytadi. faqat — 'zanjir' | 'doska' bo'lsa faqat o'yinlar. */
const QISM = [
  ['kazus', 'Kazus'],
  ['notes', 'Ma’ruza'],
  ['sorov', 'So‘rov'],
  ['taqdim', 'Taqdimot'],
  ['video', 'Video'],
  ['ochiq', 'Ochiq savol'],
  ['ovoz', 'Ovoz berish'],
  ['bulut', 'So‘z buluti'],
  ['belgi', 'Belgilash'],
  ['jadval', 'Jadval'],
  ['nazorat', 'Nazorat testi'],
  ['yoqlama', 'Yo‘qlama'],
  ['uy', 'Uyga vazifa'],
];
function katalogOyna(tanla, faqat) {
  const yasa = (t, x = {}) => {
    const [n, , min] = TURLAR[t];
    return { t, name: n, n: Math.max(min, t === 'kazus' ? 12 : t === 'notes' ? 10 : 3), ...(BOSH[t] ? BOSH[t]() : {}), ...x };
  };
  const G = [
    ['Savolli o‘yinlar', oyinTanlovi().map(([k, nom]) => [k, nom, () => ({ t: 'zanjir', name: nom, n: 10, k })])],
    ['Doska o‘yinlari · telefonsiz', DOSKA_NOM.map(([g, nom, r]) => [r, nom, () => ({ t: 'doska', name: nom, n: 6, g })])],
    ...(faqat ? [] : [['Dars qismlari', QISM.map(([t, nom]) => [bosqichRasm({ t }), nom, () => yasa(t, { name: nom })])]]),
  ];
  const d = h(
    'dialog.dm-katalog',
    { 'aria-label': 'Bosqich tanlash' },
    h('div.dm-katalog__bosh', h('strong', faqat ? 'O‘yinni almashtirish' : 'Bosqich qo‘shish'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    h(
      'div.dm-katalog__ichi',
      ...G.flatMap(([nom, L]) => [
        h('h3', nom),
        h('div.dm-katalog__tor', ...L.map(([r, n, f]) => h('button.dm-katalog__k', { type: 'button', onclick: () => (d.close(), tanla(f())) }, h('img', { src: '/rasm/oyin/' + r + '.webp', alt: '', loading: 'lazy', width: 160, height: 90 }), h('span', n)))),
      ]),
    ),
  );
  d.addEventListener('click', e => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

/* ---------- 17.12: slayd turlari va fayl yuklash ---------- */
const SLAYD_NOM = { t: 'Matn / rasm', q: 'Savol (so‘rov)', kr: 'Kartalar', tl: 'Vaqt chizig‘i', fl: 'Ag‘darma kartalar', tb: 'Solishtirish jadvali', iq: 'Modda / iqtibos', zr: 'Vaqt yo‘laklari' };
const SLAYD_YANGI = {
  t: () => ({ k: 't', h: '', txt: '' }),
  q: () => ({ k: 'q', q: '', o: ['', ''], c: 0 }),
  tl: () => ({ k: 'tl', h: '', it: [{ d: '', t: '' }] }),
  fl: () => ({ k: 'fl', h: '', it: [{ a: '', b: '' }] }),
  tb: () => ({ k: 'tb', h: '', cols: ['', ''], rows: [['', '']] }),
  iq: () => ({ k: 'iq', h: '', txt: '', src: '' }),
  kr: () => ({ k: 'kr', h: '', it: [{ a: '', b: '' }] }),
  zr: () => ({ k: 'zr', h: '', it: [{ a: 'To‘xtatish', b: '', s: [{ w: 30, c: 'g', t: '' }, { w: 40, c: 'h', t: '' }, { w: 30, c: 'g', t: '' }] }] }),
};
const YUK_XATO = { size: 'Fayl juda katta.', type: 'Bu turdagi fayl qabul qilinmaydi.', slow: 'Juda ko‘p yuklandi, birozdan keyin.', off: 'Fayl yuklash hozir ishlamayapti.', auth: 'Qayta kiring.' };
/** /api/tq/up ga xom fayl yuklaydi; tayyor bo'lsa `tayyor(kalit)` chaqiriladi. */
function faylTugma(accept, nom, tayyor) {
  const inp = h('input', { type: 'file', accept, hidden: true });
  const btn = h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => inp.click() }, ikon('plus', { o: 16 }), h('span', nom));
  inp.onchange = async () => {
    const f = inp.files?.[0];
    if (!f) return;
    btn.disabled = true;
    btn.lastChild.textContent = 'Yuklanmoqda…';
    const r = await fetch('/api/tq/up', { method: 'POST', headers: { 'X-Token': S.token || '' }, body: f })
      .then(x => x.json())
      .catch(() => ({ err: 'net' }));
    btn.disabled = false;
    btn.lastChild.textContent = nom;
    if (r.ok) tayyor(r.f);
    else xabarnoma(YUK_XATO[r.err] || 'Yuklanmadi. Qayta urinib ko‘ring.', 'xato');
  };
  return h('span', btn, inp);
}

/* ---------- bosqich mazmuni (eski «kengaytirilgan muharrir» o'rniga) ---------- */
const BOSH = {
  doska: () => ({ g: 'omad', name: 'Omad g‘ildiragi', n: 6 }),
  ovoz: () => ({ q: '', o: ['Ha', 'Yo‘q'] }),
  ochiq: () => ({ q: '' }),
  bulut: () => ({ q: '' }),
  belgi: () => ({ q: '', txt: '', ok: [] }),
  jadval: () => ({ q: '', cats: ['Ha', 'Yo‘q'], it: [] }),
  taqdim: () => ({ sl: [{ k: 't', h: '', txt: '' }] }),
};
const qatorlar = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
const gaplar = t => String(t || '').split(/(?<=[.!?;])\s+/).filter(Boolean);
const maydon = (nom, el) => h('label.maydon', h('span', nom), el);
const kir = (s, k, saqla, o = {}) => h(o.ko ? 'textarea.kiritma' : 'input.kiritma', { value: s[k] ?? '', rows: o.ko || undefined, maxlength: o.max || 300, placeholder: o.ph || '', oninput: e => ((s[k] = e.target.value), saqla()) });
const getJ = u => fetch(u).then(r => r.json()).catch(() => null);
let KZ = null;
let MK = null;

const MAZMUN = {
  kazus: (s, saqla) => {
    const tanla = h('select.kiritma', { onchange: e => ((s.ref = e.target.value || undefined), saqla()) }, h('option', { value: '' }, 'O‘z matnim (pastda)'));
    (KZ ||= getJ('/data/kazus.json')).then(L => tanla.append(...(L || []).map(k => h('option', { value: k.id, selected: k.id === s.ref }, k.title))));
    return [maydon('Doyse kazusi', tanla), maydon('Kazus matni', kir(s, 'txt', saqla, { ko: 6, max: 1500, ph: 'Holat: … Savol: …' }))];
  },
  metod: (s, saqla) => {
    const tanla = h('select.kiritma', { onchange: e => ((s.ref = e.target.value), saqla()) }, h('option', { value: '' }, 'Metodikani tanlang'));
    (MK ||= getJ('/data/metodika.json')).then(M => tanla.append(...(M?.metod || []).map(m => h('option', { value: m.id, selected: m.id === s.ref }, m.nom))));
    return [maydon('Metodika', tanla)];
  },
  video: (s, saqla, chiz) => [
    // 17.12 (Sultan, 2-karta): mp4 yuklash — video saytning o'zida
    maydon(
      'mp4 fayl (80 MB gacha)',
      h('div.dm-fayl', s.mp4 ? h('video', { src: s.mp4.startsWith('/') ? s.mp4 : '/api/tq/' + s.mp4, controls: true, preload: 'metadata' }) : null, faylTugma('video/mp4', s.mp4 ? 'Boshqa video' : 'mp4 yuklash', f => ((s.mp4 = f), (s.yt = undefined), saqla(), chiz()))),
    ),
    maydon(
      'YouTube havolasi',
      h('input.kiritma', {
        value: s.yt ? 'https://youtu.be/' + s.yt : '',
        placeholder: 'https://youtu.be/… (bo‘sh — mavzu videosi)',
        oninput: e => {
          const m = /(?:v=|youtu\.be\/|embed\/|^)([A-Za-z0-9_-]{11})(?:$|[?&/])/.exec(e.target.value.trim());
          s.yt = m ? m[1] : undefined;
          saqla();
        },
      }),
    ),
  ],
  // S19 (12.12): qoidalar bosqichi — o'z matnini yozish mumkin (bo'sh bo'lsa mavzu bazasidan)
  notes: (s, saqla) => [maydon('O‘z qoidalaringiz (har qatorda bittasi, ko‘pi bilan 5 ta)', h('textarea.kiritma', { rows: 5, maxlength: 2000, value: s.txt || '', placeholder: 'Bo‘sh qolsa — mavzu bazasidan 5 ta qoida', oninput: e => ((s.txt = e.target.value.trim() || undefined), saqla()) }))],
  uy: (s, saqla) => [maydon('Topshiriq izohi (ixtiyoriy)', h('textarea.kiritma', { rows: 3, maxlength: 600, value: s.txt || '', placeholder: 'Masalan: 2-kazusni yeching va javobni yozma topshiring', oninput: e => ((s.txt = e.target.value.trim() || undefined), saqla()) }))],
  ochiq: (s, saqla) => [
    maydon('Kazus matni (ixtiyoriy)', kir(s, 'txt', saqla, { ko: 5, max: 1500 })),
    maydon('Savol', kir(s, 'q', saqla, { ph: 'Masalan: Sudlanuvchining harakatida qasd bormi? Asoslang.' })),
    maydon('Namunaviy javob (baholash uchun, talabaga ko‘rinmaydi)', kir(s, 'mez', saqla, { ko: 4, max: 1500 })),
  ],
  bulut: (s, saqla) => [maydon('Savol', kir(s, 'q', saqla, { ph: 'Masalan: «Adolat» so‘zini bir so‘z bilan izohlang' }))],
  ovoz: (s, saqla, chiz) => [
    maydon('Savol', kir(s, 'q', saqla, { ph: 'Masalan: Sud kimni haq deb topadi?' })),
    maydon('Variantlar (har qatorda bittasi, 2–6 ta)', h('textarea.kiritma', { rows: 4, value: (s.o || []).join('\n'), oninput: e => ((s.o = qatorlar(e.target.value).slice(0, 6)), saqla()), onchange: chiz })),
    maydon('To‘g‘ri yechim (ixtiyoriy)', h('select.kiritma', { onchange: e => ((s.c = e.target.value === '' ? undefined : +e.target.value), saqla()) }, h('option', { value: '' }, 'Yo‘q'), (s.o || []).map((o, j) => h('option', { value: j, selected: s.c === j }, o)))),
  ],
  // 17.12: Siz sudyasiz
  sudya: (s, saqla, chiz) => [
    maydon('Kazus matni', kir(s, 'txt', saqla, { ko: 5, max: 1500, ph: 'Holat: …' })),
    maydon('Savol', kir(s, 'q', saqla, { ph: 'Qanday hukm chiqarasiz?' })),
    maydon('Variantlar (har qatorda bittasi, 2–4 ta)', h('textarea.kiritma', { rows: 4, value: (s.o || []).join('\n'), oninput: e => ((s.o = qatorlar(e.target.value).slice(0, 4)), saqla()), onchange: chiz })),
    maydon('To‘g‘ri hukm', h('select.kiritma', { onchange: e => ((s.c = +e.target.value), saqla()) }, (s.o || []).map((o, j) => h('option', { value: j, selected: s.c === j }, o || j + 1 + '-variant')))),
    maydon('Hukm izohi (ochilganda doskada)', kir(s, 'e', saqla, { ko: 2, max: 400, ph: 'Masalan: JK 64-m. 3-q. — muddat to‘xtatiladi' })),
    maydon('Taymer', h('select.kiritma', { onchange: e => ((s.tm = +e.target.value), saqla()) }, [15, 20, 30, 45, 60, 90].map(t => h('option', { value: t, selected: (s.tm || 30) === t }, t + ' soniya')))),
  ],
  // 17.12: shartlar ro'yxati
  shart: (s, saqla, chiz) => [
    maydon('Kazus matni', kir(s, 'txt', saqla, { ko: 4, max: 1500 })),
    maydon('Savol', kir(s, 'q', saqla, { ph: 'Qaysi shartlar bajarilgan?' })),
    maydon('Shartlar (har qatorda bittasi, 2–8 ta)', h('textarea.kiritma', { rows: 6, value: (s.o || []).join('\n'), oninput: e => ((s.o = qatorlar(e.target.value).slice(0, 8)), (s.ok = (s.ok || []).filter(k => k < s.o.length)), saqla()), onchange: chiz })),
    h('fieldset.dm-ok', h('legend', 'Bajarilgan (to‘g‘ri) shartlar'), (s.o || []).map((o, j) => h('label', h('input', { type: 'checkbox', checked: (s.ok || []).includes(j), onchange: e => ((s.ok = e.target.checked ? [...new Set([...(s.ok || []), j])] : (s.ok || []).filter(x => x !== j)), saqla()) }), ' ', o))),
    maydon('Izoh (ochilganda)', kir(s, 'e', saqla, { ko: 2, max: 400 })),
  ],
  // 17.12: qaror daraxti — «savol | Ha bo'lsa | Yo'q bo'lsa»; raqam — keyingi savol, matn — qaror
  daraxt: (s, saqla) => [
    maydon('Kazus matni', kir(s, 'txt', saqla, { ko: 4, max: 1500 })),
    maydon('Sarlavha savol', kir(s, 'q', saqla, { ph: 'Qaysi modda qo‘llanadi?' })),
    maydon(
      'Tugunlar: «savol | Ha bo‘lsa | Yo‘q bo‘lsa». Raqam — o‘sha qatordagi savolga o‘tadi, matn — qaror (10 tagacha)',
      h('textarea.kiritma', {
        rows: 7,
        placeholder: 'Muddat o‘tganmi? | 2 | 64-modda emas\nShaxs yashiringanmi? | 64-m. 3-q.: muddat to‘xtatiladi | 64-modda: ozod qilinadi',
        value: (s.nd || []).map(y => [y.q, ...y.to.map(t => (typeof t === 'number' ? t + 1 : t))].join(' | ')).join('\n'),
        oninput: e => {
          s.nd = qatorlar(e.target.value)
            .slice(0, 10)
            .map(x => {
              const [q, a, b] = x.split('|').map(y => (y || '').trim());
              const to = v => (/^\d+$/.test(v) ? Number(v) - 1 : v || 'Natija');
              return { q, to: [to(a), to(b)] };
            });
          saqla();
        },
      }),
    ),
  ],
  belgi: (s, saqla, chiz) => {
    const ok = h('fieldset.dm-ok', h('legend', 'To‘g‘ri gaplar'));
    const yangila = () =>
      mount(
        ok,
        h('legend', 'To‘g‘ri gaplar'),
        gaplar(s.txt).length
          ? gaplar(s.txt).map((g, j) => h('label', h('input', { type: 'checkbox', checked: (s.ok || []).includes(j), onchange: e => ((s.ok = e.target.checked ? [...new Set([...(s.ok || []), j])] : (s.ok || []).filter(x => x !== j)), saqla()) }), ' ', g))
          : h('small', 'Matn yozing — keyin to‘g‘ri gaplarni belgilaysiz.'),
      );
    yangila();
    const matn = h('textarea.kiritma', { rows: 5, maxlength: 1200, value: s.txt || '', oninput: e => ((s.txt = e.target.value), (s.ok = []), saqla()), onchange: yangila });
    return [maydon('Savol', kir(s, 'q', saqla, { ph: 'Masalan: Ayblovni tasdiqlovchi gaplarni belgilang' })), maydon('Matn (kazus yoki modda)', matn), ok];
  },
  jadval: (s, saqla) => [
    maydon('Savol', kir(s, 'q', saqla, { ph: 'Masalan: Aybning shaklini aniqlang' })),
    maydon('Ustunlar (har qatorda bittasi, 2–4 ta)', h('textarea.kiritma', { rows: 3, value: (s.cats || []).join('\n'), oninput: e => ((s.cats = qatorlar(e.target.value).slice(0, 4)), saqla()) })),
    maydon(
      'Bandlar: «matn | ustun raqami» (12 tagacha)',
      h('textarea.kiritma', {
        rows: 6,
        placeholder: 'Oqibatini ko‘zlagan | 1',
        value: (s.it || []).map(y => y.x + ' | ' + (y.c + 1)).join('\n'),
        oninput: e => {
          s.it = qatorlar(e.target.value)
            .slice(0, 12)
            .map(x => {
              const [a, b] = x.split('|');
              return { x: a.trim(), c: Math.max(0, (parseInt(b, 10) || 1) - 1) };
            });
          saqla();
        },
      }),
    ),
  ],
  taqdim: (s, saqla, chiz) => {
    s.sl ||= [];
    const ro = h('ol.dm-slaydlar');
    const qayta = () => mount(ro, s.sl.map((g, j) => slayd(g, j)));
    const slayd = (g, j) => {
      const ochir = h('button.dm-kichik', { type: 'button', 'aria-label': j + 1 + '-slaydni o‘chirish', onclick: () => (s.sl.splice(j, 1), saqla(), qayta()) }, ikon('yop', { o: 16 }));
      if (g.k === 'p') return h('li.dm-slayd', h('span', (j + 1) + '. PDF slayd' + (g.h ? ': ' + g.h : '')), ochir);
      const turSel = h('select.kiritma', { 'aria-label': 'Slayd turi', onchange: e => ((s.sl[j] = SLAYD_YANGI[e.target.value]()), saqla(), qayta()) }, Object.entries(SLAYD_NOM).map(([k, n]) => h('option', { value: k, selected: g.k === k }, n)));
      const rasm = () => h('div.dm-fayl', g.img ? h('img', { src: g.img.startsWith('/') ? g.img : '/api/tq/' + g.img, alt: '' }) : null, faylTugma('image/png,image/jpeg,image/webp', g.img ? 'Rasmni almashtirish' : 'Fon rasmi', f => ((g.img = f), saqla(), qayta())), g.img ? h('button.dm-kichik', { type: 'button', 'aria-label': 'Rasmni olib tashlash', onclick: () => ((g.img = undefined), saqla(), qayta()) }, ikon('yop', { o: 16 })) : null);
      // «a | b» qatorlari ↔ [{a, b}]
      const juft = (k1, k2, ph, n = 8) => h('textarea.kiritma', { rows: 5, placeholder: ph, value: (g.it || []).map(y => y[k1] + ' | ' + y[k2]).join('\n'), oninput: e => ((g.it = qatorlar(e.target.value).slice(0, n).map(x => { const [a, ...b] = x.split('|'); return { [k1]: a.trim(), [k2]: b.join('|').trim() }; })), saqla()) });
      const ichi =
        g.k === 'tl'
          ? [kir(g, 'h', saqla, { ph: 'Sarlavha', max: 120 }), juft('d', 't', 'Sana yoki bosqich | voqea (har qatorda bittasi, 8 tagacha)')]
          : g.k === 'fl'
            ? [kir(g, 'h', saqla, { ph: 'Sarlavha', max: 120 }), juft('a', 'b', 'Old tomoni | orqa tomoni (bosganda ochiladi)')]
            : g.k === 'tb'
              ? [
                  kir(g, 'h', saqla, { ph: 'Sarlavha', max: 120 }),
                  h('textarea.kiritma', { rows: 6, placeholder: 'Birinchi qator — ustunlar: Belgi | 66-modda | 66¹-modda\nKeyingilari — qatorlar: Kim uchun | … | …', value: [g.cols || [], ...(g.rows || [])].map(r => r.join(' | ')).join('\n'), oninput: e => { const [c, ...r] = qatorlar(e.target.value).map(x => x.split('|').map(y => y.trim())); g.cols = (c || []).slice(0, 4); g.rows = r.slice(0, 10); saqla(); } }),
                ]
              : g.k === 'iq'
                ? [kir(g, 'h', saqla, { ph: 'Ustki yozuv (masalan: JK 66-modda)', max: 120 }), kir(g, 'txt', saqla, { ko: 4, ph: 'Modda matni yoki iqtibos', max: 900 }), kir(g, 'src', saqla, { ph: 'Manba', max: 120 }), rasm()]
                : g.k === 'kr'
                  ? [
                      kir(g, 'h', saqla, { ph: 'Sarlavha', max: 120 }),
                      h('select.kiritma', { 'aria-label': 'Kartalar ko‘rinishi', onchange: e => ((g.v = e.target.value || undefined), saqla()) }, [['', 'Oddiy kartalar'], ['raqam', 'Raqamlangan (1, 2, 3…)'], ['son', 'Katta son (masalan: 2 | yil…)']].map(([v, n]) => h('option', { value: v, selected: (g.v || '') === v }, n))),
                      juft('a', 'b', 'Karta sarlavhasi | matni (har qatorda bittasi, 6 tagacha)', 6),
                    ]
                  : g.k === 'zr'
                    ? [kir(g, 'h', saqla, { ph: 'Sarlavha', max: 120 }), h('small', 'Vaqt yo‘laklari tayyor shablondan keladi; bu yerda faqat sarlavhasi o‘zgaradi.')]
                    : g.k === 'q'
          ? [
              kir(g, 'q', saqla, { ph: 'Savol' }),
              h('textarea.kiritma', { rows: 3, placeholder: 'Variantlar, har qatorda bittasi', value: (g.o || []).join('\n'), oninput: e => ((g.o = qatorlar(e.target.value).slice(0, 6)), saqla()), onchange: qayta }),
              h('select.kiritma', { 'aria-label': 'To‘g‘ri javob', onchange: e => ((g.c = +e.target.value), saqla()) }, (g.o || []).map((o, k) => h('option', { value: k, selected: g.c === k }, 'To‘g‘ri: ' + o))),
            ]
          : [kir(g, 'no', saqla, { ph: 'Ustki yozuv (ixtiyoriy, masalan: I QISM)', max: 40 }), kir(g, 'h', saqla, { ph: 'Sarlavha', max: 120 }), kir(g, 'txt', saqla, { ko: 3, ph: 'Matn — har qator alohida band bo‘lib birma-bir chiqadi', max: 900 }), rasm()];
      // 17.12: hamma slaydda — tagsarlavha, pastki izoh, «majburiy/mumkin» belgisi
      const qosh =
        g.k === 'q'
          ? []
          : [
              h(
                'div.dm-slayd__ikki',
                kir(g, 'sub', saqla, { ph: 'Tagsarlavha (ixtiyoriy, qizil kichik yozuv)', max: 120 }),
                h('select.kiritma', { 'aria-label': 'Belgi', onchange: e => ((g.tag = e.target.value || undefined), saqla()) }, [['', 'Belgisiz'], ['mj', 'MAJBURIY'], ['mm', 'MUMKIN']].map(([v, n]) => h('option', { value: v, selected: (g.tag || '') === v }, n))),
              ),
              kir(g, 'note', saqla, { ph: 'Pastki izoh (ixtiyoriy). **so‘z** — qalin qizil', max: 400 }),
            ];
      return h('li.dm-slayd', h('div.dm-slayd__bosh', h('b', j + 1 + '.'), turSel, ochir), ...ichi, ...qosh);
    };
    qayta();
    return [ro, h('button.btn.btn--oq.btn--kichik', { type: 'button', onclick: () => (s.sl.length < 40 ? (s.sl.push({ k: 't', h: '', txt: '' }), saqla(), qayta()) : null) }, ikon('plus', { o: 16 }), h('span', 'Slayd qo‘shish'))];
  },
};

/** Mavzusiz dars (masalan, interaktiv kartadan): o'yin va savollar olinadigan mavzuni tanlash. */
function mavzuTanla(l, fans, ozgar) {
  const mavzu = h('select.kiritma', { 'aria-label': 'Mavzu', disabled: true, onchange: e => ((l.set = e.target.value), (l.fanN = fans.find(f => f.id === l.set.split('-')[0])?.n || ''), ozgar(), (quti.hidden = !!l.set)) }, h('option', { value: '' }, 'Avval fanni tanlang'));
  const fan = h(
    'select.kiritma',
    {
      'aria-label': 'Fan',
      onchange: async e => {
        const R = await apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}));
        const kor = new Set();
        const L = (R.list || []).filter(g => g.fan === e.target.value && !kor.has(g.t) && kor.add(g.t));
        mavzu.replaceChildren(h('option', { value: '' }, L.length ? 'Mavzuni tanlang' : 'Bu fanda mavzu yo‘q'), ...L.map(g => h('option', { value: g.fan + '-' + g.t }, g.title)));
        mavzu.disabled = !L.length;
      },
    },
    h('option', { value: '' }, 'Fan'),
    ...fans.filter(f => f.st !== 'soon').map(f => h('option', { value: f.id }, f.n)),
  );
  const quti = h('div.dm-mavzu', h('span.kichik', 'Savollar qaysi mavzudan olinsin?'), h('div.dm-mavzu__q', fan, mavzu));
  return quti;
}
