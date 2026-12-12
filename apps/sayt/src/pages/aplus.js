// A+ Huquq botidan kirish (12.12, Sultan: B1, B3). @aplushuquq_bot endi eski huquq.doyse.uz/tg emas, shu manzilni ochadi:
//   mini.doyse.uz/aplus?keyin=/dars …
// Birinchi marta: bitta tanishuv ekrani («A+ endi Doyse ichida»), «Davom etish» → o'z joyi. Keyingi safar — darhol o'z joyiga.
// O'z joyi: ?keyin= berilgan bo'lsa — o'sha; aks holda A+ guruh a'zosi → /dars, qolganlar → /sertifikat.
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { initData, startParam } from '../core/tg.js';
import './aplus.css';

const K_KORDI = 'dy_ap_tanishuv';
const ESKI = 'https://huquq.doyse.uz';

// Bot hali eski A+ yo'llarini yuboradi (keyin=/app/…) — Doyse'da bor joylar shu yerda (Premium → Tariflar); qolganlari (kitob do'koni, Elchi,
// duel/do'st taklifi, guruhga qo'shilish, kunlik/sinov API) vaqtincha eski A+ sahifasida ochiladi (B6).
const XARITA = {
  '/app': '',
  '/app/aplus': '',
  '/app/dars': '/dars',
  '/app/dars?tolov=1': '/dars/yozilish',
  '/app/dars/oqish/bugun': '/dars/material',
  '/app/mashq': '/sertifikat',
  '/app/imtihon': '/sertifikat/sinov',
  '/app/musobaqa': '/musobaqa',
  '/app/natijalar': '/kabinet/natijalar',
  '/app/natijalar/haftalik': '/kabinet/natijalar',
  '/app/reyting': '/kabinet/natijalar?t=reyting',
  '/app/profil': '/kabinet',
  '/app/yordam': '/yordam',
  '/app/premium': '/tariflar',
};
// t.me/aplushuquq_bot?startapp=<param> (guruhdagi /dars, /natija va kanal postlari) — A+ dagi startAppPath bilan bir xil nomlar
const START = { app: '/app', premium: '/app/premium', klub: '/app/premium', dars: '/app/dars', vazifa: '/app/dars', oqish: '/app/dars/oqish/bugun', mashq: '/app/mashq', hamjamiyat: '/app/mashq', imtihon: '/app/imtihon', musobaqa: '/app/musobaqa', natijalar: '/app/natijalar', haftalik: '/app/natijalar/haftalik', yordam: '/app/yordam', oila: '/app/profil', kanal: '/app/aplus' };

/** A+ yo'li → Doyse manzili. '' — o'z joyi (guruh → Dars, aks holda Sertifikat); null — Doyse'da hali yo'q (eski A+ da ochiladi). */
export function doyseYoli(apYol) {
  const y = String(apYol || '');
  if (y in XARITA) return XARITA[y];
  const yol = y.split('?')[0];
  if (/^\/app\/musobaqa\/[\w-]+$/.test(yol)) return '/musobaqa';
  if (yol in XARITA) return XARITA[yol];
  return null;
}

/** Eski A+ ga o'tish: Telegram ichida imzoni hash bilan uzatadi (A+ /tg uni o'qiydi), brauzerda — oddiy havola */
function eskigaOt(apYol, start) {
  const id = initData();
  const yol = apYol || '/app';
  if (id) location.replace(ESKI + '/tg?keyin=' + encodeURIComponent(yol) + '#tgWebAppData=' + encodeURIComponent(id) + '&tgWebAppVersion=8.0&tgWebAppPlatform=unknown');
  else location.replace(ESKI + (start ? '/tg?keyin=' + encodeURIComponent(yol) : yol));
}

async function ozJoyi(keyin) {
  if (keyin) return keyin;
  if (!kirganmi()) return '/sertifikat';
  const r = await api('web.aplus', { token: S.token, x: 'dars.home' }).catch(() => null);
  return r?.ok && r.student ? '/dars' : '/sertifikat';
}

const korganmi = () => {
  try {
    return localStorage.getItem(K_KORDI) === '1';
  } catch {
    return false;
  }
};
const belgila = () => {
  try {
    localStorage.setItem(K_KORDI, '1');
  } catch {}
};

export default async function aplusKirish({ query }) {
  const sp = startParam();
  const apYol = query?.get('keyin') || (sp ? START[sp] ?? null : '/app');
  const keyin = apYol == null ? null : doyseYoli(apYol);
  if (keyin == null) {
    eskigaOt(apYol, sp);
    return { title: 'A+ Huquq', node: h('div.sahifa') };
  }
  const manzil = ozJoyi(keyin);
  if (korganmi()) {
    manzil.then(m => bor(m, { almashtir: true }));
    return { title: 'A+ Huquq', node: h('div.sahifa') };
  }
  const davom = tugma('Davom etish', { keng: true });
  davom.addEventListener('click', async () => {
    davom.disabled = true;
    belgila();
    bor(await manzil, { almashtir: true });
  });
  const band = (ik, nom, matn) => h('li.aptan__band', h('span.aptan__ik', ikon(ik)), h('div', h('b', nom), h('span', matn)));
  return {
    title: 'A+ endi Doyse ichida',
    node: h(
      'div.sahifa.aptan',
      h(
        'div.aptan__karta',
        h('div.aptan__logo', { 'aria-hidden': 'true' }, h('span', 'A+'), h('span.aptan__strelka', '→'), h('span.aptan__d', 'doyse')),
        h('h1', 'A+ Huquq endi Doyse ichida'),
        h('p.aptan__izoh', "Endi hammasi bitta ilovada. Hech narsa yo'qolmadi:"),
        h(
          'ul.aptan__ro',
          band('sertifikat', 'Natijalar va sinovlar', "Testlar, sinov imtihoni va xatolaringiz saqlangan."),
          band('tanga', 'Premium va coin', 'Obunangiz va coin hamyoningiz shu yerda ishlaydi.'),
          band('dars', 'Guruh va topshiriqlar', "A+ guruhingiz darslari Dars bo'limida."),
        ),
        davom,
      ),
    ),
  };
}
