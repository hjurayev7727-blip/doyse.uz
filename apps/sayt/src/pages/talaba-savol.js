// Talabalar savol yozadi (16.12). Ustoz: /studiya/talaba-savol[/:kod] — kod beradi, savollarni tasdiqlaydi yoki rad etadi.
// Talaba: /savol[/:kod] — savol yuboradi va holatini ko'radi.
import { boshSavol, moddaTeg, savolMaydon, savolOqish, savolTayyor, tok } from './savol-karta.js';
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { bosh, chiplar, kirishKerak, sarlavha, tugma, xabarnoma, xato } from '../ui/komponent.js';
import { ulashish } from '../ui/ulashish.js';
import { ikon } from '../ui/ikon.js';

const NOM = 'Talabalar savoli';
const YOL = [{ nom: 'Studiya', url: '/studiya' }];
const XATO = {
  title: 'Mavzuni yozing.',
  kod: 'Bunday kod topilmadi.',
  yopiq: 'Savol qabul qilish yopilgan.',
  items: 'Savol, variantlar va to‘g‘ri javobni to‘ldiring.',
  bor: 'Bu savolni allaqachon yuborgansiz.',
  limit: 'Bugunga yetarli savol yubordingiz.',
  tola: 'Savollar to‘lib bo‘ldi.',
  id: 'Bu savol allaqachon ko‘rib chiqilgan.',
};
const ustozXato = r => (r.err === 'limit' ? (r.prem ? 'Yana to‘plam saqlash uchun Premium kerak.' : 'Biroz kuting va qayta urining.') : r.err === 'tola' ? 'To‘plamda joy qolmadi.' : XATO[r.err] || xatoMatni(r.err));

/* ---------- ustoz ---------- */
async function ustozRoyxat() {
  const [R, K] = await Promise.all([api('web.tsavol.royxat', tok()), api('web.kut.meniki', tok())]);
  const b = sarlavha({ yol: YOL, nom: NOM, izoh: 'Kod bering, savollarni tasdiqlang' });
  if (!R.ok) return { title: NOM, node: h('div.sahifa', b, xato(R.err)) };
  const nom = h('input.kiritma', { maxlength: 80, required: true, minlength: 3, placeholder: 'Masalan: Jinoyat tarkibi', 'aria-label': 'Mavzu' });
  const ug = h('select.kiritma', { 'aria-label': 'To‘plam' }, h('option', { value: '' }, 'Yangi to‘plamga'), (K.list || []).filter(x => x.type === 'quiz').map(x => h('option', { value: x.id }, x.title)));
  const och = async e => {
    e.preventDefault();
    const r = await api('web.tsavol.yarat', { ...tok(), nom: nom.value, ug: ug.value });
    if (!r.ok) return xabarnoma(ustozXato(r), 'xato');
    bor('/studiya/talaba-savol/' + r.kod);
  };
  const qator = x =>
    h(
      'div.dm-qator',
      h('span.dm-qator__ikon', ikon('odamlar', { o: 22 })),
      h('a.dm-qator__matn', { href: '/studiya/talaba-savol/' + x.kod }, h('strong', x.nom), h('small', [x.kod, x.n + ' ta savol', x.yop ? 'yopilgan' : ''].filter(Boolean).join(' · '))),
      x.kut > 0 && h('span.ish-teg', x.kut + ' ta yangi'),
    );
  return {
    title: NOM,
    node: h('div.sahifa', b, h('form.g-forma', { onsubmit: och }, h('div.as-ikki', nom, ug), tugma('Kod olish', { type: 'submit', ikonka: 'plus', keng: true })), R.list.length > 0 && h('section.as-sek', h('div.dm-royxat.dm-royxat--karta', R.list.map(qator)))),
  };
}

