// O'yinlar (M12): ikki tab — «Mavzu bo'yicha» (fan → mavzu → tayyor o'yinlar) | «O'yin turi bo'yicha» (mexanikalar).
// /oyinlar/:id — o'yin turi yoki mashq tanishtiruvi (M7).
import '../styles/bolimlar.css';
import './fan.css';
import { h, mount } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { sarlavha, blok, chiplar, bosh, tugma } from '../ui/komponent.js';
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

export default async function oyinlar({ p = {}, query }) {
  if (p.id) return oyinXizmat(p.id);
  let tab = query?.get('tab') === 'tur' ? 'tur' : 'mavzu';
  const joy = h('div');
  const yangila = (k, v) => {
    const u = new URL(location.href);
    v ? u.searchParams.set(k, v) : u.searchParams.delete(k);
    history.replaceState(history.state, '', u);
  };
  const [r, o] = await Promise.all([fanlar(), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  const tabNav = chiplar(
    [{ id: 'mavzu', nom: "Mavzu bo'yicha" }, { id: 'tur', nom: "O'yin turi bo'yicha" }],
    tab,
    v => ((tab = v), yangila('tab', v === 'tur' ? 'tur' : ''), chiz()),
    { nom: "Ko'rinish" },
  );
  const chiz = () => mount(joy, tab === 'tur' ? turBoyicha(query) : mavzuBoyicha(r.fans || [], o.list || [], query, yangila));
  chiz();
  const node = h(
    'div.sahifa',
    sarlavha({ yol: [], nom: "O'yinlar", izoh: "Fan mavzularini o'yin orqali mustahkamlang: yakka yoki butun sinf bilan jonli.", amal: tugma("O'yin yaratish", { href: '/studiya', ikonka: 'studiya' }) }),
    h('div.oyin-tab', tabNav),
    joy,
    blok('Jonli o‘yinga kirish', { id: 'o-kod' }, h('div.karta.qator-amal', h('p', "Ustoz bergan 6 xonali kod bilan sinf o'yiniga qo'shiling."), tugma('Kod bilan kirish', { href: '/kod', ikonka: 'qr' }))),
  );
  return { title: "O'yinlar", desc: "Huquq fanlari bo'yicha 30 dan ortiq o'yin: mavzu bo'yicha tayyor o'yinlar va o'yin turlari.", node };
}

/** M12 «Mavzu bo'yicha»: fan tanlanadi → mavzular → shu mavzuning tayyor o'yinlari. */
function mavzuBoyicha(fans, list, query, yangila) {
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
            h('div.oyin-mavzu__matn', h('a.mavzu__havola', { href: `/fanlar/${fan}/mavzu/${t}` }, h('strong', m.nom)), h('div.oyin-mavzu__tur', ...m.oyinlar.map(g => tugma(OYIN_TUR[g.type] || "O'yin", { tur: 'oq', kichik: true, href: '/oyna/oyin/' + g.id })))),
          ),
        ),
      ),
    );
  };
  chizF();
  return h(
    'div.sahifa',
    h('div.fanlar__filtr', chiplar(F.map(f => ({ id: f.id, nom: f.n })), fan, v => ((fan = v), yangila('fan', v), chizF()), { nom: 'Fan' })),
    ruyxat,
  );
}

/** M12 «O'yin turi bo'yicha»: mexanikalar (qidiruv + Yakka/Sinf). Mashq turlari — fan ichidagi Mashq tabida (M13). */
function turBoyicha(query) {
  let filtr = query?.get('tur') || 'hammasi';
  let soz = query?.get('q') || '';
  const tor = h('div.oyin-tor');
  const mos = o => (filtr === 'hammasi' || o.tur === filtr || (o.tur === 'ikkalasi' && filtr !== 'dost')) && (!soz || (o.nom + ' ' + o.tavsif).toLowerCase().includes(soz.toLowerCase()));
  const chiz = () => {
    const A = MEXANIKA.filter(mos);
    tor.replaceChildren(...(A.length ? A.map(oyinKarta) : [bosh({ ikonka: 'qidiruv', nom: 'Hech narsa topilmadi', matn: "Boshqa so'z yoki filtrni sinab ko'ring." })]));
  };
  const qidir = h('input.kiritma', { type: 'search', placeholder: "O'yin nomi…", value: soz, 'aria-label': "O'yinlarni qidirish", oninput: e => ((soz = e.target.value), chiz()) });
  chiz();
  return h(
    'div.sahifa',
    h('div.fanlar__filtr', qidir, chiplar([{ id: 'hammasi', nom: 'Hammasi' }, { id: 'yakka', nom: 'Yakka' }, { id: 'sinf', nom: 'Sinf bilan' }], filtr, v => ((filtr = v), chiz()), { nom: "O'yin turi" })),
    h('p.kichik', "Har bir tur istalgan fan mavzusi savollari bilan o'ynaladi: avval mavzuni, keyin turni tanlaysiz."),
    tor,
  );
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
      boshlash: '/oyna/oyin/' + id,
      bloklar: [
        { nom: 'Qanday o‘ynaladi', ichi: o.tavsif + '. Avval fan va mavzuni tanlaysiz, keyin savollar shu mexanikada beriladi.' },
        { nom: 'Kim uchun', ichi: o.tur === 'sinf' ? "Ustoz sinf bilan jonli o'tkazadi: o'quvchilar kod bilan qo'shiladi." : "Yakka o'zingiz yoki do'stingiz bilan." },
        { nom: 'Natija', ichi: "Ballar reyting, seriya va tangalaringizga qo'shiladi." },
      ],
    }),
  };
}
