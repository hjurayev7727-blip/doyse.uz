// AI savol yaratadi (/studiya/ai-savol, 16.12): mavzu, matn, fayl yoki lex.uz moddasidan. Natija — qoralama:
// ustoz har savolni ko'rib tasdiqlaydi, faqat tasdiqlangani to'plamga saqlanadi (web.savol.saqla).
import { boshSavol, moddaTeg, savolMaydon, savolTayyor, tok } from './savol-karta.js';
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { docxMatn } from '../core/docx.js';
import { kirganmi } from '../core/sessiya.js';
import { chiplar, kirishKerak, sarlavha, tugma, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

const YOL = [{ nom: 'Studiya', url: '/studiya' }];
const MANBA = [
  ['free', 'Mavzu'],
  ['text', 'Matn'],
  ['file', 'Fayl'],
  ['lex', 'Lex.uz moddasi'],
];
const QONUN = [
  ['jk', 'Jinoyat kodeksi'],
  ['jpk', 'Jinoyat-protsessual kodeksi'],
  ['fk', 'Fuqarolik kodeksi'],
  ['mk', 'Mehnat kodeksi'],
  ['ok', 'Oila kodeksi'],
  ['mjtk', 'Ma’muriy javobgarlik to‘g‘risidagi kodeks'],
  ['msiyk', 'Ma’muriy sud ishlarini yuritish kodeksi'],
  ['saylov', 'Saylov kodeksi'],
  ['konst', 'Konstitutsiya'],
];
const XATO = {
  off: 'AI hozir o‘chiq. Birozdan keyin urinib ko‘ring.',
  oy: 'Bu oygi bepul yaratishlar tugadi.',
  month: 'Bu oygi AI yaratishlar tugadi.',
  budget: 'Bu oy AI byudjeti tugadi.',
  limit: 'Biroz kuting va qayta urining.',
  refusal: 'AI bu mavzuda savol tuzmadi. Boshqacha yozib ko‘ring.',
  ai: 'AI javob bermadi. Qayta urinib ko‘ring.',
  lex: 'Lex.uz ochilmadi. Modda matnini nusxalab, «Matn» orqali yuboring.',
  havola: 'Lex.uz hujjatining havolasini qo‘ying.',
  big: 'Fayl juda katta.',
};
const SRC = { free: 'Mavzuni to‘liqroq yozing.', text: 'Matnni to‘liqroq qo‘ying.', file: 'Faylni o‘qib bo‘lmadi.', lex: 'Bunday modda topilmadi.' };
const SAQLASH = {
  items: 'Savol, variantlar va to‘g‘ri javobni to‘ldiring.',
  uzun: 'Savol yoki variant juda uzun. Qisqartiring.',
  title: 'To‘plam nomini yozing.',
  modda: 'Har savolda modda ko‘rsatilsin.',
  tola: 'To‘plamda joy qolmadi. Yangi to‘plam oching.',
  max: 'To‘plamlar soni to‘ldi. Keraksizini o‘chiring.',
  own: 'To‘plam topilmadi.',
};
// Tasdiqlanmagan savollar yo'qolmasin: sahifa yangilansa yoki qayta chizilsa — shu oynada qoladi
const ESLA = 'dy_ai_savol';
const eslab = () => {
  try {
    return JSON.parse(sessionStorage.getItem(ESLA)) || null;
  } catch {
    return null;
  }
};

async function faylOl(f) {
  if (f.size > 1.4e6) return { err: 'big' };
  if (/\.docx$/i.test(f.name)) return { text: (await docxMatn(f).catch(() => '')).slice(0, 12000) };
  if (/\.(txt|md)$/i.test(f.name) || f.type.startsWith('text/')) return { text: (await f.text()).slice(0, 12000) };
  const b64 = await new Promise(ok => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1] || '');
    r.onerror = () => ok('');
    r.readAsDataURL(f);
  });
  return { file: { mime: f.type, b64 } };
}

