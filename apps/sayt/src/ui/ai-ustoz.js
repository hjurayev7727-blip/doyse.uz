// 18.12 (Sultan, 3/9-punkt): «AI ustoz oddiy va g'alati» → to'q ko'k sahna, tirik sariq shar, 4 aqlli kartochka,
// javob so'zma-so'z chiqadi, qonun moddalari sariq chip, Nusxa/Ulashish. Kompyuterda butun ekran (/chat/ai, chat ro'yxatisiz).
// Server: web.ai.ask (token, q, h) — o'zgarmadi. Faqat brend ranglari: #FFC800, #0F172A, #D6283A.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { ikon } from './ikon.js';
import { xabarnoma } from './komponent.js';
import { formatla } from './murojaat.js';
import { ulashKarta } from './ai-karta.js';
import { yozibAlmash } from './yozib.js';
import '../styles/ai-ustoz.css';

const KALIT = 'dy_ai_tarix';
const ol = () => {
  try {
    const t = JSON.parse(sessionStorage.getItem(KALIT));
    return Array.isArray(t) ? t.slice(-30) : [];
  } catch {
    return [];
  }
};
const saqla = t => {
  try {
    sessionStorage.setItem(KALIT, JSON.stringify(t.slice(-30)));
  } catch {}
};

/** Kartochkalar: bosilsa tayyor so'rov darhol ketadi. */
export const AI_KARTA = [
  { ik: 'tarozi', nom: 'Moddani tushuntir', misol: 'JK 97-modda', q: 'JK 97-moddani oddiy tilda, misol bilan tushuntirib ber.' },
  { ik: 'kitob', nom: 'Kazusni yech', misol: 'IRAC usulida', q: 'Menga Jinoyat huquqidan qisqa kazus ber va uni IRAC usulida qanday yechishni ko‘rsat.' },
  { ik: 'tasdiq', nom: 'Testni tahlil qil', misol: 'Nega aynan shu javob?', q: 'Sertifikat testlarida eng ko‘p chalkashtiriladigan 3 ta tushunchani farqi bilan tushuntir.' },
  { ik: 'soat', nom: 'Mavzu 1 daqiqada', misol: 'Jinoyat tarkibi', q: 'Jinoyat tarkibi mavzusini 1 daqiqada o‘qiladigan qilib, 5 ta asosiy fikrda tushuntir.' },
];
/** Maydonda o'zi yozilib almashadigan misollar (placeholder). */
export const AI_MISOL = ['JK 97-modda nima deydi?', 'Jinoyat tarkibi elementlari qaysilar?', 'Ma’muriy jazo turlari qanday?', 'Konstitutsiyaning 1-moddasi nima haqida?', 'Shartnoma qachon haqiqiy emas?'];

/** 18.12 (Sultan): shar o‘rniga AI boshi — old tomondan, mikrosxema va neyron to‘r (umumiy, real odam emas). */
export const aiShar = (cls = '') =>
  h(
    'span.aiu-shar' + cls,
    { 'aria-hidden': 'true' },
    h('img.aiu-shar__yuz', { src: /kichik|mini/.test(cls) ? '/rasm/ai/ustoz-neyro-kichik.webp' : '/rasm/ai/ustoz-neyro.webp', alt: '', loading: /katta/.test(cls) ? 'eager' : 'lazy', draggable: 'false' }),
    h('i.aiu-shar__skan'),
    h('i.aiu-shar__halqa'),
    h('i.aiu-shar__halqa'),
  );
/** Nusxa olish faqat Premium/VIP (Sultan 18.12). */
const nusxaMumkin = () => !!(S.premium || S.vip || S.ustoz || S.rol === 'admin');

/** Matn tugunlarida «97-modda», «JK 97-m.» kabilarni sariq chipga o'raydi. */
const MODDA = /((?:JK|FK|MJtK|MJ|KXK|OK|SK|Konstitutsiya(?:ning)?)\s*)?\d{1,4}(?:[-‐‑ ]?(?:modda|moddasi|moddaning|moddada|m\.))(?![\p{L}])/giu;
function moddaChip(ildiz) {
  const w = document.createTreeWalker(ildiz, NodeFilter.SHOW_TEXT);
  const T = [];
  while (w.nextNode()) T.push(w.currentNode);
  for (const t of T) {
    const s = t.nodeValue;
    MODDA.lastIndex = 0;
    if (!MODDA.test(s)) continue;
    MODDA.lastIndex = 0;
    const f = document.createDocumentFragment();
    let i = 0,
      m;
    while ((m = MODDA.exec(s))) {
      if (m.index > i) f.append(s.slice(i, m.index));
      f.append(h('mark.aiu-modda', m[0]));
      i = MODDA.lastIndex;
    }
    if (i < s.length) f.append(s.slice(i));
    t.replaceWith(f);
  }
}

