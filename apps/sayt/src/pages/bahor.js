// 20.12 (Sultan, 42 poll): A+ BAHOR 2027 sotuv voronkasi — /bahor. Doyse ichida (Dars tabi), alohida subdomen emas.
// Ilmoq (5 daqiqa, T-760 formatidagi savollar) → 5 savollik test (9-poll) → Telegram bilan kirish (10) → natija: foiz + zaif mavzular (11) → oqim taklifi.
// Oqim = A+ dagi ochiq guruh, nomida «BAHOR» (A+ admin ochadi, narx variantlari guruhning o'zida: oylik 69 000 (list 99 000) / paket 179 000 (list 297 000)).
// To'lov — mavjud /dars/yozilish oqimi (Payme yoki karta + chek). Tezlik (Standart/Turbo, 6d–6h) hozircha brauzerda saqlanadi.
import '../styles/bahor.css';
// 20.12 13:19 (Sultan): «platforma stilidan va brend rangidan uzoqlashgan» → oq fon, sariq rasmli sarlavha, oq kartalar, kam matn
import { h, mount } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { kirishUrl, sarlavha, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { hodisa } from '../core/hodisa.js';
import { formatKartalar } from '../ui/formatlar.js';

const VAQT = 300; // 20.12: haqiqiy imtihon savollari — 5 daqiqa (imtihonda ~2 daqiqa/savol)
const ASOSCHI = 100; // 19-poll: birinchi 100 kishiga asoschi narxi
const K_JAVOB = 'dy_bahor_javob';
const K_TEZLIK = 'dy_bahor_tezlik';
const HARF = ['A', 'B', 'C', 'D', 'E'];
const IMTIHON = Date.parse('2027-03-13T09:00:00+05:00'); // 13-mart sertifikat imtihoni

/** Natija halqasini 0 dan foizgacha sanab to'ldiradi (harakat kamaytirilgan bo'lsa darhol) */
function sanash(raqam, halqa, pct) {
  const tez = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  const qadam = t => {
    const x = tez ? 1 : Math.min(1, (t - t0) / 1200);
    const v = Math.round(pct * (1 - (1 - x) ** 3));
    raqam.textContent = v + '%';
    halqa.style.setProperty('--p', v + '%');
    if (x < 1) requestAnimationFrame(qadam);
  };
  requestAnimationFrame(qadam);
}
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
  // sarlavha .sahifa ning to'g'ridan-to'g'ri bolasi bo'lishi kerak (komp-vau.css: sariq rasmli banner)
  let tepa = h('span', { hidden: true });
  const bosh = (nom, izoh) => {
    const yangi = nom ? sarlavha({ yol: [{ nom: 'Dars', url: '/dars' }], nom, izoh }) : h('span', { hidden: true });
    tepa.replaceWith(yangi);
    tepa = yangi;
  };
  const tile = (ik, b, s) => h('div.bh-tile', h('span.bh-tile__ik', ikon(ik, { o: 22 })), h('b', b), h('small', s));

  /* ---------- 1. ilmoq ---------- */
  function ilmoq() {
    bosh('A+ BAHOR 2027', 'Sertifikatdan necha ball olasiz? · 13-mart imtihoniga tayyorlov'), mount(joy,
      h('section.karta.bh-ilmoq',
        h('h2.h2.bh-ilmoq__savol', 'Sertifikatdan necha ball olasiz?'),
        h('div.bh-tiles', tile('vazifa', '5', 'savol'), tile('soat', '5', 'daqiqa'), tile('kubok', '0', 'so‘m')),
        tugma('Testni boshlash', { keng: true, ikonka: 'strelka', onclick: test }),
      ),
      // 20.12 22:46 (Sultan): faqat mustaqil emas — LIVE va 1:1 ham shu sahifada
      formatKartalar({ sarlavha: 'Formatni tanlang' }),
    );
  }

  /* ---------- 2. test ---------- */
  async function test(e) {
    const btn = e?.currentTarget;
    if (btn) btn.disabled = true;
    const r = await api('web.bahor.test', {}).catch(() => null);
    if (!r?.ok) {
      if (btn) btn.disabled = false;
      return bosh('A+ BAHOR 2027'), mount(joy, h('section.karta.bh-ilmoq', h('p', 'Savollarni yuklab bo‘lmadi.'), tugma('Qayta urinish', { keng: true, onclick: test })));
    }
    hodisa('bahor.test_start');
    const Q = r.qs;
    const javob = [];
    let i = 0;
    let qoldi = VAQT;
    const soat = h('b', '5:00');
    const tik = setInterval(() => {
      if (!joy.isConnected) return clearInterval(tik); // sahifadan chiqib ketdi
      qoldi--;
      soat.textContent = Math.floor(qoldi / 60) + ':' + String(qoldi % 60).padStart(2, '0');
      soat.parentNode?.classList.toggle('kam', qoldi <= 30);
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
      bosh(null);
      mount(
        joy,
        h('div.bh-testbosh',
          h('div.bh-bar', ...Q.map((_, k) => h('i', { class: k < i ? 'on' : k === i ? 'hozir' : '' }))),
          h('div.bh-meta', h('span', `${i + 1} / ${Q.length}`), h('span.bh-soat', ikon('soat', { o: 16 }), soat)),
        ),
        h('section.karta.bh-test',
          r.nom?.[q.t] ? h('p.bh-mavzu', r.nom[q.t]) : null,
          q.r ? h('p.bh-rasmiy', 'T-760 · rasmiy namuna') : null,
          h('p.bh-savol', `${i + 1}. ${q.q}`),
          q.k ? h('p.bh-kontekst', q.k) : null,
          q.b?.length ? h('div.bh-bandlar', ...q.b.map(x => h('p', x))) : null,
          h('div.bh-var', ...q.o.map((v, k) =>
            h('button', { type: 'button', onclick: ev => {
              if (javob[i] != null) return;
              javob[i] = k;
              ev.currentTarget.classList.add(k === q.c ? 'ok' : 'xato');
              if (k !== q.c) ev.currentTarget.parentNode.children[q.c]?.classList.add('ok');
              setTimeout(() => !tugadi && (++i < Q.length ? chiz() : tugat()), 1400);
            } }, h('b', HARF[k] || ''), h('span', v)))),
        ),
      );
    }
    chiz();
  }

  /* ---------- 3. kirish darvozasi (10-poll) ---------- */
  function darvoza() {
    bosh('A+ BAHOR 2027', 'Natijangiz tayyor'), mount(joy,
      h('section.karta.bh-ilmoq.bh-markaz',
        h('div.bh-halqa.yopiq', { style: { '--p': '0%' } }, h('div', h('b', '?'), h('span', 'ball'))),
        h('p', 'Natijani ko‘rish uchun Telegram bilan kiring'),
        tugma('Natijani ko‘rish', { keng: true, ikonka: 'telegram', href: kirishUrl('/bahor?natija=1') }),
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
    const taklifJoy = h('div.bh-taklif', h('section.karta.bh-yuklan', 'Oqimingiz tayyorlanmoqda…'));
    // 20.12 21:53 Sultan «juda oddiy, vau bo'lsin» → to'q ko'k natija kartasi: sanaladigan halqa, savollar nuqtalari, daraja, imtihongacha kunlar
    const raqam = h('b', '0%');
    const halqa = h('div.bh-halqa.bh-halqa--toq', { style: { '--p': '0%' } }, h('div', raqam, h('span', `${ok} / ${d.res.length} to‘g‘ri`)));
    const daraja = pct >= 80 ? ['Kuchli daraja', 'A+ ga juda yaqinsiz'] : pct >= 50 ? ['O‘rta daraja', 'Bir oyda A+ darajasiga chiqish mumkin'] : ['Boshlang‘ich daraja', 'Hali vaqt bor: har kuni 30 daqiqa yetadi'];
    const kun = Math.max(0, Math.ceil((IMTIHON - Date.now()) / 864e5));
    bosh('Sizning natijangiz', 'A+ BAHOR 2027'), mount(joy,
      h('div.bh-grid',
        h('section.bh-natija.bh-natija--vau',
          h('img.bh-natija__belgi', { src: '/rasm/bezak/bahor.webp', alt: '', 'aria-hidden': 'true', width: 56, height: 56, decoding: 'async' }),
          halqa,
          h('div.bh-nuqtalar', { 'aria-label': `${ok} ta to‘g‘ri, ${d.res.length - ok} ta xato` }, ...d.res.map((x, k) => h('i', { class: x.ok ? 'ok' : 'xato', style: { '--k': k } }, x.ok ? '✓' : '✕'))),
          h('div.bh-daraja', h('b', daraja[0]), h('span', daraja[1])),
          zaif.length ? h('div.bh-zaif', h('small', 'Shu mavzulardan boshlaymiz'), h('div.bh-chiplar', ...zaif.map(z => h('span', z)))) : null,
          kun > 0 ? h('div.bh-kun', h('b', String(kun)), h('span', 'kun qoldi', h('small', '13-mart imtihonigacha'))) : null,
        ),
        taklifJoy,
      ),
      formatKartalar({ faqat: ['live', 'individual'], sarlavha: 'Ustoz bilan o‘qish' }),
    );
    sanash(raqam, halqa, pct);
    const o = await oqimOl();
    hodisa('bahor.offer', { pct, bor: o?.g ? 1 : 0 });
    if (o?.azo) return mount(taklifJoy, h('section.karta.bh-oqim', h('p.bh-teg', 'Siz oqimdasiz'), h('h2.h2', o.azo.name), tugma('Bugungi vazifa', { keng: true, href: '/dars' })));
    if (!o?.g)
      return mount(taklifJoy, h('section.karta.bh-oqim', h('p.bh-teg', 'A+ BAHOR 2027'), h('h2.h2', o?.kutish ? 'Arizangiz tekshirilmoqda' : 'Yangi oqim tez orada'), tugma('Dars bo‘limi', { keng: true, tur: 'oq', href: '/dars' })));
    const g = o.g;
    const O = (g.options || []).slice().sort((a, b) => a.price_uzs - b.price_uzs);
    let tanlov = O[0]?.code;
    const joyJami = g.seats || 15; // open_groups o'rindiqni qaytarmaydi; BAHOR oqimi 15 kishilik (app_settings.bahor.seats)
    const joyQoldi = Math.max(0, joyJami - (Number(g.members) || 0));
    function chiz() {
      const v = O.find(x => x.code === tanlov) || O[0];
      mount(
        taklifJoy,
        h('section.karta.bh-oqim',
          h('div.bh-oqim__tepa',
            h('div', h('p.bh-teg', 'Sizga mos oqim'), h('h2.h2', g.name)),
            h('span.bh-jonli', h('i.bh-nuqta'), 'Ochiq')),
          h('div.bh-joylar', h('div.bh-joylar__chiziq', h('i', { style: { width: Math.round(((joyJami - joyQoldi) * 100) / joyJami) + '%' } })),
            h('small', h('b', `${joyJami - joyQoldi} kishi`), ` qo‘shildi · ${joyQoldi} joy qoldi`)),
          h('div.bh-tiles.bh-tiles--kichik', tile('soat', '30', 'daqiqa/kun'), tile('kalendar', '21:00', 'nazorat'), tile('ustoz', '2', 'ma’ruza/hafta')),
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
              x.list_price_uzs > x.price_uzs ? h('em.bh-chegirma', '−' + Math.round(100 - (x.price_uzs * 100) / x.list_price_uzs) + '%') : null,
              h('small', x.title),
              h('b', som(x.price_uzs), h('small', ' so‘m')),
              x.list_price_uzs && x.list_price_uzs > x.price_uzs ? h('s', som(x.list_price_uzs)) : null))),
          o.asoschiQoldi > 0 && h('p.bh-asoschi', h('i.bh-nuqta'), `Asoschi narxi · ${o.asoschiQoldi} joy qoldi`),
          tugma('Joyni band qilish' + (v ? ' · ' + som(v.price_uzs) + ' so‘m' : ''), {
            keng: true,
            tur: 'sariq.bh-cta',
            href: '/dars/yozilish?g=' + g.id + '&f=1' + (v ? '&o=' + encodeURIComponent(v.code) : ''),
          }),
        ),
      );
      taklifJoy.querySelector('a.btn')?.addEventListener('click', () => (tezlikYubor(tezlik), hodisa('bahor.checkout', { g: g.id, o: v?.code || '', tezlik, pct })));
    }
    chiz();
  }

  if (query.get('natija') && ol(K_JAVOB)) kirganmi() ? natija() : darvoza();
  else ilmoq();
  return { title: 'A+ BAHOR 2027', desc: 'Sertifikatdan necha ball olasiz? Haqiqiy imtihon savollari bilan 5 daqiqalik test va sizga mos oqim.', node: h('div.sahifa.bh-sahifa', tepa, joy) };
}