/** Manba formasi: tayyor() → web.ug.ai uchun maydonlar. */
function manbaForma(boshMavzu) {
  let src = 'free',
    fayl = null;
  const mavzu = h('input.kiritma', { maxlength: 200, value: boshMavzu, placeholder: 'Masalan: Zaruriy mudofaa chegarasi', 'aria-label': 'Mavzu' });
  const matn = h('textarea.kiritma', { rows: 6, maxlength: 12000, placeholder: 'Ma’ruza, konspekt yoki modda matni', 'aria-label': 'Matn' });
  const faylI = h('input.kiritma', {
    type: 'file',
    accept: '.pdf,.docx,.txt,.md,.jpg,.jpeg,.png,.webp',
    'aria-label': 'Fayl',
    onchange: async e => {
      const f = e.target.files[0];
      fayl = f ? await faylOl(f) : null;
      if (fayl?.err) (xabarnoma(XATO.big, 'xato'), (e.target.value = ''), (fayl = null));
    },
  });
  const modda = h('input.kiritma', { maxlength: 12, inputmode: 'text', placeholder: 'Modda: 97', 'aria-label': 'Modda raqami' });
  const havola = h('input.kiritma', { type: 'url', maxlength: 200, placeholder: 'https://lex.uz/docs/…', 'aria-label': 'Lex.uz havolasi' });
  const qonun = h('select.kiritma', { 'aria-label': 'Qonun', onchange: () => (havola.hidden = !!qonun.value) }, QONUN.map(([k, n]) => h('option', { value: k }, n)), h('option', { value: '' }, 'Boshqa hujjat (havola)'));
  havola.hidden = true;
  const JOY = { free: mavzu, text: matn, file: faylI, lex: h('div.as-ikki', qonun, modda, havola) };
  const joy = h('div.as-manba', mavzu);
  const tanla = v => ((src = v), mount(joy, JOY[v]));
  const tayyor = () => {
    if (src === 'free') return { src, topic: mavzu.value.trim() };
    if (src === 'text') return { src, text: matn.value.trim() };
    if (src === 'lex') return { src, modda: modda.value.trim(), ...(qonun.value ? { qonun: qonun.value } : { havola: havola.value.trim() }) };
    return fayl?.text ? { src: 'text', text: fayl.text } : { src, file: fayl?.file };
  };
  return { node: [h('div.ish-filtr.as-chip', chiplar(MANBA.map(([id, nom]) => ({ id, nom })), src, tanla, { nom: 'Manba' })), joy], tayyor };
}

const holatQator = (t, lex) => {
  if (!t) return null;
  const tur = t.ok === 1 ? 'ok' : t.ok === 0 ? 'xato' : '';
  const matn = t.ok === 1 ? 'Modda matniga mos' : t.why;
  return h('p.as-holat' + (tur ? '.as-holat--' + tur : ''), ikon(tur === 'ok' ? 'tasdiq' : 'yordam', { o: 16 }), h('span', matn, lex && [' ', h('a', { href: lex, target: '_blank', rel: 'noopener' }, 'Lex.uz')]));
};

