// O'yinlar (M12): ikki tab — «Mavzu bo'yicha» (fan → mavzu → tayyor o'yinlar) | «O'yin turi bo'yicha» (mexanikalar).
// /oyinlar/:id — o'yin turi yoki mashq tanishtiruvi (M7).
import '../styles/bolimlar.css';
import './fan.css';
import { h, mount } from '../core/dom.js';
import { api, apiGet } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { bosh, tugma, bolimBosh, ommabopQator, skelet, kirishUrl } from '../ui/komponent.js';
import { mavzuQidiruv } from './mavzu-select.js';
import { xizmatSahifa } from '../ui/xizmat.js';
import { MEXANIKA, MASHQLAR, MEX_TALAB } from '../data/katalog.js';
import { ikon } from '../ui/ikon.js';
import { mavzuOyna, mavzuOyinlari } from './mavzu-tanlov.js';
import { ozlashFoiz } from '../core/ozlash.js';


// S31 (12.12): faqat har fanda ishlaydigan o'yinlar ko'rsatiladi. Anagramma/So'z top (atamalar faqat 2 fanda) va
// Tartibla (faqat bitta fanda ma'lumot bor) — ma'lumot hamma fanga yetguncha yashirin; to'g'ridan-to'g'ri havola ishlaydi.
const rekord = k => Number(localStorage.getItem('dy_rek_' + k) || 0);
const yangimi = o => o.qoshildi && Date.now() - Date.parse(o.qoshildi) < 14 * 864e5;
const YASHIRIN = new Set(['ana', 'hang', 'ord']);
const ISHLAYDI = MEXANIKA.filter(o => !YASHIRIN.has(o.id));

/** S38 (12.12): rasm, nom, bir qator, rekordim yoki «Yangi». S33: bosilsa — mavzu tanlanadi va o'yin darhol boshlanadi. */
function oyinKarta(o) {
  const rek = rekord(o.id);
  return h(
    'a.oyin-karta',
    {
      // 17.12 (Sultan karta 6): karta o'yin sahifasini ochadi — u yerda fan va mavzu tanlanadi
      href: '/oyinlar/' + o.id,
    },
    h('span.oyin-karta__rasm', o.rasm ? h('img', { src: o.rasm, alt: '', loading: 'lazy', width: 320, height: 200 }) : ikon(o.ikonka || 'oyinlar', { o: 36 })),
    // U28 (13.12): rasm + nom (tavsif yo'q); rekord bo'lsa — rekord; U27: «Yangi» faqat qo'shilganiga 14 kun bo'lmagan o'yinda
    h('span.oyin-karta__matn', h('strong', o.nom), rek ? h('span.belgi', 'Rekord: ' + rek) : yangimi(o) ? h('span.belgi.belgi--yangi', 'Yangi') : null),
  );
}


const NATIV = { blits: '/mashq/blits', aqlli: '/mashq/aqlli', diagnostika: '/mashq/diagnostika', kun: '/mashq/bugun', imtihon: '/imtihon/fan', kartochka: '/kartochka', duel: '/duel', kazus: '/kazus', musobaqa: '/musobaqa', chempionat: '/sertifikat/chempionat' };

