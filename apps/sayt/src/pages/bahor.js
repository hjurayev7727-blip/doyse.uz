// 20.12 (Sultan, 42 poll): A+ BAHOR 2027 sotuv voronkasi — /bahor. Doyse ichida (Dars tabi), alohida subdomen emas.
// Ilmoq (60s) → 5 savollik test (9-poll) → Telegram bilan kirish (10) → natija: foiz + zaif mavzular (11) → oqim taklifi.
// Oqim = A+ dagi ochiq guruh, nomida «BAHOR» (A+ admin ochadi, narx variantlari guruhning o'zida: 99 000 / 299 000 / 69 000).
// To'lov — mavjud /dars/yozilish oqimi (Payme yoki karta + chek). Tezlik (Standart/Turbo, 6d–6h) hozircha brauzerda saqlanadi.
import '../styles/bahor.css';
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { kirishUrl } from '../ui/komponent.js';
import { hodisa } from '../core/hodisa.js';

const VAQT = 60;
const ASOSCHI = 100; // 19-poll: birinchi 100 kishiga asoschi narxi
const K_JAVOB = 'dy_bahor_javob';
const K_TEZLIK = 'dy_bahor_tezlik';
const HARF = ['A', 'B', 'C', 'D', 'E'];
const TEZLIK = {
  standart: { nom: 'Standart', izoh: '20 savol + 1 o‘qish · ~30 daqiqa' },
  turbo: { nom: 'Turbo', izoh: '40 savol + 2 o‘qish · ~60 daqiqa' },
};

