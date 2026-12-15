// S5 (15.12, Sultan): chap menyuda «Mening ishlarim» — oxirgi yaratilgan test va o'yinlar bir bosishda (Claude «Recents» kabi).
// A6: barcha ishlar bitta joyda — «Barchasi» Studiya > Ishlarimga olib boradi.
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi, kuzat, tayyorKut } from '../core/sessiya.js';
import { ikon } from './ikon.js';

const joy = h('div.panel__royxat');
const blok = h('div.panel__guruh.panel__ishlar', { role: 'group', 'aria-label': 'Mening ishlarim', hidden: true }, h('p.panel__sar', 'Mening ishlarim'), joy);
let oxirgi = '';

export async function ishlarimYangila() {
  if (!kirganmi()) return (blok.hidden = true);
  const r = await api('web.ug.mine', { token: S.token, stok: S.stok || undefined }).catch(() => ({}));
  const L = (r.list || []).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 6);
  blok.hidden = false;
  mount(
    joy,
    L.length
      ? L.map(g => h('a.panel__ish', { href: '/studiya/oyin/' + g.id, title: g.title, dataset: { url: '/studiya/oyin/' + g.id } }, g.title))
      : h('p.panel__bosh-iz', 'Hali ish yo‘q. Bir gap yozib birinchisini yarating.'),
    L.length ? h('a.panel__ish.panel__ish--hammasi', { href: '/studiya?tab=mening' }, 'Barchasi →') : null,
  );
}

/** Chap menyu uchun: tepada «Yangi yaratish», pastda oxirgi ishlar. */
export function yangiTugma() {
  return h('a.panel__yangi', { href: '/studiya/ai', title: 'Yangi yaratish' }, ikon('plus', { o: 18 }), h('span.band__nom', 'Yangi yaratish'));
}
export function ishlarimBlok() {
  tayyorKut().then(() => ((oxirgi = kirganmi() ? S.token || 'k' : ''), ishlarimYangila()));
  kuzat(() => {
    const k = kirganmi() ? S.token || 'k' : '';
    if (k !== oxirgi) (oxirgi = k), ishlarimYangila();
  });
  return blok;
}