export default async function oyinlar({ p = {}, query }) {
  if (p.id) return oyinXizmat(p.id);
  const [r, o] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  let soz = query?.get('q') || '';
  // my.gov katalogi: chip/filtr qatori yo'q — guruhlar ketma-ket; qidiruv tepada barcha guruhlarni saralaydi
  const mos = x => !soz || (x.nom + ' ' + x.tavsif).toLowerCase().includes(soz.toLowerCase());
  const sinfT = h('div.oyin-tor'),
    yakkaT = h('div.oyin-tor'),
    mashqT = h('div.omq-tor');
  // P78 (12.12): 4 ta tab — Sinf bilan · Yakka · Musobaqa · Mavzu (uzun bitta sahifa o'rniga)
  // 16.12 (Sultan): mashqlar (kunlik test, kazus, kartochka, blits...) Sertifikat va Fanlarga ko'chdi — bu yerda faqat o'yinlar
  const MUSOBAQA = new Set(['duel', 'chempionat']);
  const chiz = () => {
    const S1 = ISHLAYDI.filter(x => (x.tur === 'sinf' || x.tur === 'ikkalasi') && mos(x));
    const S2 = ISHLAYDI.filter(x => x.tur !== 'sinf' && mos(x));
    const S3 = MASHQLAR.filter(x => MUSOBAQA.has(x.id) && mos(x));
    sinfT.replaceChildren(...(S1.length ? S1.map(oyinKarta) : [h('p.kichik', 'Mos o‘yin yo‘q.')]));
    yakkaT.replaceChildren(...(S2.length ? S2.map(oyinKarta) : [h('p.kichik', 'Mos o‘yin yo‘q.')]));
    mashqT.replaceChildren(...S3.map(x => ommabopQator({ url: NATIV[x.id] || '/oyinlar/' + x.id, nom: x.nom, izoh: x.tavsif, ikonka: x.ikonka })));
  };
  chiz();
  const TAB = [
    { id: 'yakka', nom: 'Yakka' },
    { id: 'sinf', nom: 'Sinf bilan' },
    { id: 'musobaqa', nom: 'Musobaqa' },
    { id: 'mavzu', nom: 'Mavzu' },
  ];
  let tab = TAB.some(t => t.id === query?.get('t')) ? query.get('t') : 'yakka'; // U26 (13.12): ochilganda — Yakka
  const ichi = h('div');
  const mavzuT = mavzuBoyicha(r.fans || [], o.list || [], query);
  const tabNav = h('nav.ichki-tab', { 'aria-label': "O'yin turlari" });
  const tabChiz = () => {
    mount(
      tabNav,
      ...TAB.map(t =>
        h(
          'a',
          {
            href: '/oyinlar?t=' + t.id,
            class: t.id === tab ? 'faol' : '',
            'aria-current': t.id === tab ? 'page' : null,
            onclick: e => {
              e.preventDefault();
              tab = t.id;
              const u = new URL(location.href);
              u.searchParams.set('t', tab);
              history.replaceState(history.state, '', u);
              tabChiz();
            },
          },
          t.nom,
        ),
      ),
    );
    mount(
      ichi,
      tab === 'sinf'
        ? [
            h(
              'div.oyin-amal',
              h('a.omq.karta', { href: '/kod' }, h('span.omq__ikon', ikon('qr', { o: 22 })), h('span.omq__matn', h('span.omq__nom', "Jonli o'yinga kirish"), h('span.omq__meta', h('span', 'Ustoz bergan kod bilan'))), ikon('ong', { o: 18, sinf: 'omq__strelka' })),
            ),
            sinfT,
          ]
        : tab === 'yakka'
          ? yakkaT
          : tab === 'musobaqa'
            ? mashqT
            : mavzuT,
    );
  };
  tabChiz();
  const node = h(
    'div.sahifa',
    bolimBosh({
      nom: "O'yinlar",
      izoh: 'Mavzularni o‘yin orqali mustahkamlang',
      qidiruv: "O'yin nomi yoki turi",
      izla: v => ((soz = v), chiz()),
    }),
    tabNav,
    ichi,
  );
  return { title: "O'yinlar", desc: "Huquq fanlari bo'yicha o'yinlar: yakka, do'st bilan va musobaqa.", node };
}