export default async function aiSavol({ query }) {
  const bosh = sarlavha({ yol: YOL, nom: 'AI savol yaratadi' });
  if (!kirganmi()) return { title: 'AI savol yaratadi', node: h('div.sahifa', bosh, kirishKerak('AI bilan savol yaratish')) };
  const E = eslab();
  const G = { L: E?.L || [], nom: E?.nom || '', lex: E?.lex || '', id: query?.get('toplam') || E?.id || '', saq: E?.saq || '' }; // saq — hozirgina saqlangan to'plam
  const esla = () => {
    try {
      G.L.length || G.saq ? sessionStorage.setItem(ESLA, JSON.stringify(G)) : sessionStorage.removeItem(ESLA);
    } catch {}
  };
  const M = manbaForma(query?.get('mavzu') || '');
  const soni = h('select.kiritma', { 'aria-label': 'Nechta savol' }, [5, 8, 10, 15].map(n => h('option', { value: n, selected: n === 8 }, n + ' ta savol')));
  const holat = h('div', { role: 'status' });
  const tuz = tugma('Savol tuzish', { type: 'submit', ikonka: 'uchqun', keng: true });
  const natija = h('section.as-sek');
  const toplamlar = (await api('web.kut.meniki', tok())).list || [];

  const xatoYoz = r => mount(holat, h('p.imt-ogoh.imt-ogoh--xato', r.err === 'src' || r.err === 'modda' ? SRC[r.src] : XATO[r.err] || xatoMatni(r.err)), r.err === 'oy' && tugma('Premium olish', { href: '/tariflar', kichik: true }));
  const yubor = async e => {
    e.preventDefault();
    const b = M.tayyor();
    tuz.disabled = true;
    mount(holat, h('p.imt-ogoh', 'AI tuzmoqda, 10–30 soniya…'));
    const r = await api('web.ug.ai', { ...tok(), savol: 1, n: Number(soni.value), ...b });
    tuz.disabled = false;
    if (!r.ok) return xatoYoz({ ...r, src: b.src });
    mount(holat);
    G.L.push(...r.items.map((x, i) => ({ ...boshSavol(), ...x, t: r.checks?.[i] || null, ok: 0 })));
    G.nom ||= r.title || '';
    G.lex = r.lex || '';
    G.saq = '';
    chiz();
    natija.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const saqla = async e => {
    const T = G.L.filter(x => x.ok);
    const btn = e.currentTarget;
    btn.disabled = true;
    const r = await api('web.savol.saqla', { ...tok(), id: G.id || undefined, title: G.nom, items: T.map(savolTayyor) });
    btn.disabled = false;
    if (!r.ok) return xabarnoma(SAQLASH[r.err] || xatoMatni(r.err), 'xato');
    if (!G.id) toplamlar.unshift({ id: r.id, title: G.nom });
    G.id = G.saq = r.id;
    G.L = G.L.filter(x => !x.ok);
    chiz();
    xabarnoma(T.length + ' ta savol saqlandi', 'ok');
  };
  const tasdiqla = x => {
    const y = savolTayyor(x);
    if (y.s.length < 3) return xabarnoma('Moddani yozing.', 'xato');
    if (y.q.length < 3 || y.o.length < 2 || y.c < 0) return xabarnoma('Savol, variantlar va to‘g‘ri javobni to‘ldiring.', 'xato');
    x.ok = 1;
    chiz();
  };
  const karta = (x, i) =>
    h(
      'li.as-savol' + (x.ok ? '.as-savol--ok' : ''),
      h('div.as-savol__bosh', h('b', i + 1 + '-savol'), moddaTeg(x.s)),
      savolMaydon(x, esla),
      holatQator(x.t, G.lex),
      h(
        'div.as-amal',
        x.ok ? tugma('Tasdiqlandi', { tur: 'oq', kichik: true, ikonka: 'tasdiq', onclick: () => ((x.ok = 0), chiz()) }) : tugma('Tasdiqlash', { kichik: true, ikonka: 'tasdiq', onclick: () => tasdiqla(x) }),
        tugma('O‘chirish', { tur: 'oq', kichik: true, ikonka: 'yop', onclick: () => (G.L.splice(i, 1), chiz()) }),
      ),
    );
  const chiz = () => {
    esla();
    const n = G.L.filter(x => x.ok).length;
    const tanlov = h('select.kiritma', { 'aria-label': 'To‘plam', onchange: e => ((G.id = e.target.value), chiz()) }, h('option', { value: '' }, 'Yangi to‘plam'), toplamlar.map(t => h('option', { value: t.id, selected: t.id === G.id }, t.title)));
    mount(
      natija,
      G.saq && h('div.as-savol', h('p', 'Savollar to‘plamga saqlandi.'), h('div.as-amal', tugma('Boshlash', { href: '/jonli/yangi?toplam=' + G.saq + '&qadam=5', kichik: true }), tugma('To‘plamni ochish', { tur: 'oq', kichik: true, href: '/jonli/yangi?toplam=' + G.saq }))),
      G.L.length > 0 && [
        h('h2.h2', 'Ko‘rib chiqing'),
        h('ol.as-royxat', G.L.map(karta)),
        h(
          'div.as-savol',
          h('div.as-ikki', tanlov, !G.id && h('input.kiritma', { value: G.nom, maxlength: 80, placeholder: 'To‘plam nomi', 'aria-label': 'To‘plam nomi', oninput: e => ((G.nom = e.target.value), esla()) })),
          tugma(n ? n + ' ta savolni saqlash' : 'Saqlash', { ikonka: 'tasdiq', keng: true, disabled: !n, onclick: saqla }),
        ),
      ],
    );
  };
  chiz();
  return {
    title: 'AI savol yaratadi',
    desc: 'Mavzu, matn, fayl yoki lex.uz moddasidan test savollari.',
    node: h('div.sahifa', bosh, h('form.g-forma', { onsubmit: yubor }, M.node, soni, holat, tuz), natija),
  };
}
