// O'yinlar: bitta ro'yxat (18.12, tablarsiz). /oyinlar/:id — o'yin sahifasi: fan, mavzu, savollar soni, Boshlash.
// /oyinlar/:id — o'yin turi yoki mashq tanishtiruvi (M7).
import '../styles/bolimlar.css';
import './fan.css';
import { h, mount } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { kirganmi } from '../core/sessiya.js';
import { bor as borSahifa } from '../core/router.js';
import { oyinSonLimit } from '../core/tarif-son.js';
import { fanlar } from '../core/malumot.js';
import { bosh, tugma, bolimBosh, sarlavha, kirishUrl } from '../ui/komponent.js';
import { songgiQosh } from '../core/malumot.js';
import { TALAB } from '../oyin/mexanika.js';
import './oyinlar-sodda.css';
import { mavzuQidiruv } from './mavzu-select.js';
import { xizmatSahifa } from '../ui/xizmat.js';
import { MEXANIKA, MASHQLAR, MEX_TALAB } from '../data/katalog.js';
import { ikon } from '../ui/ikon.js';
import { mavzuOyinlari } from './mavzu-tanlov.js';


// S31 (12.12): faqat har fanda ishlaydigan o'yinlar ko'rsatiladi. Anagramma/So'z top (atamalar faqat 2 fanda) va
// Tartibla (faqat bitta fanda ma'lumot bor) — ma'lumot hamma fanga yetguncha yashirin; to'g'ridan-to'g'ri havola ishlaydi.
const rekord = k => Number(localStorage.getItem('dy_rek_' + k) || 0);
const yangimi = o => o.qoshildi && Date.now() - Date.parse(o.qoshildi) < 14 * 864e5;
const YASHIRIN = new Set(['ana', 'hang', 'ord']);
const ISHLAYDI = MEXANIKA.filter(o => !YASHIRIN.has(o.id));
const TALAB_Q = new Set(Object.keys(TALAB).filter(k => TALAB[k][0] === 'q'));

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


const NATIV = { blits: '/mashq/blits', aqlli: '/mashq/aqlli', diagnostika: '/mashq/diagnostika?bank=sert', kun: '/mashq/bugun', imtihon: '/imtihon/fan', duel: '/duel', kazus: '/kazus', musobaqa: '/chempionat', chempionat: '/chempionat' };

export default async function oyinlar({ p = {} }) {
  if (p.id) return oyinXizmat(p.id);
  // 18.12 (Sultan): tablar (Yakka · Sinf bilan · Musobaqa · Mavzu) yo'q — bu yerda talaba yakka o'ynaydi,
  // sinf bilan o'yin va musobaqa Studio/Dars'da. Bitta ro'yxat: rasm + nom + rekord.
  // 18.12 (karta 7C): tepada katta «Bugungi o'yin» (har kuni boshqasi), qolganlari 2 ustunda
  const kun = Math.floor((Date.now() + 5 * 3600_000) / 864e5);
  const bugun = ISHLAYDI[kun % ISHLAYDI.length];
  const rek = rekord(bugun.id);
  const katta = h(
    'a.oyl-katta',
    { href: '/oyinlar/' + bugun.id },
    bugun.rasm ? h('img', { src: bugun.rasm, alt: '', width: 1200, height: 750, decoding: 'async', loading: 'eager' }) : null,
    h('span.oyl-katta__belgi', ikon('olov', { o: 14 }), 'Bugungi o‘yin'),
    h('span.oyl-katta__matn', h('strong', bugun.nom), bugun.tavsif && h('span', bugun.tavsif), rek ? h('span.oyl-katta__rek', 'Rekord: ' + rek) : null),
    h('span.oyl-katta__tugma', 'O‘ynash', ikon('ong', { o: 18 })),
  );
  const node = h(
    'div.sahifa.oyl',
    bolimBosh({ nom: "O'yinlar", izoh: 'O‘yinni tanlang, mavzu va savollar sonini belgilang' }),
    katta,
    h('div.oyin-tor.oyl-tor', ...ISHLAYDI.filter(x => x !== bugun).map(oyinKarta)),
  );
  return { title: "O'yinlar", desc: "Huquq fanlari bo'yicha yakka o'yinlar: mavzu va savollar sonini o'zingiz tanlaysiz.", node };
}

