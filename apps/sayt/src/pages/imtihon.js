// Sertifikat imtihoni — yangi dizaynda, to'liq ekran (X7, 11.12.2026). Eski /oyna/sert/* o'rniga.
// /imtihon/sinov — rasmiy format (45 savol, 90 daqiqa); /imtihon/qonun?id=<qonun> — mavzu testi; /imtihon/chempionat — haftalik musobaqa.
// Server o'zgarmaydi: sert.test → savollar (javobsiz), sert.finish → serverda tekshirish va izohlar.
import './imtihon.css';
import { savolMatn, qisqaVariant, shriftUlash, shriftTugmalar, abMatn } from '../ui/savol-matn.js';
import { h, mount, son } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { DOYSE_MUALLIF, muallif } from '../ui/ishonch.js';
import { orqagaQayt } from '../core/orqaga.js';
import { tebranish } from '../core/tg.js';
import { sertUy, tozala } from '../core/malumot.js';
import { zaifGrafik, guruhla, tahlilQator } from '../ui/natija.js';
import { natijaMaskot } from '../ui/maskot.js';
import { limitOyna } from '../ui/limit-oyna.js';

const TUR_NOM = { y1: 'Bir javobli', y2: 'Murakkab', o: 'Ochiq javob' }; // faqat natija ekranidagi tur bo'yicha hisobda
const XATO = {
  kam: "Bu bo'limda savollar hali yetarli emas. Boshqa qonunni tanlang.",
  qonun: 'Bunday qonun topilmadi.',
  soon: 'Chempionat hali boshlanmadi. Yakshanba 20:00 da ochiladi.',
  closed: 'Chempionat yakunlangan. Natijalarni /chempionat sahifasida ko‘ring.',
  done: 'Siz bu chempionatda qatnashib bo‘lgansiz. Har kishiga bitta urinish.',
  id: 'Bu test topilmadi. Yangisini boshlang.',
  ikki: 'Test boshqa oynada ochilgan. Bitta oynada ishlang.',
  limit: 'Bugungi bepul test tugadi. Ertaga yana yeching yoki Premium bilan cheksiz ishlang.',
};
const xm = e => XATO[e] || xatoMatni(e);
const YOL = [{ nom: 'Sertifikat', url: '/sertifikat' }];

const vaqtMatn = s => {
  s = Math.max(0, Math.round(s));
  const m = Math.floor(s / 60);
  return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0');
};

export default async function imtihon({ p, query }) {
  const tur = p.tur;
  if (!['sinov', 'qonun', 'chempionat', 'fan'].includes(tur)) return (await import('./topilmadi.js')).default();
  const nom = { sinov: 'Rasmiy formatdagi sinov', qonun: 'Qonun bo‘yicha test', chempionat: 'Yakshanba chempionati', fan: 'Sinov imtihoni: fan' }[tur];
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), kirishKerak('Testni boshlash')) };
  if (tur === 'fan') return fanImtihon(nom);
  // P48–P54 (12.12): qonun testi — mashq ekrani (taymersiz, javob darhol, 20 talik bloklar, davom ettirish)
  if (tur === 'qonun') return (await import('./mashq.js')).default({ p: { rejim: 'qonun' }, query });
  const body = { token: S.token };
  if (tur === 'sinov') {
    body.tur = 'rasmiy';
    const v = Number(query.get('v'));
    if (v >= 1 && v <= 40) body.variant = v; // 18.12: 40 ta qat'iy variant; v siz — tasodifiy variant
  }
  else if (tur === 'chempionat') return chempQoida(nom, body);
  else body.qonun = query.get('id') || '';
  const r = await api('sert.test', body);
  if (r.err === 'limit') limitOyna('s', 400);
  if (r.err || !r.savollar?.length)
    return {
      title: nom,
      node: h(
        'div.sahifa',
        sarlavha({ yol: YOL, nom }),
        bosh({
          ikonka: 'sertifikat',
          nom: r.err === 'limit' ? 'Bugungi limit tugadi' : 'Testni boshlab bo‘lmadi',
          matn: xm(r.err || 'kam'),
          amal: h('div.imt-ball__amal', r.err === 'limit' && tugma('Premium olish', { href: '/tariflar' }), tugma('Sertifikatga qaytish', { href: '/sertifikat', tur: 'oq' })),
        }),
      ),
    };
  return { title: r.title, node: testEkran(r, tur) };
}

