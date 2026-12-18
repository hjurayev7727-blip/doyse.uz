// Dars doskasi (/studiya/dars/:id/efir, 11.12.2026, X8): eski #/ustoz/efir o'rniga — oq doska, sariq urg'u, to'liq ekran.
// Bosqichlar ketma-ket: o'yin/so'rov — zanjir xonasi (/doska/:kod?dars=), nazorat va seminar — savol-javob xonasi,
// kazus (ovoz: Ayblov/Himoya), metodika, video, qoidalar, taqdimot (slayd + savol), javob turlari (ochiq, ovoz, bulut, belgi, jadval).
// Talabalar bitta kod bilan telefonda ulanadi (/jonli/:kod). Server o'zgarmaydi: web.dars.list/live/ans/muhr/votes/hw/del, web.live.new, live.state.
import './darsmuharrir.css';
import './imtihon.css';
import './jonli.css';
import './efir.css';
import { h, mount } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, tugma, xato, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { bayrammi } from '../core/bayram.js';
import { sahnaRangi, SAHNALAR } from './doska-sahna.js';
import { OYIN_QOIDA } from './doska-oyinjavob.js';
import { TURLAR, OYINLAR, oyinNomi, daqiqa, nomYangila } from '../core/darsQurish.js';
import { slaydKorinish, sorovSlayd, mp4Url, sertifikat } from './maruza-slayd.js';

const QA = ['zanjir', 'sorov', 'doska'];
const XONALI = [...QA, 'nazorat', 'sem']; // har biri o'yin xonasi ochadi
const JAVOB = ['ochiq', 'ovoz', 'bulut', 'belgi', 'jadval', 'sudya', 'shart'];
const J_T = ['taqdim', 'daraxt']; // slayd yoki tugun raqami (EF.j) bilan javob yig'iladigan bosqichlar
const TAVSIF = { quiz: 'Tez javob — ko‘proq ball', mill: 'Narvon bo‘ylab, 50/50 yordam', court: 'Ayblov va Himoya', race: 'Har to‘g‘ri javob — oldinga' };
const RANG = ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#7b3fbf', '#0e8f8f'];
const DAY = 864e5;
/** Tezlik — savol vaqti (soniya); harakatli o'yinlar (poyezd, samolyot, baliq) ham shu vaqtda yuradi. */
const TEZLIK = [[45, 'Sekin · 45 s'], [30, 'O‘rta · 30 s'], [20, 'Tez · 20 s']];
const TEZ_K = 'dy_dars_tezlik';
const tezlik = () => TEZLIK.find(([t]) => t === Number(localStorage.getItem(TEZ_K)))?.[0] || TEZLIK[0][0];
const bankdan = x => (QA.includes(x.t) ? x.n : 0);
const savolli = x => x.t !== 'zanjir' || OYINLAR.some(([k]) => k === x.k);
const qisqaGap = t => {
  const g = String(t || '').split(/(?<=[.!?])\s+/)[0] || '';
  return g.length > 140 ? g.slice(0, 139).replace(/\s+\S*$/, '') + '…' : g;
};
const sents = t => String(t || '').split(/(?<=[.!?;])\s+/).filter(Boolean);
const pct = (v, N) => (N ? Math.round((v / N) * 100) : 0);
const getJ = u =>
  fetch(u)
    .then(r => r.json())
    .catch(() => null);
const kesh = {};
const bir = (k, f) => (kesh[k] ||= f());

export default async function efir({ p }) {
  const yol = [{ nom: 'Studio', url: '/studiya' }, { nom: 'Ishlarim', url: '/studiya?tab=mening' }];
  if (!kirganmi()) return { title: 'Dars doskasi', node: h('div.sahifa', sarlavha({ yol, nom: 'Dars doskasi' }), kirishKerak('Darsni o‘tkazish')) };
  const r = await api('web.dars.list', { token: S.token, guruhlar: 1 });
  if (r.err) return { title: 'Dars doskasi', node: h('div.sahifa', sarlavha({ yol, nom: 'Dars doskasi' }), xato(r.err)) };
  const l = nomYangila((r.les || []).find(x => x.id === p.id));
  if (!l) return (await import('./topilmadi.js')).default();
  // 16.12: yakunlanmagan haqiqiy dars — repetitsiya va boshqa dars uni indamay ustidan yozib yubormasin (natijasi yo'qolardi)
  const sinovda = new URLSearchParams(location.search).get('sinov') === '1';
  const ochiqDars = (r.les || []).find(x => x.id === r.live?.id);
  const ochiq = ochiqDars && !r.live.sinov && r.live.codes?.length ? r.live : null;
  const eski = ochiq && Date.now() - ochiq.ts > 3 * 36e5; // xonalar 3 soatdan keyin yopiladi — davom ettirib bo'lmaydi
  // 16.12 (47 karta, 12A): «Yakunlanmagan dars bor» sahifasi yo'q — oldingi dars natijasi saqlanib yakunlanadi, yangisi darhol boshlanadi
  if (ochiq && !KORIK() && (ochiq.id !== l.id || sinovda || eski)) {
    const y = await api('web.dars.live', { token: S.token, id: ochiq.id, end: 1, codes: ochiq.codes, cls: ochiq.cls || '', clsNom: (r.guruhlar || []).find(g => g.c === ochiq.cls)?.nom || '' });
    if (!y.ok && y.err !== 'tugagan') return { title: l.nm, node: h('div.sahifa', sarlavha({ yol, nom: l.nm }), xato('«' + ochiqDars.nm + '» darsi yakunlanmadi: ' + xatoMatni(y.err))) };
    xabarnoma('«' + ochiqDars.nm + '» yakunlandi, natijasi saqlandi');
    r.live = null;
  }
  if (!l.sg.length) return { title: l.nm, node: h('div.sahifa', sarlavha({ yol, nom: l.nm }), h('p.imt-ogoh', 'Darsda bosqich yo‘q. Avval muharrirda bosqich qo‘shing.'), tugma('Muharrir', { href: '/studiya/dars/' + l.id })) };
  // sahifa yangilangan yoki xonadan qaytilgan — o'sha bosqichdan. Tashlab ketilgan repetitsiya haqiqiy darsga aylanmaydi (natija saqlanmay qolardi)
  const k = r.live?.id === l.id && !!r.live.sinov === sinovda ? r.live : null;
  if (!k && !KORIK()) {
    const { tekshiruv, tekshirRoyxati } = await import('./darsmuharrir.js');
    const X = (await tekshiruv(l)).filter(x => x.daraja === 'jiddiy').map(x => ({ ...x, url: '/studiya/dars/' + l.id + '?' + x.joy + '=' + (x.i + 1) }));
    if (X.length) return { title: l.nm, node: h('div.sahifa.ef-guruh', sarlavha({ yol, nom: l.nm }), h('section.dm-karta', h('h2.dm-sar', 'Avval tuzating'), tekshirRoyxati(X))) };
  }
  const EF = { id: l.id, i: k?.i || 0, j: k?.j || 0, code: k?.code || '', codes: k?.codes || [], v: k?.v || [0, 0], t0: k?.t0 || Date.now(), sv: [0, 0], rv: {}, d: {}, cls: k?.cls || '', pl: k?.pl?.n || 0 };
  const G = r.guruhlar || [];
  EF.hozir = EF.i + '|' + EF.code;
  EF.clsNom = G.find(g => g.c === EF.cls)?.nom || '';
  // S55 (13.12): dars boshida ustoz guruhni tanlaydi (yoki «Ochiq seminar»); guruhi yo'q ustozda tanlov chiqmaydi
  EF.sinov = sinovda ? 1 : 0; // 15.12: repetitsiya — natija saqlanmaydi
  // 16.12 (47 karta, 13A, 14A): guruh kartadagi «Guruh ▾» tanlovidan keladi (?cls=), aks holda oxirgi tanlangani; guruhsiz — Ochiq seminar
  if (!k && G.length && !EF.sinov) {
    const q = new URLSearchParams(location.search).get('cls') ?? localStorage.getItem('dy_ef_cls') ?? '';
    const g = q === '0' ? null : G.find(x => x.c === q) || G[0];
    EF.cls = g?.c || '';
    EF.clsNom = g?.nom || '';
  }
  if (!k) liveSet(EF);
  // jamoalar soni ham davom etadi (boshqa qurilmada ham): oxirgi xonadan olinadi. Doska o'yinida 2 — standart qiymat, ustoz tanlovi emas
  else if (EF.codes.length) {
    const x = await api('live.state', { code: EF.codes.at(-1), host: 1, token: S.token, stok: S.stok });
    const jam = x.teams?.length || x.teams || x.o?.jam || 0;
    if (!(x.o?.rj === 'dg' && jam === 2)) EF.jamoa = jam;
  }
  return { title: 'Doska: ' + l.nm, node: doska(l, EF) };
}

