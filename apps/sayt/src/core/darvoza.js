// Kanal darvozasi (Q4–Q6, 12.12): test yoki o'yin BOSHLANGANDA @huquq_juraev a'zoligi tekshiriladi (ko'rish erkin).
// Hammaga (sayt ham): Telegram'siz hisob avval Telegram'ni ulaydi. Natija 1 soat eslanadi (server ham 1 soat keshlaydi).
// 25.12 (Sultan): «hammasiga a'zo bo'lish» — kanaldan keyin Instagram qadami. Instagram obunani tashqi saytga bildirmaydi,
// shuning uchun: Instagram ochiladi → 5 s → «Kuzatdim» → ig.ok (bonus bir marta), hisobda va qurilmada eslanadi.
import { h } from './dom.js';
import { api } from './api.js';
import { S, kirganmi, tayyorKut } from './sessiya.js';
import { tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { tashqiOch } from './tg.js';

const K = 'dy_chn_ok';
const KI = 'dy_ig_ok';
const SOAT = 3600e3;
const KUT = 5;
export const KANAL = 'https://t.me/huquq_juraev';
export const INSTAGRAM = 'https://doyse.uz/api/ig'; // 26.12: Instagram ilovasini ochadi (api/src/igsahifa.mjs)

const eslandi = () => Date.now() - Number(localStorage.getItem(K) || 0) < SOAT;
const igBor = () => !!localStorage.getItem(KI);

async function tekshir() {
  if (!kirganmi() || !S.stok) return { sub: 1, ig: 1 };
  if (eslandi() && igBor()) return { sub: 1, ig: 1 };
  const r = await api('chn.sub', { stok: S.stok, hammaga: 1 });
  if (r.err || !r.ok) return { sub: 1, ig: 1 }; // tarmoq/server xatosi — to'sqinlik qilinmaydi
  if (r.sub) localStorage.setItem(K, String(Date.now()));
  if (r.ig) localStorage.setItem(KI, '1');
  return { ...r, ig: r.ig || igBor() ? 1 : 0 };
}

/** Instagram qadami (kanal a'zoligidan keyin). Bonus — server ig.ok da bir marta. */
export function igSahifa(qayta, { bonusMatn = true, qadam = true } = {}) {
  const holat = h('p.kichik', { role: 'status' });
  let qoldi = KUT;
  const tek = tugma('Kuzatdim', {
    tur: 'oq',
    keng: true,
    disabled: true,
    onclick: async e => {
      e.currentTarget.disabled = true;
      const r = await api('ig.ok', { stok: S.stok }).catch(() => ({}));
      localStorage.setItem(KI, '1');
      if (r.bonus) {
        holat.textContent = '🎁 +' + r.bonus + ' kun Premium qo‘shildi!';
        setTimeout(qayta, 1400);
      } else qayta();
    },
  });
  const och = tugma('Instagramda kuzatish', {
    keng: true,
    ikonka: 'instagram',
    onclick: () => {
      tashqiOch(INSTAGRAM);
      if (qoldi < KUT) return;
      const t = setInterval(() => {
        qoldi -= 1;
        tek.querySelector('span').textContent = qoldi > 0 ? 'Kuzatdim (' + qoldi + ')' : 'Kuzatdim';
        if (qoldi <= 0) (clearInterval(t), (tek.disabled = false));
      }, 1000);
    },
  });
  return h(
    'div.sahifa.darvoza',
    h(
      'section.karta.darvoza__k',
      qadam && h('span.darvoza__qadam', '2-qadam · oxirgisi'),
      h('span.darvoza__ik.darvoza__ik--ig', ikon('instagram', { o: 36 })),
      h('h1.h2', 'Instagramda kuzating'),
      h('p', bonusMatn ? 'Qisqa videodarslar va imtihon sirlari. Kuzatganingiz uchun +3 kun Premium sovg‘a 🎁' : 'Qisqa videodarslar va imtihon sirlari — Instagramda.'),
      och,
      tek,
      holat,
    ),
  );
}

function sahifa(r, qayta) {
  const holat = h('p.kichik', { role: 'status' });
  const tek = tugma('A’zo bo‘ldim', {
    tur: 'oq',
    keng: true,
    onclick: async e => {
      e.currentTarget.disabled = true;
      localStorage.removeItem(K);
      const x = await tekshir();
      e.currentTarget.disabled = false;
      if (x.sub) return qayta();
      holat.textContent = 'Hali a’zo emassiz. Kanalga qo‘shiling va qayta bosing.';
    },
  });
  return h(
    'div.sahifa.darvoza',
    h(
      'section.karta.darvoza__k',
      h('span.darvoza__ik', ikon('telegram', { o: 36 })),
      r.notg
        ? [h('h1.h2', 'Telegram’ni ulang'), h('p', 'Test va o‘yinlar Telegram hisobi bilan ishlaydi.'), tugma('Telegram orqali kirish', { href: '/kirish?tg=1', keng: true, ikonka: 'telegram' })]
        : [h('h1.h2', r.left ? 'Kanalga qayting' : 'Kanalga a’zo bo‘ling'), h('span.darvoza__qadam', '1-qadam · 2 tadan'), h('p', 'Boshlash uchun @huquq_juraev kanaliga qo‘shiling.'), tugma('Kanalga o‘tish', { href: KANAL, keng: true, ikonka: 'telegram' }), tek, holat],
    ),
  );
}

/** Marshrut yuklovchisini o'raydi: a'zo bo'lmasa — sahifa o'rniga darvoza. */
export function darvozali(yukla) {
  return async () => {
    const [mod, r] = await Promise.all([yukla(), tayyorKut().then(tekshir)]);
    const qayta = () => (location.href = location.pathname + location.search);
    if (r.sub && r.ig) return mod;
    if (r.sub) return { default: () => ({ title: 'Instagram', node: igSahifa(qayta) }) };
    return { default: c => ({ title: 'Kanal', node: sahifa(r, qayta) }) };
  };
}
