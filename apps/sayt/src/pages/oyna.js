// O'yin/test oynasi (K7, N2, N4): eski dvigatellar o'zgarmaydi — yangi qobiq ichida to'liq ekranda ochiladi.
// Manba: /ilova.html (eski yig'ilgan ilova, scripts/eski.mjs) ichki rejimda — eski menyu yashirin, sessiya o'sha (dy_web).
// Yuqorida bitta «Orqaga» tugmasi: oldingi sahifaga qaytadi (N6).
import '../styles/bolimlar.css';
import { h } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { orqaga, bor } from '../core/router.js';

// O'yinlar katalogidagi mashq turlari → eski sahifalar
const MASHQ = { blits: 'mashq-blits', aqlli: 'mashq-aqlli', diagnostika: 'mashq-diag', kartochka: 'kartochka', imtihon: 'mashq-imtihon', duel: 'duel', kazus: 'kazus', kun: 'kunlik' };
// Sertifikat bo'limi → eski A+ test dvigateli (#/milliy). bos: tayyor bo'lganda bosiladigan tugma (ilova-ichki.js oq ro'yxati)
const SERT = {
  kunlik: { h: 'kunlik' },
  sinov: { h: 'milliy', bos: 'rasmiy' },
  aqlli: { h: 'mashq-aqlli' },
  chempionat: { h: 'musobaqa' },
  natijalar: { h: 'milliy' },
  qonun: { h: 'milliy', bos: q => (/^[a-z0-9_-]{1,40}$/.test(q.get('id') || '') ? 'qonun:' + q.get('id') : '') },
};
const STUDIYA = { viktorina: 'yarat', kartochka: 'yarat', kazus: 'yarat', jonli: 'ustoz', dars: 'ustoz', maruza: 'ustoz', mening: 'creator', natijalar: 'creator' };

/** Yangi sayt manzili → eski ilova hash'i (null — noma'lum). */
export function eskiManzil(tur, id, query = new URLSearchParams()) {
  const i = String(id || '');
  if (tur === 'oyin') {
    if (MASHQ[i]) return { h: MASHQ[i] };
    if (/^[\w]+-[\w-]+$/.test(i)) return { h: 'o/' + i }; // aniq to'plam: jh-2-quiz
    return { h: 'kashf' }; // o'yin mexanikasi: avval mavzu, keyin mexanika (eski oqim)
  }
  if (tur === 'mashq') return { h: 'darslar/m/' + i }; // jh-m01
  if (tur === 'sert') {
    const s = SERT[i] || SERT.natijalar;
    return { h: s.h, bos: typeof s.bos === 'function' ? s.bos(query) : s.bos };
  }
  if (tur === 'jonli') return { h: 'live/' + i.replace(/\D/g, '') };
  if (tur === 'studiya') {
    // Studiya generatori → eski konstruktor: to'plam|qolip|o'yinlar soni|to'plam turi (ilova-ichki.js tekshiradi va STU15.yarat chaqiradi)
    const set = query.get('set') || '';
    if (i === 'dars' && /^[a-z0-9_]{1,20}-[a-z0-9_-]{1,40}$/.test(set))
      return { h: 'ustoz', yarat: [set, query.get('tpl') || 'toliq', query.get('n') || '', query.get('pre') || 'Avto'].join('|') };
    const lid = query.get('id') || '';
    if ((i === 'efir' || i === 'tahrir') && /^[a-z0-9]{4,16}$/.test(lid)) return { h: (i === 'efir' ? 'ustoz/efir/' : 'ustoz/dars/') + lid }; // doska (o'yin dvigateli) / to'liq muharrir
    return { h: STUDIYA[i] || 'yarat' };
  }
  if (tur === 'kurs') return { h: 'akademiya/' + i.split('--').filter(Boolean).slice(0, 2).join('/') }; // kod[--dars|--test]
  if (tur === 'notes') return { h: 'konspekt' };
  if (tur === 'dosye') return { h: 'talaba/dosye' };
  if (tur === 'dars' && i === 'aplus') return { h: 'aplus/a' }; // A+ bepul tarif: kunlik test, Blits
  if (tur === 'dars') return { h: 'aplus/dars', bos: /^\d{1,12}$/.test(i) ? 'apd:' + i : i === 'oqish' ? 'mat' : '' }; // A+ topshiriq / material
  return null;
}