const KORIK = () => new URLSearchParams(location.search).get('korik') === '1' && parent !== window; // muharrirdagi «Talaba ko'zi bilan» oynasi ichida
/** Holatni serverga yozadi. Internet uzilib yozilmasa — EF.yozilmadi: pultOqi qayta yozadi, aks holda telefonlar eski bosqichda qolardi. */
const liveSet = async EF => {
  EF.yozuv = (EF.yozuv || 0) + 1;
  EF.yozilmoqda = (EF.yozilmoqda || 0) + 1;
  const n = EF.yozuv;
  const key = EF.i + '|' + (EF.code || '');
  if (key !== EF.hozir) ((EF.oldin = EF.hozir), (EF.hozir = key));
  const r = await liveYoz(EF);
  EF.yozilmoqda--;
  if (n === EF.yozuv) EF.yozilmadi = !r.ok;
  return r;
};
const liveYoz = EF => api('web.dars.live', { token: S.token, id: EF.id, i: EF.i, j: EF.j || 0, code: EF.code || '', codes: EF.codes, v: EF.v, t0: EF.t0, cls: EF.cls || '', ...(EF.sinov ? { sinov: 1 } : {}) });
const quizOf = set =>
  bir('ro', () => apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}))).then(R => (R.list || []).find(g => g.fan + '-' + g.t === set && g.type === 'quiz')?.id || '');

