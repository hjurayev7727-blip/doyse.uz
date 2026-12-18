// Ishonch belgilari (16.12, P4): «Tuzgan: …» qatori va har savoldagi «Xato topdingizmi?» — server: xato.savol (apps/api/src/xato.mjs).
import './ishonch.css';
import { h } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { tugma, kirganda, xabarnoma } from './komponent.js';
import { ikon } from './ikon.js';

/** Doyse'ning o'z kontenti muallifi (egasining matni — o'zgartirilmaydi). */
// 18.12 (Sultan): «Tuzgan: Sulton Juraev», bosilsa Telegram kanali
export const DOYSE_MUALLIF = 'Sulton Juraev';
const MUALLIF_KANAL = 'https://t.me/huquq_juraev';

/** «Tuzgan: … · Tekshirgan: …». Nom berilmasa qator chiqmaydi: ustoz darsida ustozning ismi noma'lum bo'lsa, boshqa odam nomi yozilmasin. */
export const muallif = ({ tuzgan, tekshirgan } = {}) =>
  tuzgan
    ? h(
        'p.ish-muallif',
        'Tuzgan: ',
        tuzgan === DOYSE_MUALLIF ? h('a.ish-muallif__kanal', { href: MUALLIF_KANAL, target: '_blank', rel: 'noopener' }, tuzgan) : tuzgan,
        tekshirgan ? ' · Tekshirgan: ' + tekshirgan : '',
      )
    : null;

/** Mavzu bog'lanishi (P6, server: mavzu.bog): «Darslikda: 3-bob», «Moddalar: JK 14, 15». Ma'lumot bo'lmagan qator chiqmaydi. */
export function mavzuManba({ bob, moddalar = [] } = {}) {
  if (!bob && !moddalar.length) return null;
  return h(
    'div.ish-manba',
    bob && h('p', ikon('kitob', { o: 16 }), h('span', h('strong', 'Darslikda: '), bob)),
    moddalar.length > 0 && h('p', ikon('maqola', { o: 16 }), h('span', h('strong', 'Moddalar: '), moddalar.map(x => x.q + ' ' + x.m.join(', ')).join('; '))),
  );
}

const yuborilgan = new Set(); // shu ochilishda xabar berilgan savollar — kartochka qayta chizilganda ham belgi qoladi

/** Savol ostidagi havola. id — savol ID si, fan — fan kodi, q — savol matni (id yoki q shart). */
export function xatoTugma({ id = '', fan = '', q = '' } = {}) {
  const k = q || id;
  if (!k) return null;
  const b = h('button.ish-xato', { type: 'button', onclick: kirganda(() => xatoOyna({ id, fan, q, tayyor: belgila })) }, 'Xato topdingizmi?');
  function belgila() {
    yuborilgan.add(k);
    b.disabled = true;
    b.textContent = 'Xabaringiz qabul qilindi';
  }
  if (yuborilgan.has(k)) belgila();
  return b;
}

/** Muallif va xabar havolasi bitta qatorda. */
export const ishonch = ({ tuzgan, tekshirgan, ...savol } = {}) => h('div.ish', muallif({ tuzgan, tekshirgan }), xatoTugma(savol));

const XATO = { short: 'Xatoni qisqacha yozing', limit: 'Bugungi xabarlaringiz uchun rahmat! Davomini ertaga yuboring.' };

function xatoOyna({ id, fan, q, tayyor }) {
  const url = location.pathname + location.search;
  const matn = h('textarea.kiritma.ish-matn', { id: 'ish-matn', rows: 3, maxlength: 600, required: true, placeholder: 'Masalan: to‘g‘ri javob B bo‘lishi kerak' });
  const xat = h('p.maydon-xato', { hidden: true, role: 'alert' });
  const yubor = tugma('Yuborish', { type: 'submit', keng: true });
  const xatoKor = m => ((xat.hidden = false), (xat.textContent = m));
  const d = h(
    'dialog.coin-varaq',
    { 'aria-labelledby': 'ish-nom' },
    h(
      'form',
      {
        onsubmit: async e => {
          e.preventDefault();
          if (matn.value.trim().length < 3) return xatoKor(XATO.short), matn.focus();
          yubor.disabled = true;
          const r = await api('xato.savol', { token: S.token, id, fan, q, url, t: matn.value.trim() });
          yubor.disabled = false;
          if (!r.ok) return xatoKor(XATO[r.err] || xatoMatni(r.err));
          d.close();
          tayyor();
          xabarnoma(r.takror ? 'Bu savol bo‘yicha xabaringiz avval qabul qilingan. Rahmat!' : 'Rahmat! Xabaringiz yuborildi.');
        },
      },
      h('div.coin-varaq__bosh', h('div', h('strong.h3#ish-nom', 'Xato topdingizmi?')), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
      q && h('p.kichik.ish-savol', q),
      h('label.maydon', { for: 'ish-matn' }, h('span', 'Nima xato?'), matn),
      xat,
      yubor,
    ),
  );
  d.addEventListener('click', e => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  matn.focus();
}
