// O'yin/mashq oynasi (K7): eski dvigatellar o'zgarmaydi — yangi qobiq ichida /eski/ ostidan ochiladi.
// tur: oyin | sert | mashq | jonli. Dvigatel ulanmagan bo'lsa (lokal ko'rinish) — tushunarli holat.
import '../styles/bolimlar.css';
import { h } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak, tugma } from '../ui/komponent.js';

const ESKI = {
  oyin: id => `/eski/oyin.html#${id}`,
  sert: id => `/eski/sert.html#${id}`,
  mashq: id => `/eski/mashq.html#${id}`,
  jonli: id => `/eski/live.html#${id}`,
  studiya: id => `/eski/studiya.html#${id}`,
  kurs: id => `/eski/kurs.html#${id}`,
  notes: id => `/eski/notes.html#${id}`,
  dosye: id => `/eski/dosye.html#${id}`,
};
const NOM = { studiya: 'Studiya', kurs: 'Kurs', notes: 'Notes', dosye: 'Dosye', oyin: "O'yin", sert: 'Sertifikat', mashq: 'Mashq', jonli: "Jonli o'yin" };

export default function oyna({ p }) {
  const { tur, id } = p;
  const nom = NOM[tur] || "O'yin";
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom }), kirishKerak(nom)) };
  const src = (ESKI[tur] || ESKI.oyin)(encodeURIComponent(id)) + '&t=' + encodeURIComponent(S.token || '');
  const kadr = h('iframe.oyna', { src, title: nom, allow: 'fullscreen; camera; clipboard-write', loading: 'eager' });
  const zaxira = h(
    'div.karta.bosh-holat',
    { hidden: true },
    h('strong.h3', "O'yin dvigateli shu ko'rinishda ulanmagan"),
    h('p.kichik', "Lokal ko'rinishda eski dvigatellar hali ulanmagan. sinov.doyse.uz da to'liq ishlaydi."),
    tugma('Orqaga', { tur: 'oq', onclick: () => history.back() }),
  );
  kadr.addEventListener('load', () => {
    try {
      if (kadr.contentDocument?.querySelector('#app')) zaxira.hidden = false;
    } catch {}
  });
  return { title: nom, node: h('div.oyna-ramka', kadr, zaxira) };
}