async function ustozBitta(kod) {
  const R = await api('web.tsavol.bir', { ...tok(), kod });
  const yol = [...YOL, { nom: NOM, url: '/studiya/talaba-savol' }];
  if (!R.ok) return { title: NOM, node: h('div.sahifa', sarlavha({ yol, nom: NOM }), R.err === 'own' ? bosh({ nom: 'Kod topilmadi', amal: tugma(NOM, { href: '/studiya/talaba-savol' }) }) : xato(R.err)) };
  let tab = 'kut';
  const joy = h('section.as-sek');
  const tepa = h('div.as-savol');
  const yangila = async () => {
    const r = await api('web.tsavol.bir', { ...tok(), kod });
    if (r.ok) (Object.assign(R, r), chiz());
  };
  const hal = async (x, ha, btn) => {
    const y = savolTayyor(x);
    if (ha && (y.q.length < 8 || y.o.length < 2 || y.c < 0)) return xabarnoma(XATO.items, 'xato');
    btn.disabled = true;
    const r = await api('web.tsavol.hal', { ...tok(), kod, id: x.id, ha, ...(ha ? { x: y } : {}) });
    btn.disabled = false;
    if (!r.ok) xabarnoma(ustozXato(r), 'xato');
    else if (ha) xabarnoma(r.qoldi ? 'Tasdiqlandi. To‘plam ochilishi uchun yana ' + r.qoldi + ' ta kerak' : 'Savol to‘plamga qo‘shildi', 'ok');
    yangila();
  };
  const karta = x =>
    h(
      'li.as-savol',
      h('div.as-savol__bosh', h('b', x.st === 'kut' ? x.by : x.q), x.st !== 'kut' && moddaTeg(x.s)),
      x.st === 'kut' ? savolMaydon(x) : savolOqish(x),
      x.st === 'kut' && h('div.as-amal', tugma('Tasdiqlash', { kichik: true, ikonka: 'tasdiq', onclick: e => hal(x, 1, e.currentTarget) }), tugma('Rad etish', { tur: 'oq', kichik: true, ikonka: 'yop', onclick: e => hal(x, 0, e.currentTarget) })),
    );
  const chiz = () => {
    const soni = st => R.list.filter(x => x.st === st).length;
    mount(
      tepa,
      h('div.as-savol__bosh', h('b.as-kod', R.kod), ulashish(R.nom, '/savol/' + R.kod)),
      h(
        'div.as-amal',
        R.ug && tugma('To‘plamni ochish', { tur: 'oq', kichik: true, href: '/studiya/yarat?id=' + R.ug }),
        tugma('Yangilash', { tur: 'oq', kichik: true, ikonka: 'yangila', onclick: yangila }),
        tugma(R.yop ? 'Qabulni ochish' : 'Qabulni yopish', { tur: 'oq', kichik: true, onclick: async () => ((await api('web.tsavol.yop', { ...tok(), kod, yop: R.yop ? 0 : 1 })), yangila()) }),
      ),
    );
    const L = R.list.filter(x => x.st === tab);
    mount(
      joy,
      h(
        'div.ish-filtr.as-chip',
        chiplar([{ id: 'kut', nom: 'Yangi', soni: soni('kut') }, { id: 'ok', nom: 'Tasdiqlangan', soni: soni('ok') }, { id: 'rad', nom: 'Rad etilgan', soni: soni('rad') }], tab, v => ((tab = v), chiz())),
      ),
      L.length ? h('ol.as-royxat', L.map(karta)) : bosh({ nom: tab === 'kut' ? 'Yangi savol yo‘q' : 'Hozircha bo‘sh' }),
    );
  };
  chiz();
  return { title: R.nom, node: h('div.sahifa', sarlavha({ yol, nom: R.nom }), tepa, joy) };
}

/* ---------- talaba ---------- */
function kodSora(ogoh) {
  const kod = h('input.kiritma', { maxlength: 6, required: true, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'Ustoz bergan kod', 'aria-label': 'Kod' });
  return {
    title: 'Savol yuborish',
    node: h('div.sahifa', sarlavha({ nom: 'Savol yuborish' }), h('form.g-forma', { onsubmit: e => (e.preventDefault(), bor('/savol/' + encodeURIComponent(kod.value.trim().toUpperCase()))) }, kod, ogoh && h('p.imt-ogoh.imt-ogoh--xato', ogoh), tugma('Davom etish', { type: 'submit', keng: true }))),
  };
}
const ST = { kut: 'Ko‘rib chiqilmoqda', ok: 'Tasdiqlandi', rad: 'Rad etildi' };

async function talaba(kod) {
  const R = await api('web.tsavol.och', { ...tok(), kod });
  if (R.err === 'kod') return kodSora(XATO.kod);
  if (!R.ok) return { title: 'Savol yuborish', node: h('div.sahifa', sarlavha({ nom: 'Savol yuborish' }), xato(R.err)) };
  const b = sarlavha({ nom: R.nom, izoh: R.by });
  if (!kirganmi()) return { title: R.nom, node: h('div.sahifa', b, kirishKerak('Savol yuborish')) };
  let x = boshSavol();
  const maydon = h('div', savolMaydon(x));
  const yuborT = tugma('Savolni yuborish', { type: 'submit', ikonka: 'yuborish', keng: true });
  const menJoy = h('section.as-sek');
  const menChiz = () => mount(menJoy, R.men.length > 0 && [h('h2.h2', 'Mening savollarim'), h('ul.as-royxat', R.men.map(m => h('li.as-savol', h('div.as-savol__bosh', h('b', m.q), h('span.ish-teg', ST[m.st])))))]);
  const yubor = async e => {
    e.preventDefault();
    const y = savolTayyor(x);
    if (y.q.length < 8 || y.o.length < 2 || y.c < 0) return xabarnoma(XATO.items, 'xato');
    yuborT.disabled = true;
    const r = await api('web.tsavol.yubor', { ...tok(), kod: R.kod, x: y });
    yuborT.disabled = false;
    if (!r.ok) return xabarnoma(XATO[r.err] || xatoMatni(r.err), 'xato');
    xabarnoma('Savol ustozga yuborildi', 'ok');
    R.men.push({ q: y.q, st: 'kut' });
    x = boshSavol();
    mount(maydon, savolMaydon(x));
    menChiz();
  };
  menChiz();
  return { title: R.nom, node: h('div.sahifa', b, R.yop ? bosh({ nom: XATO.yopiq }) : h('form.g-forma', { onsubmit: yubor }, maydon, yuborT), menJoy) };
}

export default async function talabaSavol({ p, path }) {
  if (!path.startsWith('/studiya/')) return p.kod ? talaba(p.kod) : kodSora();
  if (!kirganmi()) return { title: NOM, node: h('div.sahifa', sarlavha({ yol: YOL, nom: NOM }), kirishKerak('Savol yig‘ish')) };
  return p.kod ? ustozBitta(p.kod) : ustozRoyxat();
}