// 20.12 (Sultan): chempionat — avval qoidalar, «Boshlash» bosilgandagina urinish ochiladi. Chiqib qayta kirish yo'q.
// 20.12 (Sultan): qoidalar qisqa va kreativ — 4 ta plitka + 3 ta qator, uzun matn yo'q
const QOIDA_PLITKA = [
  ['45', 'savol', 'T-760 tartibida'],
  ['90', 'daqiqa', '21:30 gacha'],
  ['1', 'urinish', 'qayta kirish yo‘q'],
  ['A–F', 'varaqa', 'topshirishdan oldin'],
];
const QOIDA = [
  ['⛔', 'Chiqib ketsangiz yoki sahifani yangilasangiz — test yakunlanadi.'],
  ['💾', 'Har bir javob darhol saqlanadi.'],
  ['🏆', 'Ko‘p to‘g‘ri + tezroq = g‘olib. Javoblar 21:32 da.'],
];
function chempQoida(nom, body) {
  const ildiz = h('div.sahifa');
  const xato = h('p.imt-ogoh', { hidden: true });
  const bosh_ = tugma('Roziman, boshlash', {
    keng: true,
    onclick: async () => {
      bosh_.disabled = true;
      const r = await api('sert.test', { ...body, tur: 'chemp' });
      if (r.err || !r.savollar?.length) {
        bosh_.disabled = false;
        xato.hidden = false;
        xato.textContent =
          r.err === 'chiqdi'
            ? 'Siz testdan chiqib ketgansiz — qayta kirish mumkin emas. Test saqlangan javoblaringiz bilan yakunlandi' + (r.jami ? ': ' + r.togri + ' / ' + r.jami + ' to‘g‘ri.' : '.')
            : xm(r.err || 'kam');
        if (r.err === 'chiqdi' || r.err === 'done' || r.err === 'closed') bosh_.remove();
        return;
      }
      document.title = r.title;
      ildiz.replaceWith(testEkran(r, 'chempionat'));
      scrollTo({ top: 0 });
    },
  });
  mount(
    ildiz,
    sarlavha({ yol: [{ nom: 'Chempionat', url: '/chempionat' }], nom }),
    h(
      'section.cq',
      h('span.cq__nur', { 'aria-hidden': 'true' }),
      h('div.cq__ust', h('span.cq__teg', 'YAKSHANBA CHEMPIONATI'), h('h2.cq__sar', 'Tayyormisiz?'), h('span.cq__kubok', { 'aria-hidden': 'true' }, '🏆')),
      h(
        'div.cq__plitka',
        QOIDA_PLITKA.map(([son, nom, izoh]) => h('div.cq__p', h('strong', son), h('span', nom), h('small', izoh))),
      ),
      h('ul.cq__r', QOIDA.map(([b, m]) => h('li', h('span', { 'aria-hidden': 'true' }, b), m))),
      xato,
      bosh_,
    ),
  );
  return { title: nom, node: ildiz };
}

// 20.12 (Sultan): yakunlashdan oldin javoblar T-760 javoblar varaqasi (titul) ko'rinishida
const TITUL_KATAK = 30; // ochiq javob: bitta to'liq qator
const TITUL_W = 760; // varaqa qog'ozdagi kengligi; telefonda zoom bilan kichrayadi

/** Milliy sertifikat javoblar varaqasi (T-760): tepada 1–35 doirachalar 7 ustun × 5 qator (ustun bo'ylab),
 *  33–35 da A–F; pastda 36–45 har biri bitta to'liq katakcha qatori. onRaqam(i) — raqam bosilsa shu savolga. */