/** Yangi dizaynda qayta yozilgan ekranlar (11.12.2026): eski oyna o'rniga shu manzilga o'tiladi. */
export function nativManzil(tur, id, query = new URLSearchParams()) {
  const i = String(id || '');
  if (tur === 'oyin') {
    const m = { blits: '/mashq/blits', aqlli: '/mashq/aqlli', diagnostika: '/mashq/diagnostika', kun: '/mashq/bugun', imtihon: '/imtihon/fan', kartochka: '/kartochka', duel: '/duel', kazus: '/kazus', musobaqa: '/musobaqa' }[i];
    if (m) return m;
    if (/^[a-z]+-[a-z0-9_]+-(quiz|tasnif|xotira)$/.test(i)) return '/oyin/' + i; // katalog to'plami
    if (/^[a-z]{3,6}$/.test(i) && !['duel', 'kazus', 'kartochka', 'imtihon'].includes(i)) return '/oyin/' + i; // mexanika
    return null;
  }
  if (tur === 'mashq' && /^[a-z]+-[a-z0-9_]+$/.test(i)) return '/mashq/mavzu?set=' + i;
  if (tur === 'jonli' && /^\d{6}$/.test(i)) return '/jonli/' + i;
  if (tur === 'studiya' && i === 'jonli') return '/jonli/yangi' + (query.get('set') ? '?set=' + encodeURIComponent(query.get('set')) : '');
  if (tur === 'sert') {
    if (i === 'qonun') return '/imtihon/qonun?id=' + encodeURIComponent(query.get('id') || '');
    return { sinov: '/imtihon/sinov', chempionat: '/imtihon/chempionat', kunlik: '/mashq/bugun', aqlli: '/mashq/aqlli?bank=sert', natijalar: '/sertifikat/tarix' }[i] || '/sertifikat/tarix';
  }
  return null;
}

const NOM = { studiya: 'Studiya', kurs: 'Kurs', notes: 'Notes', dosye: 'Dosye', oyin: "O'yin", sert: 'Sertifikat', mashq: 'Mashq', jonli: "Jonli o'yin", dars: 'Dars' };

export default function oyna({ p, query }) {
  const { tur, id } = p;
  const nom = NOM[tur] || "O'yin";
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom }), kirishKerak(nom)) };
  const yangi = nativManzil(tur, id, query || new URLSearchParams(location.search));
  if (yangi) {
    queueMicrotask(() => bor(yangi, { almashtir: true }));
    return { title: nom, node: h('div') };
  }
  const m = eskiManzil(tur, id, query || new URLSearchParams(location.search));
  if (!m) return import('./topilmadi.js').then(x => x.default());
  const q = new URLSearchParams({ site: '1', ichki: '1' });
  if (m.bos) q.set('bos', m.bos);
  if (m.yarat) q.set('yarat', m.yarat);
  const kadr = h('iframe.oyna', { src: `/ilova.html?${q}#/${m.h}`, title: nom, allow: 'fullscreen; camera; microphone; clipboard-write; autoplay', loading: 'eager' });
  const node = h(
    'div.oyna-ramka',
    h('div.oyna-tepa', h('button.btn.btn--oq.btn--kichik.oyna-orqa', { type: 'button', onclick: orqaga }, ikon('chap', { o: 18 }), h('span', 'Orqaga')), h('strong.oyna-nom', nom)),
    kadr,
  );
  return { title: nom, node };
}
