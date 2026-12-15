// Foydalanuvchi yaratgan o'yin (/u/:id, 11.12.2026): eski #/u/<id> pleyeri o'rniga — yangi o'yin dvigatelida (X2: maydon Kahoot ranglarida).
// Server o'zgarmaydi: ug.get (o'yin), ug.res (natija → muallif jadvali, ustoz topshirig'i), web.rate (baho).
import './imtihon.css';
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { sarlavha, bosh, tugma, kirishKerak, kirganda } from '../ui/komponent.js';
import { o_ynat } from './oyin.js';

const YOL = [{ nom: "O'yinlar", url: '/oyinlar' }];
const TF = ["To'g'ri", "Noto'g'ri"];
const aralash = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

/** ug.get → dvigatel ma'lumoti (D) va mexanika. */
export function ugDvigatel(g) {
  const D = { q: [], p: [], t: [], w: [], o: [], i: {} };
  const it = g.items || [];
  let k = 'quiz';
  if (['quiz', 'bosh', 'gildirak', 'katak', 'quti', 'bahs', 'millioner'].includes(g.type)) {
    D.q = it.map(x => ({ q: x.q, o: x.o, c: x.c, e: x.e, s: x.s }));
    if (g.type === 'millioner') k = 'mill';
  } else if (g.type === 'tf') D.q = it.map(x => ({ q: x.t, o: TF, c: x.c ? 0 : 1, e: x.e }));
  else if (g.type === 'norma')
    D.q = it.map(x => {
      const gap = /\[([^\][]{1,40})\]/.exec(x.q);
      const togri = gap ? gap[1] : '';
      const o = aralash([togri, ...(x.o || []).filter(y => y !== togri)].slice(0, 4));
      return { q: x.q.replace(/\[([^\][]{1,40})\]/, '___').replace(/\[([^\][]{1,40})\]/g, '$1'), o, c: o.indexOf(togri), e: x.e, s: x.s };
    });
  else if (g.type === 'tasnif' || g.type === 'guruh') {
    D.t = [{ cats: g.cats, items: it }];
    k = 'tas';
  } else if (g.type === 'xotira' || g.type === 'juft') {
    D.p = g.pairs || [];
    k = g.type === 'xotira' ? 'xot' : 'juft';
  } else if (g.type === 'tartib') {
    D.o = [{ items: it.map(x => x.t) }];
    k = 'ord';
  } else if (['anagram', 'soz', 'kross'].includes(g.type)) {
    D.w = it.map(x => ({ w: x.w, h: x.h }));
    k = g.type === 'kross' ? 'hang' : 'ana';
  }
  const n = Math.max(D.q.length, D.p.length, D.w.length, D.t[0]?.items.length || 0, 1);
  return { D, k, n };
}

export default async function ugOyin({ p }) {
  const id = String(p.id || '').replace(/[^a-z0-9]/gi, '');
  const g = await api('ug.get', { id });
  if (g.err) return { title: "O'yin", node: h('div.sahifa', sarlavha({ yol: YOL, nom: "O'yin topilmadi" }), bosh({ ikonka: 'oyinlar', nom: "O'yin topilmadi", matn: "Havola eskirgan yoki o'yin o'chirilgan.", amal: tugma("O'yinlar", { href: '/oyinlar' }) })) };
  // 15.12 (Sultan): mehmon avval o'yin sahifasini ko'radi, kirish — «Boshlash» bosilganda
  if (g.type === 'omad' && !kirganmi()) return { title: g.title, node: h('div.sahifa', sarlavha({ yol: YOL, nom: g.title }), kirishKerak("O'ynash")) };
  if (g.type === 'omad') return { title: g.title, node: omad(g) };
  const ildiz = h('div.sahifa.oy-sozlash');
  const top = (g.top || []).length
    ? h('section.karta', h('h2.h3', 'Eng yaxshi natijalar'), h('ol.ug-top', g.top.map(r => h('li', h('span', r.n), h('strong', r.ok + ' / ' + r.nn)))))
    : null;
  mount(
    ildiz,
    sarlavha({ yol: YOL, nom: g.title, izoh: [g.by && 'Muallif: ' + g.by, (g.items || g.pairs || []).length + ' ta savol'].filter(Boolean).join(' · ') }),
    h('section.karta.ug-bosh', h('p', "Do'stingiz yaratgan o'yin. Tayyor bo'lsangiz boshlang."), h('div.imt-ball__amal', tugma('Boshlash', { ikonka: 'strelka', onclick: kirganda(() => boshla(ildiz, g)) }), g.st === 'ok' ? tugma('Nusxa olib tahrirlash', { tur: 'oq', ikonka: 'qalam', href: '/studiya/yarat?nusxa=' + g.gid }) : null)),
    top,
  );
  return { title: g.title, node: ildiz };
}

function boshla(ildiz, g) {
  const { D, k, n } = ugDvigatel(g);
  o_ynat(ildiz, {
    m: { nom: g.title, fan: 'u', id: g.id },
    MAV: new Map(),
    zanjir: [k],
    D,
    son: { [k]: n },
    chiqish: '/u/' + g.gid,
    natijada: (jami, ok) => {
      api('ug.res', { id: g.gid, token: S.token, n: jami, ok });
      setTimeout(() => baho(g), 50);
    },
  });
}

function baho(g) {
  const joy = document.querySelector('.imt-ball__matn');
  if (!joy) return;
  const qator = h('div.ug-baho', h('span', 'Baholang:'));
  for (let v = 1; v <= 5; v++)
    qator.append(
      h('button.imt-v.kiritma--kichik', { type: 'button', 'aria-label': v + ' ball', onclick: async () => {
        // optimistic UI: rahmat darhol, o'rtacha baho server javobidan keyin qo'shiladi
        const izoh = h('span', 'Rahmat! Bahoingiz: ' + v);
        mount(qator, izoh);
        const r = await api('web.rate', { token: S.token, id: g.id, v });
        if (r.ok) izoh.textContent = 'Rahmat! O‘rtacha baho: ' + r.r;
        else mount(qator, h('span.kichik', 'Baho saqlanmadi: ' + xatoMatni(r.err)));
      } }, String(v)),
    );
  joy.append(qator);
}

// «Omad g'ildiragi»: ro'yxatdan tasodifiy bittasi (savolsiz tur)
function omad(g) {
  const L = (g.items || []).map(x => x.t);
  const natija = h('p.ug-omad__natija', '—');
  let band = false;
  const aylan = () => {
    if (band) return;
    band = true;
    let i = 0;
    const jami = 18 + Math.floor(Math.random() * L.length);
    const t = setInterval(() => {
      natija.textContent = L[i++ % L.length];
      if (i >= jami) (clearInterval(t), (band = false), natija.classList.add('ug-omad__tanlandi'));
    }, 90);
    natija.classList.remove('ug-omad__tanlandi');
  };
  return h('div.sahifa', sarlavha({ yol: YOL, nom: g.title }), h('section.karta.ug-omad', natija, tugma('Aylantirish', { onclick: aylan })), h('section.karta', h('h2.h3', "Ro'yxat"), h('ul.ug-top', L.map(x => h('li', x)))));
}