function doska(l, EF) {
  document.documentElement.classList.add('toliq-ekran');
  const ildiz = h('div.ef.ef--vau');
  const asosiy = h('main.ef-asosiy');
  const rels = h('nav.ef-rels', { 'aria-label': 'Bosqichlar' });
  const xabar = h('div.ef-xabar', { role: 'status' });
  const sarl = h('div.ef-sar');
  const oyoq = h('footer.ef-oyoq');
  const taymer = [];
  const tozala = () => taymer.forEach(clearInterval);
  const ayt = m => (mount(xabar, h('p.imt-ogoh', m)), setTimeout(() => xabar.isConnected && mount(xabar), 4000));

  const chiq = (url, almashtir = false) => {
    tozala();
    if (KORIK()) return parent.postMessage('dy-korik-yop', location.origin);
    document.documentElement.classList.remove('toliq-ekran');
    bor(url, { almashtir });
  };

  const s = () => l.sg[EF.i];
  // 16.12 (Studiya konstruktori): darsning umumiy sozlamasi (reyting chastotasi, musiqa) har o'yin xonasiga o'tadi
  const darsSoz = () => ({ ...(l.o?.lb != null ? { lb: l.o.lb } : {}), ...(l.o?.mus != null ? { mus: l.o.mus } : {}) });

  function go(i) {
    EF.ichki = '';
    EF.baholash = false;
    EF.yol = [];
    EF.natija = '';
    EF.tr = null;
    EF.i = Math.max(0, Math.min(l.sg.length - 1, i));
    EF.j = 0;
    EF.code = XONALI.includes(l.sg[EF.i].t) ? '' : EF.code; // o'yin bosqichi — yangi xona; qolganlarida pult kodi saqlanadi
    EF.v = [0, 0];
    EF.sv = [0, 0];
    EF.t0 = Date.now();
    liveSet(EF);
    chiz();
  }

  /* 18.12 (Sultan): bitta uzluksiz oqim — slayd, so'rov, o'yin ketma-ket; bo'lim nomi va chegaralar ko'rinmaydi.
     «Keyingi/Oldingi» slaydlar orqali bosqichlardan ham o'tadi (qo'lda bo'limga o'tish kerak emas). */
  const qadamJami = () => l.sg.reduce((a, y) => a + (y.t === 'taqdim' ? Math.max(1, (y.sl || []).length) : 1), 0);
  const qadamHozir = () => l.sg.slice(0, EF.i).reduce((a, y) => a + (y.t === 'taqdim' ? Math.max(1, (y.sl || []).length) : 1), 0) + (s().t === 'taqdim' ? Math.min(EF.j || 0, Math.max(0, (s().sl || []).length - 1)) : 0) + 1;
  const qadamKeyin = () => {
    const x = s();
    const n = (x.sl || []).length;
    if (x.t === 'taqdim' && (EF.j || 0) < n - 1) {
      EF.j = (EF.j || 0) + 1;
      liveSet(EF);
      return chiz();
    }
    if (oxirgiBosqich()) return;
    keyingiBosqich();
  };
  const qadamOldin = () => {
    const x = s();
    if (x.t === 'taqdim' && (EF.j || 0) > 0) {
      EF.j = EF.j - 1;
      liveSet(EF);
      return chiz();
    }
    if (EF.i <= 0) return;
    go(EF.i - 1);
    const y = s();
    if (y.t === 'taqdim' && (y.sl || []).length > 1) {
      EF.j = y.sl.length - 1;
      liveSet(EF);
      chiz();
    }
  };

  async function xona(o) {
    // S1 (12.12): butun dars — bitta PIN: oldingi xona kodi qayta ishlatiladi, talabalar chiqib ketmaydi
    const r = await api('web.live.new', { token: S.token, stok: S.stok, code: EF.codes.at(-1) || '', ...o });
    if (!r.ok) return (ayt(xatoMatni(r.err) || 'Xona ochilmadi.'), null);
    EF.code = r.code;
    if (!EF.codes.includes(r.code)) EF.codes = [...EF.codes, r.code];
    await liveSet(EF);
    return r.code;
  }
  // G20: o'yin doskasi shu ekranning o'rtasida ochiladi (chapda bosqichlar qoladi) — /doska ga o'tib-qaytish yo'q
  const doskagaOt = async (c, opt = {}) => {
    EF.ichki = c;
    const { doskaSahifa } = await import('./jonli.js');
    const i = EF.i;
    const r = await doskaSahifa(c, {
      ichki: true,
      nomlar: [s().name], // doskada o'yin turi emas, dars bosqichining nomi (masalan «Kirish so'rovi»)
      bosqich: { matn: qadamHozir() + ' / ' + qadamJami(), och: () => ildiz.classList.toggle('ef--rel-ochiq') },
      qayt: () => ((EF.ichki = ''), chiz()),
      bitta: s().t === 'doska',
      keyingi: opt.keyingi || keyingiBosqich,
      keyingiNom: opt.keyingiNom || (oxirgiBosqich() ? 'Darsni yakunlash' : 'Keyingi'),
    });
    if (EF.ichki !== c || EF.i !== i) return; // yuklanguncha boshqa bosqich tanlangan
    mount(asosiy, r.node);
    chiz();
  };
  const keyingiBosqich = () => {
    EF.ichki = '';
    EF.code = '';
    if (oxirgiBosqich()) return yakunla(true);
    go(EF.i + 1);
    if (XONALI.includes(s().t) && EF.codes.length) xonaOch(); // talabalar xonada — keyingi o'yin 5 soniyalik tanishtiruvdan boshlanadi
  };
  // oxirida faqat uyga vazifa qolgan bo'lsa — dars yakunlanadi, vazifa o'zi yuboriladi
  const oxirgiBosqich = () => EF.i + 1 >= l.sg.length || (EF.i + 2 === l.sg.length && l.sg[EF.i + 1].t === 'uy');
  // ustozning o'z savollari: keyingi o'yin oldingi o'yin to'xtagan savoldan davom etadi (tugasa — boshidan)
  const ozSavollar = () => {
    const T = l.qs.filter(x => x.tur !== 'og');
    if (!T.length) return l.qs;
    const j = l.sg.slice(0, EF.i).reduce((a, x) => a + bankdan(x), 0) % T.length;
    const L = [...T.slice(j), ...T.slice(0, j)];
    // doska o'yini: o'z ulushi, zaxiraga — oldingi bosqichlarda berilganlari (keyingi o'yin savollari ochilib qolmasin) va og'zaki savollar
    return s().t === 'doska' ? [...L.slice(0, s().n), ...T.slice(0, j), ...l.qs.filter(x => x.tur === 'og')] : L;
  };
  // 15.12: har bosqich — o'z xonasi (PIN bitta), shuning uchun chapda tanlangan o'yin va doskadagi o'yin doim bir xil.
  // Savolli o'yinlar savol-javob xonasida: savol doskada va telefonda birga; juftlash, tasnif kabilar — zanjir xonasida.
  async function xonaOch() {
    const x = s();
    if (!l.set && !(l.qs?.length && savolli(x))) return ayt('Darsda mavzu tanlanmagan.');
    if (!savolli(x)) {
      const c = await xona({ sets: [l.set], chain: [{ k: x.k, n: x.n }], teams: EF.jamoa || 0 });
      return c && doskagaOt(c);
    }
    const manba = l.qs?.length ? { qs: ozSavollar(), faqatOz: 1 } : { gid: await quizOf(l.set) };
    if (manba.gid === '') return ayt('Bu mavzuda viktorina topilmadi.');
    // 16.12: nazorat — har telefonda o'z savol va variant tartibi (nazorat.js), doskada kuzatuv
    if (x.t === 'nazorat') {
      if (!EF.codes.length && !(await xona({ ...manba, title: x.name }))) return;
      EF.code = '';
      await liveSet(EF);
      const r = await api('web.nazorat.dars', { token: S.token, kod: EF.codes.at(-1) });
      if (!r.ok) return ayt(r.err === 'savol' ? 'Nazorat uchun variantli savol topilmadi.' : xatoMatni(r.err));
      const { nazoratKuzatuv } = await import('./nazorat.js');
      EF.naz = { i: EF.i, el: nazoratKuzatuv(r.id).el };
      return chiz();
    }
    if (x.t === 'doska') {
      const c = await xona({ ...manba, title: x.name, tan: 1, dgs: { g: x.g, sn: x.n }, o: { rj: 'dg', tema: bayrammi() ? 'yangiyil' : 'doyse', tm: x.tm || l.o?.tm || tezlik(), jam: EF.jamoa || 2, hodisa: 0, ...darsSoz() } });
      return c && doskagaOt(c);
    }
    const c = await xona({ ...manba, title: x.name, tan: 1, sc: x.k || 'quiz', o: { tema: bayrammi() ? 'yangiyil' : 'doyse', tm: x.tm || l.o?.tm || tezlik(), jam: EF.jamoa || 0, mk: 'q', mv: x.t === 'sem' ? 10 : x.n, ...darsSoz() } });
    if (c) doskagaOt(c);
  }
  async function pult() {
    // 16.12: mavzusiz dars (faqat ochiq savol, yo'qlama) — xona ulanish uchungina kerak, savoli o'ynalmaydi
    if (await xona(l.set ? { sets: [l.set], chain: [{ k: 'quiz', n: 1 }] } : { qs: [{ tur: 'bu', q: 'Dars: ' + l.nm }], faqatOz: 1, title: l.nm })) chiz();
  }
  async function tekshir() {
    if (EF.ichki || EF.yakun || !EF.code || !XONALI.includes(s().t)) return;
    doskagaOt(EF.code); // sahifa yangilansa — o'yin doskasi o'zi ochiladi; keyingi bo'limga faqat ustoz o'tkazadi
  }

  async function yakunla(tasdiqlangan) {
    // S11 (12.12): Yakunlash — tasdiq oynasi, keyin natijalar sahifasi
    if (!tasdiqlangan && !confirm(EF.i < l.sg.length - 1 ? 'Darsni yakunlaysizmi? Qolgan ' + (l.sg.length - 1 - EF.i) + ' ta bosqich o‘tkazib yuboriladi.' : 'Darsni yakunlaysizmi?')) return;
    EF.yopilmoqda = 1;
    const r = await api('web.dars.live', { token: S.token, id: EF.id, end: 1, codes: EF.codes, cls: EF.cls || '', clsNom: EF.clsNom || '' });
    if (r.err === 'tugagan') return (tozala(), chiq('/studiya/natija', true)); // boshqa doska yoki pult hozirgina yakunladi
    if (!r.ok) return ((EF.yopilmoqda = 0), ayt('Yakunlanmadi: ' + xatoMatni(r.err)));
    const run = r.run;
    const uy = l.sg.find(x => x.t === 'uy');
    if (uy && !r.sinov && (run.cls || run.rows.some(x => x.tg))) await api('web.dars.hw', { token: S.token, run: run.id, gid: await quizOf(l.set), n: uy.n, until: Date.now() + 3 * DAY });
    if (l.tez) await api('web.dars.del', { token: S.token, id: l.id });
    tozala();
    const natija = () => {
      chiq(r.sinov ? '/studiya/dars/' + l.id : '/studiya/natija/' + run.id, true);
    };
    const c = EF.codes.at(-1);
    if (!c || !run.rows.length) return natija();
    // 15.12: doskada yakuniy shohsupa (butun dars balli), keyin natijalar sahifasi
    EF.yakun = 1;
    const { doskaSahifa } = await import('./jonli.js');
    const D = await doskaSahifa(c, { ichki: true, yakun: 1, nomlar: [l.nm], qayt: natija, keyingi: natija, keyingiNom: r.sinov ? 'Repetitsiya tugadi' : 'Natijalar' });
    ildiz.classList.add('ef--oyin');
    mount(asosiy, D.node);
  }

  /* ---- bosqich ko'rinishlari ---- */
  // S1: dars PIN i bitta — bosqichlar orasida ham ko'rinib turadi
  const kodQuti = (c = EF.code || EF.codes.at(-1)) => (c ? h('div.ef-kod', h('span', 'Telefonda: ', h('strong', location.host + '/kod')), h('b', c.slice(0, 3) + ' ' + c.slice(3))) : tugma('Telefonlarni ulash', { tur: 'oq', kichik: true, ikonka: 'qr', onclick: pult }));
  const katta = (nom, izoh, ...q) => h('section.ef-katta', h('h1', nom), izoh ? h('p.ef-izoh', izoh) : null, ...q);

  const KORINISH = {
    zanjir: () => {
      const x = s();
      // 16.12 (Sultan, 1-3 kartalar): oq karta + doskadagi tanishtiruv o'rniga bitta ekran — muqova butun ekranda, nom, shart, Boshlash; bosilsa shu yerda 3-2-1
      if (x.t === 'zanjir' && !EF.code)
        return h(
          'section.ef-tan',
          h('div.ef-tan__muqova', h('img', { src: '/rasm/oyin/' + x.k + '.webp', alt: '', onerror: e => e.target.remove() }), h('button.ef-tan__bosh', { type: 'button', onclick: e => ((e.currentTarget.disabled = true), xonaOch()) }, ikon('oyinlar', { o: 34 }), h('span', 'Boshlash'))),
          h('small', 'Keyingi o‘yin'),
          h('h1', x.name),
          h('p', OYIN_QOIDA[x.k] || SAHNALAR[x.k]?.izoh || OYINLAR.find(o => o[0] === x.k)?.[2] || 'Tez va to‘g‘ri javob — ko‘proq ball'),
          h('p.ef-tan__meta', x.n + ' savol · ' + daqiqa(x) + ' daqiqa'),
          // 16.12 (47 karta, 43A): jamoa bo'lib o'ynash — o'yin muqovasida
          h(
            'div.ef-tan__jamoa',
            { role: 'radiogroup', 'aria-label': 'Jamoa bo‘lib o‘ynash' },
            h('span', 'Jamoa'),
            ...[0, 2, 3, 4].map(n => h('button.chip', { type: 'button', role: 'radio', 'aria-checked': String((EF.jamoa || 0) === n), onclick: e => ((EF.jamoa = n), [...e.currentTarget.parentNode.querySelectorAll('button')].forEach(b => b.setAttribute('aria-checked', String(b === e.currentTarget)))) }, n ? n + ' jamoa' : 'Yo‘q')),
          ),
        );
      return katta(
        x.name,
        // 16.12 (Sultan, 7-karta): o'yin nomi tagida takror tagsarlavha yo'q
        x.t === 'zanjir' ? '' : 'Har kim o‘z telefonida javob beradi',
        h('p.ef-meta', x.n + ' savol · ' + daqiqa(x) + ' daqiqa'),
        x.t === 'zanjir' ? h('img.ef-rasm', { src: '/rasm/oyin/' + x.k + '.webp', alt: '', width: 320, height: 180, onerror: e => e.target.remove() }) : null,
        EF.code ? h('div.ef-amal', kodQuti(), tugma('Doskaga qaytish', { ikonka: 'strelka', onclick: () => doskagaOt(EF.code) })) : h('div.ef-amal', tugma('Xonani ochish', { ikonka: 'oyinlar', onclick: xonaOch })),
      );
    },
    nazorat: () =>
      EF.naz?.i === EF.i
        ? h('section.ef-katta', h('h1', s().name), EF.naz.el, h('div.ef-amal', kodQuti(), tugma(oxirgiBosqich() ? 'Darsni yakunlash' : 'Keyingi', { ikonka: 'strelka', onclick: keyingiBosqich })))
        : katta(s().name, s().n + ' savol · har kim o‘z telefonida · baho jurnalga', h('div.ef-amal', kodQuti(), tugma('Nazoratni boshlash', { ikonka: 'vazifa', onclick: xonaOch }))),
    sem: () => katta('Klassik seminar', 'Viktorina · javoblar doskada · 100 ball', EF.code ? h('div.ef-amal', kodQuti(), tugma('Doskaga qaytish', { onclick: () => doskagaOt(EF.code) })) : h('div.ef-amal', tugma('Seminarni ochish', { ikonka: 'oyinlar', onclick: xonaOch }))),
    kazus: () => {
      const joy = h('div.ef-matn', h('p.kichik', 'Yuklanmoqda…'));
      bir('kz', () => getJ('/data/kazus.json')).then(KZ => {
        const K = s().ref && (KZ || []).find(x => x.id === s().ref);
        const qism = K ? K.snap.filter(x => EF.rv.kz || !/^(Yechim|Qoida)/.test(x[0])) : null;
        mount(joy, qism ? qism.map(x => h('p', h('b', x[0] + '. '), x[1])) : (s().txt || 'Kazus matni yozilmagan.').split('\n').map(x => h('p', x)), K && !EF.rv.kz ? tugma('Yechimni ko‘rsatish', { tur: 'oq', kichik: true, onclick: () => ((EF.rv.kz = 1), chiz()) }) : null);
      });
      const V = [EF.v[0] + EF.sv[0], EF.v[1] + EF.sv[1]];
      const tomon = (i, nom) =>
        h(
          'div.ef-tomon',
          h('b', nom),
          h('div', h('button.dm-kichik', { type: 'button', 'aria-label': nom + ': kamaytirish', onclick: () => ((EF.v[i] = Math.max(0, EF.v[i] - 1)), liveSet(EF), chiz()) }, '−'), h('strong', String(V[i])), h('button.dm-kichik', { type: 'button', 'aria-label': nom + ': qo‘shish', onclick: () => ((EF.v[i] += 1), liveSet(EF), chiz()) }, '+')),
        );
      return h('section.ef-katta.ef-katta--chap', h('h1', s().name), joy, h('div.ef-ovoz', tomon(0, 'Ayblov'), h('div.ef-tarozi', { style: { '--og': Math.max(-14, Math.min(14, (V[1] - V[0]) * 3)) + 'deg' } }, ikon('tarozi', { o: 64 })), tomon(1, 'Himoya')), h('div.ef-amal', kodQuti()));
    },
    metod: () => {
      const joy = h('div', h('p.kichik', 'Yuklanmoqda…'));
      bir('mk', () => getJ('/data/metodika.json')).then(MK => {
        // S20 (12.12): metodika tanlanmagan bo'lsa ham bo'sh qolmaydi — birinchi tayyor ssenariy (bosqichlari va taymeri bilan)
        const m = (MK?.metod || []).find(x => x.id === s().ref) || (MK?.metod || [])[0];
        mount(joy, m ? [h('p.ef-meta', [m.nom, m.vaqt, m.guruh].filter(Boolean).join(' · ')), m.maqsad ? h('p.ef-izoh', m.maqsad) : null, h('ol.ef-qadam', (m.bosqich || []).map(x => h('li', typeof x === 'string' ? x : x.nom || x.t || JSON.stringify(x))))] : h('p.ef-izoh', 'Metodika tanlanmagan.'));
      });
      return h('section.ef-katta.ef-katta--chap', h('h1', s().name), joy);
    },
    video: () => {
      // 17.12: mp4 — saytning o'zida (YouTube va reklamasiz)
      if (s().mp4) return h('section.ef-katta', h('h1', s().name), h('div.ef-video', h('video', { src: mp4Url(s().mp4), poster: s().pos ? mp4Url(s().pos) : null, controls: true, playsinline: true, preload: 'metadata' })));
      const joy = h('div.ef-video', h('p.kichik', 'Yuklanmoqda…'));
      (s().yt ? Promise.resolve(s().yt) : bir('vd', () => apiGet('video', {}, { ttl: 3600_000 }).catch(() => ({}))).then(v => v?.v?.[l.set]?.yt)).then(yt =>
        mount(joy, yt ? h('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + yt + '?rel=0', title: s().name, allow: 'fullscreen; picture-in-picture', allowfullscreen: true }) : h('p.ef-izoh', 'Bu mavzuga video yo‘q.')),
      );
      return h('section.ef-katta', h('h1', s().name), joy);
    },
    // S26 (13.12): qoidalar — bitta slayd, ko'pi bilan 5 qator, har biri bitta qisqa gap
    notes: () => {
      if (s().txt) return h('section.ef-katta.ef-katta--chap', h('h1', s().name), h('ol.ef-qadam.ef-qoida', s().txt.split('\n').filter(Boolean).slice(0, 5).map(t => h('li', qisqaGap(t)))));
      const joy = h('ol.ef-qadam.ef-qoida', h('li', 'Yuklanmoqda…'));
      quizOf(l.set)
        .then(gid => (gid ? bir('q' + gid, () => apiGet('oyin', { id: gid }, { ttl: 3600_000 })) : {}))
        .then(q => {
          const R = (q?.items || []).filter(y => y.e && y.e.length > 40 && !/^(Bu|U|Ular|Ushbu|Shu)\s/.test(y.e)).sort((a, b) => (b.s ? 1 : 0) - (a.s ? 1 : 0)).slice(0, 5);
          mount(joy, R.length ? R.map(y => h('li', qisqaGap(y.e), y.s ? h('small', ' ' + y.s) : null)) : h('li', 'Bu mavzuda qoidalar topilmadi.'));
        });
      return h('section.ef-katta.ef-katta--chap', h('h1', s().name), joy);
    },
    uy: () => katta(s().name, 'Yakunlanganda shu darsda qatnashganlarga beriladi (muddat — 3 kun).', h('div.ef-amal', tugma('Darsni yakunlash', { onclick: () => yakunla(true), ikonka: 'tasdiq' }))),
    taqdim: () => {
      const x = s();
      const SL = x.sl || [];
      const j = Math.min(EF.j || 0, Math.max(0, SL.length - 1));
      const g = SL[j];
      const kalit = EF.i + '_' + j;
      const sl = d => () => (d > 0 ? qadamKeyin() : qadamOldin());
      const oxirgiSlayd = j >= SL.length - 1 && oxirgiBosqich();
      if (!g) return katta(x.name, 'Slaydlar yo‘q — muharrirda «Taqdimot» bosqichini to‘ldiring.');
      // PDF — eski ko'rinishda (ramka ichida)
      if (g.k === 'p') return h('section.ef-katta.ef-katta--slayd', h('div.ef-slayd-ramka', h('iframe.ef-pdf', { src: '/api/tq/' + g.f + '#toolbar=0&view=FitH', title: g.h || 'PDF' })), h('div.ef-amal', h('button.dm-kichik', { type: 'button', 'aria-label': 'Oldingi slayd', onclick: sl(-1), disabled: j === 0 && EF.i === 0 }, '‹'), h('span', j + 1 + ' / ' + SL.length), h('button.dm-kichik', { type: 'button', 'aria-label': 'Keyingi slayd', onclick: sl(1), disabled: oxirgiSlayd }, '›'), kodQuti()));
      // 17.12 (Sultan): slaydlar butun ekranda, pptx dagidek; so'rov ham shu ramkada
      let tana;
      if (g.k === 'q') {
        const d = EF.d[kalit] || {};
        tana = sorovSlayd(g, d.c || [], d.N || 0, !!EF.rv[kalit]);
      } else tana = slaydKorinish(g);
      const c = EF.code || EF.codes.at(-1);
      return h(
        'section.ef-katta.ef-katta--deck',
        h(
          'div.ef-deck',
          tana,
          h('i.ef-deck__iz', { style: { width: ((j + 1) * 100) / SL.length + '%' } }),
          c ? h('div.ef-deck__kod', location.host + '/kod', h('b', c.slice(0, 3) + ' ' + c.slice(3))) : h('button.ef-deck__kod.ef-deck__kod--yoq', { type: 'button', onclick: pult }, 'Telefonlarni ulash'),
          h(
            'div.ef-deck__pult',
            h('button.ef-deck__butun', { type: 'button', 'aria-label': 'Butun ekran', title: 'Butun ekran (F)', onclick: butunEkran }, ildiz.classList.contains('ef--butun') ? '⤡' : '⛶'),
            g.k === 'q' ? h('button', { type: 'button', 'aria-label': EF.rv[kalit] ? 'Javobni yopish' : 'Javobni ochish', title: 'To‘g‘ri javob', style: { width: 'auto', padding: '0 1cqw', borderRadius: '99px', fontSize: '1cqw' }, onclick: () => ((EF.rv[kalit] = !EF.rv[kalit]), chiz()) }, EF.rv[kalit] ? 'Yopish' : 'Javob') : null,
            h('button', { type: 'button', 'aria-label': 'Oldingi slayd', onclick: sl(-1), disabled: j === 0 && EF.i === 0 }, '‹'),
            h('span', j + 1 + ' / ' + SL.length),
            h('button', { type: 'button', 'aria-label': 'Keyingi slayd', onclick: sl(1), disabled: oxirgiSlayd }, '›'),
          ),
        ),
      );
    },
  };
  // 17.12: qaror daraxti — har tugunda talabalar Ha/Yo'q tanlaydi, ustoz ko'pchilik yo'lidan (yoki o'zi) yuradi; natija — modda
  KORINISH.daraxt = () => {
    const x = s();
    const N = x.nd || [];
    EF.yol ||= [];
    const j = Math.min(EF.j || 0, Math.max(0, N.length - 1));
    const d = EF.d[EF.i + '_' + j] || {};
    const c = d.c || [0, 0];
    const yur = v => {
      const to = N[j]?.to?.[v];
      EF.yol = [...EF.yol, [j, v]];
      if (typeof to === 'number') ((EF.j = to), liveSet(EF));
      else EF.natija = to;
      chiz();
    };
    const qayta = () => ((EF.yol = []), (EF.natija = ''), (EF.j = 0), liveSet(EF), chiz());
    const iz = h('ol.ef-dar__iz', EF.yol.map(([k, v]) => h('li', h('span', N[k]?.q), h('b', v ? 'Yo‘q' : 'Ha'))));
    const tana = EF.natija
      ? h('div.ef-dar__natija', ikon('tarozi', { o: 56 }), h('small', 'Qaror'), h('strong', EF.natija))
      : h(
          'div.ef-dar__tugun',
          h('small', j + 1 + '-savol'),
          h('h2', N[j]?.q),
          ustunlar(['Ha', 'Yo‘q'], c, d.N || 0, -1),
          h('div.ef-amal', h('span.ef-n', (d.N || 0) + ' javob'), tugma('Ha yo‘li', { tur: c[0] >= c[1] ? 'sariq' : 'oq', kichik: true, onclick: () => yur(0) }), tugma('Yo‘q yo‘li', { tur: c[1] > c[0] ? 'sariq' : 'oq', kichik: true, onclick: () => yur(1) })),
        );
    return h('section.ef-katta.ef-dar.ef-ixcham', x.txt ? h('p.ef-holat', x.txt) : null, h('h1.ef-h1-kichik', x.q || x.name), EF.yol.length ? iz : null, tana, h('div.ef-amal', EF.yol.length ? tugma('Boshidan', { tur: 'oq', kichik: true, onclick: qayta }) : null, kodQuti()));
  };
  // 17.12 (Sultan: Duel turnir): n savol 4 bosqichda; har bosqichdan keyin shu bosqich balli bo'yicha yarmi o'tadi, finalda chempion
  const TR_NOM = ['Guruh bosqichi', 'Chorak final', 'Yarim final', 'Final'];
  const trKalit = () => 'dy_turnir_' + l.id + '_' + EF.i;
  const trSaqla = () => sessionStorage.setItem(trKalit(), JSON.stringify(EF.tr));
  const trOl = () => {
    try {
      return JSON.parse(sessionStorage.getItem(trKalit()) || 'null');
    } catch {
      return null;
    }
  };
  const trSavol = n => {
    const u = [Math.round(n / 3), Math.round(n / 4), Math.round(n / 4)];
    return [...u, Math.max(1, n - u[0] - u[1] - u[2])];
  };
  const doskaHolat = async () => {
    const c = EF.codes.at(-1);
    if (!c) return [];
    const r = await api('live.state', { code: c, host: 1, token: S.token, stok: S.stok });
    return r.board || [];
  };
  async function trBosh() {
    const x = s();
    const T = EF.tr;
    if (!EF.codes.length) await pult();
    const B = await doskaHolat();
    T.s0 = Object.fromEntries(B.map(p => [p.n, p.s]));
    const k = trSavol(x.n)[T.r];
    const L = l.qs?.length ? ozSavollar() : null;
    const off = trSavol(x.n).slice(0, T.r).reduce((a, b) => a + b, 0);
    const manba = L ? { qs: [...L, ...L].slice(off, off + k), faqatOz: 1 } : { gid: await quizOf(l.set) };
    if (manba.gid === '') return ayt('Bu mavzuda viktorina topilmadi.');
    trSaqla();
    const c = await xona({ ...manba, title: TR_NOM[T.r], tur: TR_NOM[T.r], tan: 1, sc: 'race', ...(T.qoldi ? { faqat: T.qoldi } : {}), o: { tema: bayrammi() ? 'yangiyil' : 'doyse', tm: l.o?.tm || 20, jam: 0, mk: 'q', mv: k, ...darsSoz() } });
    if (c) doskagaOt(c, { keyingi: trNatija, keyingiNom: T.r === 3 ? 'Chempionni e’lon qilish' : 'Bosqich natijasi' });
  }
  async function trNatija() {
    const T = EF.tr;
    const B = await doskaHolat();
    const ishtirok = T.qoldi || B.map(p => p.n);
    const D = ishtirok.map(n => [n, (B.find(p => p.n === n)?.s || 0) - (T.s0[n] || 0)]).sort((a, b) => b[1] - a[1]);
    const qoladi = T.r === 3 ? 1 : Math.max(Math.min(2, D.length), Math.ceil(D.length / 2));
    T.tarix = [...(T.tarix || []), { nom: TR_NOM[T.r], D: D.slice(0, 30), o: qoladi }];
    T.qoldi = D.slice(0, qoladi).map(d => d[0]);
    T.r += 1;
    if (T.r === 4 && T.qoldi[0]) {
      T.champ = T.qoldi[0];
      api('web.live.champ', { token: S.token, stok: S.stok, code: EF.codes.at(-1), n: T.champ, t: l.nm });
    }
    trSaqla();
    EF.ichki = ''; // xona kodi qoladi: telefonlar natijani (chempionga — sertifikat) xonada ko'radi
    chiz();
  }
  KORINISH.turnir = () => {
    const x = s();
    EF.tr ||= trOl() || { r: 0, qoldi: null, s0: {}, tarix: [] };
    const T = EF.tr;
    const Q = trSavol(x.n);
    if (T.champ) return h('section.ef-katta', sertifikat(T.champ, l.nm), h('div.ef-amal', tugma(oxirgiBosqich() ? 'Darsni yakunlash' : 'Keyingi', { ikonka: 'strelka', onclick: keyingiBosqich })));
    const oxirgi = T.tarix?.at(-1);
    return h(
      'section.ef-katta.ef-tr',
      h('h1', x.name),
      h('ol.ef-tr__yol', TR_NOM.map((n, i) => h('li' + (i < T.r ? '.otdi' : i === T.r ? '.faol' : ''), h('b', n), h('small', Q[i] + ' savol')))),
      oxirgi
        ? h('div.ef-tr__natija', h('h2', oxirgi.nom + ': keyingi bosqichga ' + T.qoldi.length + ' kishi o‘tdi'), h('ol', oxirgi.D.map(([n, b], i) => h('li' + (i < oxirgi.o ? '.otdi' : ''), h('span', n), h('b', '+' + b)))))
        : h('p.ef-izoh', 'Hamma qatnashadi. Har bosqichdan keyin shu bosqichda eng ko‘p ball olgan yarmi o‘tadi, qolganlar tomoshabin bo‘ladi.'),
      h('div.ef-amal', kodQuti(), tugma(TR_NOM[T.r] + 'ni boshlash', { ikonka: 'kubok', onclick: e => ((e.currentTarget.disabled = true), trBosh()) })),
    );
  };
  KORINISH.sorov = KORINISH.zanjir;
  KORINISH.doska = () => katta(s().name, '', EF.code ? h('div.ef-amal', kodQuti(), tugma('Doskaga qaytish', { ikonka: 'strelka', onclick: () => doskagaOt(EF.code) })) : h('div.ef-amal', tugma('Boshlash', { ikonka: 'oyinlar', onclick: xonaOch })));
  // 15.12: QR yo'qlama — kim ulansa ismi darhol ro'yxatda; natijada sana bilan saqlanadi
  KORINISH.yoqlama = () => {
    const c = EF.code || EF.codes.at(-1);
    if (!c) return (pult(), katta(s().name, 'Xona ochilmoqda…'));
    const L = EF.ismlar || [];
    const qr = h('div.ef-yoq__qr');
    import('uqr').then(u => (qr.innerHTML = u.renderSVG(location.origin + '/jonli/' + c, { border: 1 })));
    return h('section.ef-katta.ef-yoq', h('div.ef-yoq__chap', qr, h('div.ef-kod', h('span', location.host + '/kod'), h('b', c.slice(0, 3) + ' ' + c.slice(3)))), h('div.ef-yoq__ong', h('h1', s().name, h('b', String(L.length))), h('ul.ef-yoq__r', L.map(n => h('li', n)))));
  };
  async function yoqlama() {
    const c = EF.code || EF.codes.at(-1);
    if (s().t !== 'yoqlama' || !c) return;
    const r = await api('live.state', { code: c, host: 1, token: S.token, stok: S.stok });
    const L = (r.board || []).map(x => x.n).sort((a, b) => a.localeCompare(b));
    if (!r.ok || s().t !== 'yoqlama' || String(L) === String(EF.ismlar)) return;
    EF.ismlar = L;
    if (EF.cls && L.length) api('web.dars.att', { token: S.token, c: EF.cls, names: L });
    chiz();
  }

  function ustunlar(o, c, N, togri) {
    return h(
      'div.ef-ustunlar',
      o.map((t, i) => h('div.ef-ustun' + (i === togri ? '.ef-ustun--togri' : ''), { style: { '--c': RANG[i % 6], '--b': Math.max(4, pct(c[i] || 0, N)) + '%' } }, h('i'), h('b', pct(c[i] || 0, N) + '%'), h('span', t), h('small', (c[i] || 0) + ' ta'))),
    );
  }
  // javob turlari: yig'ma web.dars.ans dan (har 2 s)
  const JK = {
    ochiq: (x, d) =>
      EF.baholash
        ? baholar(d)
        : h(
        'div.ef-stol',
        (d.L || []).length
          ? d.L.map(c => h('button.ef-dalil' + (c.st ? '.ef-dalil--muhr' : ''), { type: 'button', onclick: () => api('web.dars.muhr', { token: S.token, id: l.id, i: EF.i, pid: c.p }).then(() => soro(true)) }, h('span', c.t), h('small', c.st ? c.n : 'Muhr bosish uchun bosing')))
          : h('p.ef-izoh', 'Dalillar kutilmoqda — talabalar telefonda yozadi.'),
      ),
    ovoz: (x, d) => {
      const k = 'o' + EF.i;
      return [
        ustunlar(x.o || ['Ha', "Yo'q"], d.c || [], d.N || 0, EF.rv[k] ? x.c : -1),
        EF.rv[k] && x.e ? h('p.ef-yechim', x.e) : null,
        x.c != null ? tugma(EF.rv[k] ? 'Yechimni yopish' : 'To‘g‘ri yechim', { tur: 'oq', kichik: true, ikonka: 'bolga', onclick: () => ((EF.rv[k] = !EF.rv[k]), chiz()) }) : null,
      ];
    },
    // 17.12: Siz sudyasiz — halqa taymer, vaqt tugagach hukm ochiladi
    sudya: (x, d) => {
      const k = 'o' + EF.i;
      const ochiq = EF.rv[k];
      return [
        ochiq || Date.now() - (EF.tt?.[k] || Date.now()) > (x.tm || 30) * 1000 ? null : sudyaTaymer(x.tm || 30, (EF.tt ||= {})[k] ||= Date.now(), () => ((EF.rv[k] = 1), chiz())),
        ustunlar(x.o || ['Ha', "Yo'q"], d.c || [], d.N || 0, ochiq ? x.c : -1),
        ochiq && x.e ? h('p.ef-yechim', h('b', 'Hukm: '), x.e) : null,
        tugma(ochiq ? 'Hukmni yopish' : 'Hukmni e’lon qilish', { tur: 'oq', kichik: true, ikonka: 'bolga', onclick: () => ((EF.rv[k] = !ochiq), chiz()) }),
      ];
    },
    // 17.12: shartlar ro'yxati — har shartni necha foiz belgiladi; ochilganda to'g'ri to'plam yashil
    shart: (x, d) => {
      const k = 'sh' + EF.i;
      const ok = new Set(x.ok || []);
      return [
        h('ul.ef-shart', (x.o || []).map((t, i) => h('li' + (EF.rv[k] ? (ok.has(i) ? '.ef-shart--ok' : '.ef-shart--yoq') : ''), { style: { '--b': pct(d.c?.[i] || 0, d.N) + '%' } }, h('i', EF.rv[k] ? ikon(ok.has(i) ? 'tasdiq' : 'yop', { o: 18 }) : String(i + 1)), h('span', t), h('b', pct(d.c?.[i] || 0, d.N) + '%')))),
        EF.rv[k] ? h('p.ef-yechim', h('b', (d.to || 0) + ' kishi to‘liq to‘g‘ri topdi. '), x.e || '') : null,
        tugma(EF.rv[k] ? 'Javobni yopish' : 'Javobni ochish', { tur: 'oq', kichik: true, onclick: () => ((EF.rv[k] = !EF.rv[k]), chiz()) }),
      ];
    },
    bulut: (x, d) => {
      const W = d.w || [];
      const m = W[0]?.[1] || 1;
      return h('div.ef-bulut', W.length ? W.map(([w, c], i) => h('span', { style: { fontSize: (16 + (c / m) * 40).toFixed(0) + 'px', color: RANG[i % 6] } }, w)) : h('p.ef-izoh', 'So‘zlar kutilmoqda.'));
    },
    belgi: (x, d) => {
      const ok = new Set(x.ok || []);
      const k = 'b' + EF.i;
      return [h('div.ef-matn', sents(x.txt).map((g, i) => h('span.ef-gap' + (EF.rv[k] && ok.has(i) ? '.ef-gap--ok' : ''), { style: { '--h': pct(d.c?.[i] || 0, d.N) / 100 } }, g, h('sup', pct(d.c?.[i] || 0, d.N) + '%'), ' '))), tugma(EF.rv[k] ? 'Javobni yopish' : 'Javobni ochish', { tur: 'oq', kichik: true, onclick: () => ((EF.rv[k] = !EF.rv[k]), chiz()) })];
    },
    jadval: (x, d) => {
      const k = 'j' + EF.i;
      return [
        h('table.jd', h('thead', h('tr', h('th', ''), (x.cats || []).map(t => h('th', t)))), h('tbody', (x.it || []).map((y, i) => h('tr', h('td', y.x), (x.cats || []).map((_, j) => h('td' + (EF.rv[k] && j === y.c ? '.ef-ok' : ''), pct(d.c?.[i]?.[j] || 0, d.N) + '%')))))),
        tugma(EF.rv[k] ? 'Javobni yopish' : 'Javobni ochish', { tur: 'oq', kichik: true, onclick: () => ((EF.rv[k] = !EF.rv[k]), chiz()) }),
      ];
    },
  };
  for (const t of JAVOB)
    KORINISH[t] = () =>
      h(
        'section.ef-katta' + (t === 'sudya' || t === 'shart' ? '.ef-ixcham' : ''),
        s().txt && t !== 'belgi' && !EF.baholash ? h('p.ef-holat', s().txt) : null,
        h('h1', { class: s().txt && t !== 'belgi' ? 'ef-h1-kichik' : '' }, s().q || s().name),
        h('div.ef-javob', JK[t](s(), EF.d[EF.i + '_0'] || {})),
        h(
          'div.ef-amal',
          h('span.ef-n', (EF.d[EF.i + '_0']?.N || 0) + ' javob'),
          t === 'ochiq' && EF.d[EF.i + '_0']?.N ? tugma(EF.baholash ? 'Javoblarga qaytish' : 'Baholash', { tur: 'oq', kichik: true, ikonka: 'tasdiq', onclick: () => ((EF.baholash = !EF.baholash), EF.baholash && aiBaho(), chiz()) }) : null,
          kodQuti(),
        ),
      );
  // 15.12: kazus javoblari — AI ball taklif qiladi, ustoz bitta bosishda tasdiqlaydi yoki boshqa ball qo'yadi
  const bahoK = () => EF.i + '_0';
  async function aiBaho() {
    EF.aiHolat = 'AI baholamoqda…';
    const r = await api('web.dars.baho', { token: S.token, id: l.id, i: EF.i, ai: 1 });
    EF.aiHolat = r.ok ? '' : 'AI hozir ishlamayapti. Ballni o‘zingiz qo‘ying.';
    if (r.ok && EF.d[bahoK()]) EF.d[bahoK()].baho = r.baho;
    chiz();
  }
  async function bahola(ball) {
    const r = await api('web.dars.baho', { token: S.token, id: l.id, i: EF.i, ball });
    if (!r.ok) return ayt('Ball saqlanmadi. Qayta bosing.');
    EF.d[bahoK()].baho = r.baho;
    chiz();
  }
  function baholar(d) {
    const ai = d.baho?.ai || {};
    const ok = d.baho?.ok || {};
    const qolgan = (d.L || []).filter(c => ok[c.p] == null && ai[c.p]);
    return [
      EF.aiHolat ? h('p.ef-izoh', EF.aiHolat) : null,
      qolgan.length ? tugma('Hammasini tasdiqlash · ' + qolgan.length, { ikonka: 'tasdiq', onclick: () => bahola(Object.fromEntries(qolgan.map(c => [c.p, ai[c.p][0]]))) }) : null,
      h(
        'ul.ef-baho',
        (d.L || []).map(c =>
          h(
            'li',
            { class: ok[c.p] != null ? 'ef-baho--ok' : '' },
            h('div', h('strong', c.n), h('p', c.t), ai[c.p]?.[1] ? h('small', 'AI: ' + ai[c.p][1]) : null),
            h('select.kiritma', { 'aria-label': c.n + ': ball', onchange: e => bahola({ [c.p]: +e.target.value }) }, ok[c.p] == null && !ai[c.p] ? h('option', { value: '', selected: true, disabled: true }, '–') : null, Array.from({ length: 11 }, (_, n) => h('option', { value: n, selected: n === (ok[c.p] ?? ai[c.p]?.[0]) }, String(n)))),
            ok[c.p] != null || !ai[c.p] ? h('span.ef-baho__b', ok[c.p] != null ? ikon('tasdiq', { o: 22 }) : null) : tugma('Tasdiqlash', { kichik: true, onclick: () => bahola({ [c.p]: ai[c.p][0] }) }),
          ),
        ),
      ),
    ];
  }

  // yig'ma so'rovi: javob turi yoki savol slaydi
  async function soro(majbur) {
    const x = s();
    const j = J_T.includes(x.t) ? EF.j || 0 : 0;
    if (!(JAVOB.includes(x.t) || x.t === 'daraxt' || (x.t === 'taqdim' && x.sl?.[j]?.k === 'q'))) return;
    const r = await api('web.dars.ans', { token: S.token, id: l.id, i: EF.i, j });
    if (!r.ok) return;
    const { ok, ...d } = r;
    const k = EF.i + '_' + j;
    if (majbur || JSON.stringify(d) !== JSON.stringify(EF.d[k])) {
      EF.d[k] = d;
      chiz();
    }
  }
  async function ovozlar() {
    if (s().t !== 'kazus') return;
    const i = EF.i;
    const r = await api('web.dars.votes', { token: S.token, id: l.id, i });
    if (r.ok && EF.i === i && String(r.v) !== String(EF.sv)) {
      EF.sv = r.v || [0, 0];
      chiz();
    }
  }

  function chiz() {
    const x = s();
    if (EF.yakun) return;
    const oxirgi = EF.i >= l.sg.length - 1;
    // 16.12 (47 karta 37A, 45A, 50/51): tepada — chiqish, «1 / 3 · bosqich nomi» (bosilsa bosqichlar ro'yxati), Telefon pult va To'liq ekran ikonkalari.
    // Sozlamalar menyusi yo'q: o'yin sozlamalari doskadagi bitta panelda, Jamoa — o'yin muqovasida, Yakunlash — pastki chiziqda.
    mount(
      sarl,
      h('button.jl-chiq', { type: 'button', 'aria-label': 'Doskadan chiqish', title: 'Chiqish', onclick: () => chiq('/studiya') }, ikon('yop', { o: 20 })),
      h('button.ef-bosqich', { type: 'button', 'aria-expanded': String(ildiz.classList.contains('ef--rel-ochiq')), title: 'Bosqichlar', onclick: e => e.currentTarget.setAttribute('aria-expanded', String(ildiz.classList.toggle('ef--rel-ochiq'))) }, ikon('menyu', { o: 16 }), h('b', qadamHozir() + ' / ' + qadamJami())),
      EF.sinov ? h('span.belgi', 'Repetitsiya') : null,
      EF.clsNom ? h('span.belgi.ef-guruh__belgi', EF.clsNom) : null,
      h(
        'span.ef-ikon',
        h('button.jl-chiq', { type: 'button', 'aria-label': 'Telefon pult', title: 'Telefon pult', onclick: pultQr }, ikon('qr', { o: 20 }), h('small', 'Pult')),
        h('button.jl-chiq', { type: 'button', 'aria-label': 'To‘liq ekran', title: 'To‘liq ekran', onclick: () => (document.fullscreenElement ? document.exitFullscreen() : ildiz.requestFullscreen?.()) }, ikon('oyna', { o: 20 }), h('small', 'Ekran')),
      ),
    );
    mount(rels, l.sg.map((y, i) => h('button.ef-rel' + (i === EF.i ? '.ef-rel--faol' : i < EF.i ? '.ef-rel--otdi' : ''), { type: 'button', 'aria-current': i === EF.i ? 'step' : null, onclick: () => go(i) }, h('span', String(i + 1)), h('b', y.name))));
    ildiz.classList.toggle('ef--oyin', !!EF.ichki);
    // sahna foni: o'yin bosqichida o'sha o'yin muqovasi va rangi, boshqalarida mavzuga mos muqova
    const mk = x.t === 'zanjir' ? x.k : { kazus: 'court', taqdim: 'kodeks', qoida: 'kodeks', video: 'kodeks', uy: 'kodeks', belgi: 'dalil', jadval: 'tas' }[x.t] || 'quiz';
    ildiz.style.setProperty('--sahna-rasm', 'url(/rasm/oyin/' + mk + '.webp)');
    ildiz.style.setProperty('--sahna-rang', sahnaRangi(mk) || '#14213d');
    if (!EF.ichki) mount(asosiy, (KORINISH[x.t] || (() => katta(x.name, '')))());
    mount(oyoq, tugma('Oldingi', { tur: 'oq', onclick: qadamOldin, disabled: EF.i === 0 && !(EF.j > 0) }), h('span.ef-bo.ef-bo--iz', { role: 'progressbar', 'aria-valuemin': 1, 'aria-valuemax': qadamJami(), 'aria-valuenow': qadamHozir() }, h('i', { style: { width: (qadamHozir() * 100) / qadamJami() + '%' } })), oxirgiBosqich() && !(x.t === 'taqdim' && (EF.j || 0) < (x.sl || []).length - 1) ? (x.t === 'uy' ? null : tugma('Darsni yakunlash', { ikonka: 'tasdiq', onclick: () => yakunla(true) })) : h('span.ef-oyoq__ong', tugma('Keyingi', { ikonka: 'strelka', onclick: qadamKeyin })));
  }

  // S12 (13.12): ustoz telefoni pult — doskadagi QR → /studiya/pult; buyruqlar har 2 soniyada o'qiladi
  async function pultQr() {
    const { renderSVG } = await import('uqr');
    const url = location.origin + '/studiya/pult';
    const rasm = h('span.jl-qr__rasm');
    rasm.innerHTML = renderSVG(url, { border: 1 });
    const oyna = h('div.ef-pult-oyna', { role: 'dialog', 'aria-label': 'Telefon pult', onclick: e => e.target === oyna && oyna.remove() }, h('div.karta', h('strong', 'Telefoningizdan boshqaring'), rasm, h('small', 'Shu akkaunt bilan kiring: ' + location.host + '/studiya/pult'), tugma('Yopish', { tur: 'oq', onclick: () => oyna.remove() })));
    ildiz.append(oyna);
  }
  async function pultOqi() {
    if (EF.pultBand) return;
    if (EF.yopilmoqda || EF.yozilmoqda) return;
    if (EF.yozilmadi) return liveSet(EF); // aloqa tiklandi — doskadagi bosqich telefonlarga yetsin
    EF.pultBand = 1;
    const y = EF.yozuv;
    const r = await api('web.dars.pult', { token: S.token }).finally(() => (EF.pultBand = 0));
    if (!r?.ok || y !== EF.yozuv || EF.yopilmoqda) return; // so'rov paytida bosqich almashgan — javob eskirgan
    if (r.live?.id !== l.id) {
      // dars boshqa qurilmada yakunlangan: shu doska uni qayta tiriltirib, ikkinchi natija yozmasin
      xabarnoma('Dars boshqa qurilmada yakunlandi');
      return chiq('/studiya/dars/' + l.id);
    }
    const p = r.live.pl;
    const key = r.live.i + '|' + (r.live.code || '');
    // pult va doska bir lahzada yozsa, serverda doskaning oldingi holati qoladi — bu boshqa qurilma emas, buyruq oddiy bajariladi
    if (key !== EF.hozir && !(p?.n > EF.pl && key === EF.oldin)) {
      // dars boshqa qurilmadagi doskada oldinga o'tgan — shu doska unga ergashadi (pult buyrug'ini ham o'sha doska bajargan)
      Object.assign(EF, { i: r.live.i, code: r.live.code || '', codes: r.live.codes || [], j: 0, ichki: '', baholash: false, pl: p?.n || EF.pl });
      EF.hozir = key;
      chiz();
      return tekshir();
    }
    if (!p || p.n <= EF.pl) return;
    EF.pl = p.n;
    if (Date.now() - p.ts > 30_000) return; // eski buyruq (sahifa yangilangan) — bajarilmaydi
    if (p.cmd === 'next') qadamKeyin();
    else if (p.cmd === 'prev') qadamOldin();
    else if (p.cmd === 'go') go(p.i);
    else if (p.cmd === 'end') yakunla(true);
  }

  let n = 0;
  taymer.push(
    setInterval(() => {
      if (!ildiz.isConnected) return tozala();
      n++;
      if (n % 2 === 0 && !EF.yakun) (soro(), ovozlar(), yoqlama());
      if (n % 2 === 1) pultOqi();
    }, 1000),
  );
  // 17.12 (Sultan): «to'liq ekranni egallasin» — slayd brauzerning butun ekraniga yoyiladi (⛶ yoki F; Esc — chiqish)
  function butunEkran() {
    const yoq = ildiz.classList.toggle('ef--butun');
    try {
      if (yoq && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      if (!yoq && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    } catch {}
    chiz();
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && ildiz.classList.contains('ef--butun')) (ildiz.classList.remove('ef--butun'), chiz());
  });
  // 17.12: taqdimotda klaviatura va pult-klikker (→ ← PageDown PageUp Bo'sh joy) bilan slayd almashadi
  const tugmaBos = e => {
    if (!ildiz.isConnected) return document.removeEventListener('keydown', tugmaBos);
    if (s()?.t !== 'taqdim' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'f' || e.key === 'F') return (e.preventDefault(), butunEkran());
    if (e.key === 'Escape' && ildiz.classList.contains('ef--butun')) return butunEkran();
    const d = ['ArrowRight', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowLeft', 'PageUp'].includes(e.key) ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    return d > 0 ? qadamKeyin() : qadamOldin();
  };
  document.addEventListener('keydown', tugmaBos);
  mount(ildiz, h('div.ef-fon', { 'aria-hidden': 'true' }), h('header.ef-sarlavha', sarl), xabar, h('div.ef-tana', rels, asosiy), oyoq);
  chiz();
  if (KORIK() && !EF.codes.length) setTimeout(() => (XONALI.includes(s().t) ? xonaOch() : s().t === 'yoqlama' || pult()), 300); // ko'rik: telefon ulanishi uchun xona o'zi ochiladi
  else setTimeout(tekshir, 300);
  return ildiz;
}

/* ---- 17.12: Siz sudyasiz taymeri ---- */

/** Siz sudyasiz: halqa taymer (soniya); tugaganda `tugadi` chaqiriladi. */
function sudyaTaymer(sek, t0, tugadi) {
  const q0 = Math.max(0, sek - (Date.now() - t0) / 1000);
  const el = h('div.ef-halqa', { style: { '--p': q0 / sek } }, h('b', String(Math.ceil(q0))));
  const t = setInterval(() => {
    if (!el.isConnected) return clearInterval(t);
    const q = Math.max(0, sek - (Date.now() - t0) / 1000);
    el.style.setProperty('--p', String(q / sek));
    el.firstChild.textContent = String(Math.ceil(q));
    if (q <= 0) (clearInterval(t), tugadi());
  }, 200);
  return el;
}