export function titul(t, javob, onRaqam, kalit) {
  const raqam = i =>
    onRaqam ? h('button.tl-n', { type: 'button', 'aria-label': i + 1 + '-savolga o‘tish', onclick: () => onRaqam(i) }, String(i + 1)) : h('span.tl-n', String(i + 1));
  const doiralar = [],
    ochiq = [];
  t.savollar.forEach((s, i) => {
    const a = javob[i];
    if (!s.o) {
      const matn = String(a ?? '').trim().toUpperCase().slice(0, 60);
      const L = Math.max(TITUL_KATAK, matn.length);
      const x = kalit?.get(i);
      ochiq.push(
        h(
          'div.tl-q.tl-q--o',
          { class: x ? (x.ok ? 'tl-q--t' : 'tl-q--x') : '' },
          raqam(i),
          h('span.tl-kataklar', Array.from({ length: L }, (_, k) => h('span.tl-k', matn[k] && matn[k] !== ' ' ? matn[k] : ''))),
          x ? h('span.tl-belgi', { title: x.ok ? 'To‘g‘ri' : 'To‘g‘ri javob: ' + (x.javob || '') }, x.ok ? '✓' : '✗') : null,
        ),
      );
      if (x && !x.ok && x.javob) ochiq.push(h('div.tl-kalit', 'To‘g‘ri javob: ', h('b', String(x.javob))));
      return;
    }
    const harf = s.tur === 'y2' || s.o.length > 4 ? 'ABCDEF' : 'ABCD',
      tan = Number.isInteger(a) ? a : -1;
    const x = kalit?.get(i),
      c = x && Number.isInteger(x.c) ? x.c : -1;
    doiralar.push(
      h(
        'div.tl-q',
        { class: tan < 0 ? 'tl-q--bosh' : '' },
        raqam(i),
        ...[...harf].map((y, k) => h('span.tl-d', { class: [tan === k ? 'tl-d--b' : '', tan === k && x && !x.ok ? 'tl-d--x' : '', c === k ? 'tl-d--t' : ''].join(' ').trim() }, y)),
      ),
    );
  });
  const kun = new Date().toLocaleDateString('uz', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const varaqa = h(
    'div.tl',
    h(
      'header.tl-bosh',
      h('div.tl-bosh__nom', h('strong', 'MILLIY SERTIFIKAT · HUQUQ'), h('span', 'JAVOBLAR VARAQASI')),
      h(
        'div.tl-maydon',
        h('div.tl-maydon--keng', h('small', 'F.I.Sh.'), h('b', S.ism || '—')),
        h('div', h('small', 'ID'), h('b', String(t.id || '').replace(/[^0-9a-z]/gi, '').slice(0, 8).toUpperCase() || '—')),
        h('div', h('small', 'Variant'), h('b', t.variant || 'CH-' + String(new Date().getDate()).padStart(2, '0') + '.' + String(new Date().getMonth() + 1).padStart(2, '0'))),
        h('div', h('small', 'Sana'), h('b', kun)),
        h('div', h('small', 'Namuna'), h('b', 'T-760')),
      ),
    ),
    h('section.tl-bolim', h('h3', '1–35 · javobingizni bo‘yang'), h('div.tl-panjara', doiralar)),
    h('section.tl-bolim', h('h3', '36–45 · javobni yozing (har katakka bitta belgi)'), h('div.tl-ochiq', ochiq)),
  );
  const qobiq = h('div.tl-qobiq', varaqa);
  // telefonda butun varaqa kenglikka sig'adi (qog'ozdagidek 7 ustun saqlanadi)
  const moslash = () => {
    const w = qobiq.clientWidth;
    if (w) varaqa.style.zoom = String(Math.min(1, w / TITUL_W));
  };
  new ResizeObserver(moslash).observe(qobiq);
  return qobiq;
}

// Fan imtihoni (sim.start / sim.finish, haftasiga 1 bepul): savollar bir xil ekranda, natija baho (2–5) va sertifikat bilan.
async function fanImtihon(nom) {
  const r = await api('sim.start', { stok: S.stok });
  if (r.err || !r.qs?.length) {
    const matn = r.err === 'limit' ? 'Bepul tarifda fan bo‘yicha Sinov imtihoni haftasiga 1 marta. Premium bilan cheksiz.' : xm(r.err || 'kam');
    return {
      title: nom,
      node: h(
        'div.sahifa',
        sarlavha({ yol: [{ nom: 'Fanlar', url: '/fanlar' }], nom }),
        bosh({ ikonka: 'fanlar', nom: 'Imtihonni boshlab bo‘lmadi', matn, amal: r.err === 'limit' ? tugma('Premium', { href: '/tariflar' }) : tugma('Fanlarga qaytish', { href: '/fanlar', tur: 'oq' }) }),
      ),
    };
  }
  const t = {
    id: 'sim',
    title: nom,
    vaqt: (r.min || 60) * 60,
    savollar: r.qs.map(q => ({ tur: 'y1', q: q.q, o: q.o, s: q.s })),
    fan: 1,
    yubor: async A => {
      const x = await api('sim.finish', { stok: S.stok, ans: A.map(a => (Number.isInteger(a) && a >= 0 ? a : null)) });
      if (x.err) return x;
      return { togri: x.right, jami: x.n, kech: x.late, baho: x.grade, bahoNom: x.gname, cert: x.cert, res: (x.rev || []).map((v, i) => ({ i, ok: v.a === v.c, c: v.c, e: v.e, s: v.s })) };
    },
  };
  return { title: nom, node: testEkran(t, 'fan') };
}

/** 18.12 (Sultan): imtihon — bitta uzun sahifa (scroll), tepada doim ko'rinadigan panel: taymer, savollar kataklari
 *  (belgilangan / belgilanmagan), shrift A− / A+. «Bir javobli» va «Keyinroq qarayman» yo'q. Oldingi/Keyingi yo'q.
 *  16.12: nazorat ishi ham shu ekranda (nazorat.js): t.javob — avvalgi javoblar, t.saqla — har javob darhol serverga, t.vaqt yo'q — soatsiz, t.natija — o'z natija ekrani, t.tugat — tashqaridan yakunlash. */
export function testEkran(t, tur) {
  const N = t.savollar.length;
  const javob = t.javob || new Array(N).fill(null);
  const tugash = t.vaqt ? Date.now() + t.vaqt * 1000 : Infinity;
  let yuborildi = false;

  const ildiz = h('div.imt.ix');
  shriftUlash(ildiz);
  const soat = h('span.imt-soat__son', vaqtMatn(t.vaqt));
  const soatQuti = h('div.imt-soat.ix-soat', { role: 'timer', 'aria-label': 'Qolgan vaqt', hidden: !t.vaqt }, ikon('soat', { o: 16 }), soat);
  const hisob = h('span.ix-hisob');
  const kataklar = h('div.ix-kataklar', { role: 'list', 'aria-label': 'Savollar' });

  const chiqish = e => {
    if (!yuborildi && !t.saqla) {
      e.preventDefault();
      e.returnValue = '';
    }
  };
  addEventListener('beforeunload', chiqish);

  const taymer = setInterval(() => {
    if (!ildiz.isConnected) return clearInterval(taymer), removeEventListener('beforeunload', chiqish), kuz.disconnect();
    if (!t.vaqt) return;
    const q = (tugash - Date.now()) / 1000;
    soat.textContent = vaqtMatn(q);
    soatQuti.classList.toggle('imt-soat--kam', q < 300);
    if (q <= 0) {
      clearInterval(taymer);
      yubor(true);
    }
  }, 1000);

  // 20.12: chempionat — javoblar serverga saqlanadi (chiqib ketsa shu bilan yakunlanadi)
  const chemp = tur === 'chempionat';
  const Aol = () => javob.map((a, i) => (t.savollar[i].o ? (Number.isInteger(a) ? a : null) : a == null ? null : String(a)));
  let saqT = null;
  const saqlaChemp = (darhol = false) => {
    if (!chemp || yuborildi) return;
    clearTimeout(saqT);
    const yoz = () => api('sert.saqla', { token: S.token, id: t.id, javoblar: Aol() });
    if (darhol) {
      try {
        fetch('/api', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 'sert.saqla', token: S.token, id: t.id, javoblar: Aol() }), credentials: 'same-origin' });
      } catch {}
    } else saqT = setTimeout(yoz, 700);
  };
  if (chemp) addEventListener('pagehide', () => saqlaChemp(true), { once: true });

  const javobBormi = i => {
    const a = javob[i];
    return a != null && a !== -1 && String(a).trim() !== '';
  };

  // savollar kataklari: belgilangan — to'q, belgilanmagan — oq, ko'rinib turgani — sariq halqa
  const katak = t.savollar.map((_, i) =>
    h('button.ix-k', { type: 'button', role: 'listitem', 'aria-label': i + 1 + '-savol', onclick: () => ot(i) }, String(i + 1)),
  );
  mount(kataklar, katak);
  function holat() {
    let k = 0;
    katak.forEach((b, i) => {
      const bor_ = javobBormi(i);
      if (bor_) k++;
      b.classList.toggle('ix-k--bor', bor_);
      b.setAttribute('aria-label', i + 1 + '-savol' + (bor_ ? ', belgilangan' : ', belgilanmagan'));
    });
    hisob.textContent = k + ' / ' + N;
  }

  const bolim = t.savollar.map((s, i) => {
    const sec = h('article.ix-s', { id: 'ix-' + (i + 1), 'data-i': i, 'aria-label': i + 1 + '-savol' });
    savolChiz(sec, s, i);
    return sec;
  });

  function savolChiz(sec, s, i) {
    let javobQism;
    if (s.o) {
      javobQism = h(
        'div.imt-variant',
        { role: 'radiogroup', 'aria-label': i + 1 + '-savol variantlari', class: qisqaVariant(s.o) ? 'imt-variant--qisqa' : '' },
        s.o.map((v, k) =>
          h(
            'button.imt-v',
            {
              type: 'button',
              role: 'radio',
              'aria-checked': javob[i] === k ? 'true' : 'false',
              class: javob[i] === k ? 'imt-v--tanlangan' : '',
              onclick: () => {
                javob[i] = javob[i] === k && !t.saqla ? null : k;
                t.saqla?.(i, k);
                saqlaChemp();
                tebranish();
                savolChiz(sec, s, i);
                holat();
              },
            },
            h('span.imt-v__harf', 'ABCDEFGH'[k]),
            h('span.imt-v__matn', abMatn(v)),
          ),
        ),
      );
    } else {
      const ta = h('textarea.imt-ochiq', { rows: 3, maxlength: 300, placeholder: 'Javobingizni yozing (so‘z, son yoki modda)', 'aria-label': i + 1 + '-savol javobi' });
      ta.value = javob[i] || '';
      ta.addEventListener('input', () => {
        javob[i] = ta.value;
        holat();
        saqlaChemp();
      });
      javobQism = ta;
    }
    // 18.12 (Sultan): savol raqami matn bilan bir qatorda boshlanadi («1. Quyidagilardan…»)
    const bloklar = savolMatn(String(s.q || '').replace(/^\s*\d{1,3}\s*[.)]\s+/, ''));
    bloklar[0].prepend(h('b.ix-s__n', i + 1 + '.'), ' ');
    mount(sec, h('div.ix-s__ich', ...bloklar, javobQism));
  }

  // ko'rinib turgan savol — katakda sariq halqa
  const kuz = new IntersectionObserver(
    L => {
      for (const x of L) if (x.isIntersecting) katak.forEach((b, i) => b.classList.toggle('ix-k--joriy', i === +x.target.dataset.i));
    },
    { rootMargin: '-35% 0px -60% 0px' },
  );
  bolim.forEach(b => kuz.observe(b));

  function ot(i) {
    const el = bolim[i];
    if (!el) return;
    const ust = panel.getBoundingClientRect().height + 8;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - ust, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  const tasdiq = h('dialog.imt-tasdiq', { 'aria-label': 'Testni yakunlash' });
  tasdiq.addEventListener('close', () => tasdiq.classList.remove('imt-tasdiq--titul'));
  // 20.12 (Sultan): javoblar varaqasi — tepadagi «Varaqa» tugmasi (istalgan payt) va Yakunlashdan oldin
  function varaqaKor(yakun) {
    const qolgan = N - javob.filter((_, i) => javobBormi(i)).length;
    mount(
      tasdiq,
      h('h2.h3', yakun ? 'Javoblar varaqangizni tekshiring' : 'Javoblar varaqasi'),
      h('p', qolgan ? qolgan + ' ta savol belgilanmagan' + (yakun ? ' — ular xato hisoblanadi.' : '. Raqamni bossangiz, shu savolga o‘tasiz.') : 'Barcha savollar belgilangan.'),
      titul(t, javob, i => (tasdiq.close(), ot(i))),
      h(
        'div.imt-tasdiq__amal',
        yakun
          ? [tugma('Tuzatish', { tur: 'oq', onclick: () => tasdiq.close() }), tugma('Topshirish', { onclick: () => (tasdiq.close(), yubor(false)) })]
          : tugma('Testga qaytish', { onclick: () => tasdiq.close() }),
      ),
    );
    tasdiq.classList.add('imt-tasdiq--titul');
    tasdiq.showModal();
  }
  function yakunlashSora() {
    const qolgan = N - javob.filter((_, i) => javobBormi(i)).length;
    if (chemp) return varaqaKor(true);
    mount(
      tasdiq,
      h('h2.h3', 'Testni yakunlaysizmi?'),
      h('p', qolgan ? qolgan + ' ta savol belgilanmagan. Ular xato hisoblanadi.' : 'Barcha savollar belgilangan.'),
      h('div.imt-tasdiq__amal', tugma('Davom etish', { tur: 'oq', onclick: () => tasdiq.close() }), tugma('Yakunlash', { onclick: () => (tasdiq.close(), yubor(false)) })),
    );
    tasdiq.showModal();
  }

  function chiqishSora() {
    mount(
      tasdiq,
      h('h2.h3', 'Testdan chiqasizmi?'),
      h('p', chemp ? 'Chiqsangiz, test hozirgi javoblaringiz bilan yakunlanadi va qayta kira olmaysiz.' : t.saqla ? 'Javoblaringiz saqlangan, keyin davom ettirasiz.' : 'Javoblaringiz saqlanmaydi va natija hisoblanmaydi.'),
      h(
        'div.imt-tasdiq__amal',
        chemp && tugma('Chiqish va topshirish', { tur: 'kulrang', onclick: () => (tasdiq.close(), yubor(false)) }),
        !chemp && tugma('Chiqish', {
          tur: 'kulrang',
          onclick: () => {
            tasdiq.close();
            yuborildi = true;
            clearInterval(taymer);
            removeEventListener('beforeunload', chiqish);
            orqagaQayt();
          },
        }),
        tugma('Davom etish', { onclick: () => tasdiq.close() }),
      ),
    );
    tasdiq.showModal();
  }

  async function yubor(vaqtTugadi) {
    if (yuborildi) return;
    yuborildi = true;
    clearInterval(taymer);
    kuz.disconnect();
    removeEventListener('beforeunload', chiqish);
    mount(ildiz, h('div.imt-kutish', h('div.imt-kutish__aylana'), h('p', vaqtTugadi ? 'Vaqt tugadi. Javoblaringiz tekshirilmoqda…' : 'Javoblaringiz tekshirilmoqda…')));
    const A = javob.map((a, i) => (t.savollar[i].o ? (Number.isInteger(a) ? a : -1) : String(a ?? '').trim()));
    let r;
    for (let urinish = 0; urinish < 3; urinish++) {
      r = t.yubor ? await t.yubor(A) : await api('sert.finish', { token: S.token, id: t.id, javoblar: A });
      if (r.err !== 'net' && r.err !== 'srv') break;
      await new Promise(ok => setTimeout(ok, 1500 * (urinish + 1)));
    }
    if (r.err) {
      yuborildi = false;
      mount(ildiz, h('div.sahifa', bosh({ ikonka: 'yordam', nom: 'Natijani yuborib bo‘lmadi', matn: xm(r.err), amal: tugma('Qayta yuborish', { onclick: () => yubor(vaqtTugadi) }) })));
      return;
    }
    tozala('sert.home:' + (S.token || '')); // variantlar sahifasida yangi natija ko'rinsin
    document.documentElement.classList.remove('toliq-ekran');
    mount(ildiz, t.natija ? t.natija(r) : natijaEkran(t, A, r, tur));
    scrollTo({ top: 0 });
    if (tur === 'sinov') limitOyna('s'); // 21.12: bepul tarifda kuniga 1 test — shu test bilan limit tugadi
    // 20.12: chempionatda tahlil (to'g'ri javoblar) chempionat yopilgach beriladi — sahifa ochiq tursa, o'zi yangilanadi
    if (r.yopiq && !t.natija) {
      const kut = Math.max(5e3, r.yopiq - Date.now() + 15e3);
      if (kut < 3 * 3600e3)
        setTimeout(async () => {
          const r2 = await api('sert.finish', { token: S.token, id: t.id, javoblar: A });
          if (!r2.err && r2.res && ildiz.isConnected) mount(ildiz, natijaEkran(t, A, r2, tur));
        }, kut);
    }
  }

  const panel = h(
    'header.ix-panel',
    h(
      'div.ix-panel__qator',
      h('button.imt-yop', { type: 'button', 'aria-label': 'Testdan chiqish', onclick: chiqishSora }, ikon('yop', { o: 20 })),
      h('div.ix-nom', h('strong', t.title), hisob),
      soatQuti,
      shriftTugmalar(ildiz),
      tugma('Yakunlash', { kichik: true, onclick: yakunlashSora }),
    ),
    kataklar,
    chemp ? h('button.ix-varaqa', { type: 'button', onclick: () => varaqaKor(false) }, 'Javoblar varaqasi (T-760)') : null,
  );
  mount(ildiz, panel, h('main.ix-tana', ...bolim, h('div.ix-oxir', tugma('Testni yakunlash', { keng: true, onclick: yakunlashSora }), muallif({ tuzgan: DOYSE_MUALLIF }))), tasdiq);
  t.tugat = () => yubor(true);
  holat();
  return ildiz;
}