function oyinXizmat(id) {
  // 18.12: Kartochkalar olib tashlandi — eski havola O'yinlar ro'yxatiga
  if (id === 'kartochka') return (borSahifa('/oyinlar', { almashtir: true }), { title: "O'yinlar", node: h('div') });
  const o = [...MEXANIKA, ...MASHQLAR].find(x => x.id === id);
  if (!o) return import('./topilmadi.js').then(m => m.default());
  if (MEXANIKA.some(x => x.id === id)) return oyinSahifa(o);
  // 18.12 (Sultan 5-punkt): mayda matnli oraliq sahifa yo'q — karta bosilsa to'g'ridan ish ochiladi
  if (NATIV[id]) return (borSahifa(NATIV[id], { almashtir: true }), { title: o.nom, node: h('div') });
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
      boshlash: MEXANIKA.some(x => x.id === id) ? (kirganmi() ? () => mavzuTanla(o) : '/oyin/' + id + '?yk=1') : NATIV[id] || '/oyinlar',
      bloklar: [
        { nom: 'Qanday o‘ynaladi', ichi: o.tavsif + '. Avval fan va mavzuni tanlaysiz, keyin savollar shu mexanikada beriladi.' },
        { nom: 'Kim uchun', ichi: o.tur === 'sinf' ? "Ustoz sinf bilan jonli o'tkazadi: o'quvchilar kod bilan qo'shiladi." : "Yakka o'zingiz yoki do'stingiz bilan." },
        { nom: 'Natija', ichi: "Ballar reyting, seriya va coinlaringizga qo'shiladi." },
        ...(id === 'chempionat' ? [{ nom: 'Fanlar bo‘yicha chempionat', ichi: h('div.ruyxat', h('a.qator', { href: '/musobaqa' }, h('span.qator__matn', h('strong', 'Yakshanba chempionati: fanlar'), h('small', 'Yuridik fanlar bo‘yicha haftalik bellashuv')), ikon('ong', { o: 18, sinf: 'qator__strelka' }))) }] : []),
      ],
    }),
  };
}

