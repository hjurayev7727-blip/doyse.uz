// Studiya (S7, P14, E17, L24): «Nima yaratamiz?» tur tanlash → bosqichli forma.
// Yaratish dvigateli (eski Studiya) o'zgarmaydi: tanlangan tur bilan /oyna/studiya/<tur> ochiladi.
import '../styles/bolimlar.css';
import { h } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, blok, kirishKerak, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const TURLAR = [
  { id: 'viktorina', nom: 'Viktorina', tavsif: 'Savol-javob test, istalgan o‘yin mexanikasida', ikonka: 'vazifa' },
  { id: 'jonli', nom: "Jonli o'yin", tavsif: 'Sinf bilan kod orqali jonli bellashuv', ikonka: 'oyinlar' },
  { id: 'kartochka', nom: 'Kartochkalar', tavsif: 'Atama va ta’riflarni yodlash to‘plami', ikonka: 'fanlar' },
  { id: 'dars', nom: 'Dars', tavsif: 'Mavzular, savol turi va soni — o‘z darsingiz', ikonka: 'dars' },
];

export default function studiya({ query }) {
  const tanlangan = query?.get('tur');
  const node = h(
    'div.sahifa',
    sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom: 'Studiya', izoh: "O'yin, test yoki dars yarating. Bepul limit bilan hamma uchun; Premium'da AI va katta hajm." }),
    blok(
      'Nima yaratamiz?',
      { id: 's-tur' },
      h(
        'div.studiya-turlar',
        ...TURLAR.map(t =>
          h(
            'a.studiya-tur.karta',
            { href: kirganmi() ? '/oyna/studiya/' + t.id : '/kirish?qayt=' + encodeURIComponent('/oyna/studiya/' + t.id), 'aria-current': tanlangan === t.id ? 'true' : null },
            h('span.studiya-tur__ikon', ikon(t.ikonka, { o: 28 })),
            h('strong', t.nom),
            h('span.kichik', t.tavsif),
          ),
        ),
      ),
    ),
    !kirganmi() && kirishKerak('Yaratish'),
    kirganmi() &&
      blok(
        'Mening ishlarim',
        { id: 's-men', barchasi: '/oyna/studiya/mening' },
        h('div.karta.qator-amal', h('p', 'Yaratgan o‘yin va darslaringiz shu yerda.'), tugma('Ochish', { tur: 'oq', href: '/oyna/studiya/mening' })),
      ),
    h('p.kichik', S.premium || S.vip ? 'Premium: AI yordamchi va katta hajm ochiq.' : 'Bepul tarifda limit bilan. AI generator — Premium.', ' ', h('a', { href: '/tariflar' }, 'Tariflar')),
  );
  return { title: 'Studiya', desc: "O'z o'yiningiz, testingiz yoki darsingizni yarating.", node };
}
