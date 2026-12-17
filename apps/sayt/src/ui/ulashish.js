// «Ulashish» (15.12, Sultan): har test, o'yin va dars sahifasida — havolani nusxalash (doyse.uz/…) yoki Telegram'da yuborish (Mini App ochiladi).
import { h } from '../core/dom.js';
import { botHavola, saytHavola } from '../core/havola.js';
import { tashqiOch } from '../core/tg.js';
import { tugma, xabarnoma } from './komponent.js';
import { ikon } from './ikon.js';

/** Telegram'ning «kimga yuborish» oynasi. */
export const tgUlash = (url, matn) => 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(matn);

/** oldin — havola ishlashi uchun avval bajariladigan ish (masalan, darsni ulashilgan deb belgilash); false qaytarsa oyna ochilmaydi. */
/** 16.12 (47 karta, 7B): «⋯» menyu ichidan ochish uchun — tugmasiz, faqat oynani ochadigan funksiya. */
export function ulashishOch(nom, yol0, { oldin } = {}) {
  return async () => {
    const o = oldin ? await oldin() : null;
    if (o === false) return;
    // 17.12: oldin {yol, matn} qaytarsa — havola va Telegram matni shundan olinadi (dars: doyse.uz/<fan>/<nom>)
    const yol = o?.yol || yol0;
    const tgMatn = o?.matn || nom;
    const url = saytHavola(yol);
    const kiritma = h('input.kiritma', { value: url, readOnly: true, 'aria-label': 'Havola', onclick: e => e.target.select() });
    const nusxa = async () => {
      try {
        await navigator.clipboard.writeText(url);
        d.close();
        xabarnoma('Havola nusxalandi');
      } catch {
        kiritma.select(); // ruxsat berilmagan brauzer — havola belgilab qo'yiladi
      }
    };
    const d = h(
      'dialog.ulash',
      { 'aria-label': 'Ulashish' },
      h('div.ulash__bosh', h('strong', nom), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
      kiritma,
      h('div.ulash__amal', tugma('Havolani nusxalash', { ikonka: 'ulash', keng: true, onclick: nusxa }), tugma('Telegramda yuborish', { tur: 'oq', ikonka: 'telegram', keng: true, onclick: () => (tashqiOch(tgUlash(saytHavola(yol), tgMatn)), d.close()) })),
    );
    d.addEventListener('click', e => e.target === d && d.close());
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
  };
}
export function ulashish(nom, yol, opt = {}) {
  const och = ulashishOch(nom, yol, opt);
  return h('button.btn.btn--oq.btn--kichik.ulash-tug', { type: 'button', 'aria-label': 'Ulashish', onclick: och }, ikon('ulash', { o: 18 }), h('span', 'Ulashish'));
}