function natijaEkran(t, A, r, tur) {
  const foiz = r.jami ? Math.round((r.togri / r.jami) * 100) : 0;
  const daraja = foiz >= 80 ? 'A’lo natija' : foiz >= 60 ? 'Yaxshi natija' : foiz >= 40 ? 'O‘rtacha natija' : 'Ko‘proq mashq kerak';
  const by = new Map((r.res || []).map(x => [x.i, x]));
  const royxat = h('ol.imt-tahlil');
  const xatoBor = (r.res || []).some(x => !x.ok);
  const faqatXato = h('input', { type: 'checkbox', checked: xatoBor });
  const chiz = () =>
    mount(
      royxat,
      t.savollar.map((s, i) => {
        const x = by.get(i) || {};
        if (faqatXato.checked && x.ok) return null;
        const sizniki = s.o ? (Number.isInteger(A[i]) && A[i] >= 0 ? s.o[A[i]] : null) : A[i] || null;
        const togriMatn = s.o && Number.isInteger(x.c) && x.c >= 0 ? s.o[x.c] : x.javob;
        return tahlilQator({ n: i + 1, q: s.q, ok: x.ok, siz: sizniki, togri: togriMatn, izoh: x.e, modda: x.s, fan: tur === 'fan' ? S.joriyFan : 'Milliy sertifikat' });
      }),
    );
  faqatXato.addEventListener('change', chiz);
  chiz();
  const turlar = Object.entries(r.tur || {});
  // 15.12: zaif mavzular — server savol qaysi qonundan ekanini beradi (qo); fan sinovida modda manbasidan
  const zaif = h('div');
  const zaifChiz = nomi => mount(zaif, zaifGrafik(guruhla((r.res || []).map(x => ({ ok: x.ok, nom: nomi.get(x.qo) || String(x.s || '').split(/[,;]|\s+\d/)[0].trim() })))));
  if ((r.res || []).some(x => x.qo)) sertUy().then(u => zaifChiz(new Map((u?.qonunlar || []).map(q => [q.id, q.nom]))));
  else if (!r.yopiq) zaifChiz(new Map());
  const qayta = tur === 'qonun' ? '/imtihon/qonun' + location.search : tur === 'sinov' ? '/imtihon/sinov' + location.search : null;
  const fan = tur === 'fan';
  return h(
    'div.sahifa.imt-natija',
    sarlavha({ yol: tur === 'fan' ? [{ nom: 'Fanlar', url: '/fanlar' }] : YOL, nom: 'Natija: ' + t.title }),
    h(
      'section.karta.imt-ball.imt-ball--yangi',
      natijaMaskot(foiz),
      h('div.imt-ball__foiz', h('strong', foiz + '%'), h('span', r.togri + ' / ' + r.jami + ' to‘g‘ri')),
      h(
        'div.imt-ball__matn',
        h('h2.h2', fan && r.baho ? 'Baho: ' + r.baho + ' (' + r.bahoNom + ')' : daraja),
        fan && r.cert ? h('p.imt-ball__mukofot', ikon('tasdiq', { o: 16 }), 'Sertifikat raqami: ', h('strong', r.cert)) : null,
        r.kech ? h('p.imt-ogoh', 'Javoblar vaqt tugagandan keyin yuborildi.') : null,
        turlar.length > 1 && h('ul.imt-ball__tur', turlar.map(([k, v]) => h('li', h('span', TUR_NOM[k] || k), h('strong', v.togri + ' / ' + v.jami)))),
        (r.xp || r.coin) && h('p.imt-ball__mukofot', ikon('yulduz', { o: 16 }), '+' + son(r.xp) + ' XP · +' + son(r.coin) + ' coin'),
        h('div.imt-ball__amal', xatoBor && tugma('Xatolar ustida ishlash', { href: fan ? '/mashq/xatolar' : '/sertifikat/aqlli', ikonka: 'strelka' }), qayta && tugma('Qayta topshirish', { onclick: () => bor(qayta, { qayta: true }), tur: xatoBor ? 'oq' : 'sariq' }), fan ? tugma('Fanlarga qaytish', { href: '/fanlar', tur: 'oq' }) : tur === 'sinov' ? tugma('Boshqa variant', { href: '/sertifikat/sinov', tur: 'oq' }) : tur === 'chempionat' ? tugma('Chempionat sahifasi', { href: '/chempionat', tur: 'oq' }) : tugma('Sertifikatga qaytish', { href: '/sertifikat', tur: 'oq' })),
      ),
    ),
    zaif,
    tur === 'chempionat' && !r.yopiq && r.res?.length
      ? h('section.karta.imt-tahlil-blok', h('h2.h3', 'Javoblar varaqangiz'), h('p.imt-tl-izoh', 'Yashil halqa — to‘g‘ri javob, qizil — xato belgilagan javobingiz.'), titul(t, A, null, new Map(r.res.map(x => [x.i, x]))))
      : null,
    r.yopiq
      ? h('section.karta.imt-tahlil-blok', h('h2.h3', 'Savollar tahlili'), h('p', 'Natijangiz saqlandi. To‘g‘ri javoblar va tahlil chempionat yakunlangach, ' + new Date(r.yopiq).toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' }) + ' dan keyin ochiladi — bu sahifani yopmasangiz, shu yerda o‘zi chiqadi. Boshqalar hali yechayotgani uchun javoblar oldinroq ko‘rsatilmaydi.'))
      : h('section.karta.imt-tahlil-blok', h('div.imt-tahlil-bosh', h('h2.h3', 'Savollar tahlili'), h('label.imt-filtr', faqatXato, 'Faqat xatolar')), royxat),
    muallif({ tuzgan: DOYSE_MUALLIF }),
  );
}
