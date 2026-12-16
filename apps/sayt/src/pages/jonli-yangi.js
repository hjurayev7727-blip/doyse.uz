// N-tur / B-tur (14.12), 16.12 — bitta «Yaratish» yo'li: Savollar → Qanday o'tkazamiz → O'yin → Tekshiruv → Boshlash.
// Savollar: mavzulardan (tayyor bank) va/yoki «O'zim yozaman»; o'z savollari to'plam bo'lib saqlanadi (web.toplam.save) va boshqa o'yinda qayta ishlatiladi.
// Havola: ?toplam=<id> — saqlangan to'plam, &qadam=5 — to'g'ri «Boshlash»ga, ?rj, ?set — oldindan tanlov.
// Server: web.live.new { gids, gid, sc, qs, faqatOz, qt, o } yoki zanjir { chain, sets, teams }.
import './jonli-yangi.css';
import './studiya.css';
import { h, mount } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, tugma, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { TALAB, TAYYOR } from '../oyin/mexanika.js';
import { mosSavol, oyBelgi, oyNomi, oyOch, oyRasm, oyYoz, oyinNomi, tekshir } from '../core/darsQurish.js';
import { savolYozish } from './savol-yozish.js';
import { belgiQator, belgilar, BIRGA_OY, DOSKA_OY, oyKartalar, tp, tpXato } from './toplam.js';
import { MEX_SAHNA } from './doska-sahna.js';
import { KUYLAR, musiqa, qoshiqlarYukla } from '../core/ovoz.js';
import { bayrammi } from '../core/bayram.js';
import { TEMALAR, temaNamuna, ozFon, ozFonSaqla, rasmKichrayt, shablonlar, shablonSaqla, shablonOchir, oxirgi, oxirgiSaqla } from './doska-tema.js';

const YOL = [{ nom: 'Studiya', url: '/studiya' }];
const QADAM = ['Savollar', 'Qanday o‘tkazamiz', 'O‘yin', 'Tekshiruv', 'Boshlash'];
const XATO = { type: 'Savollar yetarli emas: mavzu tanlang yoki savol yozing.', busy: 'Bu guruhda boshqa jonli o‘yin ochiq.', role: 'Bu guruhga xona ochish huquqingiz yo‘q.', slow: 'Biroz kuting va qayta urinib ko‘ring.' };
const xm = e => XATO[e] || xatoMatni(e);

// Rejimlar (N14, N21, B3, zanjir)
export const REJIMLAR = [
  ['oddiy', 'Birga', 'Hamma bir savolga', 'odamlar'],
  ['self', 'O‘z tezligida', 'Har kim o‘zi, poyga doskada', 'olov'],
  ['tx', 'Savol taxtasi', 'Mavzu × ball katakchalari', 'grafik'],
  ['dg', 'Dars doskasi', 'G‘ildirak, katak, quti...', 'kubok'],
  ['zanjir', 'O‘yinlar zanjiri', 'Bir nechta o‘yin ketma-ket', 'oyinlar'],
];
const VAQTLAR = [0, 10, 20, 30, 60];
const STANDART = { rj: 'oddiy', tm: 20, tema: 'doyse', pt: 1, tz: 1, sr: 0, lb: 1, ism: 'haq', late: 1, tel: 1, pu: 1, jam: 0, hk: 0, hodisa: 1, tel0: 0, mus: 'kutish', mk: '', mv: 10, sc: 'quiz', g: '', zanjir: 'Avto', zjam: 0 };

