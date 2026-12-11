// O'yinlar (M12): ikki tab — «Mavzu bo'yicha» (fan → mavzu → tayyor o'yinlar) | «O'yin turi bo'yicha» (mexanikalar).
// /oyinlar/:id — o'yin turi yoki mashq tanishtiruvi (M7).
import '../styles/bolimlar.css';
import './fan.css';
import { h, mount } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { bosh, tugma, bolimBosh, sekSarlavha, ommabopQator } from '../ui/komponent.js';
import { xizmatSahifa } from '../ui/xizmat.js';
import { MEXANIKA, MASHQLAR } from '../data/katalog.js';
import { ikon } from '../ui/ikon.js';

const TUR = { yakka: 'Yakka', sinf: 'Sinf bilan', ikkalasi: 'Yakka · Sinf', dost: "Do'st bilan" };

function oyinKarta(o) {
  return h(
    'a.oyin-karta',
    { href: '/oyinlar/' + o.id },
    h('span.oyin-karta__rasm', o.rasm ? h('img', { src: o.rasm, alt: '', loading: 'lazy', width: 320, height: 200 }) : ikon(o.ikonka || 'oyinlar', { o: 36 })),
    h('span.oyin-karta__matn', h('strong', o.nom), h('span.kichik', o.tavsif), h('span.belgi', TUR[o.tur] || '')),
  );
}

const OYIN_TUR = { quiz: 'Viktorina', tasnif: 'Tasnif', xotira: 'Xotira juftlari' };

const NATIV = { blits: '/mashq/blits', aqlli: '/mashq/aqlli', diagnostika: '/mashq/diagnostika', kun: '/mashq/bugun', imtihon: '/imtihon/fan', kartochka: '/kartochka', duel: '/duel', kazus: '/kazus', musobaqa: '/musobaqa', chempionat: '/sertifikat/chempionat' };

export default async function oyinlar({ p = {}, query }) {
  if (p.id) return oyinXizmat(p.id);
  const [r, o] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  let soz = query?.get('q') || '';
  // my.gov katalogi: chip/filtr qatori yo'q — guruhlar ketma-ket; qidiruv tepada barcha guruhlarni saralaydi
  const mos = x => !soz || (x.nom + ' ' + x.tavsif).toLowerCase().includes(soz.toLowerCase());
  const sinfT = h('div.oyin-tor'),
    yakkaT = h('div.oyin-tor'),
    mashqT = h('div.omq-tor');
  const chiz = () => {
    const S1 = MEXANIKA.filter(x => (x.tur === 'sinf' || x.tur === 'ikkalasi') && mos(x));
    const S2 = MEXANIKA.filter(x => x.tur === 'yakka' && mos(x));
    const S3 = MASHQLAR.filter(mos);
    sinfT.replaceChildren(...(S1.length ? S1.map(oyinKarta) : [h('p.kichik', 'Mos o‘yin yo‘q.')]));
    yakkaT.replaceChildren(...(S2.length ? S2.map(oyinKarta) : [h('p.kichik', 'Mos o‘yin yo‘q.')]));
    mashqT.replaceChildren(...S3.map(x => ommabopQator({ url: '/oyinlar/' + x.id, nom: x.nom, izoh: x.tavsif, ikonka: x.ikonka })));
  };
  chiz();
  const node = h(
    'div.sahifa',
    bolimBosh({
      nom: "O'yinlar",
      izoh: 'Mavzularni o‘yin orqali mustahkamlang',
      rasm: '/rasm/kampus/kinozal.webp',
      qidiruv: "O'yin nomi yoki turi",
      izla: v => ((soz = v), chiz()),
      vidjet: { nom: "O'yin turlari", qiymat: MEXANIKA.length + MASHQLAR.length + ' ta' },
      kartalar: MEXANIKA.slice(0, 12).map(x => ({ nom: x.nom, url: '/oyinlar/' + x.id, rasm: x.rasm })),
    }),
    h(
      'div.oyin-amal',
      h('a.omq.karta', { href: '/kod' }, h('span.omq__ikon', ikon('qr', { o: 22 })), h('span.omq__matn', h('span.omq__nom', "Jonli o'yinga kirish"), h('span.omq__meta', h('span', 'Ustoz bergan kod bilan'))), ikon('ong', { o: 18, sinf: 'omq__strelka' })),
      h('a.omq.karta', { href: '/studiya?tur=jonli' }, h('span.omq__ikon', ikon('studiya', { o: 22 })), h('span.omq__matn', h('span.omq__nom', "O'yin yaratish va o'tkazish"), h('span.omq__meta', h('span', 'Studiya — sinf uchun jonli o‘yin'))), ikon('ong', { o: 18, sinf: 'omq__strelka' })),
    ),
    h('section', sekSarlavha('Sinf bilan jonli', { id: 'o-sinf' }), sinfT),
    h('section', sekSarlavha("Yakka o'ynash", { id: 'o-yakka' }), yakkaT),
    h('section', sekSarlavha('Mashq va musobaqa', { id: 'o-mashq' }), mashqT),
    h('section', sekSarlavha("Mavzu bo'yicha tayyor o'yinlar", { id: 'o-mavzu' }), mavzuBoyicha(r.fans || [], o.list || [], query)),
  );
  return { title: "O'yinlar", desc: "Huquq fanlari bo'yicha 30 dan ortiq o'yin: sinf bilan jonli, yakka, mashq va musobaqa.", node };
}