/** S40 (12.12): chempionat kartasi — sanoq, ishtirokchilar, coin sovrin, «Qatnashaman», o'tgan hafta g'oliblari. */
function chempKarta() {
  const karta = h('section.karta.chemp', h('div.chemp__bosh', ikon('kubok', { o: 28 }), h('div', h('h2.h3', 'Yakshanba chempionati'), h('p.kichik', 'Har yakshanba · bir xil savollar · g‘oliblarga coin'))));
  if (!kirganmi()) return (karta.append(tugma('Qatnashaman', { href: '/kirish' })), karta);
  const ichi = h('div.chemp__ichi', skelet('qator', 2));
  karta.append(ichi);
  api('contest.get', { stok: S.stok, peek: 1 }).then(r => {
    if (!r?.ok) return mount(ichi, h('p.kichik', 'Chempionat holati yuklanmadi.'));
    const farq = r.now - Date.now();
    const sanoq = h('strong.chemp__sanoq');
    const tik = () => {
      if (!sanoq.isConnected) return clearInterval(t);
      const qoldi = (r.st === 'soon' ? r.open : r.close) - (Date.now() + farq);
      const s = Math.max(0, Math.floor(qoldi / 1000));
      const d = Math.floor(s / 86400);
      sanoq.textContent = d ? d + ' kun ' + Math.floor((s % 86400) / 3600) + ' soat' : Math.floor(s / 3600) + ':' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    };
    const t = setInterval(tik, 1000);
    tik();
    mount(
      ichi,
      h(
        'div.chemp__qator',
        h('div', h('span.kichik', r.st === 'soon' ? 'Boshlanishiga' : r.st === 'open' ? 'Tugashiga' : 'Yakunlandi'), r.st === 'closed' ? h('strong.chemp__sanoq', '—') : sanoq),
        h('div', h('span.kichik', 'Ishtirokchilar'), h('strong', String(r.cnt || 0))),
        h('div', h('span.kichik', 'Sovrin'), h('strong', '🪙 coin + nishon')),
      ),
      r.oldin?.length ? h('div.chemp__oldin', h('span.kichik', "O'tgan hafta g'oliblari"), h('ol', r.oldin.map(x => h('li', x.name, ' · ', String(Math.round(x.score * 10) / 10))))) : null,
      tugma(r.my?.done ? 'Natijani ko‘rish' : r.st === 'open' ? 'Qatnashaman' : 'Batafsil', { href: '/musobaqa', keng: true }),
    );
  });
  return karta;
}

/** M12 «Mavzu bo'yicha»: fan tanlanadi → mavzular → shu mavzuning tayyor o'yinlari. */
function mavzuBoyicha(fans, list, query) {
  const borFan = new Set(list.map(g => g.fan));
  const mening = (S.fanlarim || []).map(m => m.fan).filter(id => borFan.has(id));
  const F = fans.filter(f => borFan.has(f.id)).sort((a, b) => (mening.includes(b.id) ? 1 : 0) - (mening.includes(a.id) ? 1 : 0));
  if (!F.length) return bosh({ ikonka: 'oyinlar', nom: "O'yinlar yuklanmadi", matn: "Birozdan keyin qayta urinib ko'ring." });
  let fan = F.some(f => f.id === query?.get('fan')) ? query.get('fan') : F[0].id;
  const ruyxat = h('div');
  const chizF = () => {
    const by = new Map();
    for (const g of list) {
      if (g.fan !== fan) continue;
      if (!by.has(g.t)) by.set(g.t, { nom: g.title, oyinlar: [] });
      by.get(g.t).oyinlar.push(g);
      if (g.type === 'quiz') by.get(g.t).savol = g.n || 0;
    }
    mount(
      ruyxat,
      h(
        'div.ruyxat',
        ...[...by].map(([t, m], i) =>
          h(
            'div.oyin-mavzu',
            h('span.mavzu__raqam', String(i + 1)),
            h('div.oyin-mavzu__matn', h('a.mavzu__havola', { href: `/fanlar/${fan}/mavzu/${t}` }, h('strong', m.nom)), h('span.kichik', [m.savol && m.savol + ' ta savol', ozlashFoiz(fan + '-' + t, m.savol) ? 'o‘zlashtirildi ' + ozlashFoiz(fan + '-' + t, m.savol) + '%' : null].filter(Boolean).join(' · '))),
            tugma('Boshlash', { kichik: true, ikonka: 'strelka', onclick: () => mavzuOyna({ fan, t, tur: new Set(m.oyinlar.map(g => g.type)) }, m.nom, m.savol) }),
          ),
        ),
      ),
    );
  };
  chizF();
  const tanla = h(
    'select.kiritma.oyin-fan',
    {
      'aria-label': 'Fan',
      onchange: e => {
        fan = e.target.value;
        const u = new URL(location.href);
        u.searchParams.set('fan', fan);
        history.replaceState(history.state, '', u);
        chizF();
      },
    },
    ...F.map(f => h('option', { value: f.id, selected: f.id === fan }, f.n)),
  );
  return h('div.sahifa', h('label.oyin-fan-l', h('span', 'Fan:'), tanla), ruyxat);
}

