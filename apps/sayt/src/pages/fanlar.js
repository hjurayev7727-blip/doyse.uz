// Fanlar (M8): rangli kartalar 1–4 kurs bo'yicha guruhlangan; tepada «Mening fanlarim». Karta: belgi, nom, mavzular soni, o'zlashtirish.
import '../styles/bolimlar.css';
import { h, mount, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { xato, bosh, bolimBosh, sekSarlavha, progress, ommabopQator } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { fanBelgi } from '../data/fan-rang.js';
import { fanFoiz } from '../core/ozlash.js';

export const muqova = id => `/rasm/muqova/${id}.webp`;

export const fanMeta = f => [f.m ? son(f.m) + ' mavzu' : null, f.q ? son(f.q) + ' savol' : null].filter(Boolean).join(' · ');

/** 15.12: fan kartasi — o'z rangi va belgisi, nom, hajmi, o'zlashtirish chizig'i (butun karta — fan sahifasi). */
export function fanKarta(f) {
  const b = fanBelgi(f.id);
  const ochiq = f.st !== 'soon';
  return h(
    'a.fan-karta',
    // 17.12 03:29 (Sultan karta): «Tez kunda» fanlar kulrang va ixcham
    { href: '/fanlar/' + f.id, style: ochiq ? b.uslub : null, class: ochiq ? '' : 'fan-karta--tez' },
    h('span.fan-karta__ik', ikon(b.ikon, { o: 24 })),
    h('strong.fan-karta__nom', f.n),
    h('span.fan-karta__meta', ochiq ? fanMeta(f) : 'Tez kunda'),
    ochiq && progress(fanFoiz(f.id, f.q), 100, { nom: f.n + ': o‘zlashtirish' }),
  );
}

export default async function fanlarSahifa() {
  const r = await fanlar();
  if (r.err) return xato(r.err, () => location.reload());
  const F = r.fans;
  let soz = '';
  const mening = kirganmi() ? S.fanlarim.map(m => F.find(f => f.id === m.fan)).filter(Boolean) : [];
  // 17.12 03:30 (Sultan karta): «Mening fanlarim» bo'lsa hamma kurs yopiq (takror yo'q); mehmonda 1-kurs ochiq
  const ochiqKurs = mening.length ? 0 : 1;

  // my.gov tartibi: filtr chiplari yo'q — 1–4 kurs alohida guruh bo'lib ketma-ket, qidiruv tepada
  const ruyxat = h('div');
  const chiz = () => {
    const q = soz.toLowerCase();
    const L = F.filter(f => !q || f.n.toLowerCase().includes(q));
    if (!L.length) return mount(ruyxat, bosh({ ikonka: 'qidiruv', nom: 'Fan topilmadi', matn: "Boshqa so'z bilan qidirib ko'ring." }));
    // U20 (13.12): kurslar yig'iladigan guruh; o'z kursingiz (yoki qidiruvda hammasi) ochiq
    mount(
      ruyxat,
      ...[1, 2, 3, 4].map(k => {
        const G = L.filter(f => f.kurs === k).sort((a, b) => (a.st === 'soon' ? 1 : 0) - (b.st === 'soon' ? 1 : 0));
        if (!G.length) return null;
        return h(
          'details.fan-kurs',
          { open: q || k === ochiqKurs ? '' : undefined },
          h('summary', h('span.fan-kurs__nom', k + '-kurs'), h('span.kichik', G.length + ' ta fan'), ikon('ong', { o: 18, sinf: 'fan-kurs__belgi' })),
          h('div.fan-tor', ...G.map(fanKarta)),
        );
      }),
    );
  };

  chiz();

  return {
    title: 'Yuridik fanlar',
    desc: "29 ta yuridik fan 1–4 kurs bo'yicha: mavzular, mashqlar, testlar va o'yinlar.",
    node: h(
      'div.sahifa',
      bolimBosh({
        nom: 'Fanlar',
        izoh: `${F.length} ta yuridik fan, 1–4 kurs`,
        rasm: '/rasm/kampus/kutubxona.webp',
        qidiruv: 'Fan nomini yozing',
        izla: v => ((soz = v), chiz()),
      }),
      // P64 + P65 (12.12): bitta «Mening fanlarim» (o'qilganlar), hammasi ixcham my.gov qatorlari; fan tanlash shart emas
      mening.length > 0 && h('section', sekSarlavha('Mening fanlarim', { id: 'mening' }), h('div.fan-tor', ...mening.map(fanKarta))),
      // 17.12: «Mening fanlarim» bo'lsa — kurslar «Barcha fanlar» sarlavhasi ostida (bo'sh oraliq o'rniga)
      mening.length ? h('section', sekSarlavha('Barcha fanlar', { id: 'barcha' }), ruyxat) : ruyxat,
      // 16.12 (Sultan): fan mashqlari O'yinlardan shu yerga ko'chdi
      h(
        'section',
        { 'aria-labelledby': 'mashqlar' },
        sekSarlavha('Mashqlar', { id: 'mashqlar' }),
        h(
          'div.omq-tor',
          ommabopQator({ url: '/kazus', nom: 'Kazuslar', ikonka: 'tarozi', izoh: 'Real holatlar bo‘yicha yechim yozish' }),
          ommabopQator({ url: '/kartochka', nom: 'Kartochkalar', ikonka: 'fanlar', izoh: 'Atama va tushunchalarni yodlash' }),
          ommabopQator({ url: '/mashq/blits', nom: 'Blits', ikonka: 'olov', izoh: 'Tez va aniq javob bering' }),
          ommabopQator({ url: '/mashq/aqlli', nom: 'Xatolar ustida ishlash', ikonka: 'xato', izoh: 'Xatolaringiz va zaif mavzularingiz' }),
        ),
      ),
    ),
  };
}
