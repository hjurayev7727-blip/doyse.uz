// Seminar xonasi — talaba telefoni (11.12.2026, X2/X9): eski /talaba.html?room= va /r/<KOD> o'rniga, v21-A uslubida.
// Sahifa my.gov tartibida (sarlavha, karta); faqat o'yin maydoni yorqin (Kahoot 4 rang). Telegram tugmalari ishlatilmaydi.
// API o'zgarmaydi: room · join · st · ans · exit · roomev · soya (+ /api/ws?room= jonli holat, uzilsa 2 soniyalik so'rov).
import './imtihon.css';
import './oyin.css';
import './jonli.css';
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { sarlavha, bosh, tugma } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { shakl } from '../oyin/mexanika.js';

const BOSQICH = { a: 'Blits', b: 'Brifing', c: 'Ekspertiza', d: 'Kartoteka', z: 'Verdikt' };
const GUMON = [
  ['A.K.', 'Aziz Karimov', 'NurPay IT direktori'],
  ['L.N.', 'Lola Nazarova', 'Direktor o‘rinbosari'],
  ['D.R.', 'Dilnoza Rahimova', 'Bosh buxgalter'],
  ['F.T.', 'Farrux Tojiyev', '«KriptoMarkaz» egasi'],
  ['P.O.', 'Pavel Orlov', 'RF fuqarosi, Almatida yashaydi'],
  ['R.X.', 'Rustam Xolmatov', 'Ombor ishchisi'],
];
const XATO = {
  room: 'Seminar topilmadi yoki tugagan. Kodni tekshiring.',
  name: 'Familiya va ismingizni to‘liq yozing.',
  team: 'Jamoani tanlang.',
  tg: 'Bu seminarga faqat Doyse boti orqali kirgan talabalar qo‘shiladi.',
  rej: 'Ustoz so‘rovingizni rad etdi.',
  kicked: 'Siz seminardan chiqarildingiz.',
  premium: 'Bu seminar guruhning Premium obunasi bilan ishlaydi.',
  closed: 'Savol yopilgan.',
  late: 'Vaqt tugadi.',
  locked: 'Javoblar hozir qulflangan.',
  paused: 'Seminar pauzada.',
  revealed: 'Javob allaqachon ochilgan.',
  cheat: 'Ilovadan 3 marta chiqdingiz: bu bosqichda javob qabul qilinmaydi.',
  watch: 'Bu raundda boshqa jamoalar o‘ynayapti. Tomosha qiling.',
  cap: 'Maslahatni faqat jamoa sardori oladi.',
  used: 'Maslahat bu bosqichda ishlatilgan.',
  slow: 'Juda tez. Bir soniyadan keyin urinib ko‘ring.',
};
const xm = e => XATO[e] || xatoMatni(e);
const sid = () => {
  try {
    let v = localStorage.getItem('dy_sid');
    if (!v) localStorage.setItem('dy_sid', (v = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('')));
    return v;
  } catch {
    return 'm' + Math.random().toString(36).slice(2, 14);
  }
};
const sakla = (k, v) => {
  try {
    v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
const ol = k => {
  try {
    return JSON.parse(sessionStorage.getItem(k) || 'null');
  } catch {
    return null;
  }
};

export default async function seminar({ p }) {
  const kod = String(p.kod || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  const nom = 'Seminar ' + kod;
  const info = await api('room', { room: kod });
  if (info.err) return { title: nom, node: h('div.sahifa', sarlavha({ nom: 'Seminar' }), bosh({ ikonka: 'qr', nom: 'Seminar topilmadi', matn: xm(info.err), amal: tugma('Boshqa kod', { href: '/kod' }) })) };
  const ildiz = h('div.sahifa.sem');
  const men = ol('sem_' + kod);
  if (men) xona(ildiz, kod, info, men);
  else qoshilish(ildiz, kod, info);
  return { title: nom, node: ildiz };
}

/* ---------- qo'shilish ---------- */
function qoshilish(ildiz, kod, info, xatoMatn) {
  const ism = h('input.kiritma', { id: 'sm-ism', maxlength: 40, autocomplete: 'name', placeholder: 'Familiya Ism', value: S.ism || '' });
  const jamoalar = (info.teams || []).filter(Boolean);
  const jamoa = jamoalar.length ? h('select.kiritma', { id: 'sm-jam' }, h('option', { value: '' }, info.ag ? 'Guruhingizni tanlang' : 'Jamoani tanlang'), jamoalar.map(t => h('option', { value: t }, (info.ren || {})[t] || t))) : null;
  const izoh = h('div', xatoMatn && h('p.kiritma-izoh', { 'data-holat': 'xato', role: 'alert' }, xatoMatn));
  const yubor = tugma('Seminarga kirish', { type: 'submit', ikonka: 'strelka', keng: true });
  mount(
    ildiz,
    sarlavha({ nom: 'Seminar', izoh: 'Kod: ' + kod + (info.lec ? ' · ma’ruza' : '') }),
    h(
      'form.karta.u-forma',
      {
        onsubmit: async e => {
          e.preventDefault();
          yubor.disabled = true;
          const b = { room: kod, sid: sid(), name: ism.value.trim(), team: jamoa?.value || '', ag: info.ag ? jamoa?.value : undefined, stok: S.stok || undefined };
          const r = await api('join', b);
          yubor.disabled = false;
          if (r.err === 'pend') return kutish(ildiz, kod, info, b);
          if (r.err) return mount(izoh, h('p.kiritma-izoh', { 'data-holat': 'xato', role: 'alert' }, xm(r.err)), r.err === 'tg' && r.bot ? tugma('Botni ochish', { href: 'https://t.me/' + r.bot, tur: 'oq', ikonka: 'telegram' }) : null);
          const m = { sid: b.sid, name: r.name, team: r.team };
          sakla('sem_' + kod, m);
          xona(ildiz, kod, info, m);
        },
      },
      h('p', 'Ismingiz ustoz jurnaliga va jamoa natijasiga yoziladi.'),
      h('div.maydon', h('label', { for: 'sm-ism' }, 'Familiya va ism'), ism),
      jamoa && h('div.maydon', h('label', { for: 'sm-jam' }, info.ag ? 'Guruh' : 'Jamoa'), jamoa),
      izoh,
      yubor,
    ),
  );
}

// Ro'yxatda yo'q talaba: ustoz tasdig'ini kutadi (har 4 soniyada qayta so'raladi)
function kutish(ildiz, kod, info, b) {
  mount(ildiz, sarlavha({ nom: 'Seminar', izoh: 'Kod: ' + kod }), h('div.karta.jl-xabar', h('h1.h2', 'Ustoz tasdig‘i kutilmoqda'), h('p', 'Siz guruh ro‘yxatida yo‘qsiz. Ustoz «Qabul qilish» ni bossa, seminar o‘zi ochiladi.'), h('div.skelet-qator')));
  const t = setInterval(async () => {
    if (!ildiz.isConnected) return clearInterval(t);
    const r = await api('join', b);
    if (r.err === 'pend') return;
    clearInterval(t);
    if (r.err) return qoshilish(ildiz, kod, info, xm(r.err));
    const m = { sid: b.sid, name: r.name, team: r.team };
    sakla('sem_' + kod, m);
    xona(ildiz, kod, info, m);
  }, 4000);
}

/* ---------- xona: jonli holat ---------- */
function xona(ildiz, kod, info, men) {
  const maydon = h('div.sem-maydon', { 'aria-live': 'polite' });
  const bosh_ = h('div.sem-bosh');
  mount(ildiz, bosh_, maydon);
  let st = null,
    kalit = '',
    ws = null,
    taymer = null,
    sorov = null,
    tik = null;
  const yangila = s => {
    if (!s || s.err) {
      if (s?.err === 'room') return tugadi('Seminar tugadi yoki yopildi.');
      return;
    }
    if (s.kicked || (s.kk || []).includes(men.sid)) return tugadi(XATO.kicked);
    st = { ...st, ...s };
    chiz();
  };
  const ol_ = async () => yangila(await api('st', { room: kod, sid: men.sid, lang: 'uz' }));
  const ulan = () => {
    if (!('WebSocket' in window) || !ildiz.isConnected) return;
    try {
      ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/ws?room=' + kod + '&sid=' + men.sid + '&lang=uz');
    } catch {
      return;
    }
    ws.onmessage = e => {
      if (e.data === 'pong') return;
      try {
        const m = JSON.parse(e.data);
        if (m.t === 'st') yangila(m.d.my || !st ? m.d : { ...m.d, my: st.open === m.d.open ? st.my : undefined });
      } catch {}
    };
    ws.onclose = () => {
      ws = null;
      if (ildiz.isConnected) taymer = setTimeout(ulan, 3000);
    };
  };
  // WebSocket bo'lsa ham holat (o'z javobi, ball) — ishonchli. 13.12 (D1 limiti): WS ochiq — har 10 s (avval 5), yo'q — 2 s, fonda — 6 s
  const aylana = () => {
    if (!ildiz.isConnected) return toxta();
    ol_().finally(() => (sorov = setTimeout(aylana, ws?.readyState === 1 ? 10000 : document.hidden ? 6000 : 2000)));
  };
  const toxta = () => {
    clearTimeout(taymer);
    clearTimeout(sorov);
    clearInterval(tik);
    document.removeEventListener('visibilitychange', chiqdi);
    try {
      ws?.close();
    } catch {}
  };
  // anti-cheat: savol ochiq turganda ilovadan chiqish (eski talaba ekranidagi kabi)
  const chiqdi = async () => {
    if (document.visibilityState !== 'hidden' || st?.ph !== 'q' || !st.open || st.reveal || st.my) return;
    const r = await api('exit', { room: kod, sid: men.sid, q: st.open });
    if (r.n) st = { ...st, ex: r.n };
  };
  document.addEventListener('visibilitychange', chiqdi);
  const tugadi = matn => {
    toxta();
    sakla('sem_' + kod, null);
    mount(ildiz, sarlavha({ nom: 'Seminar' }), bosh({ ikonka: 'dars', nom: 'Seminar yopildi', matn, amal: tugma('Darsga qaytish', { href: '/dars' }) }));
  };

  const yubor = async v => {
    const q = st.open;
    for (const b of maydon.querySelectorAll('button')) b.disabled = true;
    const r = await api('ans', { room: kod, sid: men.sid, q, v, name: men.name, team: men.team });
    if (r.err) {
      mount(maydon, h('div.karta.jl-xabar.jl-xabar--xato', h('p', xm(r.err))));
      return setTimeout(ol_, 1200);
    }
    st = { ...st, my: { a: v } };
    kalit = '';
    chiz();
  };

  function chiz() {
    const s = st;
    const stg = s.stg || 'a';
    // sarlavha: bosqichlar zanjiri (connected progress) + jamoa + qatnashchilar
    const tartib = Object.keys(s.plan || BOSQICH).filter(k => BOSQICH[k]);
    mount(
      bosh_,
      h(
        'div.sem-tepa',
        h('div', h('p.kichik', 'Seminar ' + kod + ' · ' + men.name), h('h1.h2', s.ended || s.ph === 'end' ? 'Seminar yakuni' : BOSQICH[stg] || 'Seminar')),
        h('span.sem-jamoa', ikon('odamlar', { o: 16 }), (s.ren || {})[men.team] || men.team || '—', h('small', ' · ' + (s.n || 0))),
      ),
      h(
        'ol.qadamlar.sem-qadam',
        { 'aria-label': 'Bosqichlar' },
        tartib.map((k, i) => {
          const joriy = tartib.indexOf(stg);
          return h('li', { class: i < joriy || s.ended ? 'bitdi' : i === joriy ? 'joriy' : '', title: BOSQICH[k] }, h('span.yashir', BOSQICH[k]));
        }),
      ),
    );
    const k = [s.ph, s.open, s.reveal ? 1 : 0, s.my ? JSON.stringify(s.my) : '', s.pz, s.lk, s.ended, s.res ? 1 : 0, s.duel?.k].join('|');
    if (k === kalit) return;
    kalit = k;
    clearInterval(tik);
    if (s.ended || s.ph === 'end') return mount(maydon, yakun(s));
    if (s.ph === 'lobby' || !s.ph) return mount(maydon, h('div.karta.jl-xabar', h('h2.h2', 'Seminar boshlanishini kuting'), h('p', 'Siz qo‘shildingiz. Savollar proyektorda boshlanganda shu yerda chiqadi.'), h('p.kichik', (s.n || 0) + ' kishi qo‘shildi')));
    if (s.ph === 'se') return mount(maydon, bosqichNatija(s, stg));
    if (s.ph === 'vote' || s.ph === 've') return mount(maydon, ovoz(s));
    if (s.ph === 'q') return mount(maydon, savol(s));
    mount(maydon, h('div.karta.jl-xabar', h('p', 'Proyektorga qarang.')));
  }

  function vaqtChizigi(s) {
    const q = s.q;
    const bar = h('div.sem-vaqt', h('i'));
    if (!q || s.reveal) return null;
    const tugash = Date.now() + (q.left || 0);
    const jami = (q.sec || 60) * 1000;
    const qoy = () => {
      const l = Math.max(0, tugash - Date.now());
      bar.firstChild.style.width = (100 * l) / jami + '%';
      bar.dataset.son = Math.ceil(l / 1000);
      if (!l) clearInterval(tik);
    };
    if (!s.pz) tik = setInterval(qoy, 250);
    qoy();
    return bar;
  }

  function savol(s) {
    const q = s.q;
    if (!q) return h('div.karta.jl-xabar', h('p', 'Savol proyektorda. Telefonni tayyor tuting.'));
    if (s.duel?.on && !s.duel.on.includes(men.team)) return h('div.karta.jl-xabar', h('h2.h2', 'Duel'), h('p', XATO.watch), h('p.kichik', (s.duel.p || []).map(x => x.join(' — ')).join(' · ')));
    const my = s.my?.a;
    const yashir = (s.hide || {})[men.team];
    const tepa = h('div.karta.sem-savol', h('p.kichik', 'Savol ' + ((s.qi || 0) + 1) + ' / ' + (s.qn || '?') + (s.pz ? ' · pauza' : '') + (s.lk ? ' · qulflangan' : '')), q.typ === 'err' ? xatoMatnli(q, my, s) : h('p.sem-matn', q.t), q.s && h('p.kichik', q.s));
    let maydon_;
    const ochiq = s.reveal && s.q.c != null;
    const holat = j => (ochiq ? (Array.isArray(q.c) ? q.c.includes(j) : Number(q.c) === j) ? ' o-jav--togri' : ' o-jav--sokin' : my != null && String(my).split(',').map(Number).includes(j) ? ' sem-tanlangan' : '');
    if (q.typ === 'num') {
      const inp = h('input.kiritma.kiritma--katta', { inputmode: 'decimal', maxlength: 14, 'aria-label': 'Javob (son)', value: my ?? '', disabled: my != null || ochiq });
      maydon_ = h('form.sem-son', { onsubmit: e => (e.preventDefault(), inp.value.trim() && yubor(inp.value.trim())) }, inp, my == null && !ochiq && tugma('Yuborish', { type: 'submit' }), ochiq && h('p', 'To‘g‘ri javob: ', h('strong', q.c)));
    } else if (q.typ === 'pair') {
      const n = (q.l || []).length;
      const tan = q.l.map((l, i) => h('select.kiritma', { 'aria-label': l, disabled: my != null || ochiq }, h('option', { value: '' }, '—'), q.o.map((o, j) => h('option', { value: j, selected: my != null && Number(String(my).split(',')[i]) === j }, o))));
      maydon_ = h(
        'form.ap-juft',
        { onsubmit: e => (e.preventDefault(), tan.every(x => x.value !== '') && new Set(tan.map(x => x.value)).size === n ? yubor(tan.map(x => x.value).join(',')) : null) },
        q.l.map((l, i) => h('label.ap-juft__q', h('span', l), tan[i], ochiq && h('small', ikon('tasdiq', { o: 14 }), ' ', q.o[q.c[i]]))),
        my == null && !ochiq && tugma('Yuborish', { type: 'submit' }),
      );
    } else if (q.typ === 'err') {
      maydon_ = null;
    } else {
      const multi = q.typ === 'multi';
      const tanlangan = new Set();
      const tug = (q.o || []).map((o, j) =>
        h(
          'button.o-jav',
          {
            type: 'button',
            class: 'o-k' + (j % 4) + holat(j),
            disabled: my != null || ochiq || yashir === j || s.lk || s.pz,
            onclick: e => {
              if (!multi) return yubor(j);
              tanlangan.has(j) ? tanlangan.delete(j) : tanlangan.add(j);
              e.currentTarget.classList.toggle('sem-tanlangan');
            },
          },
          shakl(j),
          h('span', q.typ === 'ev' ? (q.evo || []).find(d => d.id === o)?.sarlavha || o : o),
        ),
      );
      maydon_ = h('div', h('div.o-javoblar', tug), multi && my == null && !ochiq && tugma('Yuborish', { onclick: () => tanlangan.size && yubor([...tanlangan].sort((a, b) => a - b).join(',')), keng: true }));
    }
    const sardor = s.cap?.[men.team] === men.name && !(s.soyaU || []).includes(men.team) && my == null && !ochiq && (q.o || []).length > 2;
    const izoh = ochiq
      ? h('div.karta.ap-fb', { class: s.my?.ok ? 'ap-fb--ok' : my != null ? 'ap-fb--xato' : '' }, h('strong', my == null ? 'Javob bermadingiz' : s.my?.ok ? 'To‘g‘ri!' + (s.bonus ? ' Bonus savol' : '') : 'Noto‘g‘ri'), q.iz && h('p', q.iz))
      : my != null
        ? h('p.kiritma-izoh', { 'data-holat': 'ok' }, ikon('tasdiq', { o: 16 }), ' Javobingiz qabul qilindi. Natija proyektorda ochiladi.')
        : null;
    return h(
      'div.sem-oyin',
      vaqtChizigi(s),
      tepa,
      maydon_,
      (s.ex || 0) > 0 && !ochiq && h('p.imt-ogoh', 'Ilovadan ' + s.ex + ' marta chiqdingiz. 2-chiqishdan keyin javob hisoblanmaydi, 3-chiqishda bosqich yopiladi.'),
      sardor &&
        tugma('SOYA maslahati (−2 ball)', {
          tur: 'oq',
          ikonka: 'uchqun',
          onclick: async e => {
            const b = e.currentTarget;
            b.disabled = true;
            const r = await api('soya', { room: kod, sid: men.sid, q: s.open });
            if (r.err) return b.replaceWith(h('p.kiritma-izoh', { 'data-holat': 'xato' }, xm(r.err)));
            st = { ...st, hide: { ...(st.hide || {}), [men.team]: r.o }, soyaU: [...(st.soyaU || []), men.team] };
            kalit = '';
            chiz();
          },
        }),
      izoh,
    );
  }

  function xatoMatnli(q, my, s) {
    let k = 0;
    const qismlar = String(q.t).split(/(\[\[.+?\]\])/);
    return h(
      'p.sem-matn',
      qismlar.map(t => {
        const m = /^\[\[(.+)\]\]$/.exec(t);
        if (!m) return t;
        const j = k++;
        return h('button.sem-bolak', { type: 'button', class: (s.reveal && Number(q.c) === j ? 'o-jav--togri' : '') + (my != null && Number(my) === j ? ' sem-tanlangan' : ''), disabled: my != null || s.reveal, onclick: () => yubor(j) }, m[1]);
      }),
      h('small.kichik.sem-yordam', ' Jumladagi xato bo‘lakni bosing'),
    );
  }

  function ovoz(s) {
    const my = s.my?.a;
    const yopiq = s.ph === 've';
    return h(
      'div.sem-oyin',
      h('div.karta.sem-savol', h('p.kichik', 'Gumon ovozi'), h('p.sem-matn', 'Sizningcha, «SOYA» kim?'), h('p.kichik', 'Dalillarga tayanib ovoz bering. To‘g‘ri javob oxirgi seminarda ochiladi.')),
      h(
        'div.ruyxat',
        GUMON.map(([q, ism, rol], i) =>
          h(
            'button.qator',
            { type: 'button', class: my != null && Number(my) === i ? 'sem-tanlangan' : '', disabled: my != null || yopiq, onclick: () => yubor(i) },
            h('span.qator__ikon', h('strong', q)),
            h('span.qator__matn', h('span.qator__nom', ism), h('span.qator__meta', h('span', rol))),
          ),
        ),
      ),
      my != null ? h('p.kiritma-izoh', { 'data-holat': 'ok' }, ikon('tasdiq', { o: 16 }), ' Ovozingiz qabul qilindi.') : yopiq ? h('p.kichik', 'Ovoz berish yopildi.') : null,
    );
  }

  function bosqichNatija(s, stg) {
    const r = s.res || {};
    const T = Object.entries(r.t || {}).sort((a, b) => (b[1].pts || 0) - (a[1].pts || 0));
    const meniki = (r.pp || {})[men.name];
    return h(
      'div.sem-oyin',
      h('div.jl-kp', h('div.karta', h('strong', (r.pct ?? s.pct ?? 0) + '%'), h('span', 'guruh natijasi')), meniki && h('div.karta', h('strong', meniki[0]), h('span', 'sizning ball')), meniki && h('div.karta', h('strong', meniki[1] + '/' + meniki[3]), h('span', 'to‘g‘ri javob'))),
      r.mvp && h('div.karta.sem-mvp', ikon('kubok', { o: 22 }), h('span', h('strong', r.mvp.n), ' · bosqich MVP · ' + r.mvp.pts + ' ball')),
      T.length > 0 && h('ol.jl-jadval', T.map(([t, x], i) => h('li', { class: t === men.team ? 'jl-jadval--men' : '' }, h('span.jl-jadval__o', i + 1), h('span', (s.ren || {})[t] || t, h('small', ' · ' + x.p + '%' + (x.o ? ' · dalil ochildi' : ''))), h('strong', x.pts || 0)))),
      h('p.kichik', BOSQICH[stg] + ' bosqichi tugadi. Keyingisi proyektorda boshlanadi.'),
    );
  }

  function yakun(s) {
    const f = s.fin || {};
    const meniki = (f.ps || {})[men.name];
    return h(
      'div.sem-oyin',
      meniki && h('div.jl-kp', h('div.karta', h('strong', meniki[0] + '/' + meniki[1]), h('span', 'to‘g‘ri javob')), h('div.karta', h('strong', meniki[2]), h('span', 'ball')), h('div.karta', h('strong', '+' + meniki[3]), h('span', 'XP'))),
      (f.t || []).length > 0 && blokJadval('Jamoalar', f.t.map(x => [x.n, x.p])),
      (f.mv || []).length > 0 && h('div.karta.sem-mvp', ikon('kubok', { o: 22 }), h('span', 'MVP: ', f.mv.map(x => x.n + (x.k > 1 ? ' ×' + x.k : '')).join(', '))),
      h('div.qator-amal', tugma('Darsga qaytish', { href: '/dars' }), tugma('Profilim', { href: '/kabinet', tur: 'oq' })),
    );
  }
  const blokJadval = (nom, L) => h('section', h('h2.h3', nom), h('ol.jl-jadval', L.map(([n, p], i) => h('li', { class: n === men.team ? 'jl-jadval--men' : '' }, h('span.jl-jadval__o', i + 1), h('span', n), h('strong', p)))));

  ulan();
  aylana();
}