/** So'zma-so'z chiqish (Gemini kabi): har so'z span bo'ladi va navbat bilan yonadi. Jami ~3 soniyadan oshmaydi. */
function yozibChiq(ildiz, tugadi) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return tugadi?.();
  const w = document.createTreeWalker(ildiz, NodeFilter.SHOW_TEXT);
  const T = [];
  while (w.nextNode()) T.push(w.currentNode);
  const sozlar = [];
  for (const t of T) {
    const f = document.createDocumentFragment();
    for (const b of t.nodeValue.split(/(\s+)/)) {
      if (!b) continue;
      if (/^\s+$/.test(b)) f.append(b);
      else {
        const s = h('span.aiu-soz', b);
        sozlar.push(s);
        f.append(s);
      }
    }
    t.replaceWith(f);
  }
  const qadam = Math.max(1, Math.ceil(sozlar.length / 140)); // ~140 kadr ≈ 2,8 s
  let i = 0;
  const tik = () => {
    for (let k = 0; k < qadam && i < sozlar.length; k++) sozlar[i++].classList.add('aiu-soz--bor');
    if (i < sozlar.length) setTimeout(tik, 20);
    else tugadi?.();
  };
  tik();
}

/**
 * AI ustoz sahifasi (orqaga tugmasi ilova qobig'ida). odamga — «Odamga yozish».
 * q — ?q= orqali kelgan savol (ulashilgan havola): maydonga yoziladi.
 */