const som = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const ol = k => {
  try {
    return JSON.parse(sessionStorage.getItem(k) || 'null');
  } catch {
    return null;
  }
};
const saqla = (k, v) => {
  try {
    sessionStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
const tezlikOl = () => {
  try {
    return localStorage.getItem(K_TEZLIK);
  } catch {
    return null;
  }
};

/** Tanlangan tezlikni A+ ga saqlash (Turbo — kurs topshirig'ida 2 barobar savol); kirmagan bo'lsa jim */
const tezlikYubor = t => {
  if (kirganmi()) api('web.aplus', { token: S.token, x: 'dars.tempo', tempo: t }).catch(() => null);
};

/** A+ dagi ochiq BAHOR oqimi (eng yangisi) va asoschi joylari; kirmagan yoki A+ o'chiq bo'lsa — null */
async function oqimOl() {
  if (!kirganmi()) return null;
  const r = await api('web.aplus', { token: S.token, x: 'dars.home' }).catch(() => null);
  if (!r?.ok) return null;
  if (r.student) return { azo: r.student.group };
  const G = (r.join?.status === 'open' ? r.join.groups || [] : []).filter(g => /bahor/i.test(g.name || ''));
  if (!G.length) return { yoq: true, kutish: r.join?.status === 'pending' };
  const g = G.reduce((a, b) => (b.id > a.id ? b : a));
  const band = G.reduce((s, x) => s + (Number(x.members) || 0), 0);
  return { g, asoschiQoldi: Math.max(0, ASOSCHI - band) };
}

export default async function bahor() {
  const joy = h('div.bh');
  const query = new URLSearchParams(location.search);
  hodisa('bahor.viewed', { kirgan: kirganmi() ? 1 : 0 });

  /* ---------- 1. ilmoq ---------- */
  function ilmoq() {
    mount(
      joy,
      h('div.bh-ekran.bh-ilmoq',
        h('span.bh-pill', h('i.bh-nuqta'), 'Bahorgi sertifikat · oqim ochiq'),
        h('h1.bh-h1', 'Sertifikatdan', h('br'), h('em', 'necha ball'), h('br'), 'olasiz?'),
        h('div.bh-katta', '60s'),
        h('p.bh-kichik', '5 savol · natija va sizga mos oqim'),
        h('div.bh-ustoz', h('span.bh-av', 'SJ'), h('span', h('b', 'Sultan Juraev'), h('small', 'Imtihonga o‘zim kirganman'))),
        h('button.bh-cta', { type: 'button', onclick: test }, h('span', 'Testni boshlash', h('small', 'Bepul · 1 daqiqa')), h('span.bh-strelka', '→')),
      ),
    );
  }

  /* ---------- 2. test ---------- */
  async function test(e) {
    if (e?.currentTarget) e.currentTarget.disabled = true;
    const r = await api('web.bahor.test', {}).catch(() => null);
    if (!r?.ok) {
      if (e?.currentTarget) e.currentTarget.disabled = false;
      return mount(joy, h('div.bh-ekran', h('p.bh-kichik', 'Savollarni yuklab bo‘lmadi. Qayta urinib ko‘ring.'), h('button.bh-cta', { type: 'button', onclick: test }, h('span', 'Qayta urinish'), h('span.bh-strelka', '→'))));
    }
    hodisa('bahor.test_start');
    const Q = r.qs;
    const javob = [];
    let i = 0;
    let qoldi = VAQT;
    const soat = h('em', '1:00');
    const tik = setInterval(() => {
      if (!joy.isConnected) return clearInterval(tik); // sahifadan chiqib ketdi
      qoldi--;
      soat.textContent = Math.floor(qoldi / 60) + ':' + String(qoldi % 60).padStart(2, '0');
      if (qoldi <= 0) tugat();
    }, 1000);
    let tugadi = false;
    function tugat() {
      if (tugadi) return;
      tugadi = true;
      clearInterval(tik);
      const res = Q.map((q, k) => ({ t: q.t, nom: r.nom?.[q.t] || '', ok: javob[k] === q.c }));
      saqla(K_JAVOB, { res, ts: Date.now() });
      hodisa('bahor.test_done', { ok: res.filter(x => x.ok).length, n: res.length });
      kirganmi() ? natija() : darvoza();
    }
    function chiz() {
      const q = Q[i];
      mount(
        joy,
        h('div.bh-ekran.bh-test',
          h('div.bh-bar', ...Q.map((_, k) => h('i', { class: k <= i ? 'on' : '' }))),
          h('p.bh-qn', `${i + 1} / ${Q.length}` + (r.nom?.[q.t] ? ' · ' + r.nom[q.t] : '')),
          h('p.bh-savol', q.q),
          h('div.bh-var', ...q.o.map((v, k) =>
            h('button', { type: 'button', onclick: ev => {
              if (javob[i] != null) return;
              javob[i] = k;
              ev.currentTarget.classList.add(k === q.c ? 'ok' : 'xato');
              if (k !== q.c) ev.currentTarget.parentNode.children[q.c]?.classList.add('ok');
              setTimeout(() => !tugadi && (++i < Q.length ? chiz() : tugat()), 700);
            } }, h('b', HARF[k] || ''), h('span', v)))),
          h('div.bh-vaqt', h('span', 'Qolgan vaqt ', soat), h('span', 'Doyse · A+')),
        ),
      );
    }
    chiz();
  }

  /* ---------- 3. kirish darvozasi (10-poll) ---------- */
  function darvoza() {
    mount(
      joy,
      h('div.bh-ekran.bh-darvoza',
        h('span.bh-pill', h('i.bh-nuqta.sariq'), 'Natijangiz tayyor'),
        h('div.bh-halqa.yopiq', { style: { '--p': '0%' } }, h('div', h('b', '?'), h('span', 'taxminiy ball'))),
        h('p.bh-markaz', 'Natija va zaif mavzularingizni ko‘rish uchun', h('br'), 'Telegram bilan kiring'),
        h('a.bh-cta', { href: kirishUrl('/bahor?natija=1') }, h('span', 'Natijani ko‘rish', h('small', 'Telegram · 10 soniya')), h('span.bh-strelka', '→')),
      ),
    );
  }

  /* ---------- 4. natija + oqim taklifi ---------- */
  async function natija() {
    const d = ol(K_JAVOB);
    if (!d?.res?.length) return ilmoq();
    const ok = d.res.filter(x => x.ok).length;
    const pct = Math.round((ok * 100) / d.res.length);
    const zaif = [...new Set(d.res.filter(x => !x.ok && x.nom).map(x => x.nom))].slice(0, 3);
    let tezlik = tezlikOl() || (pct >= 60 ? 'turbo' : 'standart'); // 6h: tizim taklif qiladi, o'quvchi tasdiqlaydi
    const taklifJoy = h('div.bh-taklif', h('div.bh-yuklan', 'Oqimingiz tayyorlanmoqda…'));
    mount(
      joy,
      h('div.bh-ekran.bh-natija',
        h('span.bh-pill', h('i.bh-nuqta.sariq'), 'Sizning natijangiz'),
        h('div.bh-halqa', { style: { '--p': pct + '%' } }, h('div', h('b', pct + '%'), h('span', `${ok} / ${d.res.length} to‘g‘ri`))),
        zaif.length ? h('div.bh-zaif', h('small', 'Zaif mavzular'), h('ul', ...zaif.map(z => h('li', z)))) : h('p.bh-markaz', 'Zo‘r boshlanish! Endi shu darajani imtihongacha ushlab turish kerak.'),
        taklifJoy,
      ),
    );
    const o = await oqimOl();
    hodisa('bahor.offer', { pct, bor: o?.g ? 1 : 0 });
    if (o?.azo) return mount(taklifJoy, h('div.bh-karta', h('p.bh-teg', 'SIZ OQIMDASIZ'), h('h3', o.azo.name), h('a.bh-tugma', { href: '/dars' }, 'Bugungi vazifaga o‘tish')));
    if (!o?.g)
      return mount(taklifJoy, h('div.bh-karta', h('p.bh-teg', 'A+ BAHOR 2027'), h('h3', o?.kutish ? 'Arizangiz ko‘rib chiqilmoqda' : 'Yangi oqim tez orada ochiladi'), h('p.bh-izoh', 'Ochilganda botda xabar beramiz.'), h('a.bh-tugma', { href: '/dars' }, 'Dars bo‘limiga')));
    const g = o.g;
    const O = (g.options || []).slice().sort((a, b) => a.price_uzs - b.price_uzs);
    let tanlov = O[0]?.code;
    function chiz() {
      const v = O.find(x => x.code === tanlov) || O[0];
      mount(
        taklifJoy,
        h('div.bh-karta',
          h('p.bh-teg', 'SIZNING OQIMINGIZ'),
          h('h3', g.name),
          h('div.bh-chip', h('span', 'Har kuni 30 daqiqa'), h('span', '21:00 nazorat'), h('span', 'Haftasiga 2 jonli ma’ruza')),
          h('p.bh-kichik-q', 'Tezlik'),
          h('div.bh-tezlik', { role: 'radiogroup', 'aria-label': 'Tezlik' }, ...Object.entries(TEZLIK).map(([k, x]) =>
            h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === tezlik), class: k === tezlik ? 'on' : '', onclick: () => {
              tezlik = k;
              try {
                localStorage.setItem(K_TEZLIK, k);
              } catch {}
              tezlikYubor(k);
              chiz();
            } }, h('b', x.nom), h('small', x.izoh)))),
          O.length > 1 && h('div.bh-narxlar', ...O.map(x =>
            h('button', { type: 'button', class: x.code === v.code ? 'on' : '', onclick: () => ((tanlov = x.code), chiz()) },
              h('small', x.title),
              h('b', som(x.price_uzs)),
              x.list_price_uzs ? h('s', som(x.list_price_uzs)) : null))),
          o.asoschiQoldi > 0 && h('p.bh-asoschi', h('i.bh-nuqta'), `Asoschi narxi · ${o.asoschiQoldi} / ${ASOSCHI} joy qoldi`),
          h('a.bh-tugma', {
            href: '/dars/yozilish?g=' + g.id + '&f=1' + (v ? '&o=' + encodeURIComponent(v.code) : ''),
            onclick: () => (tezlikYubor(tezlik), hodisa('bahor.checkout', { g: g.id, o: v?.code || '', tezlik, pct })),
          }, 'Joyni band qilish' + (v ? ' · ' + som(v.price_uzs) + ' so‘m' : '')),
          h('p.bh-izoh', 'Har kuni 30 daqiqa, nazoratda. Istalgan vaqt to‘xtatish mumkin.'),
        ),
      );
    }
    chiz();
  }

  if (query.get('natija') && ol(K_JAVOB)) kirganmi() ? natija() : darvoza();
  else ilmoq();
  return { title: 'A+ BAHOR 2027', desc: 'Sertifikatdan necha ball olasiz? 60 soniyalik test va sizga mos oqim.', node: h('div.sahifa.bh-sahifa', joy) };
}
