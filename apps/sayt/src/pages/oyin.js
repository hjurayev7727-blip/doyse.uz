// O'yin o'ynash — yangi dvigatel (11.12.2026; eski #/o/<id> va #/kashf o'rniga). Sahifa v21-A, o'yin maydoni yorqin (X2).
// /oyin/<mexanika> yoki /oyin/<fan-mavzu[-tur]>; ?k=quiz,race — zanjir, ?set=jh-m03 — mavzu. Server o'zgarmaydi:
// ma'lumot GET /api?action=oyin (quiz/xotira/tasnif), /soz/<fan>.json (atamalar), oyin3.ord; kunlik limit web.play; natija web.result.
import './imtihon.css';
import './oyin.css';
import { h, mount } from '../core/dom.js';
import { api, apiGet, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { oyinSonLimit } from '../core/tarif-son.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishUrl, bosh, tugma, xabarnoma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { MEXANIKA } from '../data/katalog.js';
import { MEX, TALAB, TAYYOR } from '../oyin/mexanika.js';
import { oyinIchi, SAHNA_FON } from './doska-oyinjavob.js';

const YOL = [{ nom: "O'yinlar", url: '/oyinlar' }];
const mex = k => MEXANIKA.find(x => x.id === k);
const getJ = u =>
  fetch(u)
    .then(r => r.json())
    .catch(() => null);
const SOZ_FAN = { jh: 1, dhn: 1 };
const aralash = a => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
/** S34 (12.12): yakka o'yin rekordi (shu qurilmada). */
export const rekord = k => Number(localStorage.getItem('dy_rek_' + k) || 0);

export default async function oyin({ p, query }) {
  const id = String(p.id || '');
  const [F, L] = await Promise.all([fanlar().catch(() => ({ fans: [] })), apiGet('oyinlar', {}, { ttl: 3600_000 })]);
  const list = L.list || [];
  // mavzular: fan-t → { fan, t, nom, tur: Set }
  const MAV = new Map();
  for (const g of list) {
    const k = g.fan + '-' + g.t;
    if (!MAV.has(k)) MAV.set(k, { id: k, fan: g.fan, t: g.t, nom: g.title, tur: new Set() });
    MAV.get(k).tur.add(g.type);
  }
  const fanN = new Map((F.fans || []).map(f => [f.id, f.n || f.nom || f.id]));
  let zanjir = (query.get('k') || '').split(',').filter(k => MEX[k]);
  let setId = query.get('set') || '';
  let gid = ''; // katalog to'plami (ustoz topshirig'i): natija shu id bilan yoziladi
  if (MEX[id]) zanjir = zanjir.length ? zanjir : [id];
  else if (id) {
    const m = /^([a-z]+-[a-z0-9_]+?)(?:-(quiz|tasnif|xotira))?$/.exec(id);
    if (m && MAV.has(m[1])) {
      setId = m[1];
      if (m[2]) gid = id;
      if (!zanjir.length) zanjir = m[2] === 'xotira' ? ['xot'] : m[2] === 'tasnif' ? ['tas'] : ['quiz'];
    } else return (await import('./topilmadi.js')).default();
  }
  if (!zanjir.length) zanjir = ['quiz'];
  const nom = zanjir.length === 1 ? mex(zanjir[0])?.nom || "O'yin" : "O'yinlar zanjiri";
  // 18.12 (Sultan): O'yinlar sahifasidan — ?n= (savollar soni), ?aralash=<fan> (mavzusiz: butun fandan aralash)
  // 18.12 14:39: tarif chegarasi (VIP — cheksiz, Premium 20, bepul 10) — havola qo'lda o'zgartirilsa ham
  const son = Number(query.get('n')) >= 1 ? Math.min(oyinSonLimit(), Math.round(Number(query.get('n')))) : 0;
  const aralashF = query.get('aralash') || '';
  if (aralashF && !setId) setId = [...MAV.keys()].find(k => k.startsWith(aralashF + '-') && MAV.get(k).tur.has('quiz')) || '';
  if (!setId) setId = [...MAV.keys()].find(k => k.startsWith('jh-')) || [...MAV.keys()][0] || '';
  const node = sozlash({ MAV, fanN, zanjir, setId, gid, son, aralashF: aralashF && setId.startsWith(aralashF + '-') ? aralashF : '' });
  // P81 (12.12): mavzu oynasidan yoki yakka o'yindan — zanjir quruvchisiz darhol boshlanadi
  // 15.12: mehmon avval sahifani ko'radi — o'zi boshlanmaydi
  if (query.get('go') === '1' && MAV.has(setId) && kirganmi()) {
    node.classList.add('oy-sozlash--jim');
    requestAnimationFrame(() => node.querySelector('.oy-boshlash .btn')?.click());
    setTimeout(() => node.classList.remove('oy-sozlash--jim'), 2500);
  }
  return { title: nom, node };
}

/* ---------- 1. Sozlash: mavzu + o'yinlar zanjiri ---------- */
function sozlash({ MAV, fanN, zanjir, setId, gid, son = 0, aralashF = '' }) {
  const asl = setId;
  let fan = MAV.get(setId)?.fan || 'jh';
  let tanlangan = [...zanjir];
  const fanlarRoy = [...new Set([...MAV.values()].map(m => m.fan))];
  const fanSel = h(
    'select.kiritma#oy-fan',
    {
      onchange: e => {
        fan = e.target.value;
        mavzuChiz();
      },
    },
    fanlarRoy.map(f => h('option', { value: f, selected: f === fan }, fanN.get(f) || f.toUpperCase())),
  );
  const mavSel = h('select.kiritma#oy-mavzu');
  const mavzuChiz = () => {
    const L = [...MAV.values()].filter(m => m.fan === fan);
    mount(mavSel, L.map(m => h('option', { value: m.id, selected: m.id === setId }, m.nom)));
    if (!L.some(m => m.id === setId)) setId = L[0]?.id || '';
  };
  mavSel.addEventListener('change', e => (setId = e.target.value));
  mavzuChiz();

  const zanjirQ = h('ol.oy-zanjir');
  const panjara = h('div.oy-panjara');
  const chiz = () => {
    mount(
      zanjirQ,
      tanlangan.length
        ? tanlangan.map((k, m) =>
            h(
              'li',
              h('img', { src: mex(k)?.rasm, alt: '', width: 48, height: 48 }),
              h('span', h('strong', mex(k)?.nom), h('small', TALAB[k][1] + ' savol')),
              h('button.oy-olib', { type: 'button', 'aria-label': mex(k)?.nom + ' — olib tashlash', onclick: () => ((tanlangan = tanlangan.filter((_, x) => x !== m)), chiz()) }, ikon('yop', { o: 16 })),
            ),
          )
        : h('li.oy-zanjir__bosh', "Pastdan o'yin qo'shing"),
    );
    mount(
      panjara,
      MEXANIKA.map(o =>
        h(
          'button.oy-karta',
          {
            type: 'button',
            class: tanlangan.includes(o.id) ? 'tanlangan' : '',
            'aria-pressed': tanlangan.includes(o.id) ? 'true' : 'false',
            onclick: () => {
              if (tanlangan.includes(o.id)) tanlangan = tanlangan.filter(x => x !== o.id);
              else if (tanlangan.length < 5) tanlangan = [...tanlangan, o.id];
              chiz();
            },
          },
          h('img', { src: o.rasm, alt: '', loading: 'lazy', width: 320, height: 200 }),
          h('span.oy-karta__matn', h('strong', o.nom), h('small', o.tavsif)),
          tanlangan.includes(o.id) && h('span.oy-karta__belgi', String(tanlangan.indexOf(o.id) + 1)),
        ),
      ),
    );
  };
  chiz();
  const limit = h('p.kichik');
  if (kirganmi()) api('web.play.home', { token: S.token }).then(r => {
    if (r?.ok) limit.textContent = r.prem ? 'Premium: cheksiz o‘yin' : `Bugun ${r.left} / ${r.max} ta bepul o‘yin zanjiri qoldi`;
  });
  const xabar = h('div');
  return h(
    'div.sahifa.oy-sozlash',
    sarlavha({ yol: YOL, nom: "O'yin tayyorlash", izoh: "Mavzuni tanlang, o'yinlarni zanjirga qo'shing va boshlang" }),
    h(
      'section.karta.oy-qadam',
      h('h2.h3', '1. Mavzu'),
      h('div.oy-ikki', h('label.maydon', h('span', 'Fan'), fanSel), h('label.maydon', h('span', 'Mavzu'), mavSel)),
    ),
    h(
      'section.karta.oy-qadam',
      h('div.oy-qadam__bosh', h('h2.h3', "2. O'yinlar zanjiri"), h('span.kichik', 'Ko‘pi bilan 5 ta')),
      h(
        'div.oy-tayyor',
        h('span.kichik', 'Tayyor to‘plam:'),
        Object.entries(TAYYOR).map(([n, L]) => tugma(n, { tur: 'oq', kichik: true, onclick: () => ((tanlangan = [...L]), chiz()) })),
      ),
      zanjirQ,
      h(
        'div.oy-boshlash',
        limit,
        tugma('Boshlash', {
          ikonka: 'strelka',
          onclick: async () => {
            if (!tanlangan.length) return mount(xabar, xabarnoma("Kamida bitta o'yin tanlang.", 'xato'));
            const ar = aralashF && setId === asl ? aralashF : '';
            const qosh = (son ? '&n=' + son : '') + (ar ? '&aralash=' + ar : '') + (son || ar ? '&go=1' : '');
            const manzil = `/oyin/${tanlangan[0]}?k=${tanlangan.join(',')}&set=${ar ? '' : setId}${qosh}`;
            if (!kirganmi()) return bor(kirishUrl(manzil));
            const r = await api('web.play', { token: S.token });
            if (r?.err === 'limit') return mount(xabar, h('div.oy-limit', xabarnoma('Bugungi bepul o‘yinlar tugadi. Ertaga yana 3 ta, Premium bilan cheksiz.', 'xato'), tugma('Premium olish', { href: '/tariflar' })));
            if (r?.err) return mount(xabar, xabarnoma(xatoMatni(r.err), 'xato'));
            const m = ar ? { id: ar + '-aralash', fan: ar, t: 'aralash', nom: 'Aralash: ' + (fanN.get(ar) || ''), tur: new Set(['quiz']), aralash: true } : { ...MAV.get(setId), gid: setId === asl ? gid : '' };
            history.replaceState(history.state, '', manzil);
            const ildiz = document.querySelector('.oy-sozlash');
            o_ynat(ildiz, { m, MAV, zanjir: tanlangan, son: son ? Object.fromEntries(tanlangan.map(k => [k, son])) : undefined });
          },
        }),
      ),
      xabar,
    ),
    h('section.oy-qadam', h('h2.h3', "Barcha o'yinlar"), panjara),
  );
}

/* ---------- 2. Ma'lumot yuklash (eski load3 bilan bir xil) ---------- */
export async function yukla(m, MAV, zanjir, kerakSon = 0) {
  const kerak = new Set(zanjir.map(k => TALAB[k][0]));
  const D = { q: [], p: [], t: [], w: [], o: [], i: {} };
  const ish = [];
  // 18.12: aralash — butun fanning tasodifiy mavzularidan (kerakli songacha)
  if (m.aralash && kerak.has('q')) {
    const need = kerakSon || zanjir.filter(k => TALAB[k][0] === 'q').reduce((a, k) => a + TALAB[k][1], 0);
    const L = aralash([...MAV.values()].filter(x => x.fan === m.fan && x.tur.has('quiz')));
    for (const x of L) {
      if (D.q.length >= need + 5) break;
      const r = await apiGet('oyin', { id: x.id + '-quiz' }, { ttl: 0 });
      if (r?.items) D.q.push(...r.items);
    }
  } else if (kerak.has('q') && m.tur.has('quiz')) ish.push(apiGet('oyin', { id: m.id + '-quiz' }, { ttl: 0 }).then(r => r?.items && D.q.push(...r.items)));
  if (kerak.has('p') && m.tur.has('xotira')) ish.push(apiGet('oyin', { id: m.id + '-xotira' }, { ttl: 0 }).then(r => r?.pairs && D.p.push(...r.pairs)));
  if (kerak.has('t') && m.tur.has('tasnif')) ish.push(apiGet('oyin', { id: m.id + '-tasnif' }, { ttl: 0 }).then(r => r?.items && D.t.push(r)));
  if (kerak.has('w') && SOZ_FAN[m.fan]) ish.push(getJ('/soz/' + m.fan + '.json').then(r => D.w.push(...((r || {})[m.id] || []).filter(x => /^[a-zʻ‘’']{3,10}$/i.test(String(x.w || ''))))));
  if (kerak.has('o') && m.fan === 'xoh') ish.push(api('oyin3.ord', { fan: m.fan, t: m.t }).then(r => r?.sets && D.o.push(...r.sets)));
  await Promise.all(ish);
  // savol yetmasa — shu fanning boshqa mavzularidan to'ldiriladi
  const nq = zanjir.filter(k => TALAB[k][0] === 'q').reduce((a, k) => a + TALAB[k][1], 0);
  // 18.12 (karta 11): savollar soni tanlangan bo'lsa — faqat shu mavzu savollari (boshqa mavzudan to'ldirilmaydi)
  for (const x of m.aralash || (kerakSon && D.q.length >= 3) ? [] : [...MAV.values()].filter(x => x.fan === m.fan && x.id !== m.id && x.tur.has('quiz'))) {
    if (D.q.length >= nq) break;
    const r = await apiGet('oyin', { id: x.id + '-quiz' }, { ttl: 0 });
    if (r?.items) D.q.push(...r.items);
  }
  const korilgan = new Set();
  // S35 (12.12): har raund yangi aralashma
  D.q = aralash(D.q.filter(x => !korilgan.has(x.q) && korilgan.add(x.q)));
  D.p = aralash(D.p);
  return D;
}

/* ---------- 3. O'ynash: to'liq ekran, zanjir ketma-ket ---------- */
export async function o_ynat(ildiz, { m, MAV, zanjir, D: tayyorD, son, natijada, chiqish = '/oyinlar' }) {
  document.documentElement.classList.add('toliq-ekran');
  const taymerlar = new Set();
  const tozala = () => {
    for (const t of taymerlar) (clearTimeout(t), clearInterval(t));
    taymerlar.clear();
  };
  const maydon = h('div.o-maydon');
  const nuqtalar = h('div.o-nuqtalar');
  const nomEl = h('strong');
  // S34 (12.12): yakka o'yinda 3 ta jon + seriya bonusi + ball; S36: xatolar natijada ko'rsatiladi
  const yakka = !tayyorD && !natijada;
  const H = { jon: 3, seriya: 0, ball: 0, javob: 0, togri: 0, xatolar: [] };
  const hud = h('div.o-hud');
  const hudChiz = () =>
    yakka && mount(hud, h('span.o-hud__jon', { 'aria-label': H.jon + ' ta jon' }, '❤'.repeat(H.jon) + '♡'.repeat(3 - H.jon)), H.seriya > 1 ? h('span.o-hud__seriya', '🔥 ' + H.seriya) : null, h('span.o-hud__ball', H.ball + ' ball'));
  hudChiz();
  const ekran = h(
    'div.o-ekran',
    h('header.o-yuqori', h('button.o-yop', { type: 'button', 'aria-label': "O'yindan chiqish", onclick: () => (tozala(), bor(chiqish)) }, ikon('yop', { o: 20 })), h('div.o-yuqori__nom', nomEl, h('span', m.nom)), hud, nuqtalar),
    maydon,
  );
  mount(ildiz.parentNode, ekran);
  scrollTo({ top: 0 });
  mount(maydon, h('div.o-yuklash', h('div.imt-kutish__aylana'), h('p', 'Savollar tayyorlanmoqda…')));
  const D = tayyorD || (await yukla(m, MAV, zanjir, son ? Math.max(...Object.values(son)) : 0));
  const take = (k, n) => {
    const a = D[k];
    const out = [];
    const kalit = x => JSON.stringify(Array.isArray(x) ? x[0] : x && (x.w || x.q || x[0]) || x);
    const bor_ = new Set();
    // P17 (12.12): savol/atama kam bo'lsa ham bitta raundda takrorlanmasin (glossariyda bir atama 2 marta chiqardi)
    const yagona = k === 'p' || k === 'w';
    for (let j = 0; a.length && j < n && (!yagona || j < a.length); j++) {
      const c = D.i[k] || 0;
      const x = a[c % a.length];
      D.i[k] = c + 1;
      const kk = kalit(x);
      if (yagona && bor_.has(kk)) continue;
      bor_.add(kk);
      out.push(x);
    }
    return out;
  };
  const natija = [];
  let k = 0;
  // P17: bitta o'yinda yolg'iz sariq nuqta chiqmasin — nuqtalar faqat zanjirda (2+ o'yin)
  const nuqtaChiz = () => mount(nuqtalar, zanjir.length < 2 ? [] : zanjir.map((x, j) => h('i', { class: j < k ? 'otdi' : j === k ? 'faol' : '', title: mex(x)?.nom })));
  const keyingi = () => {
    tozala();
    if (k >= zanjir.length) return yakun();
    const key = zanjir[k];
    const o = mex(key);
    nomEl.textContent = o.nom;
    nuqtaChiz();
    const tur = TALAB[key][0];
    let n = son?.[key] || (yakka && zanjir.length === 1 && TALAB[key][0] === 'q' ? 10 : TALAB[key][1]);
    // 18.12: tanlangan son mavzudagi savoldan ko'p bo'lsa — bor savollar (takrorlanmaydi)
    if (yakka && son?.[key] && TALAB[key][0] === 'q' && D.q.length >= 3) n = Math.min(n, D.q.length);
    const yetarli = { q: D.q.length >= 3, p: D.p.length >= 3, t: D.t.length > 0, w: D.w.length > 0, o: D.o.length > 0 }[tur];
    if (!yetarli) {
      natija.push({ key, yoq: 1 });
      k++;
      return keyingi();
    }
    mount(
      maydon,
      h(
        'div.o-tanishuv',
        h('img', { src: o.rasm, alt: '', width: 320, height: 200 }),
        h('span.o-chip', "O'yin ", k + 1, ' / ', zanjir.length, ' · ', n, ' savol'),
        h('h1', o.nom),
        h('p', o.tavsif),
        h('button.o-katta', { type: 'button', onclick: boshla }, 'Boshlash'),
      ),
    );
    let boshlandi = false;
    // S33 (12.12): bitta o'yin — tanishtiruv ekrani va ikkinchi «Boshlash»siz darhol
    if (zanjir.length === 1) return boshla();
    const t = setTimeout(boshla, 3000);
    taymerlar.add(t);
    function boshla() {
      if (boshlandi) return;
      boshlandi = true;
      tozala();
      // 17.12 (23 karta, 2C/18A/19A): O'yinlar bo'limida ham o'yin o'z foni va javob tugmalarida o'z rasmi bilan
      const ich = oyinIchi(key);
      const sahna = h('div.o-sahna-ichi', ich ? { class: 'o-sahna-rasm oj-tel oj-tel--' + ich, style: { '--sahna-fon': 'url("' + SAHNA_FON[ich] + '")' } } : {});
      let tugadi = false;
      mount(maydon, sahna);
      const X = {
        el: sahna,
        later: (fn, ms) => {
          const t2 = setTimeout(() => (taymerlar.delete(t2), ekran.isConnected && fn()), ms);
          taymerlar.add(t2);
        },
        tick: (fn, ms) => {
          const t2 = setInterval(() => (ekran.isConnected ? fn() : clearInterval(t2)), ms);
          taymerlar.add(t2);
        },
        take,
        hit: (g, q) => {
          maydon.classList.remove('o-hit--ok', 'o-hit--xato');
          void maydon.offsetWidth;
          maydon.classList.add(g ? 'o-hit--ok' : 'o-hit--xato');
          if (!yakka || tugadi) return;
          H.javob++;
          if (g) {
            H.togri++;
            H.seriya++;
            H.ball += 100 + 10 * Math.min(H.seriya - 1, 10);
          } else {
            H.seriya = 0;
            H.jon--;
            if (q?.q && H.xatolar.length < 30) H.xatolar.push(q);
          }
          hudChiz();
          // 3 ta jon tugadi — o'yin shu yerda tugaydi
          if (H.jon <= 0) X.later(() => X.fin(H.togri / Math.max(1, H.javob), H.javob), 900);
        },
        fin: (ulush, son) => {
          if (tugadi) return;
          tugadi = true;
          const p = Math.max(0, Math.min(1, ulush || 0));
          const nn = Math.max(1, son || n);
          const ok = Math.round(p * nn);
          natija.push({ key, n: nn, ok });
          if (!tayyorD) api('web.result', { token: S.token, id: 'mix-' + key, fan: m.fan, n: nn, ok });
          k = yakka && H.jon <= 0 ? zanjir.length : k + 1;
          keyingi();
        },
      };
      MEX[key](X, n);
    }
  };
  const yakun = () => {
    tozala();
    document.documentElement.classList.remove('toliq-ekran');
    const ishlangan = natija.filter(x => !x.yoq);
    const jami = ishlangan.reduce((a, x) => a + x.n, 0);
    const ok = ishlangan.reduce((a, x) => a + x.ok, 0);
    const foiz = jami ? Math.round((ok / jami) * 100) : 0;
    if (natijada) natijada(jami, ok);
    else if (m.gid && jami) api('web.result', { token: S.token, id: m.gid, fan: m.fan, n: jami, ok }); // ustoz topshirig'i (gtRecord) va mavzu progressi
    // S36 (12.12): ball, yulduzlar, rekord, xatolar + Yana / Boshqa o'yin / Duel; S37: har xatoda «Xato bor»
    const yulduz = foiz >= 90 ? 3 : foiz >= 70 ? 2 : foiz >= 40 ? 1 : 0;
    const bitta = zanjir.length === 1 ? zanjir[0] : '';
    const ball = yakka ? H.ball : ok * 100;
    const eski = bitta ? rekord(bitta) : 0;
    const yangiRek = yakka && bitta && ball > eski;
    if (yangiRek) localStorage.setItem('dy_rek_' + bitta, String(ball));
    const xatoQator = q =>
      h(
        'li.oy-xato',
        h('div', h('p', q.q), h('p.kichik', 'To‘g‘ri javob: ', h('strong', q.o?.[q.c] ?? ''))),
        h(
          'button.oy-xato__bor',
          {
            type: 'button',
            onclick: async e => {
              const b = e.currentTarget;
              b.disabled = true;
              const r = await api('q.report', { stok: S.stok, token: S.token, id: m.id, q: q.q, txt: 'Savolda xato bor (o‘yin: ' + (mex(bitta)?.nom || m.nom) + ')', mode: 'oyin' });
              b.textContent = r?.ok ? 'Yuborildi ✓' : r?.err === 'limit' ? 'Bugun limit tugadi' : 'Yuborilmadi';
            },
          },
          'Xato bor',
        ),
      );
    mount(
      ekran.parentNode,
      h(
        'div.sahifa.imt-natija.oy-natija',
        h(
          'section.karta.oy-bayram',
          h('div.oy-bayram__yulduz', { 'aria-label': yulduz + ' ta yulduz' }, [0, 1, 2].map(i => h('span', { class: i < yulduz ? 'bor' : '' }, '★'))),
          h('h1.h1', yangiRek ? 'Yangi rekord!' : foiz >= 80 ? 'A’lo natija!' : foiz >= 50 ? 'Yaxshi natija' : 'Yana urinib ko‘ring'),
          h('p.oy-bayram__ball', h('strong', ball), ' ball'),
          h('p.kichik', [ok + ' / ' + jami + ' to‘g‘ri', bitta && eski ? 'Rekord: ' + Math.max(eski, ball) : null, yakka && H.jon <= 0 ? 'Jonlar tugadi' : null].filter(Boolean).join(' · ')),
          zanjir.length > 1 ? h('ul.imt-ball__tur', natija.map(x => h('li', h('span', mex(x.key)?.nom), h('strong', x.yoq ? "ma'lumot yo'q" : x.ok + ' / ' + x.n)))) : null,
          h(
            'div.oy-bayram__amal',
            tugma('Yana', { ikonka: 'strelka', keng: true, onclick: () => bor(location.pathname + location.search, { qayta: true }) }),
            tugma("Boshqa o'yin", { tur: 'oq', href: chiqish }),
            tugma('Duel', { tur: 'oq', href: '/duel' }),
          ),
        ),
        H.xatolar.length ? h('section.karta.oy-xatolar', h('h2.h3', 'Xatolar (' + H.xatolar.length + ')'), h('ul', H.xatolar.map(xatoQator))) : null,
      ),
    );
    scrollTo({ top: 0 });
  };
  if (!D.q.length && !D.p.length && !D.t.length && !D.w.length && !D.o.length) {
    document.documentElement.classList.remove('toliq-ekran');
    return mount(ekran.parentNode, h('div.sahifa', sarlavha({ yol: YOL, nom: m.nom }), bosh({ ikonka: 'oyinlar', nom: 'Savollar topilmadi', matn: "Bu mavzuda o'yin uchun ma'lumot yo'q. Boshqa mavzuni tanlang.", amal: tugma('Boshqa mavzu', { tur: 'oq', onclick: () => bor(location.pathname + location.search, { qayta: true }) }) })));
  }
  keyingi();
}