function oyinXizmat(id) {
  const o = [...MEXANIKA, ...MASHQLAR].find(x => x.id === id);
  if (!o) return import('./topilmadi.js').then(m => m.default());
  if (MEXANIKA.some(x => x.id === id)) return oyinSahifa(o);
  return {
    title: o.nom,
    desc: o.tavsif,
    node: xizmatSahifa({
      yol: [{ nom: "O'yinlar", url: '/oyinlar' }],
      nom: o.nom,
      tavsif: o.tavsif,
      rasm: o.rasm,
      ikonka: o.ikonka || 'oyinlar',
      vaqt: o.tur === 'sinf' ? '10–15 daqiqa' : '5 daqiqa',
      boshlash: MEXANIKA.some(x => x.id === id) ? (kirganmi() ? () => mavzuTanla(o) : '/oyin/' + id) : NATIV[id] || '/oyinlar',
      bloklar: [
        { nom: 'Qanday o‘ynaladi', ichi: o.tavsif + '. Avval fan va mavzuni tanlaysiz, keyin savollar shu mexanikada beriladi.' },
        { nom: 'Kim uchun', ichi: o.tur === 'sinf' ? "Ustoz sinf bilan jonli o'tkazadi: o'quvchilar kod bilan qo'shiladi." : "Yakka o'zingiz yoki do'stingiz bilan." },
        { nom: 'Natija', ichi: "Ballar reyting, seriya va coinlaringizga qo'shiladi." },
        ...(id === 'chempionat' ? [{ nom: 'Fanlar bo‘yicha chempionat', ichi: h('div.ruyxat', h('a.qator', { href: '/musobaqa' }, h('span.qator__matn', h('strong', 'Yakshanba chempionati: fanlar'), h('small', 'Yuridik fanlar bo‘yicha haftalik bellashuv')), ikon('ong', { o: 18, sinf: 'qator__strelka' }))) }] : []),
      ],
    }),
  };
}

/** 17.12 (Sultan 12:06 + kartalar 6–10, 19): o'yin sahifasi Studio'dek — rasm, 1 qator tavsif, fan (mening fanim avtomatik,
    chip bilan almashadi), mavzu (Studio qidiruvi, yonida savollar soni), pastda bitta «Boshlash». Izoh bloklari yo'q. Faqat kirganlar. */
