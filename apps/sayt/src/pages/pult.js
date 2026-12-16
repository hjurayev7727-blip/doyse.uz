// S12 (13.12.2026): ustoz telefoni — dars doskasi pulti (/studiya/pult). Doskadagi QR shu sahifani ochadi.
// Server: web.dars.pult (o'qish + buyruq: next | prev | go | end). Doska buyruqni 2 soniyada bajaradi.
import './efir.css';
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak, tugma, bosh } from '../ui/komponent.js';

const YOL = [{ nom: 'Studiya', url: '/studiya' }];

export default async function pult() {
  const nom = 'Telefon pult';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak('Darsni boshqarish')) };
  const ildiz = h('div.sahifa.pult');
  const tana = h('div.pult__tana');
  const xabar = h('p.kichik.pult__xabar', { role: 'status' });
  let D = null;
  let band = false;

  async function yukla(o = {}) {
    if (band) return;
    band = true;
    const r = await api('web.dars.pult', { token: S.token, ...o }).finally(() => (band = false));
    if (r.err) return (xabar.textContent = xatoMatni(r.err) || 'Ulanmadi');
    D = r;
    chiz();
    if (o.cmd) xabar.textContent = 'Yuborildi — doska 2 soniyada o‘tadi';
  }
  const buyruq = (cmd, i) => {
    if (navigator.vibrate) navigator.vibrate(15);
    yukla({ cmd, i });
  };

  function chiz() {
    if (!D?.live || !D.dars) return mount(tana, bosh({ ikonka: 'oyna', nom: 'Doskada dars ochilmagan', matn: 'Kompyuterda darsni doskada boshlang, so‘ng shu sahifa uni boshqaradi.', amal: tugma('Ishlarim', { href: '/studiya?tab=mening', tur: 'oq' }) }));
    const { i } = D.live;
    const sg = D.dars.sg;
    const x = sg[i] || {};
    mount(
      tana,
      h('section.karta.pult__joriy', h('small', i + 1 + ' / ' + sg.length + ' bosqich'), h('strong', x.name || ''), D.live.code ? h('span.belgi', 'PIN ' + D.live.code) : null),
      h('div.pult__tugmalar', tugma('Oldingi', { tur: 'oq', disabled: i === 0, onclick: () => buyruq('prev') }), tugma(i >= sg.length - 1 ? 'Yakunlash' : 'Keyingi', { ikonka: i >= sg.length - 1 ? 'tasdiq' : 'strelka', onclick: () => buyruq('next') })),
      h(
        'ol.pult__royxat',
        sg.map((y, j) => h('li', h('button', { type: 'button', class: j === i ? 'faol' : j < i ? 'otdi' : '', onclick: () => buyruq('go', j) }, h('span', String(j + 1)), y.name))),
      ),
      tugma('Darsni yakunlash', { tur: 'oq', onclick: () => confirm('Darsni yakunlaysizmi?') && buyruq('end') }),
    );
  }

  mount(ildiz, sarlavha({ yol: YOL, nom, izoh: D?.dars?.nm || 'Doskadagi darsni boshqarish' }), xabar, tana);
  await yukla();
  if (D?.dars) mount(ildiz, sarlavha({ yol: YOL, nom, izoh: D.dars.nm }), xabar, tana);
  const t = setInterval(() => (ildiz.isConnected ? document.hidden || yukla() : clearInterval(t)), 3000); // 13.12: fonda so'ramaydi
  return { title: nom, node: ildiz };
}