/** 18.12 (Sultan 14 karta): o'yin sahifasi — katta rasm ustida nom va shior (+ rekord), ostida bitta karta:
    fan (18.12 Sultan: «mening fanim» yo'q — ro'yxatdagi birinchi fan, «Almashtirish» pastdan ro'yxat), mavzu (bo'sh = butun fandan aralash), savollar soni (surgich: VIP — bazadagi hammasi, Premium — 20, bepul — 5), Boshlash. */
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
  let fan = F[0]?.id;
  const kirgan = kirganmi();
  // savollar soni faqat test (q) o'yinlarida — Juftlash/Xotira/Tasnif o'z hajmida qoladi
  const testmi = TALAB_Q.has(o.id);
  // 18.12 14:39 (Sultan): bir ishlashda — VIP bazadagi hammasi, Premium 20, bepul 5
  const LIMIT = oyinSonLimit();
  const izoh = h('p.oyp-izoh', { role: 'status' });
  let son = Number(localStorage.getItem('dy_oy_son')) || 10;
  if (!(son >= 5)) son = 10;
  // 18.12 14:47 (Sultan + 5 karta): surgich mavzudagi HAMMA savolgacha, ustida tarif belgilari
  // (Bepul 5 · Premium 20 · VIP hammasi); o'z chegarangizdan yuqorisi qulfli, u yerga surilsa — taklif.
  const sonRaqam = h('strong.oyp-surgich__son');
  const surgich = h('input.oyp-surgich__kirit', { type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Savollar soni' });
  const belgilar = h('div.oyp-belgilar', { 'aria-hidden': 'true' });
  const taklif = h('div.oyp-taklif', { role: 'status' });
  const sonChiplar = h('div.oyp-surgich', h('div.oyp-surgich__bosh', sonRaqam, h('span', 'ta savol')), h('div.oyp-surgich__iz', surgich, belgilar), taklif);
  let m;
  // bazadagi savollar: mavzu tanlansa — shu mavzu, aralashda — butun fan
  const bazada = () => (m?.val() ? m.son?.() || 0 : m?.jami?.() || 0);
  const TARIF = [
    { nom: 'Bepul', son: 5, sinf: 'bepul' },
    { nom: 'Premium', son: 20, sinf: 'premium', url: '/tariflar?tarif=premium' },
    { nom: 'VIP', son: Infinity, sinf: 'vip', url: '/tariflar?tarif=vip' },
  ];
  let maks = 50;
  let qulfga = false; // oxirgi surishda qulfli qismga urindimi
  // 18.12 (Sultan): belgilar ustma-ust tushmasin — mavzuda savol ko'p bo'lsa shkala bo'lakli:
  // 5–20 surgichning 30% i, 20–hammasi qolgan 70% i (Premium hech qachon boshiga yopishmaydi)
  const bolakli = () => maks > 40;
  const foiz = x => (bolakli() ? (x <= 20 ? ((x - 5) / 15) * 30 : 30 + ((x - 20) / (maks - 20)) * 70) : ((x - 5) / Math.max(1, maks - 5)) * 100);
  const sonDan = f => {
    const v = bolakli() ? (f <= 30 ? 5 + (f / 30) * 15 : 20 + ((f - 30) / 70) * (maks - 20)) : 5 + (f / 100) * (maks - 5);
    const q = v > 200 ? 5 : 1;
    return Math.max(5, Math.min(maks, Math.round(v / q) * q));
  };
  const taklifChiz = () => {
    // Bepul → Premium (20) VA VIP (hammasi) ikkalasi; Premium → VIP
    if (LIMIT === Infinity || maks <= LIMIT) return taklif.replaceChildren();
    const joy = m?.val() ? 'mavzudagi' : 'fandagi';
    const btn = t => h('a.oyp-taklif__btn.oyp-taklif__btn--' + t.sinf, { href: t.url }, t.nom + ' olish');
    const premBor = LIMIT < 20 && maks > LIMIT;
    const vipBor = maks > Math.max(LIMIT, 20);
    const matn = premBor && vipBor
      ? 'Premium bilan 20 tagacha, VIP bilan bu ' + joy + ' hamma savollar'
      : premBor ? Math.min(20, maks) + ' tagacha — Premium bilan' : 'VIP bilan bu ' + joy + ' hamma savollar';
    taklif.className = 'oyp-taklif' + (qulfga ? ' oyp-taklif--faol' : '');
    taklif.replaceChildren(
      ikon('qulf', { o: 16 }),
      h('span', matn),
      h('div.oyp-taklif__tugmalar', premBor ? btn(TARIF[1]) : null, vipBor || !premBor ? btn(TARIF[2]) : null),
    );
  };
  const sonChiz = () => {
    const bor_ = bazada();
    maks = Math.max(5, bor_ || (LIMIT === Infinity ? 50 : Math.max(LIMIT, 20)));
    const chegara = Math.min(LIMIT, maks);
    const eslangan = Number(localStorage.getItem('dy_oy_son')) || son;
    son = Math.max(5, Math.min(chegara, eslangan));
    surgich.max = '1000';
    surgich.step = '1';
    surgich.value = String(Math.round(foiz(son) * 10));
    sonRaqam.textContent = String(son);
    surgich.setAttribute('aria-valuetext', son + ' ta savol');
    surgich.style.setProperty('--f', foiz(son) + '%');
    surgich.style.setProperty('--q', (LIMIT === Infinity ? 100 : foiz(chegara)) + '%');
    belgilar.replaceChildren(
      ...TARIF.filter(t => t.son === Infinity || t.son < maks).map(t => {
        const x = t.son === Infinity ? maks : t.son;
        const ochiq = LIMIT >= x;
        return h('span.oyp-belgi.oyp-belgi--' + t.sinf, { class: ochiq ? 'ochiq' : 'yopiq', style: { left: `calc(${foiz(x)}% + ${15 - foiz(x) * 0.3}px)` } }, h('i'), h('b', t.nom), t.son === Infinity ? null : h('small', String(x)));
      }),
    );
    // yorliqlar ustma-ust tushsa (masalan Bepul 5 va Premium 20 yaqin) — keyingisi ikkinchi qatorga
    requestAnimationFrame(() => {
      let oldingi = null;
      let ikki = false;
      for (const b of belgilar.children) {
        const r = b.getBoundingClientRect();
        if (oldingi && !oldingi.past && r.left < oldingi.right + 6) {
          b.classList.add('oyp-belgi--past');
          ikki = true;
          oldingi = { right: r.right, past: true };
        } else oldingi = { right: r.right, past: false };
      }
      sonChiplar.classList.toggle('oyp-surgich--ikki', ikki);
    });
    taklifChiz();
    izoh.textContent = m?.val() ? '' : 'Mavzu tanlanmasa — butun fandan aralash savollar.';
  };
  surgich.addEventListener('input', () => {
    let v = sonDan(Number(surgich.value) / 10);
    qulfga = v > LIMIT;
    if (qulfga) {
      v = Math.min(LIMIT, maks);
      surgich.value = String(Math.round(foiz(v) * 10));
      navigator.vibrate?.([10, 30, 10]);
    } else navigator.vibrate?.(4);
    son = v;
    localStorage.setItem('dy_oy_son', String(son));
    sonRaqam.textContent = String(son);
    surgich.setAttribute('aria-valuetext', son + ' ta savol');
    surgich.style.setProperty('--f', foiz(son) + '%');
    taklifChiz();
  });
  const boshla = tugma('Boshlash', {
    ikonka: 'strelka',
    keng: true,
    onclick: () => {
      if (!kirgan) return void location.assign(kirishUrl(location.pathname));
      // test bo'lmagan o'yinda (Juftlash, Xotira, Tasnif) mavzu tanlanmasa — shu fandan tasodifiy mavzu
      const tas = [...mos].filter(k => k.startsWith(fan + '-'));
      const set = m.val() || (testmi ? '' : tas[Math.floor(Math.random() * tas.length)] || '');
      const n = testmi ? '&n=' + son : '';
      location.assign('/oyin/' + o.id + (set ? '?set=' + set : '?aralash=' + fan) + n + '&go=1&yk=1'); // yk=1: eski 30 kunlik keshdagi URL'dan farqlash (21.12)
    },
  });
  const mqJoy = h('div.oyp-mavzu');
  const mqChiz = () => {
    m = mavzuQidiruv(F.filter(f => f.id === fan), { filtr: x => mos.has(x.set), soni: true, limit: 60, placeholder: 'Butun fan yoki mavzuni yozing', aralash: 'Aralash: butun fandan', ozgar: sonChiz, yuklandi: sonChiz });
    mqJoy.replaceChildren(m.node);
    sonChiz();
  };
  const fanNom = h('strong');
  const fanTugma = h(
    'button.oyp-fan',
    { type: 'button', onclick: () => fanOyna() },
    h('span.oyp-fan__m', h('small', 'Fan'), fanNom),
    F.length > 1 ? h('span.oyp-fan__alm', 'Almashtirish', ikon('ong', { o: 16 })) : null,
  );
  const fanChiz = () => (fanNom.textContent = F.find(f => f.id === fan)?.n || '');
  const fanOyna = () => {
    if (F.length < 2) return;
    const d = h(
      'dialog.oyp-sheet',
      h('div.oyp-sheet__bosh', h('strong', 'Fanni tanlang'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
      h(
        'div.oyp-sheet__ruyxat',
        ...F.map(f =>
          h(
            'button.oyp-sheet__f',
            { type: 'button', class: f.id === fan ? 'faol' : '', onclick: () => ((fan = f.id), fanChiz(), mqChiz(), d.close()) },
            h('span', f.n),
            f.id === fan ? ikon('tasdiq', { o: 18 }) : null,
          ),
        ),
      ),
    );
    d.addEventListener('click', e => e.target === d && d.close());
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
  };
  fanChiz();
  mqChiz();
  const rek = rekord(o.id);
  const hero = h(
    'section.oyp-hero',
    o.rasm ? h('img.oyp-hero__rasm', { src: o.rasm, alt: '', width: 1200, height: 750, decoding: 'async', loading: 'eager' }) : null,
    h('div.oyp-hero__matn', rek ? h('span.oyp-rekord', ikon('kubok', { o: 14 }), 'Rekordingiz: ' + rek) : null, h('h1', o.nom), o.tavsif && h('p', o.tavsif)),
  );
  const panel = F.length
    ? h(
        'section.karta.oyp-panel',
        fanTugma,
        h('label.oyp-l', 'Mavzu'),
        mqJoy,
        testmi ? [h('span.oyp-l', 'Nechta savol?'), sonChiplar] : null,
        izoh,
        h('div.oyp-boshla', boshla),
      )
    : bosh({ ikonka: 'oyinlar', nom: 'Savollar hali yo‘q', matn: 'Bu o‘yin uchun savollar tez orada qo‘shiladi.' });
  songgiQosh({ nom: o.nom, url: location.pathname, ikonka: o.ikonka || 'oyinlar' });
  return {
    title: o.nom,
    desc: o.tavsif,
    node: h('div.sahifa.oyp', sarlavha({ yol: [{ nom: "O'yinlar", url: '/oyinlar' }], nom: o.nom }), hero, panel),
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
  let fan = fanlarR[0];
  const ruyxat = h('div.ruyxat');
  const chizM = () =>
    mount(
      ruyxat,
      ...mos.filter(m => m.fan === fan).map(m => h('a.qator', { href: '/oyin/' + o.id + '?set=' + m.id + '&go=1&yk=1', onclick: () => d.close() }, h('span.qator__matn', h('strong', m.nom)), ikon('ong', { o: 18, sinf: 'qator__strelka' }))),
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
