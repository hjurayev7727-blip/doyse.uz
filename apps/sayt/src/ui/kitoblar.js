// Kitoblar bloki (Bosh sahifa + Sertifikat): 3 ta muqova qatori. O'qish faqat ro'yxatdan o'tganlarga (11.12 qarori).
// Bosilganda API imzoli havola beradi (web.kitob.url, 3 soat): saytda shu oynada, Telegram ichida tashqi brauzerda ochiladi.
import { h } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { tashqiOch, initData } from '../core/tg.js';
import { KITOBLAR } from '../data/kitoblar.js';

// 12.12 (Sultan): yuklab olish yopiq — saytdagi o'quvchi oyna tayyor bo'lguncha «Tez orada»
const OCHIQ = false;

export function kitoblarBlok({ id = 'kitoblar', izoh = 'Sertifikatga tayyorlov uchun asosiy kitoblar' } = {}) {
  return h(
    'section.kitoblar',
    { id, 'aria-labelledby': id + '-s' },
    h('div.kitoblar__bosh', h('h2.h3', { id: id + '-s' }, 'Kitoblar'), h('p.kichik', izoh)),
    h('div.kitoblar__qator', ...KITOBLAR.map(kitob)),
  );
}

async function och(k, el) {
  if (!OCHIQ) return;
  if (!kirganmi()) return bor('/kirish?qayt=' + encodeURIComponent(location.pathname));
  const holat = el.querySelector('.kitob__holat');
  holat.textContent = 'Ochilmoqda…';
  const r = await api('web.kitob.url', { token: S.token, stok: S.stok || undefined, id: k.id });
  if (!r.ok) return void (holat.textContent = r.err === 'auth' ? 'Qayta kiring' : xatoMatni(r.err));
  holat.textContent = 'O‘qish';
  if (initData()) tashqiOch(location.origin + r.url);
  else location.assign(r.url);
}

function kitob(k) {
  const el = h(
    'button.kitob',
    { type: 'button', onclick: () => och(k, el), 'aria-label': k.nom + (kirganmi() ? ' — o‘qish' : ' — kirib o‘qing') },
    h('span.kitob__muqova', h('img', { src: k.muqova, alt: '', loading: 'lazy', width: 150, height: 212 })),
    h('span.kitob__matn', h('strong', k.nom), h('span.kichik', k.izoh), h('span.kitob__holat', !OCHIQ ? 'Tez orada saytda' : kirganmi() ? 'O‘qish' : 'Kirib o‘qing')),
  );
  return el;
}