export default async function jonliYangi() {
  const nom = 'Yaratish';
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak(nom)) };
  const [L, qoshiqlar] = await Promise.all([apiGet('oyinlar', {}, { ttl: 3600_000 }).then(r => r.list || []), qoshiqlarYukla()]);
  let qoshiq = qoshiqlar;
  const MAV = new Map();
  for (const g of L) {
    const k = g.fan + '-' + g.t;
    if (!MAV.has(k)) MAV.set(k, { id: k, nom: g.title, fan: g.fan, tur: new Set() });
    MAV.get(k).tur.add(g.type);
  }
  const mavzular = [...MAV.values()].filter(m => m.tur.has('quiz'));
  const q = new URLSearchParams(location.search);
  // Y15/Y12 (15.12): mavsumda Yangi yil temasi va kuyi standart; mavsumdan oldingi tanlov ularni bosib ketmaydi
  const ox = oxirgi() || {};
  const bay = bayrammi();
  const st = { ...STANDART, ...(bay ? { tema: 'yangiyil', mus: 'yangiyil' } : {}), ...ox, ...(bay && !ox.bay ? { tema: 'yangiyil', mus: 'yangiyil' } : {}) };
  if (q.get('rj')) st.rj = q.get('rj');
  const ol = q.get('toplam') ? await tp('ol', { id: q.get('toplam') }) : {};
  if (ol.err) xabarnoma(tpXato(ol.err), 'xato');
  const T = ol.t || { id: '', nm: '', qs: [], sets: [], oy: '' }; // ochilgan to'plam
  if (T.oy) Object.assign(st, oyOch(T.oy));
  if (st.rj === 'zanjir' && !TAYYOR[st.zanjir]) st.zanjir = 'Avto';
  const tanlangan = new Set([...T.sets, ...(q.get('set') || '').split(',')].filter(x => MAV.has(x)));
  const fon = ozFon();
  const ildiz = h('div.sahifa.jy');
  const xabar = h('div.jy-xabar', { role: 'status' });

  /* ---------- 1. Savollar ---------- */
  const royxat = h('div.jy-mavzular');
  const qidir = h('input.kiritma', { type: 'search', placeholder: 'Mavzu yoki fan', 'aria-label': 'Mavzu qidirish', oninput: () => chizM() });
  const hisob = h('span.jy-hisob');
  function chizM() {
    const s = qidir.value.trim().toLowerCase();
    const ko = mavzular.filter(m => !s || m.nom.toLowerCase().includes(s) || m.fan.includes(s)).slice(0, 60);
    ko.sort((a, b) => tanlangan.has(b.id) - tanlangan.has(a.id));
    mount(
      royxat,
      ko.map(m =>
        h(
          'button.jy-mavzu' + (tanlangan.has(m.id) ? '.on' : ''),
          { type: 'button', 'aria-pressed': String(tanlangan.has(m.id)), onclick: () => (tanlangan.has(m.id) ? tanlangan.delete(m.id) : tanlangan.size < 5 && tanlangan.add(m.id), chizM()) },
          h('b', m.nom),
          h('small', m.fan.toUpperCase()),
        ),
      ),
    );
    hisob.textContent = tanlangan.size + '/5';
    chizJami();
  }
  const ozSavol = savolYozish({ saqlangan: T.qs, ozgar: () => chizJami() });
  const nomi = h('input.kiritma.jy-nomi', { value: T.nm, maxlength: 80, placeholder: 'To‘plam nomi', 'aria-label': 'To‘plam nomi' });
  const jami = h('span.jy-jami');
  function chizJami() {
    const n = ozSavol.tayyor().length;
    jami.textContent = (tanlangan.size ? tanlangan.size + ' mavzu' : '') + (tanlangan.size && n ? ' + ' : '') + (n ? n + ' savol' : '') || 'Savol tanlanmagan';
  }
  const savolBolim = h(
    'section.jy-bolim',
    h('header.jy-bolim__bosh', h('h2', 'Savollar'), jami),
    nomi,
    h('div.jy-ikki', h('div', h('div.jy-qator', ikon('qidiruv', { o: 18 }), qidir, hisob), royxat), h('div', h('h3.jy-kichik-s', ikon('qalam', { o: 18 }), 'O‘zim yozaman'), ozSavol.node)),
  );

  /* ---------- 2. Rejim ---------- */
  const rejimQator = h('div.jy-rejimlar', { role: 'radiogroup', 'aria-label': 'O‘yin rejimi' });
  const chizR = () => {
    mount(
      rejimQator,
      REJIMLAR.map(([k, n, iz, ik]) => h('button.jy-rejim' + (st.rj === k ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': String(st.rj === k), onclick: () => ((st.rj = k), chizR(), chizO(), chizKop()) }, h('i.jy-rejim__ik', ikon(ik, { o: 28 })), h('b', n), h('small', iz))),
    );
  };

  /* ---------- 3. O'yin: rejimga mos kartalar (vaqt, o'yinchilar, telefon belgisi bilan) ---------- */
  const oyinJoy = h('div');
  const savolSoni = () => (st.mk === 'q' ? st.mv : Math.min(40, ozSavol.tayyor().filter(x => mosSavol(x, st.rj)).length + (tanlangan.size ? 10 : 0)) || 10);
  const zanjirSoni = k => TAYYOR[k].reduce((a, x) => a + TALAB[x][1], 0);
  function chizO() {
    const oy = oyYoz(st);
    const tanla = y => (Object.assign(st, oyOch(y)), chizKop());
    if (st.rj === 'dg') return mount(oyinJoy, oyKartalar(DOSKA_OY, oy, savolSoni(), tanla));
    if (st.rj === 'oddiy') return mount(oyinJoy, oyKartalar(BIRGA_OY, oy, savolSoni(), tanla));
    if (st.rj === 'zanjir')
      return mount(
        oyinJoy,
        h(
          'div.g-format',
          { role: 'radiogroup', 'aria-label': 'Zanjir to‘plami' },
          ...Object.entries(TAYYOR).map(([k, v]) => h('label.g-variant', h('input', { type: 'radio', name: 'zn', value: k, checked: st.zanjir === k, onchange: () => (st.zanjir = k) }), h('span', h('strong', k), h('small', v.map(oyinNomi).join(', ')), belgilar('zn:' + k, zanjirSoni(k))))),
        ),
      );
    mount(oyinJoy, h('div.jy-tanlov', h('img', { src: oyRasm(oy), alt: '', width: 160, height: 90 }), h('div', h('strong', oyNomi(oy)), h('p.kichik', REJIMLAR.find(x => x[0] === st.rj)?.[2]), belgilar(oy, savolSoni()))));
  }

  /* ---------- Vaqt + tema ---------- */
  const vaqtQator = h('div.jy-chiplar', { role: 'radiogroup', 'aria-label': 'Savol vaqti' });
  const ozVaqt = h('input.kiritma.jy-son', { type: 'number', min: 5, max: 240, placeholder: 's', 'aria-label': 'O‘z vaqtingiz (5-240 soniya)', onchange: e => ((st.tm = Math.min(240, Math.max(5, Number(e.target.value) || 20))), chizV()) });
  const chizV = () => {
    mount(vaqtQator, VAQTLAR.map(t => h('button.jy-chip' + (st.tm === t ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': String(st.tm === t), onclick: () => ((st.tm = t), chizV()) }, t ? t + ' s' : '∞')), ozVaqt);
    ozVaqt.value = VAQTLAR.includes(st.tm) ? '' : st.tm;
  };
  const temaQator = h('div.jy-temalar', { role: 'radiogroup', 'aria-label': 'Tema' });
  const chizT = () =>
    mount(
      temaQator,
      Object.keys(TEMALAR).map(k => {
        const t = temaNamuna(k);
        return h('button.jy-tema' + (st.tema === k ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': String(st.tema === k), title: t.nom, style: `--f:${t.fon};--y:${t.yuza};--u:${t.urg}`, onclick: () => ((st.tema = k), chizT()) }, h('i', t.J.map(c => h('em', { style: 'background:' + c }))), h('small', t.nom));
      }),
    );

  /* ---------- Ko'proq sozlama ---------- */
  const kop = h('div.jy-kop__ich');
  // 15.12 (Sultan): admin qo'shiq yuklaydi (mp3 / m4a / ogg, 15 MB gacha) — hamma ustozning «Musiqa» ro'yxatiga qo'shiladi
  const qoshiqAdmin = () => {
    const holat = h('small.jy-qoshiq__holat');
    const yukla = async fayllar => {
      for (const f of fayllar) {
        if (f.size > 15 << 20) {
          holat.textContent = f.name + ': 15 MB dan katta';
          continue;
        }
        holat.textContent = 'Yuklanmoqda: ' + f.name;
        const nomi = f.name.replace(/\.[^.]+$/, '').slice(0, 80);
        const r = await fetch('/api/mus/up', { method: 'POST', headers: { 'x-token': S.token || '', 'x-nom': encodeURIComponent(nomi), 'x-umumiy': '1' }, body: f, credentials: 'same-origin' })
          .then(x => x.json())
          .catch(() => ({ err: 'net' }));
        if (r.err) {
          holat.textContent = f.name + ': ' + (r.err === 'type' ? 'faqat mp3, m4a yoki ogg' : xm(r.err));
          continue;
        }
        st.mus = 'u-' + r.k.split('.')[0];
      }
      qoshiq = await qoshiqlarYukla(true);
      chizKop();
    };
    const inp = h('input', { type: 'file', accept: 'audio/mpeg,audio/mp4,audio/ogg,.mp3,.m4a,.ogg', multiple: true, hidden: true, onchange: e => yukla([...e.target.files]) });
    const ochir = async k => {
      const r = await api('web.musiqa', { token: S.token, del: k });
      if (r.err) return void (holat.textContent = xm(r.err));
      if (st.mus === 'u-' + k.split('.')[0]) st.mus = 'kutish';
      qoshiq = await qoshiqlarYukla(true);
      chizKop();
    };
    return h(
      'div.jy-qoshiq',
      h('b', 'Qo‘shiqlar (admin)'),
      h('button.jy-tinglash', { type: 'button', onclick: () => inp.click() }, ikon('plus', { o: 16 }), 'Qo‘shiq yuklash'),
      inp,
      holat,
      qoshiq.length ? h('ul.jy-qoshiq__royxat', qoshiq.map(x => h('li', h('span', '♪ ' + x.n), h('button', { type: 'button', 'aria-label': 'O‘chirish', title: 'O‘chirish', onclick: () => ochir(x.k) }, ikon('yop', { o: 14 }))))) : h('small', 'Hali qo‘shiq yo‘q. mp3 faylni yuklang — u hamma ustozning «Musiqa» ro‘yxatida chiqadi.'),
    );
  };
  const tanla = (nomi, k, variantlar) => h('label.jy-maydon', h('span', nomi), h('select.kiritma', { onchange: e => ((st[k] = isNaN(+e.target.value) || e.target.value === '' ? e.target.value : +e.target.value), k === 'sc' && chizO(), chizKop()) }, variantlar.map(([v, n]) => h('option', { value: v, selected: String(st[k]) === String(v) }, n))));
  const almash = (nomi, k, izoh) => h('label.jy-almash', h('input', { type: 'checkbox', role: 'switch', checked: !!st[k], onchange: e => (st[k] = e.target.checked ? 1 : 0) }), h('span', h('b', nomi), izoh && h('small', izoh)));
  function chizKop() {
    const zanjir = st.rj === 'zanjir';
    const savolli = !zanjir;
    mount(
      kop,
      savolli &&
        h(
          'div.jy-guruh',
          h('h3', ikon('tanga', { o: 18 }), 'Ball'),
          tanla('Ball', 'pt', [
            [1, 'Oddiy'],
            [2, 'Ikki baravar'],
            [0, 'Ballsiz (mashq)'],
          ]),
          almash('Tezlik bonusi', 'tz', 'Tezroq — ko‘proq ball'),
          almash('Seriya bonusi', 'sr', 'Ketma-ket to‘g‘ri — +100…+500'),
          almash('Kuchaytirgichlar', 'pu', '50/50, ×2, 2-imkon'),
        ),
      savolli &&
        h(
          'div.jy-guruh',
          h('h3', ikon('kubok', { o: 18 }), 'Maqsad'),
          tanla('O‘yin tugaydi', 'mk', [
            ['', 'Savollar tugaganda'],
            ['q', 'N ta savoldan keyin'],
            ['t', 'N daqiqadan keyin'],
            ['s', 'Kimdir N ballga yetganda'],
          ]),
          st.mk && h('label.jy-maydon', h('span', st.mk === 'q' ? 'Savollar' : st.mk === 't' ? 'Daqiqa' : 'Ball'), h('input.kiritma', { type: 'number', value: st.mv, min: 1, oninput: e => (st.mv = Number(e.target.value)) })),
          tanla('To‘liq reyting', 'lb', [
            [1, 'Har savoldan keyin'],
            [2, 'Har 2 savolda'],
            [3, 'Har 3 savolda'],
            [5, 'Har 5 savolda'],
            [0, 'Faqat oxirida'],
          ]),
        ),
      h(
        'div.jy-guruh',
        h('h3', ikon('odamlar', { o: 18 }), 'O‘yinchilar'),
        savolli &&
          tanla('Ismlar', 'ism', [
            ['haq', 'Haqiqiy ism'],
            ['laqab', 'Kulgili laqab'],
          ]),
        savolli && almash('Kech qo‘shilish', 'late', 'O‘yin boshlangach ham kirish'),
        savolli && almash('Telefonda savol matni', 'tel', 'O‘chirsangiz — faqat doskada'),
        savolli &&
          tanla('Jamoalar', 'jam', [
            [0, 'Har kim o‘zi'],
            [2, '2 jamoa'],
            [3, '3 jamoa'],
            [4, '4 jamoa'],
          ]),
        savolli && st.jam > 0 && almash('Jamoa hamkorligi', 'hk', 'Variantlar jamoa a’zolariga bo‘linadi'),
        zanjir &&
          tanla('Jamoalar', 'zjam', [
            [0, 'Har kim o‘zi'],
            [2, '2 jamoa'],
            [4, '4 jamoa'],
          ]),
        st.rj === 'dg' && almash('Faqat doska', 'tel0', 'Telefonsiz: ustoz doskada belgilaydi'),
        st.rj === 'dg' && almash('Tasodifiy hodisa kartalari', 'hodisa', '«Ikki baravar», «Almashish»...'),
      ),
      h(
        'div.jy-guruh',
        h('h3', ikon('naushnik', { o: 18 }), 'Ko‘rinish va ovoz'),
        tanla('Musiqa', 'mus', Object.entries(KUYLAR)),
        h('button.jy-tinglash', { type: 'button', onclick: () => musiqa(st.mus || null) }, ikon('naushnik', { o: 16 }), 'Tinglash'),
        h('button.jy-tinglash', { type: 'button', onclick: () => musiqa(null) }, 'To‘xtatish'),
        S.rol === 'admin' && qoshiqAdmin(),
        savolli &&
          st.rj === 'oddiy' &&
          tanla(
            'Doska sahnasi',
            'sc',
            Object.entries(MEX_SAHNA).map(([k, x]) => [k, x.nom]),
          ),
        fonBolim(),
      ),
    );
  }
  // N16: o'z foni — Premium
  function fonBolim() {
    const prem = S.premium || S.vip || S.ustoz;
    if (!prem) return h('p.jy-izoh', ikon('qulf', { o: 16 }), 'O‘z fon rasmi va rangi — Premium');
    const yuk = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => {
      const f = e.target.files[0];
      if (!f) return;
      fon.rasm = await rasmKichrayt(f);
      if (!ozFonSaqla(fon)) mount(xabar, h('p.imt-ogoh', 'Rasm juda katta.'));
      chizKop();
    } });
    return h(
      'div.jy-fon',
      h('label.jy-maydon', h('span', 'Fon rangi'), h('input', { type: 'color', value: fon.rang || '#fbf6ea', oninput: e => ((fon.rang = e.target.value), ozFonSaqla(fon)) })),
      h('button.jy-tinglash', { type: 'button', onclick: () => yuk.click() }, ikon('plus', { o: 16 }), fon.rasm ? 'Rasmni almashtirish' : 'Fon rasmi'),
      (fon.rasm || fon.rang) && h('button.jy-tinglash', { type: 'button', onclick: () => (delete fon.rasm, delete fon.rang, ozFonSaqla(fon), chizKop()) }, 'Tozalash'),
      yuk,
    );
  }

  /* ---------- Shablonlar (N19) ---------- */
  const shQator = h('div.jy-shablonlar');
  const chizSh = () =>
    mount(
      shQator,
      shablonlar().map(x => h('span.jy-sh', h('button', { type: 'button', onclick: () => (Object.assign(st, STANDART, x.o), hammasi()) }, ikon('qosh', { o: 16 }), x.nom), h('button.jy-x', { type: 'button', 'aria-label': x.nom + ' shablonini o‘chirish', onclick: () => (shablonOchir(x.nom), chizSh()) }, ikon('yop', { o: 14 })))),
      h('form.jy-sh-saqla', { onsubmit: e => {
        e.preventDefault();
        const n = e.target.nom.value.trim();
        if (n) (shablonSaqla(n, { ...st }), chizSh());
      } }, h('input.kiritma', { name: 'nom', maxlength: 30, placeholder: 'Shablon nomi', 'aria-label': 'Shablon nomi' }), h('button', { type: 'submit' }, ikon('plus', { o: 16 }), 'Saqlash')),
    );

  const hammasi = () => (chizR(), chizO(), chizV(), chizT(), chizKop(), chizSh());

  /* ---------- 4. Tekshiruv ---------- */
  const tekJoy = h('div.jy-tek');
  // o'yin va savollar bir-biriga mosligi — savolning o'zidagi xatolardan alohida (tekshir)
  function moslik() {
    const Q = ozSavol.tayyor();
    const mos = Q.filter(x => mosSavol(x, st.rj)).length;
    if (!Q.length && !tanlangan.size) return [{ ogir: 1, matn: 'Mavzu tanlang yoki savol yozing', q: 1 }];
    if (st.rj === 'zanjir' && !tanlangan.size) return [{ ogir: 1, matn: 'O‘yinlar zanjiri uchun tayyor mavzu tanlang', q: 1 }];
    if (!tanlangan.size && mos < (st.rj === 'tx' ? 2 : 1)) return [{ ogir: 1, matn: 'Bu o‘yinga mos savol yetarli emas', q: 2 }];
    return mos < Q.length ? [{ ogir: 0, matn: Q.length - mos + ' ta savolingiz «' + oyNomi(oyYoz(st)) + '»da chiqmaydi', q: 2 }] : [];
  }
  const muammolar = () => [...tekshir(ozSavol.tayyor({ qoralama: 1 })), ...moslik()];
  const togrila = m => {
    korsat(m.q || 1);
    if (m.i != null) ozSavol.korsat(m.i);
  };
  function chizTek() {
    const M = muammolar();
    mount(
      tekJoy,
      M.length
        ? h('ul.jy-muammo', M.map(m => h('li' + (m.ogir ? '.ogir' : ''), ikon(m.ogir ? 'yop' : 'yordam', { o: 20 }), h('span', m.i != null && h('b', m.i + 1 + '-savol. '), m.matn), tugma('Tuzatish', { tur: 'oq', kichik: true, onclick: () => togrila(m) }))))
        : h('p.jy-tayyor', ikon('tasdiq', { o: 24 }), 'Hammasi tayyor'),
    );
    return M.some(m => m.ogir);
  }

  /* ---------- To'plamni saqlash ---------- */
  let oxirgiNusxa = T.id ? nusxaKalit() : '';
  function nusxaKalit() {
    return JSON.stringify([nomi.value.trim(), ozSavol.tayyor(), [...tanlangan], oyYoz(st)]);
  }
  // faqat mavzu tanlangan tezkor o'yin to'plam bo'lib yig'ilib qolmasin: o'z savoli, nomi yoki ochilgan to'plam bo'lsa saqlanadi
  async function saqla1(majbur) {
    const qs = ozSavol.tayyor();
    const sets = [...tanlangan];
    if (!majbur && !qs.length && !T.id && !nomi.value.trim()) return true;
    if (!qs.length && !sets.length) return true;
    const k = nusxaKalit();
    if (T.id && k === oxirgiNusxa) return true;
    const nm = nomi.value.trim() || MAV.get(sets[0])?.nom || qs[0]?.q.slice(0, 60) || '';
    const r = await tp('save', { t: { id: T.id || undefined, nm, qs, sets, oy: oyYoz(st) } });
    if (!r.ok) return (mount(xabar, h('p.imt-ogoh', 'To‘plam saqlanmadi: ' + tpXato(r.err))), false);
    T.id = r.t.id;
    nomi.value ||= r.t.nm;
    oxirgiNusxa = nusxaKalit();
    if (location.pathname === '/jonli/yangi') history.replaceState(history.state, '', '/jonli/yangi?toplam=' + T.id); // sahifa yangilansa shu to'plam ochiladi
    return true;
  }
  // navbat bilan: qadamlar tez bosilganda yangi to'plam ikki marta yaratilmasin
  let navbat = Promise.resolve();
  const saqla = majbur => (navbat = navbat.then(() => saqla1(majbur)));

  /* ---------- 5. Boshlash ---------- */
  const ochish = async e => {
    const b = e.currentTarget;
    b.disabled = true;
    await saqla(); // saqlanmasa ham (tarmoq, joy) dars to'xtamasin — xato matni ekranda qoladi
    const qs = ozSavol.tayyor().filter(x => mosSavol(x, st.rj));
    const sets = [...tanlangan];
    let body;
    if (st.rj === 'zanjir') body = { chain: TAYYOR[st.zanjir].map(k => ({ k, n: TALAB[k][1] })), sets, teams: st.zjam || undefined };
    else {
      const o = { tm: st.tm, pt: st.pt, tz: st.tz, sr: st.sr, lb: st.lb, ism: st.ism, late: st.late, tel: st.tel, pu: st.pu, jam: st.jam, hk: st.hk, rj: st.rj, hodisa: st.hodisa, tel0: st.tel0, tema: st.tema, mus: st.mus, ...(st.mk ? { mk: st.mk, mv: st.mv } : {}) };
      body = { ...(sets.length ? { gids: sets.map(s => s + '-quiz'), gid: sets[0] + '-quiz' } : {}), sc: st.sc, qs, faqatOz: !sets.length, ...(st.rj === 'dg' && st.g ? { dgs: { g: st.g } } : {}), ...(T.id ? { title: nomi.value.trim() } : {}), o };
    }
    const r = await api('web.live.new', { token: S.token, stok: S.stok, ...body });
    b.disabled = false;
    if (r.err) return mount(xabar, h('p.imt-ogoh', xm(r.err)));
    oxirgiSaqla({ ...st, bay: bayrammi() ? 1 : 0 });
    bor('/doska/' + r.code);
  };
  // shu to'plam boshqa joyda: dars bosqichi (drs_) yoki havolali o'yin (ug_) — mavjud saqlagichlar, yangi nusxa yozilmaydi
  const darsga = async e => {
    const b = e.currentTarget;
    b.disabled = true;
    const qs = ozSavol.tayyor().filter(x => mosSavol(x, st.rj === 'dg' ? 'dg' : 'oddiy'));
    const set = [...tanlangan][0] || '';
    const n = Math.min(30, qs.length || 10);
    const sg = st.rj === 'dg' ? { t: 'doska', g: st.g || 'omad', n } : { t: 'zanjir', k: st.rj === 'oddiy' && BIRGA_OY.includes('sc:' + st.sc) ? st.sc : 'quiz', n };
    const r = await api('web.dars.save', { token: S.token, les: { nm: nomi.value.trim() || MAV.get(set)?.nom || 'Yangi dars', set, qs, sg: [{ ...sg, name: oyNomi(sg.g ? 'dg:' + sg.g : 'sc:' + sg.k) }] } });
    b.disabled = false;
    if (!r.ok) return mount(xabar, h('p.imt-ogoh', 'Dars saqlanmadi: ' + xatoMatni(r.err)));
    bor('/studiya/dars/' + r.les.id);
  };
  const boshJoy = h('div.jy-boshlash');
  function chizBosh() {
    const oy = oyYoz(st);
    const n = st.rj === 'zanjir' ? zanjirSoni(st.zanjir) : savolSoni();
    const testBor = ozSavol.tayyor().some(x => x.tur === 'test' || x.tur === 'tf');
    mount(
      boshJoy,
      h('div.jy-tanlov', h('img', { src: oyRasm(oy), alt: '', width: 160, height: 90 }), h('div', h('strong', oyNomi(oy)), h('p.kichik', [nomi.value.trim(), jami.textContent].filter(Boolean).join(' · ')), belgiQator(oyBelgi(oy, n)))),
      h(
        'div.jy-yana',
        tugma('Dars qilish', { tur: 'oq', ikonka: 'dars', onclick: darsga }),
        testBor && tugma('Havola bilan ulashish', { tur: 'oq', ikonka: 'ulash', onclick: async () => (await saqla(true)) && bor('/studiya/yarat?toplam=' + T.id) }),
      ),
    );
  }

  /* ---------- Qadamlar ---------- */
  let qadam = 1;
  const bolim = (nomi2, ...ichi) => h('section.jy-bolim', h('header.jy-bolim__bosh', h('h2', nomi2)), ...ichi);
  const sahnalar = [
    [savolBolim],
    [bolim(QADAM[1], rejimQator)],
    [shQator, bolim(QADAM[2], oyinJoy), bolim('Vaqt va ko‘rinish', h('div.jy-qator', ikon('soat', { o: 20 }), vaqtQator), temaQator), h('details.jy-kop', h('summary', ikon('sozlama', { o: 20 }), 'Ko‘proq sozlama'), kop)],
    [bolim(QADAM[3], tekJoy)],
    [bolim(QADAM[4], boshJoy)],
  ].map(x => h('div', { hidden: true }, x));
  const qadamlar = h('ol.yr-qadamlar.jy-qadamlar');
  const pastki = h('div.jy-pastki');
  function korsat(n) {
    const ogir = n > 3 && chizTek();
    if (n === 5 && ogir) n = 4;
    qadam = n;
    if (n === 3) chizO();
    if (n === 5) chizBosh();
    mount(xabar);
    sahnalar.forEach((x, i) => (x.hidden = i + 1 !== n));
    mount(qadamlar, QADAM.map((x, i) => h('li', { class: i + 1 === n ? 'faol' : i + 1 < n ? 'tayyor' : '' }, h('button', { type: 'button', 'aria-current': i + 1 === n ? 'step' : null, onclick: () => ot(i + 1) }, h('span', String(i + 1)), x))));
    mount(
      pastki,
      n > 1 && tugma('Orqaga', { tur: 'oq', onclick: () => ot(n - 1) }),
      n < 5 ? tugma('Davom etish', { ikonka: 'strelka', disabled: n === 4 && ogir, onclick: () => ot(n + 1) }) : tugma('Boshlash', { onclick: ochish, ikonka: 'oyinlar' }),
    );
  }
  async function ot(n) {
    korsat(n);
    scrollTo({ top: 0 });
    await saqla();
  }

  hammasi();
  chizM();
  korsat(Math.min(5, Math.max(1, Number(q.get('qadam')) || 1)));
  mount(ildiz, sarlavha({ yol: YOL, nom }), qadamlar, ...sahnalar, xabar, pastki);
  return { title: nom, node: ildiz };
}
