// Ochiq kutubxona (/kutubxona, /kutubxona/:id, 16.12): ustozlar ochgan savol to'plamlari — qidirish, ko'rish, nusxa olish, shikoyat.
// O'z to'plamini ochish/yopish ham shu yerda. Muallifning faqat ismi ko'rinadi.
import { moddaTeg, savolOqish, tok } from './savol-karta.js';
import './jonli-yangi.css';
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { bosh, kirganda, sarlavha, skelet, tugma, xabarnoma, xato } from '../ui/komponent.js';
import { ulashish } from '../ui/ulashish.js';
import { ikon } from '../ui/ikon.js';

const YOL = [{ nom: 'Studiya', url: '/studiya' }];
const XATO = { limit: 'Yana to‘plam saqlash uchun Premium kerak.', yopiq: 'To‘plam yopilgan. Avval savollarini tuzating.', id: 'To‘plam topilmadi.', sabab: 'Sababini yozing.' };
const meta = x => [x.by, x.n + ' ta savol', x.nus ? x.nus + ' marta nusxa olindi' : ''].filter(Boolean).join(' · ');

const nusxaT = (id, o = {}) =>
  tugma('Nusxa olish', {
    kichik: true,
    ikonka: 'plus',
    ...o,
    onclick: kirganda(async e => {
      const t = e.currentTarget;
      t.disabled = true;
      const r = await api('web.kut.nusxa', { ...tok(), id });
      t.disabled = false;
      if (!r.ok) return xabarnoma(r.err === 'limit' && !r.prem ? 'Biroz kuting va qayta urining.' : XATO[r.err] || xatoMatni(r.err), 'xato');
      xabarnoma('To‘plam sizga nusxalandi', 'ok');
      bor('/studiya/yarat?id=' + r.id);
    }),
  });

function shikoyat(id) {
  const why = h('textarea.kiritma', { rows: 3, maxlength: 300, required: true, placeholder: 'Nimasi noto‘g‘ri?', 'aria-label': 'Sabab' });
  const d = h(
    'dialog.ulash',
    { 'aria-label': 'Shikoyat' },
    h('div.ulash__bosh', h('strong', 'Shikoyat'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    h(
      'form.ulash__amal.as-shikoyat',
      {
        onsubmit: async e => {
          e.preventDefault();
          const r = await api('web.kut.shikoyat', { ...tok(), id, why: why.value });
          if (!r.ok) return xabarnoma(XATO[r.err] || xatoMatni(r.err), 'xato');
          d.close();
          xabarnoma('Shikoyat yuborildi', 'ok');
        },
      },
      why,
      tugma('Yuborish', { type: 'submit', keng: true }),
    ),
  );
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

async function bitta(id) {
  const g = await api('web.kut.bir', { ...tok(), id });
  const yol = [...YOL, { nom: 'Kutubxona', url: '/kutubxona' }];
  if (!g.ok) return { title: 'Kutubxona', node: h('div.sahifa', sarlavha({ yol, nom: 'Kutubxona' }), g.err === 'id' ? bosh({ nom: 'To‘plam topilmadi', amal: tugma('Kutubxona', { href: '/kutubxona' }) }) : xato(g.err)) };
  return {
    title: g.title,
    node: h(
      'div.sahifa',
      sarlavha({ yol, nom: g.title, izoh: meta({ ...g, n: g.items.length }), amal: ulashish(g.title, '/kutubxona/' + g.id) }),
      h('div.as-amal', g.men ? tugma('Tahrirlash', { kichik: true, href: '/studiya/yarat?id=' + g.id }) : nusxaT(g.id), tugma('O‘ynash', { tur: 'oq', kichik: true, href: '/u/' + g.id }), !g.men && tugma('Shikoyat', { tur: 'oq', kichik: true, onclick: kirganda(() => shikoyat(g.id)) })),
      h('ol.as-royxat', g.items.map((x, i) => h('li.as-savol', h('div.as-savol__bosh', h('b', i + 1 + '. ' + x.q), moddaTeg(x.s)), savolOqish(x)))),
    ),
  };
}

function ochiqlar() {
  const joy = h('div.dm-royxat.dm-royxat--karta', skelet('qator', 3));
  const yanaJoy = h('div.as-amal');
  let q = '',
    p = 0,
    navbat = 0,
    vaqt;
  const karta = x =>
    h(
      'div.dm-qator.ish-qator',
      h('span.dm-qator__ikon', ikon('kitob', { o: 22 })),
      h('a.dm-qator__matn', { href: '/kutubxona/' + x.id }, h('strong', x.title), h('small', meta(x))),
      h('div.ish-amal', x.men ? h('span.ish-teg', 'Sizniki') : nusxaT(x.id, { tur: 'oq' })),
    );
  const yukla = async () => {
    const men = ++navbat;
    const r = await api('web.kut.list', { ...tok(), q, p });
    if (men !== navbat) return; // yozish davomida eski javob kech keldi
    if (!r.ok) return mount(joy, xato(r.err, yukla));
    if (!p) mount(joy);
    joy.append(...r.list.map(karta));
    if (!joy.children.length) mount(joy, bosh({ nom: q ? 'Hech narsa topilmadi' : 'Hali ochiq to‘plam yo‘q' }));
    mount(yanaJoy, r.yana && tugma('Yana', { tur: 'oq', kichik: true, onclick: () => (p++, yukla()) }));
  };
  const izla = h('input.kiritma', {
    type: 'search',
    placeholder: 'Mavzu yoki muallif',
    'aria-label': 'To‘plam qidirish',
    oninput: () => {
      clearTimeout(vaqt);
      vaqt = setTimeout(() => ((q = izla.value.trim()), (p = 0), yukla()), 250);
    },
  });
  yukla();
  return { node: h('section.as-sek', izla, joy, yanaJoy), yangila: () => ((p = 0), yukla()) };
}

function meniki(ozgardi) {
  const joy = h('section.as-sek');
  if (!kirganmi()) return joy;
  api('web.kut.meniki', tok()).then(r => {
    if (!r.list?.length) return;
    const qator = x => {
      const t = h('input', {
        type: 'checkbox',
        role: 'switch',
        checked: !!x.och,
        'aria-label': x.title + ': ochiq',
        onchange: async () => {
          const j = await api('web.kut.och', { ...tok(), id: x.id, och: t.checked ? 1 : 0 });
          if (!j.ok) return ((t.checked = !t.checked), xabarnoma(XATO[j.err] || xatoMatni(j.err), 'xato'));
          xabarnoma(j.och ? 'To‘plam kutubxonada ochildi' : 'To‘plam yopildi', 'ok');
          ozgardi();
        },
      });
      return h('label.sm-savol', t, h('span', h('strong', x.title), h('small', x.n + ' ta savol')));
    };
    mount(joy, h('h2.h2', 'Mening to‘plamlarim'), h('div.sm-royxat', r.list.map(qator)));
  });
  return joy;
}

export default async function kutubxona({ p }) {
  if (p.id) return bitta(p.id);
  const O = ochiqlar();
  return {
    title: 'Ochiq kutubxona',
    desc: 'Ustozlar ochgan savol to‘plamlari: qidiring va nusxa oling.',
    node: h('div.sahifa', sarlavha({ yol: YOL, nom: 'Ochiq kutubxona' }), O.node, meniki(O.yangila)),
  };
}