/** M12 «Mavzu bo'yicha»: fan tanlanadi → mavzular → shu mavzuning tayyor o'yinlari. */
function mavzuBoyicha(fans, list, query) {
  const borFan = new Set(list.map(g => g.fan));
  const mening = (S.fanlarim || []).map(m => m.fan).filter(id => borFan.has(id));
  const F = fans.filter(f => borFan.has(f.id)).sort((a, b) => (mening.includes(b.id) ? 1 : 0) - (mening.includes(a.id) ? 1 : 0));
  if (!F.length) return bosh({ ikonka: 'oyinlar', nom: "O'yinlar yuklanmadi", matn: "Birozdan keyin qayta urinib ko'ring." });
  let fan = F.some(f => f.id === query?.get('fan')) ? query.get('fan') : F[0].id;
  const ruyxat = h('div');
  const chizF = () => {
    const by = new Map();
    for (const g of list) {
      if (g.fan !== fan) continue;
      if (!by.has(g.t)) by.set(g.t, { nom: g.title, oyinlar: [] });
      by.get(g.t).oyinlar.push(g);
    }
    mount(
      ruyxat,
      h(
        'div.ruyxat',
        ...[...by].map(([t, m], i) =>
          h(
            'div.oyin-mavzu',
            h('span.mavzu__raqam', String(i + 1)),
            h('div.oyin-mavzu__matn', h('a.mavzu__havola', { href: `/fanlar/${fan}/mavzu/${t}` }, h('strong', m.nom)), h('div.oyin-mavzu__tur', ...m.oyinlar.map(g => tugma(OYIN_TUR[g.type] || "O'yin", { tur: 'oq', kichik: true, href: '/oyin/' + g.id })))),
          ),
        ),
      ),
    );
  };
  chizF();
  const tanla = h(
    'select.kiritma.oyin-fan',
    {
      'aria-label': 'Fan',
      onchange: e => {
        fan = e.target.value;
        const u = new URL(location.href);
        u.searchParams.set('fan', fan);
        history.replaceState(history.state, '', u);
        chizF();
      },
    },
    ...F.map(f => h('option', { value: f.id, selected: f.id === fan }, f.n)),
  );
  return h('div.sahifa', h('label.oyin-fan-l', h('span', 'Fan:'), tanla), ruyxat);
}

function oyinXizmat(id) {
  const o = [...MEXANIKA, ...MASHQLAR].find(x => x.id === id);
  if (!o) return import('./topilmadi.js').then(m => m.default());
  return {
    title: o.nom,
    desc: o.tavsif,
    node: xizmatSahifa({
      yol: [{ nom: "O'yinlar", url: '/oyinlar' }],
      nom: o.nom,
      tavsif: o.tavsif,
      rasm: o.rasm,
      ikonka: o.ikonka || 'oyinlar',
      vaqt: o.tur === 'sinf' ? '10–15 daqiqa' : '5 daqiqa',
      boshlash: MEXANIKA.some(x => x.id === id) ? '/oyin/' + id : NATIV[id] || '/oyinlar',
      bloklar: [
        { nom: 'Qanday o‘ynaladi', ichi: o.tavsif + '. Avval fan va mavzuni tanlaysiz, keyin savollar shu mexanikada beriladi.' },
        { nom: 'Kim uchun', ichi: o.tur === 'sinf' ? "Ustoz sinf bilan jonli o'tkazadi: o'quvchilar kod bilan qo'shiladi." : "Yakka o'zingiz yoki do'stingiz bilan." },
        { nom: 'Natija', ichi: "Ballar reyting, seriya va coinlaringizga qo'shiladi." },
      ],
    }),
  };
}