export function aiUstozSahifa({ odamga, q: q0 = '' } = {}) {
  const tarix = ol();
  const ism = String(S.ism || '').split(' ')[0];
  const shar = aiShar('.aiu-shar--katta');
  const sharKichik = aiShar('.aiu-shar--kichik');
  const lenta = h('div.aiu__lenta', { 'aria-live': 'polite' });
  const izoh = h('p.aiu__izoh');
  const matn = h('textarea.aiu__kirit', {
    rows: 1,
    maxlength: 1500,
    'aria-label': 'AI ustozga savol',
    oninput: () => moslash(),
    onkeydown: e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), yubor()),
  });
  const moslash = () => {
    matn.style.height = 'auto';
    matn.style.height = Math.min(matn.scrollHeight, 180) + 'px';
  };
  yozibAlmash(matn, AI_MISOL);
  if (q0) matn.value = String(q0).slice(0, 1500);

  const holat = v => (ildiz.dataset.holat = v); // tinch | oyla
  const sahna = h(
    'div.aiu__sahna',
    shar,
    h('h2.aiu__sar', ism ? `Salom, ${ism}!` : 'Salom!', h('br'), h('span', 'Qaysi huquqiy savolni yechamiz?')),
    h(
      'div.aiu__kartalar',
      ...AI_KARTA.map((k, i) =>
        h('button.aiu-karta', { type: 'button', style: { '--i': i }, onclick: () => yubor(k.q) }, h('span.aiu-karta__ik', ikon(k.ik, { o: 22 })), h('strong', k.nom), h('span.aiu-karta__strelka', ikon('ong', { o: 16 }))),
      ),
    ),
  );

  const xabar = (x, i, yangi) => {
    if (x.r === 'u') return h('div.aiu-x.aiu-x--men', h('p', x.t));
    const ochiq = nusxaMumkin();
    const tana = h('div.aiu-x__tana', { class: ochiq ? '' : 'aiu-x__tana--yopiq', oncopy: e => ochiq || (e.preventDefault(), xabarnoma('Nusxa olish — Premium va VIP uchun')), oncontextmenu: e => ochiq || e.preventDefault() }, ...formatla(x.t));
    moddaChip(tana);
    const amal = h(
      'div.aiu-x__amal',
      { hidden: !!yangi },
      h('button.aiu-amal.aiu-amal--asosiy', { type: 'button', onclick: () => ulashKarta(tarix[i - 1]?.t || '', x.t, x.m) }, ikon('ulash', { o: 16 }), 'Ulashish'),
      ochiq
        ? h('button.aiu-amal', { type: 'button', onclick: () => nusxa(x.t) }, ikon('oyna', { o: 16 }), 'Nusxa')
        : h('button.aiu-amal.aiu-amal--qulf', { type: 'button', onclick: () => (xabarnoma('Nusxa olish — Premium va VIP uchun'), bor('/tariflar')) }, ikon('qulf', { o: 16 }), 'Nusxa · Premium'),
      x.m && h('small.aiu-x__manba', 'Manba: ' + x.m),
    );
    const el = h('div.aiu-x.aiu-x--ai', h('span.aiu-x__av', aiShar('.aiu-shar--mini')), h('div.aiu-x__ich', tana, amal));
    if (yangi) requestAnimationFrame(() => yozibChiq(tana, () => (amal.hidden = false)));
    return el;
  };
  const chiz = (yangi = false) => {
    ildiz.classList.toggle('aiu--suhbat', tarix.length > 0);
    mount(lenta, ...tarix.map((x, i) => xabar(x, i, yangi && i === tarix.length - 1)));
  };
  const pastga = () => requestAnimationFrame(() => lenta.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' }));

  async function yubor(q = matn.value.trim()) {
    if (!q || q.length < 3 || ildiz.dataset.holat === 'oyla') return;
    matn.value = '';
    moslash();
    tarix.push({ r: 'u', t: q });
    chiz();
    lenta.append(h('div.aiu-x.aiu-x--ai.aiu-x--oyla', h('span.aiu-x__av', aiShar('.aiu-shar--mini')), h('div.aiu-x__ich', h('p.aiu-oyla', h('span', 'O‘ylayapman'), h('i'), h('i'), h('i')))));
    pastga();
    holat('oyla');
    dispatchEvent(new CustomEvent('dy:ai', { detail: { holat: 'boshla' } }));
    const r = await api('web.ai.ask', { token: S.token, q, h: tarix.slice(-8).map(x => ({ r: x.r, t: x.t })) }).catch(() => ({ err: 'net' }));
    dispatchEvent(new CustomEvent('dy:ai', { detail: { holat: r.err ? 'xato' : 'tayyor' } }));
    holat('tinch');
    if (r.err) {
      tarix.pop();
      chiz();
      matn.value = q;
      moslash();
      izoh.textContent = r.err === 'limit' ? `Bugungi AI limiti tugadi (${r.max || 10} ta). «Odamga yozish» orqali so‘rang.` : 'Javob olinmadi. Qayta urinib ko‘ring yoki odamga yozing.';
      izoh.classList.add('aiu__izoh--xato');
      return;
    }
    tarix.push({ r: 'a', t: r.answer || '', m: r.m });
    saqla(tarix);
    izoh.classList.remove('aiu__izoh--xato');
    izoh.textContent = r.left != null && r.left <= 3 ? `Bugun yana ${r.left} ta savol qoldi` : '';
    chiz(true);
    pastga();
  }
  const nusxa = async t => {
    try {
      await navigator.clipboard.writeText(t);
      xabarnoma('Javob nusxalandi');
    } catch {
      xabarnoma('Nusxalab bo‘lmadi', 'xato');
    }
  };
  const yangiSuhbat = () => {
    tarix.length = 0;
    saqla(tarix);
    chiz();
    matn.focus();
  };

  const ildiz = h(
    'section.aiu',
    { dataset: { holat: 'tinch' } },
    h('div.aiu__fon', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
    h(
      'header.aiu__bosh',
      sharKichik,
      h('div.aiu__nom', h('strong', 'AI ustoz'), h('i.aiu__jonli', { title: 'Onlayn' })),
      h('button.aiu__tug.aiu__tug--yangi', { type: 'button', onclick: yangiSuhbat, title: 'Yangi suhbat' }, ikon('plus', { o: 18 }), h('span', 'Yangi suhbat')),
      odamga && h('button.aiu__tug.aiu__tug--odam', { type: 'button', onclick: odamga, title: 'Mutaxassisga yozish' }, h('i.aiu__tug-nuqta'), ikon('naushnik', { o: 18 }), h('span', 'Odamga yozish')),
    ),
    h('div.aiu__ich', sahna, lenta),
    h(
      'div.aiu__past',
      h('form.aiu__kompozer', { onsubmit: e => (e.preventDefault(), yubor()) }, h('span.aiu__uchqun', ikon('uchqun', { o: 20 })), matn, h('button.aiu__yubor', { type: 'submit', 'aria-label': 'Yuborish' }, ikon('yuborish', { o: 20 }))),
      izoh,
    ),
  );
  chiz();
  if (tarix.length) pastga();
  return ildiz;
}

/** Plitka (O'yinlar, Fan, Sertifikat): jonli shar + o'zi yozilayotgan savol. kichik — fan sahifasidagi tor variant. */
export function aiPlitka({ href = '/chat/ai', kichik = false, tik = false, cls = '' } = {}) {
  const savol = h('span.aip__savol');
  yozibAlmash(savol, AI_MISOL, { attr: null, boshla: 900 });
  return h(
    'a.aip' + (kichik ? '.aip--kichik' : '') + (tik ? '.aip--tik' : '') + cls,
    { href, 'aria-label': 'AI ustoz — savol bering' },
    h('span.aip__fon', { 'aria-hidden': 'true' }, h('i'), h('i')),
    aiShar('.aiu-shar--plitka'),
    h('span.aip__mt', h('strong', 'AI ustoz'), h('span.aip__qator', { 'aria-hidden': 'true' }, savol, h('i.aip__kursor'))),
    h('span.aip__tugma', { 'aria-hidden': 'true' }, ikon('ong', { o: 18 })),
  );
}
