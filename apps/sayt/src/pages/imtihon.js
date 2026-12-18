// Sertifikat imtihoni — yangi dizaynda, to'liq ekran (X7, 11.12.2026). Eski /oyna/sert/* o'rniga.
// /imtihon/sinov — rasmiy format (45 savol, 90 daqiqa); /imtihon/qonun?id=<qonun> — mavzu testi; /imtihon/chempionat — haftalik musobaqa.
// Server o'zgarmaydi: sert.test → savollar (javobsiz), sert.finish → serverda tekshirish va izohlar.
import './imtihon.css';
import { savolMatn, qisqaVariant } from '../ui/savol-matn.js';
import { h, mount, son } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { DOYSE_MUALLIF, muallif } from '../ui/ishonch.js';
import { orqagaQayt } from '../core/orqaga.js';
import { tebranish } from '../core/tg.js';
import { sertUy } from '../core/malumot.js';
import { zaifGrafik, guruhla, tahlilQator } from '../ui/natija.js';
import { natijaMaskot } from '../ui/maskot.js';

const TUR_NOM = { y1: 'Bir javobli', y2: 'Murakkab', o: 'Ochiq javob' };
const XATO = {
  kam: "Bu bo'limda savollar hali yetarli emas. Boshqa qonunni tanlang.",
  qonun: 'Bunday qonun topilmadi.',
  soon: 'Chempionat hali boshlanmadi. Yakshanba 21:00 da ochiladi.',
  closed: 'Chempionat yakunlangan. Natijalarni Sertifikat bo‘limida ko‘ring.',
  done: 'Siz bu chempionatda qatnashib bo‘lgansiz. Har kishiga bitta urinish.',
  id: 'Bu test topilmadi. Yangisini boshlang.',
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
  if (tur === 'sinov') body.tur = 'rasmiy';
  else if (tur === 'chempionat') body.tur = 'chemp';
  else body.qonun = query.get('id') || '';
  const r = await api('sert.test', body);
  if (r.err || !r.savollar?.length)
    return {
      title: nom,
      node: h(
        'div.sahifa',
        sarlavha({ yol: YOL, nom }),
        bosh({ ikonka: 'sertifikat', nom: 'Testni boshlab bo‘lmadi', matn: xm(r.err || 'kam'), amal: tugma('Sertifikatga qaytish', { href: '/sertifikat', tur: 'oq' }) }),
      ),
    };
  return { title: r.title, node: testEkran(r, tur) };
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

const izohlar = () => h('ul.imt-xarita__izoh', h('li', h('i.imt-n.imt-n--javob'), 'Javob berilgan'), h('li', h('i.imt-n.imt-n--belgi'), 'Keyinroq qarayman'), h('li', h('i.imt-n'), 'Javobsiz'));

/** 16.12: nazorat ishi ham shu ekranda (nazorat.js): t.javob — avvalgi javoblar, t.saqla — har javob darhol serverga, t.vaqt yo'q — soatsiz, t.natija — o'z natija ekrani, t.tugat — tashqaridan yakunlash. */
export function testEkran(t, tur) {
  const N = t.savollar.length;
  const javob = t.javob || new Array(N).fill(null);
  const belgi = new Set(); // «keyinroq qarayman»
  const tugash = t.vaqt ? Date.now() + t.vaqt * 1000 : Infinity;
  let joriy = 0;
  let yuborildi = false;

  const ildiz = h('div.imt');
  const soat = h('span.imt-soat__son', vaqtMatn(t.vaqt));
  const soatQuti = h('div.imt-soat', { role: 'timer', 'aria-label': 'Qolgan vaqt', hidden: !t.vaqt }, ikon('soat', { o: 18 }), soat);
  const hisob = h('span.imt-hisob');
  const hisob2 = h('span.imt-hisob');
  const chiziq = h('i');
  const karta = h('section.imt-savol', { 'aria-live': 'polite' });
  const xarita = h('div.imt-xarita__panjara', { role: 'list' });
  const xaritaPanel = h('aside.imt-xarita', h('div.imt-xarita__bosh', h('strong', 'Savollar'), hisob), xarita, izohlar());
  const varaq = h('dialog.imt-varaq', { 'aria-label': 'Savollar xaritasi' });
  const oldingi = tugma('Oldingi', { tur: 'oq', onclick: () => ot(joriy - 1) });
  const keyingi = tugma('Keyingi', { onclick: () => (joriy < N - 1 ? ot(joriy + 1) : yakunlashSora()) });

  const chiqish = e => {
    if (!yuborildi && !t.saqla) {
      e.preventDefault();
      e.returnValue = '';
    }
  };
  addEventListener('beforeunload', chiqish);

  const taymer = setInterval(() => {
    if (!ildiz.isConnected) return clearInterval(taymer), removeEventListener('beforeunload', chiqish);
    if (!t.vaqt) return;
    const q = (tugash - Date.now()) / 1000;
    soat.textContent = vaqtMatn(q);
    soatQuti.classList.toggle('imt-soat--kam', q < 300);
    if (q <= 0) {
      clearInterval(taymer);
      yubor(true);
    }
  }, 1000);

  function javobBormi(i) {
    const a = javob[i];
    return a != null && String(a).trim() !== '';
  }

  function xaritaChiz() {
    const k = javob.filter((_, i) => javobBormi(i)).length;
    hisob.textContent = k + ' / ' + N;
    hisob2.textContent = k + '/' + N;
    chiziq.style.width = (k / N) * 100 + '%';
    const tugmalar = t.savollar.map((_, i) =>
      h(
        'button.imt-n',
        {
          type: 'button',
          role: 'listitem',
          class: [javobBormi(i) && 'imt-n--javob', belgi.has(i) && 'imt-n--belgi', i === joriy && 'imt-n--joriy'].filter(Boolean).join(' '),
          'aria-label': i + 1 + '-savol' + (javobBormi(i) ? ', javob berilgan' : ''),
          'aria-current': i === joriy ? 'true' : null,
          onclick: () => {
            ot(i);
            if (varaq.open) varaq.close();
          },
        },
        String(i + 1),
      ),
    );
    mount(xarita, tugmalar);
    mount(
      varaq,
      h('div.imt-varaq__bosh', h('strong', 'Savollar · ' + k + ' / ' + N), h('button.imt-yop', { type: 'button', 'aria-label': 'Yopish', onclick: () => varaq.close() }, ikon('yop', { o: 20 }))),
      h('div.imt-xarita__panjara', tugmalar.map(b => b.cloneNode(true))),
      izohlar(),
    );
    // klonlarga hodisa qayta ulanadi
    varaq.querySelectorAll('.imt-n').forEach((b, i) =>
      b.addEventListener('click', () => {
        ot(i);
        varaq.close();
      }),
    );
  }

  function savolChiz() {
    const s = t.savollar[joriy];
    const sarl = h(
      'div.imt-savol__bosh',
      h('span.imt-savol__n', joriy + 1 + '-savol'),
      h('span.imt-teg', TUR_NOM[s.tur] || 'Savol'),
      h(
        'button.imt-belgi',
        {
          type: 'button',
          'aria-pressed': belgi.has(joriy) ? 'true' : 'false',
          onclick: () => {
            belgi.has(joriy) ? belgi.delete(joriy) : belgi.add(joriy);
            savolChiz();
            xaritaChiz();
          },
        },
        ikon('yulduz', { o: 16 }),
        belgi.has(joriy) ? 'Belgilangan' : 'Keyinroq qarayman',
      ),
    );
    let javobQism;
    if (s.o) {
      javobQism = h(
        'div.imt-variant',
        { role: 'radiogroup', 'aria-label': 'Javob variantlari', class: qisqaVariant(s.o) ? 'imt-variant--qisqa' : '' },
        s.o.map((v, k) =>
          h(
            'button.imt-v',
            {
              type: 'button',
              role: 'radio',
              'aria-checked': javob[joriy] === k ? 'true' : 'false',
              class: javob[joriy] === k ? 'imt-v--tanlangan' : '',
              onclick: () => {
                javob[joriy] = javob[joriy] === k && !t.saqla ? null : k;
                t.saqla?.(joriy, k);
                tebranish();
                savolChiz();
                xaritaChiz();
              },
            },
            h('span.imt-v__harf', 'ABCDEFGH'[k]),
            h('span.imt-v__matn', v),
          ),
        ),
      );
    } else {
      const ta = h('textarea.imt-ochiq', { rows: 4, maxlength: 300, placeholder: 'Javobingizni yozing', 'aria-label': 'Javobingiz' });
      ta.value = javob[joriy] || '';
      ta.addEventListener('input', () => {
        javob[joriy] = ta.value;
        xaritaChiz();
      });
      javobQism = h('label.imt-ochiq-quti', h('span.imt-ochiq__yorliq', 'Javobingiz (qisqa: so‘z, son yoki modda)'), ta);
    }
    mount(karta, sarl, ...savolMatn(s.q), javobQism, muallif({ tuzgan: DOYSE_MUALLIF }));
    oldingi.disabled = joriy === 0;
    keyingi.querySelector('span').textContent = joriy === N - 1 ? 'Yakunlash' : 'Keyingi';
  }

  function ot(i) {
    if (i < 0 || i >= N) return;
    joriy = i;
    savolChiz();
    xaritaChiz();
    karta.focus?.({ preventScroll: true });
    scrollTo({ top: 0 });
  }

  const tasdiq = h('dialog.imt-tasdiq', { 'aria-label': 'Testni yakunlash' });
  function yakunlashSora() {
    const qolgan = N - javob.filter((_, i) => javobBormi(i)).length;
    mount(
      tasdiq,
      h('h2.h3', 'Testni yakunlaysizmi?'),
      h('p', qolgan ? qolgan + ' ta savolga javob berilmagan. Ular xato hisoblanadi.' : 'Barcha savollarga javob berdingiz.'),
      h('div.imt-tasdiq__amal', tugma('Davom etish', { tur: 'oq', onclick: () => tasdiq.close() }), tugma('Yakunlash', { onclick: () => (tasdiq.close(), yubor(false)) })),
    );
    tasdiq.showModal();
  }

  function chiqishSora() {
    mount(
      tasdiq,
      h('h2.h3', 'Testdan chiqasizmi?'),
      h('p', t.saqla ? 'Javoblaringiz saqlangan, keyin davom ettirasiz.' : 'Javoblaringiz saqlanmaydi va natija hisoblanmaydi.'),
      h(
        'div.imt-tasdiq__amal',
        tugma('Chiqish', {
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
    document.documentElement.classList.remove('toliq-ekran');
    mount(ildiz, t.natija ? t.natija(r) : natijaEkran(t, A, r, tur));
    scrollTo({ top: 0 });
  }

  const yuqori = h(
    'header.imt-yuqori',
    h('button.imt-yop', { type: 'button', 'aria-label': 'Testdan chiqish', onclick: chiqishSora }, ikon('yop', { o: 20 })),
    h('div.imt-yuqori__nom', h('strong', t.title), h('span', N + ' ta savol')),
    soatQuti,
    h('button.imt-xarita-tugma', { type: 'button', onclick: () => (xaritaChiz(), varaq.showModal()) }, ikon('menyu', { o: 18 }), hisob2),
    tugma('Yakunlash', { kichik: true, onclick: yakunlashSora }),
  );
  mount(
    ildiz,
    yuqori,
    h('div.imt-tana', h('div.imt-asosiy', h('div.imt-progress', { 'aria-hidden': 'true' }, chiziq), karta, h('nav.imt-pastki', { 'aria-label': 'Savollar bo‘ylab' }, oldingi, keyingi)), xaritaPanel),
    varaq,
    tasdiq,
  );
  t.tugat = () => yubor(true);
  karta.tabIndex = -1;
  savolChiz();
  xaritaChiz();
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
  else zaifChiz(new Map());
  const qayta = tur === 'qonun' ? '/imtihon/qonun' + location.search : tur === 'sinov' ? '/imtihon/sinov' : null;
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
        h('div.imt-ball__amal', xatoBor && tugma('Xatolar ustida ishlash', { href: fan ? '/mashq/xatolar' : '/sertifikat/aqlli', ikonka: 'strelka' }), qayta && tugma('Qayta topshirish', { onclick: () => bor(qayta, { qayta: true }), tur: xatoBor ? 'oq' : 'sariq' }), fan ? tugma('Fanlarga qaytish', { href: '/fanlar', tur: 'oq' }) : tugma('Sertifikatga qaytish', { href: '/sertifikat', tur: 'oq' })),
      ),
    ),
    zaif,
    h('section.karta.imt-tahlil-blok', h('div.imt-tahlil-bosh', h('h2.h3', 'Savollar tahlili'), h('label.imt-filtr', faqatXato, 'Faqat xatolar')), royxat),
    muallif({ tuzgan: DOYSE_MUALLIF }),
  );
}
