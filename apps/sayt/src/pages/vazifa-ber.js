// Uyga vazifa berish (/studiya/vazifa, 16.12.2026): manba — istalgan o'yin (?gid=), dars (?les=), o'tkazilgan dars (?run=) yoki sinf xatolari (?run=&xato=1).
// Server: web.dars.hw; natija guruh jurnaliga (gt_ / gtr_) tushadi.
import './imtihon.css';
import './natija.css';
import { h, mount, sana } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, kirishKerak, bosh, tugma, xato, chiplar } from '../ui/komponent.js';

const YOL = [{ nom: 'Studiya', url: '/studiya' }];
const XATO = { savol: 'Bu to‘plamda variantli savol yetarli emas.', items: 'Bu to‘plamda variantli savol yetarli emas.', max: 'Bu guruhda ochiq vazifalar ko‘p. Avval eskilarini yakunlang.', gid: 'O‘yin topilmadi.' };
const tanla = (id, L, v) => h('select.kiritma', { id }, L.map(([k, nom]) => h('option', { value: k, selected: String(k) === String(v) }, nom)));
const maydon = (nom, el) => h('div.maydon', h('label', { for: el.id }, nom), el);

export default async function vazifaBer({ query }) {
  const nom = 'Uyga vazifa berish';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak('Vazifa berish')) };
  const q = Object.fromEntries(['gid', 'les', 'run', 'xato'].map(k => [k, query?.get(k) || undefined]));
  const manbali = q.gid || q.les || q.run;
  const [D, U, M] = await Promise.all([
    api('web.dars.list', { token: S.token, guruhlar: 1 }),
    manbali ? {} : api('web.ug.mine', { token: S.token }),
    manbali ? api('web.varaq', { token: S.token, ...q }) : {},
  ]);
  if (D.err || M.err) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), xato(D.err || M.err)) };
  const G = D.guruhlar || [];
  if (!q.run && !G.length) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), bosh({ ikonka: 'odamlar', nom: 'Avval guruh oching', matn: 'Vazifa guruh a’zolariga yuboriladi.', amal: tugma('Guruhlarim', { href: '/ustoz' }) })) };

  const dars = (D.les || []).filter(l => l.qs?.length || l.set).map(l => ['les:' + l.id, l.nm]);
  const oyin = (U.list || []).map(g => ['gid:u-' + g.id, g.title]);
  if (!manbali && !dars.length && !oyin.length) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), bosh({ ikonka: 'vazifa', nom: 'Avval o‘yin yoki dars tuzing', matn: 'Keyin uni shu yerdan vazifa qilib berasiz.', amal: tugma('O‘yin tuzish', { href: '/studiya/yarat' }) })) };
  const manba = manbali ? null : h('select.kiritma', { id: 'vb-manba' }, oyin.length ? h('optgroup', { label: 'O‘yinlarim' }, oyin.map(([k, n]) => h('option', { value: k }, n))) : null, dars.length ? h('optgroup', { label: 'Darslarim' }, dars.map(([k, n]) => h('option', { value: k }, n))) : null);
  const testlar = (M.qs || []).filter(x => x.o && x.c != null).length;
  // aniq manbada variantli savol bo'lmasa (xotira, juftlik) — nazorat taklif qilinmaydi
  const nazoratli = !manbali || testlar > 0;
  let naz = false;

  const guruh = q.run ? null : tanla('vb-guruh', G.map(g => [g.c, g.nom + (g.n != null ? ' · ' + g.n + ' talaba' : '')]));
  const soni = tanla('vb-soni', [5, 10, 15, 20, 30].map(n => [n, n + ' ta']), 10);
  const vaqt = tanla('vb-vaqt', [[0, 'Cheklanmagan'], [10, '10 daqiqa'], [20, '20 daqiqa'], [40, '40 daqiqa'], [80, '80 daqiqa']], 20);
  const kun = tanla('vb-kun', [1, 2, 3, 5, 7, 14, 30].map(d => [d, d + ' kun']), 3);
  const soniM = maydon('Savollar soni', soni),
    vaqtM = maydon('Ishlash vaqti', vaqt);
  const moslash = () => {
    const m = manba?.value || (q.gid ? 'gid' : 'les');
    soniM.hidden = !naz && m.startsWith('gid'); // o'yin butunligicha beriladi
    vaqtM.hidden = !naz;
  };
  manba?.addEventListener('change', moslash);
  const izoh = h('p.imt-ogoh', { role: 'status' });
  const yubor = tugma('Vazifa berish', { type: 'submit', ikonka: 'vazifa' });
  const forma = h(
    'form.karta.vb-forma',
    {
      onsubmit: async e => {
        e.preventDefault();
        yubor.disabled = true;
        izoh.textContent = '';
        const [k, v] = manba ? [manba.value.slice(0, 3), manba.value.slice(4)] : [];
        const r = await api('web.dars.hw', {
          token: S.token,
          ...(q.run ? { run: q.run } : { cls: guruh.value }),
          ...(manba ? { [k]: v } : { gid: q.gid, les: q.les, xato: q.xato }),
          ...(naz ? { naz: 1, tm: Number(vaqt.value) } : {}),
          n: Number(soni.value),
          until: Date.now() + Number(kun.value) * 864e5,
        });
        yubor.disabled = false;
        if (r.err) return void (izoh.textContent = XATO[r.err] || xatoMatni(r.err));
        mount(
          ildiz,
          sarlavha({ yol: YOL, nom: 'Vazifa yuborildi' }),
          bosh({
            ikonka: 'tasdiq',
            nom: (r.n ? r.n + ' talabaga' : 'Guruhga') + ' yuborildi',
            matn: 'Muddat: ' + sana(Date.now() + Number(kun.value) * 864e5) + '. Natijalar guruh jurnaliga tushadi.',
            amal: naz ? tugma('Nazoratni kuzatish', { href: '/studiya/nazorat/' + r.gid.slice(2) }) : tugma(q.run ? 'Dars natijasi' : 'Guruhlarim', { href: q.run ? '/studiya/natija/' + q.run : '/ustoz' }),
          }),
        );
      },
    },
    manba ? maydon('Nima beriladi', manba) : h('h2.h3', M.title),
    guruh ? maydon('Guruh', guruh) : null,
    nazoratli ? chiplar([{ id: 'oyin', nom: 'O‘yin' }, { id: 'naz', nom: 'Nazorat ishi' }], 'oyin', v => ((naz = v === 'naz'), moslash()), { nom: 'Vazifa turi' }) : null,
    h('div.vb-ikki', soniM, vaqtM, maydon('Muddat', kun)),
    izoh,
    yubor,
  );
  moslash();
  const ildiz = h('div.sahifa', sarlavha({ yol: YOL, nom }), forma);
  return { title: nom, node: ildiz };
}