async function oyinSahifa(o) {
  const [r, L] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}))]);
  const MAV = new Map();
  for (const g of L.list || []) {
    const k = g.fan + '-' + g.t;
    if (!MAV.has(k)) MAV.set(k, { id: k, fan: g.fan, t: g.t, nom: g.title, tur: new Set() });
    MAV.get(k).tur.add(g.type);
  }
  const talab = MEX_TALAB[o.id];
  const bor = m => ({ q: m.tur.has('quiz'), p: m.tur.has('xotira'), t: m.tur.has('tasnif'), w: m.fan === 'jh' || m.fan === 'dhn', o: m.fan === 'xoh' })[talab];
  const mos = new Set([...MAV.values()].filter(m => (talab ? bor(m) : mavzuOyinlari(m).some(x => x.id === o.id))).map(m => m.id));
  const F = (r.fans || []).filter(f => [...mos].some(k => k.startsWith(f.id + '-')));
  const mening = [S.joriyFan, ...(S.fanlarim || []).map(m => m.fan)].filter(id => F.some(f => f.id === id));
  // mening fanlarim oldinda
  F.sort((a, b) => (mening.includes(a.id) ? mening.indexOf(a.id) : 99) - (mening.includes(b.id) ? mening.indexOf(b.id) : 99));
  let fan = mening[0] || F[0]?.id;
  const kirgan = kirganmi();
  const xato = h('p.oy-xato', { role: 'status' });
  const boshla = tugma('Boshlash', {
    ikonka: 'strelka',
    keng: true,
    onclick: () => {
      if (!kirgan) return void location.assign(kirishUrl(location.pathname));
      const set = m.val();
      if (!set) {
        xato.textContent = 'Avval mavzuni tanlang';
        return m.ochiq();
      }
      location.assign('/oyin/' + o.id + '?set=' + set + '&go=1');
    },
  });
  const mqJoy = h('div.oy-mavzu');
  let m;
  const mqChiz = () => {
    m = mavzuQidiruv(F.filter(f => f.id === fan), { filtr: x => mos.has(x.set), soni: true, limit: 40, placeholder: 'Mavzuni yozing yoki tanlang', ozgar: () => (xato.textContent = '') });
    mqJoy.replaceChildren(m.node);
  };
  const chiplar = h('div.oy-fanlar', { role: 'radiogroup', 'aria-label': 'Fan' });
  const chipChiz = () =>
    chiplar.replaceChildren(
      ...F.map(f =>
        h('button.chip', { type: 'button', role: 'radio', 'aria-checked': String(f.id === fan), class: f.id === fan ? 'faol' : '', onclick: () => ((fan = f.id), chipChiz(), mqChiz()) }, f.n),
      ),
    );
  chipChiz();
  mqChiz();
  const panel = F.length
    ? h('section.karta.oy-panel', h('label.oy-l', 'Fan'), chiplar, h('label.oy-l', 'Mavzu'), mqJoy, xato, boshla)
    : bosh({ ikonka: 'oyinlar', nom: 'Savollar hali yo‘q', matn: 'Bu o‘yin uchun savollar tez orada qo‘shiladi.' });
  return {
    title: o.nom,
    desc: o.tavsif,
    node: xizmatSahifa({ yol: [{ nom: "O'yinlar", url: '/oyinlar' }], nom: o.nom, tavsif: o.tavsif, rasm: o.rasm, ikonka: o.ikonka || 'oyinlar', amal: false, qoshimcha: panel }),
  };
}

/** P81 (12.12): yakka o'yin — fan va mavzu tanlanadi, o'yin darhol boshlanadi (zanjir quruvchisiz). */
async function mavzuTanla(o) {
  const [r, L] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  const MAV = new Map();
  for (const g of L.list || []) {
    const k = g.fan + '-' + g.t;
    if (!MAV.has(k)) MAV.set(k, { id: k, fan: g.fan, t: g.t, nom: g.title, tur: new Set() });
    MAV.get(k).tur.add(g.type);
  }
  // 17.12 tuzatish (Sultan: «Fan bo'sh»): sinf o'yinlari (Sud zali, Poyga...) mavzuOyinlari'da yo'q — talab bevosita MEX_TALAB dan
  const talab = MEX_TALAB[o.id];
  const bor = m => ({ q: m.tur.has('quiz'), p: m.tur.has('xotira'), t: m.tur.has('tasnif'), w: m.fan === 'jh' || m.fan === 'dhn', o: m.fan === 'xoh' })[talab];
  const mos = [...MAV.values()].filter(m => (talab ? bor(m) : mavzuOyinlari(m).some(x => x.id === o.id)));
  const fanN = new Map((r.fans || []).map(f => [f.id, f.n]));
  const fanlarR = [...new Set(mos.map(m => m.fan))];
  let fan = fanlarR.includes(S.joriyFan) ? S.joriyFan : fanlarR[0];
  const ruyxat = h('div.ruyxat');
  const chizM = () =>
    mount(
      ruyxat,
      ...mos.filter(m => m.fan === fan).map(m => h('a.qator', { href: '/oyin/' + o.id + '?set=' + m.id + '&go=1', onclick: () => d.close() }, h('span.qator__matn', h('strong', m.nom)), ikon('ong', { o: 18, sinf: 'qator__strelka' }))),
    );
  const d = h(
    'dialog.mt-oyna',
    h('div.mt-oyna__bosh', h('strong', o.nom + ': mavzuni tanlang'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    h(
      'div.mt',
      h('label.oyin-fan-l', h('span', 'Fan:'), h('select.kiritma', { onchange: e => ((fan = e.target.value), chizM()) }, ...fanlarR.map(f => h('option', { value: f, selected: f === fan }, fanN.get(f) || f)))),
      ruyxat,
    ),
  );
  chizM();
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}
