// Kanal darvozasi (Q4–Q6, 12.12): test yoki o'yin BOSHLANGANDA @huquq_juraev a'zoligi tekshiriladi (ko'rish erkin).
// Hammaga (sayt ham): Telegram'siz hisob avval Telegram'ni ulaydi. Natija 1 soat eslanadi (server ham 1 soat keshlaydi).
import { h } from './dom.js';
import { api } from './api.js';
import { S, kirganmi, tayyorKut } from './sessiya.js';
import { tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const K = 'dy_chn_ok';
const SOAT = 3600e3;
export const KANAL = 'https://t.me/huquq_juraev';

const eslandi = () => Date.now() - Number(localStorage.getItem(K) || 0) < SOAT;

async function tekshir() {
  if (!kirganmi() || !S.stok) return { sub: 1 };
  if (eslandi()) return { sub: 1 };
  const r = await api('chn.sub', { stok: S.stok, hammaga: 1 });
  if (r.err || !r.ok) return { sub: 1 }; // tarmoq/server xatosi — to'sqinlik qilinmaydi
  if (r.sub) localStorage.setItem(K, String(Date.now()));
  return r;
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
        : [h('h1.h2', r.left ? 'Kanalga qayting' : 'Kanalga a’zo bo‘ling'), h('p', 'Boshlash uchun @huquq_juraev kanaliga qo‘shiling.'), tugma('Kanalga o‘tish', { href: KANAL, keng: true, ikonka: 'telegram' }), tek, holat],
    ),
  );
}

/** Marshrut yuklovchisini o'raydi: a'zo bo'lmasa — sahifa o'rniga darvoza. */
export function darvozali(yukla) {
  return async () => {
    const [mod, r] = await Promise.all([yukla(), tayyorKut().then(tekshir)]);
    if (r.sub) return mod;
    return { default: c => ({ title: 'Kanal', node: sahifa(r, () => (location.href = location.pathname + location.search)) }) };
  };
}
