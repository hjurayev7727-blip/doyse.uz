// A+ guruh darsi (11.12.2026): eski #/aplus/dars modal oynalari va #/aplus/a/<id> test pleyeri o'rniga — v21-A uslubida.
// /dars/material — kun materiali (PDF, tayanch moddalar, «O'qidim»); /dars/jonli — jonli quiz natijasi;
// /dars/yozilish — guruhga yozilish (tarif, Payme yoki karta + chek rasmi); /dars/topshiriq/:id — topshiriqni boshlash; /dars/urinish/:id — test (mashq: javobdan keyin izoh; sinov: taymer, savollar xaritasi).
// API o'zgarmaydi: web.aplus x = dars.home | dars.read | dars.start | attempt | answer | finish | mock.save | mock.finish | contest.*.
import '../styles/bolimlar.css';
import './imtihon.css';
import '../styles/bahor.css';
import '../styles/tolov-oyna.css';
import { FORMATLAR, formatTop } from '../ui/formatlar.js';
import { h, mount, son } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, bosh, tugma, xato, kirishKerak } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { DOYSE_MUALLIF, muallif } from '../ui/ishonch.js';
import { manbaAjrat } from '../core/manba.js';
import { savolMatn, abMatn, bandTozala, shriftUlash, shriftTugmalar } from '../ui/savol-matn.js';
import { ushlab } from '../core/harakat.js';
import { statistika } from '../core/malumot.js';

// P4 (12.12): imtihon sanasi bitta joyda (admin «exam.set» → STATS.exam); tarif nomidagi «(23-dekabrgacha)» shu sanadan yoziladi
const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
let EXAM = '';
statistika().then(s => (EXAM = s?.exam || '')).catch(() => {});
const tarifNom = t => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(EXAM);
  const yangi = m ? `(${+m[3]}-${OY[+m[2] - 1]}gacha)` : '';
  return String(t || '').replace(/\s*\(\d{1,2}-[a-z‘’']+gacha\)/i, yangi ? ' ' + yangi : '');
};

const ap = (x, o = {}) => api('web.aplus', { token: S.token, x, ...o });
const YOL = [{ nom: 'Dars', url: '/dars' }];
const SABAB = { overdue: 'Muddat butunlay o‘tgan', not_found: 'Topshiriq topilmadi', template: 'Test hali tayyor emas', questions: 'Test hali tayyor emas', limit: 'Bugungi bepul limit tugadi', duplicate: 'Bu savolga javob berilgan', expired: 'Vaqt tugadi', locked: 'Vaqt tugadi' };
const sabab = r => SABAB[r?.reason] || SABAB[r?.err] || 'Amal bajarilmadi. Qayta urinib ko‘ring.';
const sahifa = (nom, ...ichi) => ({ title: nom, node: h('div.sahifa', sarlavha({ yol: YOL, nom }), ...ichi) });

export default async function apDars({ p, path, query }) {
  if (!kirganmi()) return sahifa('Dars', kirishKerak('A+ guruh darsi'));
  if (path === '/dars/material') return material();
  if (path === '/dars/jonli') return jonli();
  if (path === '/dars/yozilish') return yozilish(query || new URLSearchParams());
  if (path.startsWith('/dars/topshiriq/')) return topshiriq(p.id);
  return urinish(p.id, query || new URLSearchParams());
}

/* ---------- kun materiali ---------- */
async function material() {
  const r = await ap('dars.home');
  const m = r.student?.material;
  if (!m) return sahifa('Dars materiali', bosh({ ikonka: 'maqola', nom: 'Bugun material yo‘q', matn: 'Ustoz material qo‘shsa, shu yerda ko‘rinadi.', amal: tugma('Darsga qaytish', { href: '/dars', tur: 'oq' }) }));
  const amal = h('div.qator-amal');
  const oqidim = () =>
    mount(
      amal,
      m.read
        ? h('p.kichik', ikon('tasdiq', { o: 16 }), ' O‘qilgan deb belgilangan')
        : tugma('O‘qidim', {
            ikonka: 'tasdiq',
            onclick: async e => {
              e.currentTarget.disabled = true;
              const x = await ap('dars.read', { id: m.id });
              if (x.ok) {
                m.read = 1;
                oqidim();
              } else mount(amal, h('p.imt-ogoh', 'Belgilanmadi. Qayta urinib ko‘ring.'));
            },
          }),
    );
  oqidim();
  const kn = m.key_numbers || m.keyNumbers || [];
  return {
    title: m.topic || 'Dars materiali',
    node: h(
      'div.sahifa',
      sarlavha({ yol: YOL, nom: m.topic || 'Dars materiali', izoh: m.label }),
      h(
        'div.ruyxat',
        ...(m.files || []).map(f =>
          f.url
            ? h('a.qator', { href: f.url, target: '_blank', rel: 'noopener' }, h('span.qator__ikon', ikon('maqola')), h('span.qator__matn', h('strong', f.title), h('small', 'PDF · yangi oynada ochiladi')), ikon('strelka', { o: 18 }))
            : h('div.qator.qator--qulf', h('span.qator__ikon', ikon('maqola')), h('span.qator__matn', h('strong', f.title), h('small', 'Havola ochilmadi'))),
        ),
      ),
      !(m.files || []).length && h('p.kichik', 'Fayl biriktirilmagan.'),
      kn.length > 0 && h('section.karta', h('h2.h3', 'Tayanch moddalar'), h('div.ap-kn', kn.map(k => h('span', h('b', k.n), ' ', k.l)))),
      amal,
    ),
  };
}

/* ---------- jonli quiz natijasi ---------- */
async function jonli() {
  const r = await ap('dars.home');
  const L = r.student?.live;
  if (!L) return sahifa('Jonli quiz', bosh({ ikonka: 'oyinlar', nom: 'Jonli quiz hali bo‘lmagan', matn: 'Ustoz guruhda jonli quiz o‘tkazsa, natijangiz shu yerda chiqadi.', amal: tugma('Darsga qaytish', { href: '/dars', tur: 'oq' }) }));
  return sahifa(
    L.title || 'Jonli quiz',
    h(
      'div.jl-kp',
      h('div.karta', h('strong', L.mine == null ? '—' : L.mine + ' / ' + L.total), h('span', L.mine == null ? 'qatnashmadingiz' : 'to‘g‘ri javob')),
      L.place && h('div.karta', h('strong', L.place + '-o‘rin'), h('span', 'guruhda')),
    ),
    tugma('Darsga qaytish', { href: '/dars', tur: 'oq' }),
  );
}

/* ---------- topshiriqni boshlash ---------- */
async function topshiriq(id) {
  if (!/^\d{1,12}$/.test(String(id))) return sahifa('Topshiriq', xato('id'));
  const r = await ap('dars.home');
  const st = (r.student?.steps || []).concat(r.student?.debts || []).find(x => String(x.assignmentId || x.id) === String(id));
  const tur = st?.kind || r.student?.kinds?.[id];
  const katta = tur === 'haftalik' || tur === 'modul';
  const xabar = h('div');
  const boshla = async e => {
    if (e?.currentTarget) e.currentTarget.disabled = true;
    const x = await ap('dars.start', { id: +id });
    if (x.ok && x.id) return bor('/dars/urinish/' + x.id, { almashtir: true });
    mount(xabar, h('p.imt-ogoh', sabab(x)));
  };
  if (!katta) {
    const x = await ap('dars.start', { id: +id });
    if (x.ok && x.id) {
      bor('/dars/urinish/' + x.id, { almashtir: true });
      return sahifa(st?.title || 'Topshiriq', h('p.kichik', 'Test ochilmoqda…'));
    }
    return sahifa(st?.title || 'Topshiriq', bosh({ ikonka: 'vazifa', nom: 'Boshlab bo‘lmadi', matn: sabab(x), amal: tugma('Darsga qaytish', { href: '/dars', tur: 'oq' }) }));
  }
  return sahifa(
    st?.title || 'Sertifikat formatidagi test',
    h(
      'section.karta.imt-kirish',
      h('h2.h3', 'Sertifikat formatidagi test'),
      h('p', '45 topshiriq, 90 daqiqa. Boshlagach taymer to‘xtamaydi — tayyor bo‘lganda boshlang.'),
      h('div.qator-amal', tugma('Boshlash', { onclick: boshla, ikonka: 'strelka' }), tugma('Keyinroq', { href: '/dars', tur: 'oq' })),
      xabar,
    ),
  );
}

/* ---------- test pleyeri ---------- */
async function urinish(id, query = new URLSearchParams()) {
  const r = await ap('attempt', { id });
  if (!r.ok) return sahifa('Test', bosh({ ikonka: 'vazifa', nom: 'Urinish topilmadi', amal: tugma('Darsga qaytish', { href: '/dars', tur: 'oq' }) }));
  const at = r.attempt;
  const qi = Object.fromEntries((r.questions || []).map(q => [q.id, q]));
  const ids = at.plan?.length ? at.plan.map(x => x.q) : at.question_ids || [];
  const L = ids.map(i => qi[i]).filter(Boolean);
  const A = Object.fromEntries((r.answers || []).map(x => [x.question_id, x]));
  const sinov = at.mode === 'mock' || at.mode === 'contest';
  // P55 (12.12): darslik testi — sarlavha dars nomi, yo'l Sertifikat › darslik
  const { DARSLIKLAR } = query.get('d') ? await import('./sertifikat.js') : {};
  const dk = DARSLIKLAR?.find(x => x.darslar.some(y => y.m === query.get('d')));
  const dl = dk?.darslar.find(y => y.m === query.get('d'));
  const yolU = dk ? [{ nom: 'Sertifikat', url: '/sertifikat' }, { nom: dk.nom, url: '/sertifikat/darslik/' + dk.sinf }] : YOL;
  const nom = dl ? dl.t : at.mode === 'contest' ? 'Musobaqa' : sinov ? 'Sinov imtihoni' : at.label === 'blitz' ? 'Blits' : at.mode === 'daily' ? 'Kunlik test' : 'Topshiriq';
  let i = 0;
  if (!at.finished_at && !sinov) {
    const k = L.findIndex(q => !A[q.id]);
    i = k < 0 ? L.length - 1 : k;
  }
  const joy = shriftUlash(h('div.ap-test'));
  const sar = sarlavha({ yol: yolU, nom });
  // 18.12 (Sultan): «Topshiriq» sarlavhasi kerak emas — faqat ekran o'quvchi uchun qoladi
  if (nom === 'Topshiriq') sar.querySelector('h1')?.classList.add('yashir');
  const node = h('div.sahifa.ap', sar, joy);
  let taymer = 0;

  const javob = q => A[q.id]?.response;
  const qoy = (q, resp) => {
    A[q.id] = { ...(A[q.id] || {}), question_id: q.id, response: resp };
    if (sinov) ap(at.mode === 'contest' ? 'contest.save' : 'mock.save', { attempt: at.id, q: q.id, response: resp }).then(x => !x.ok && x.reason && ogoh(sabab(x)));
    chiz();
  };
  const ogohJoy = h('div');
  const ogoh = t => mount(ogohJoy, h('p.imt-ogoh', t));
  const yakunla = async () => {
    clearInterval(taymer);
    if (at.mode === 'contest') {
      await ap('contest.finish', { attempt: at.id });
      return bor('/sertifikat', { almashtir: true });
    }
    await ap(sinov ? 'mock.finish' : 'finish', { attempt: at.id });
    const y = await ap('attempt', { id: at.id });
    if (y.ok) Object.assign(at, y.attempt);
    natija();
  };

  function savolTana(q, qulf) {
    const p = q.payload || {};
    const t = q.type;
    const r0 = javob(q);
    if (t === 'single' || t === 'fill_blank' || t === 'case' || t === 'multi') {
      const kop = t === 'multi';
      const tanlangan = kop ? r0?.indexes || [] : r0?.index != null ? [r0.index] : [];
      const fb = A[q.id]?.fb;
      return [
        // 18.12 (Sultan): «1. 1)» takror raqam yo'q — fikrlar imtihondagidek kartada, bitta raqam bilan
        p.statements?.length
          ? h('ol.imt-fikrlar', { role: 'list' }, p.statements.map((s, k) => h('li.imt-fikrlar__i', h('span.imt-fikrlar__b', { 'aria-hidden': 'true' }, (/^\s*([a-e])[).]/.exec(s) || [])[1] || String(k + 1)), h('span.imt-fikrlar__t', abMatn(bandTozala(s))))))
          : null,
        h(
          'div.imt-v-guruh',
          (p.options || []).map((o, j) => {
            let sinf = tanlangan.includes(j) ? '.imt-v--tanlangan' : '';
            if (fb) sinf = ansIdx(fb.answer).includes(j) ? '.imt-v--togri' : tanlangan.includes(j) ? '.imt-v--xato' : '';
            return h('button.imt-v' + sinf, { type: 'button', disabled: qulf, onclick: () => qoy(q, kop ? { indexes: tanlangan.includes(j) ? tanlangan.filter(x => x !== j) : [...tanlangan, j].sort() } : { index: j }) }, h('i.imt-v__h', kop ? (tanlangan.includes(j) ? ikon('tasdiq', { o: 14 }) : '') : 'ABCDEFGH'[j]), h('span.imt-v__matn', abMatn(o)));
          }),
        ),
        kop ? h('p.kichik', 'Bir nechta javob tanlanadi.') : null,
      ];
    }
    if (t === 'matching') {
      const m = r0?.map || p.left.map(() => -1);
      return [
        h(
          'div.ap-juft',
          p.left.map((l, k) =>
            h(
              'label.ap-juft__q',
              h('span', l),
              h(
                'select.kiritma',
                { disabled: qulf, onchange: e => qoy(q, { map: m.map((v, z) => (z === k ? Number(e.target.value) : v)) }) },
                h('option', { value: -1 }, 'Tanlang'),
                p.right.map((o, z) => h('option', { value: z, selected: m[k] === z }, o)),
              ),
            ),
          ),
        ),
      ];
    }
    if (t === 'ordering') {
      const o = r0?.order || p.items.map((_, k) => k);
      const almash = (a, b) => {
        if (b < 0 || b >= o.length) return;
        const n = o.slice();
        [n[a], n[b]] = [n[b], n[a]];
        qoy(q, { order: n });
      };
      return [
        h(
          'ol.ap-tartib',
          o.map((k, z) =>
            h(
              'li.karta',
              h('span.ap-tartib__n', z + 1),
              h('span', p.items[k]),
              h('span.ap-tartib__t', h('button.ibtn', { type: 'button', disabled: qulf || !z, 'aria-label': 'Yuqoriga', onclick: () => almash(z, z - 1) }, '↑'), h('button.ibtn', { type: 'button', disabled: qulf || z === o.length - 1, 'aria-label': 'Pastga', onclick: () => almash(z, z + 1) }, '↓')),
            ),
          ),
        ),
      ];
    }
    const ta = h('textarea.kiritma', { rows: 3, maxlength: 300, disabled: qulf, 'aria-label': 'Javobingiz', onchange: e => e.target.value.trim() && (A[q.id] = { ...(A[q.id] || {}), question_id: q.id, response: { text: e.target.value.trim() } }) }, r0?.text || '');
    return [ta];
  }

  function chiz() {
    const q = L[i];
    if (!q || (at.finished_at && (sinov || i >= L.length))) return natija();
    const fb = !sinov && A[q.id]?.fb;
    const qulf = !!fb || !!at.finished_at;
    const pastki = sinov
      ? h('div.imt-pastki', tugma('Oldingi', { tur: 'oq', disabled: !i, onclick: () => ((i -= 1), chiz()) }), i + 1 < L.length ? tugma('Keyingi', { onclick: () => ((i += 1), chiz()), ikonka: 'strelka' }) : tugma('Ko‘rib chiqish', { onclick: korib }))
      : fb
        ? h('div.imt-pastki', h('span'), tugma(i + 1 < L.length ? 'Keyingi' : 'Natija', { ikonka: 'strelka', onclick: () => (i + 1 < L.length ? ((i += 1), chiz(), scrollTo({ top: 0 })) : yakunla()) }))
        : h('div.imt-pastki', h('span'), tugma('Javob berish', { onclick: yubor, disabled: !javob(q) && !['open', 'ordering'].includes(q.type) }));
    const xarita = sinov
      ? h(
          'aside.karta.ap-xarita',
          h('div.ap-taymer', h('span', 'Qolgan vaqt'), h('b.taymer', { id: 'ap-t' }, '…')),
          h('p.kichik', Object.keys(A).filter(k => A[k].response).length + ' / ' + L.length + ' javob'),
          h('div.imt-xarita__panjara', L.map((x, z) => h('button.imt-n', { type: 'button', class: [z === i && 'ap-joriy', A[x.id]?.response && 'imt-n--javob'].filter(Boolean).join(' '), 'aria-current': z === i ? 'step' : null, onclick: () => ((i = z), chiz()) }, z + 1))),
          ushlab(tugma('Yakunlash', { tur: 'oq', keng: true }), yakunla, { matn: 'Bosib turing — test yakunlanadi' }),
        )
      : null;
    mount(
      joy,
      h(
        'div.ap-ustun',
        h(
          'section.karta.ap-savol',
          h('div.ap-bosh', h('span.ap-hisob', i + 1 + ' / ' + L.length), shriftTugmalar(joy)),
          q.context ? h('p.kichik.ap-kontekst', q.context) : null,
          // 18.12 (Sultan): raqamdan keyin savol shu qatorda davom etadi («1. Quyidagilardan…»)
          ...(b => (b[0].prepend(h('b.ix-s__n', i + 1 + '.'), ' '), b))(savolMatn(String(q.stem || '').replace(/^\s*\d{1,3}\s*[.)]\s+/, ''))),
          ...savolTana(q, qulf),
          fb ? h('div.imt-fikr' + (fb.correct ? '.imt-fikr--ok' : ''), h('strong', fb.correct ? 'To‘g‘ri!' : 'Noto‘g‘ri.'), fb.correct ? null : h('p', 'To‘g‘ri javob: ' + ansMatn(q, fb.answer)), fb.explanation ? h('p', fb.explanation) : !fb.correct ? h('p', 'To‘g‘ri javobni darslikdan qayta o‘qing.') : null, fb.sourceNote || manbaAjrat(q.stem)[1] ? h('p.kichik', ikon('kitob', { o: 14 }), ' Manba: ' + (fb.sourceNote || manbaAjrat(q.stem)[1])) : null) : null,
          muallif({ tuzgan: DOYSE_MUALLIF }),
          ogohJoy,
          pastki,
        ),
        xarita,
      ),
    );
    if (sinov) taymerYur();
  }

  function korib() {
    const n = Object.keys(A).filter(k => A[k].response).length;
    mount(ogohJoy, h('div.karta.ap-korib', h('p', n + ' / ' + L.length + ' savolga javob berildi.'), h('div.qator-amal', tugma('Yakunlash', { onclick: yakunla }), tugma('Qaytish', { tur: 'oq', onclick: () => mount(ogohJoy) }))));
  }

  async function yubor(e) {
    const q = L[i];
    let rs = javob(q);
    if (q.type === 'ordering' && !rs) rs = { order: q.payload.items.map((_, k) => k) };
    if (q.type === 'open') {
      const t = joy.querySelector('textarea')?.value.trim();
      rs = t ? { text: t } : null;
    }
    if (!rs) return ogoh('Avval javobni tanlang.');
    e.currentTarget.disabled = true;
    const x = await ap('answer', { attempt: at.id, q: q.id, response: rs, ms: 5000 });
    if (!x.ok) {
      ogoh(sabab(x));
      if (x.reason === 'duplicate') {
        i += 1;
        chiz();
      }
      return;
    }
    A[q.id] = { question_id: q.id, response: rs, fb: x, is_correct: x.correct };
    chiz();
  }

  function taymerYur() {
    clearInterval(taymer);
    if (!at.deadline_at) return;
    const tik = () => {
      const el = document.getElementById('ap-t');
      if (!el) return clearInterval(taymer);
      const s = Math.max(0, Math.round((new Date(at.deadline_at) - Date.now()) / 1000));
      el.textContent = Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      if (!s) yakunla();
    };
    tik();
    taymer = setInterval(tik, 1000);
  }

  function natija() {
    clearInterval(taymer);
    if (!at.finished_at) {
      mount(joy, h('p.kichik', 'Natija hisoblanmoqda…'));
      return void yakunla();
    }
    const n = L.length;
    const c = at.correct_count != null ? at.correct_count : Object.values(A).filter(x => x.is_correct || x.fb?.correct).length;
    const foiz = sinov ? Math.round(((at.scaled_score || 0) / 75) * 100) : Math.round((c / Math.max(n, 1)) * 100);
    const bd = at.breakdown?.byDoc || [];
    mount(
      joy,
      h(
        'section.karta.imt-ball',
        h('div.imt-ball__halqa', { style: { '--f': foiz } }, h('strong', sinov ? Math.round(at.scaled_score || 0) + '/75' : c + '/' + n)),
        h('div.imt-ball__matn', h('h2.h3', sinov ? (at.grade ? 'Daraja: ' + at.grade : 'Natija') : 'To‘g‘ri javoblar'), sinov ? h('p.kichik', (at.correct_count || 0) + ' ta to‘g‘ri') : null, h('div.qator-amal', tugma('Darsga qaytish', { href: '/dars' }), tugma('Xatolar ustida ishlash', { href: '/mashq/xatolar', tur: 'oq' }))),
      ),
      bd.length
        ? h(
            'section.karta',
            h('h2.h3', 'Hujjatlar bo‘yicha'),
            h(
              'div.ap-bd',
              bd.map(d => {
                const p = Math.round((d.earned / Math.max(d.max, 1)) * 100);
                return h('div', h('span', d.title || d.doc), h('b', p + '%'), h('i', h('b', { style: { width: p + '%', background: p < 50 ? 'var(--xato)' : p < 75 ? 'var(--sariq)' : 'var(--ok)' } })));
              }),
            ),
          )
        : null,
    );
  }

  chiz();
  return { title: nom, node };
}

function ansIdx(a) {
  if (!a) return [];
  if (a.index != null) return [a.index];
  return a.indexes || [];
}
function ansMatn(q, a) {
  const p = q.payload || {};
  if (!a) return '';
  if (a.index != null) return (p.options || [])[a.index];
  if (a.indexes) return a.indexes.map(i => p.options[i]).join('; ');
  if (a.map) return p.left.map((l, i) => l + ' → ' + (p.right[a.map[i]] || '')).join('; ');
  if (a.order) return a.order.map(i => p.items[i]).join(' → ');
  return a.show || '';
}

/* ---------- guruhga yozilish (Payme yoki karta + chek) ---------- */
const som = n => son(n) + ' so‘m';
async function yozilish(query) {
  const r = await ap('dars.home');
  const J = r.join || {};
  const nom = 'Guruhga yozilish';
  if (r.student) return sahifa(nom, bosh({ ikonka: 'odamlar', nom: 'Siz guruhdasiz', amal: tugma('Darsga o‘tish', { href: '/dars' }) }));
  if (J.status === 'pending')
    return sahifa(nom, bosh({ ikonka: 'soat', nom: 'So‘rovingiz ko‘rib chiqilmoqda', matn: (J.last_group ? J.last_group + ' guruhi · ' : '') + 'To‘lov cheki tekshiruvda. Tasdiqlangach guruhga avtomatik qo‘shilasiz — A+ botda xabar keladi.', amal: tugma('Yangilash', { tur: 'oq', onclick: () => bor('/dars/yozilish', { almashtir: true }) }) }));
  const G = J.groups || [];
  if (J.status === 'closed' || !G.length) return sahifa(nom, bosh({ ikonka: 'odamlar', nom: 'Hozir yozilish yopiq', matn: 'Yangi guruh ochilganda A+ botda xabar beramiz.', amal: tugma('Darsga qaytish', { href: '/dars', tur: 'oq' }) }));
  // P12 (12.12): guruh bosilganda avval guruh haqida sahifa, keyin «Yozilish» — to'lov formasi
  const gq = Number(query.get('g')) || null;
  // 20.12 22:46: ?k=bahor|live|individual — format kartalaridan (guruh id ni bilmasdan); bir nechta bo'lsa eng yangisi
  const kf = FORMATLAR.find(f => f.k === query.get('k'));
  const tanlangan = G.find(x => x.id === gq) || (kf ? G.filter(x => kf.rx.test(x.name || '')).sort((a, b) => b.id - a.id)[0] : null);
  if (kf && !tanlangan) return sahifa(nom, bosh({ ikonka: 'odamlar', nom: kf.nom + ' — yozilish tez orada', matn: 'Joylar ochilganda A+ botda xabar beramiz.', amal: tugma('Darsga qaytish', { href: '/dars', tur: 'oq' }) }));
  if (!query.get('f')) {
    if (tanlangan) return guruhHaqida(tanlangan);
    return sahifa(nom, h('div.ruyxat', G.map(x => h('a.qator', { href: '/dars/yozilish?g=' + x.id }, h('span.qator__ikon', ikon('odamlar')), h('span.qator__matn', h('strong', x.name), h('small', [x.teacher_name, x.members && x.members + ' a’zo', narxDan(x)].filter(Boolean).join(' · '))), ikon('ong', { o: 18, sinf: 'qator__strelka' })))));
  }
  const st = { g: tanlangan?.id || G[0].id, o: query.get('o') || null, img: null }; // 20.12: /bahor dan tanlangan tarif
  const joy = h('div.ap-yoz');
  const xabar = h('div');
  const ism = h('input.kiritma', { maxlength: 120, autocomplete: 'name', value: J.name || '', placeholder: 'Ism-familiya', 'aria-label': 'Ism-familiya' });
  const tel = J.has_phone ? null : h('input.kiritma', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '90 123 45 67', 'aria-label': 'Telefon' });
  const chegirma = x => (x.list_price_uzs ? 1 - x.price_uzs / x.list_price_uzs : 0);
  const fayl = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => rasm(e.target.files[0]) });
  function rasm(f) {
    if (!f || !/^image\//.test(f.type)) return mount(xabar, h('p.imt-ogoh', 'Faqat rasm (JPG, PNG).'));
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1600 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        const x = c.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(im, 0, 0, c.width, c.height);
        let q = 0.85;
        let d = c.toDataURL('image/jpeg', q);
        while (d.length > 2e6 && q > 0.4) d = c.toDataURL('image/jpeg', (q -= 0.15));
        if (d.length > 2e6) return mount(xabar, h('p.imt-ogoh', 'Rasm juda katta.'));
        st.img = d;
        chiz();
      };
      im.onerror = () => mount(xabar, h('p.imt-ogoh', 'Rasmni o‘qib bo‘lmadi.'));
      im.src = fr.result;
    };
    fr.readAsDataURL(f);
  }
  async function yubor(e) {
    const f = { group: st.g, option: st.o, full_name: ism.value.trim(), phone: tel ? tel.value.trim() : '' };
    if (f.full_name.length < 2) return mount(xabar, h('p.imt-ogoh', 'Ism-familiyangizni yozing.'));
    if (tel && f.phone.replace(/\D/g, '').length < 9) return mount(xabar, h('p.imt-ogoh', 'Telefon raqamini to‘g‘ri kiriting.'));
    if (!st.img) return mount(xabar, h('p.imt-ogoh', 'Avval chek rasmini tanlang.'));
    e.currentTarget.disabled = true;
    const x = await ap('dars.join', { ...f, data: st.img });
    if (!x.ok) {
      e.currentTarget.disabled = false;
      return mount(xabar, h('p.imt-ogoh', x.message || 'Yuborilmadi.'));
    }
    mount(joy, bosh({ ikonka: 'tasdiq', nom: 'Chek qabul qilindi', matn: x.message || 'Tasdiqlangach guruhga avtomatik qo‘shilasiz.', amal: tugma('Darsga qaytish', { href: '/dars' }) }));
  }
  // 20.12 (Sultan «tariflar sahifasidek kreativ»): BAHOR oqimiga yozilish — /tariflar oynasi uslubida bitta sotuv kartasi
  const fmt = tanlangan ? formatTop(tanlangan.name) : null;
  const bahorMi = !!fmt;
  let kartaOchiq = false;
  function bahorChiz(g, O, o) {
    const off = x => Math.round(chegirma(x) * 100);
    const payme = async e => {
      const b = e.currentTarget;
      b.disabled = true;
      b.classList.add('to-yuklanmoqda');
      const x = await ap('dars.payme', { group: st.g, option: st.o });
      b.disabled = false;
      b.classList.remove('to-yuklanmoqda');
      if (x.url) location.assign(x.url);
      else mount(xabar, h('p.imt-ogoh', 'Payme hozir ishlamayapti — karta orqali to‘lang.'));
    };
    const ICH = {
      bahor: [['vazifa', 'Test'], ['soat', '21:00'], ['ustoz', 'Ma’ruza'], ['kubok', 'Liga']],
      live: [['ustoz', 'Seminar'], ['vazifa', 'Tekshiruv'], ['odamlar', '12 kishi'], ['kalendar', 'Haftada 3']],
      individual: [['ustoz', '1:1'], ['kalendar', 'Vaqt'], ['vazifa', 'Reja'], ['kubok', 'Natija']],
    }[fmt.k];
    mount(
      joy,
      h(
        'div.to-sahifa-joy',
        J.status === 'rejected' ? h('p.imt-ogoh', 'Oldingi so‘rov rad etilgan — to‘g‘ri chekni qayta yuboring.') : null,
        h(
          'section.to-oyna.to-sahifa.to-oyna--a.ap-bahor',
          h(
            'div.to-hero',
            h('img.ap-bahor__belgi', { src: '/rasm/bezak/' + fmt.rasm + '.webp', alt: fmt.nom, width: 96, height: 96, decoding: 'async' }),
            h('strong.to-sarlavha', fmt.k === 'bahor' ? 'A+ BAHOR 2027' : fmt.nom),
            h('span.to-ost', (fmt.k === 'bahor' ? [g.name.replace(/^A\+ BAHOR\s*·\s*/i, ''), g.members ? g.members + ' a’zo' : null, '13-martgacha'] : [fmt.teg, g.seats ? Math.max(0, g.seats - (Number(g.members) || 0)) + ' joy qoldi' : null]).filter(Boolean).join(' · ')),
            h('ul.to-royxat', ...ICH.map(([e, t]) => h('li', h('span.to-royxat__ikon', { 'aria-hidden': 'true' }, ikon(e, { o: 20 })), t))),
          ),
          h(
            'div.to-tana',
            h(
              'div.to-rejalar',
              ...O.map(x =>
                h(
                  'button.to-reja',
                  { type: 'button', 'aria-pressed': String(x.code === o?.code), onclick: () => ((st.o = x.code), chiz()) },
                  off(x) ? h('i.to-reja__nishon', '−' + off(x) + '%') : null,
                  h('span.to-reja__nom', fmt.k === 'bahor' && /paket|imtihon/i.test(x.code + x.title) ? '13-martgacha' : tarifNom(x.title)),
                  h('b.to-reja__narx', son(x.price_uzs)),
                  x.list_price_uzs ? h('s.ap-bahor__eski', son(x.list_price_uzs)) : null,
                ),
              ),
            ),
            J.payme ? h('button.to-cta', { type: 'button', onclick: payme }, h('span', 'Olish · ' + (o ? som(o.price_uzs) : ''))) : null,
            J.payme ? h('div.to-ishonch', h('span', ikon('qulf', { o: 14 }), 'Payme · darhol guruhga qo‘shilasiz')) : null,
            xabar,
            J.card && J.payme ? h('button.ap-bahor__karta', { type: 'button', onclick: () => ((kartaOchiq = !kartaOchiq), chiz()) }, 'Karta orqali to‘lash') : null,
            J.card && (kartaOchiq || !J.payme)
              ? h(
                  'div.ap-bahor__chek',
                  h('div.ap-bahor__maydon', ism, tel),
                  h('button.qator', { type: 'button', onclick: () => navigator.clipboard?.writeText(J.card.number) }, h('span.qator__ikon', ikon('hamyon')), h('span.qator__matn', h('strong', J.card.number), h('small', (J.card.holder || '') + ' · nusxalash'))),
                  h('label.ap-chek', fayl, st.img ? [h('img', { src: st.img, alt: 'Chek' }), h('span', 'Chek tanlandi · almashtirish')] : [h('strong', 'Chek rasmi'), h('small.kichik', (o ? som(o.price_uzs) : '') + ' o‘tkazib, skrinshotini yuklang')]),
                  tugma('Chekni yuborish', { tur: J.payme ? 'oq' : 'sariq', keng: true, onclick: yubor }),
                )
              : null,
          ),
        ),
      ),
    );
  }
  function chiz() {
    const g = G.find(x => x.id === st.g) || G[0];
    const O = g.options || [];
    const eng = O.reduce((b, o) => (!b || chegirma(o) >= chegirma(b) ? o : b), null);
    const o = O.find(x => x.code === st.o) || eng;
    st.o = o?.code;
    if (bahorMi) return bahorChiz(g, O, o);
    mount(
      joy,
      J.status === 'rejected' ? h('p.imt-ogoh', 'Oldingi so‘rov rad etilgan — to‘g‘ri chekni qayta yuboring.') : null,
      // 20.12 (Sultan «faqat matndan iborat sahifa»): guruh oldindan tanlangan bo'lsa (/bahor dan) — ro'yxat emas, rasmli guruh kartasi
      tanlangan
        ? h('section.karta.bh-oqim.ap-guruh-karta',
            h('p.bh-teg', /bahor/i.test(g.name) ? 'A+ BAHOR 2027' : 'Guruh'),
            h('h2.h2', g.name),
            h('div.bh-ustoz', h('span.bh-av', 'SJ'), h('span', h('b', g.teacher_name || 'Sultan Juraev'), h('small', [g.members ? g.members + ' a’zo' : null, '21:00 nazorat'].filter(Boolean).join(' · ')))))
        : h('section.karta', h('h2.h3', '1. Guruh'), h('div.ruyxat', G.map(x => h('button.qator', { type: 'button', 'aria-pressed': String(x.id === g.id), class: x.id === g.id ? 'ap-tanlangan' : '', onclick: () => ((st.g = x.id), (st.o = null), chiz()) }, h('span.qator__ikon', ikon('odamlar')), h('span.qator__matn', h('strong', x.name), h('small', [x.teacher_name, x.members && x.members + ' a’zo'].filter(Boolean).join(' · '))), x.id === g.id ? ikon('tasdiq', { o: 18 }) : null)))),
      h(
        'section.karta',
        h('h2.h3', tanlangan ? 'Tarif' : '2. Tarif'),
        h(
          'div.ap-tarif',
          O.map(x => {
            const off = Math.round(chegirma(x) * 100);
            return h('button.karta', { type: 'button', 'aria-pressed': String(x.code === o?.code), onclick: () => ((st.o = x.code), chiz()) }, h('small', tarifNom(x.title) + (eng && x.code === eng.code && off ? ' · eng foydali' : '')), h('strong', som(x.price_uzs)), x.list_price_uzs ? h('span.kichik', h('s', som(x.list_price_uzs)), ' −' + off + '%') : null);
          }),
        ),
        J.credit ? h('p.kichik', 'Premium qoldig‘ingiz (' + som(J.credit) + ') narxdan ayirilgan.') : null,
      ),
      h('section.karta.ap-kirish', h('h2.h3', tanlangan ? 'Ma’lumotlar' : '3. Ma’lumotlar'), h('label.maydon', h('span', 'Ism-familiya'), ism), tel ? h('label.maydon', h('span', 'Telefon'), tel) : null),
      J.payme
        ? h(
            'section.karta.ap-kirish',
            h('h2.h3', 'To‘lov'),
            tugma('Payme · ' + (o ? som(o.price_uzs) : ''), {
              keng: true,
              onclick: async e => {
                e.currentTarget.disabled = true;
                const x = await ap('dars.payme', { group: st.g, option: st.o });
                e.currentTarget.disabled = false;
                if (x.url) location.assign(x.url);
                else mount(xabar, h('p.imt-ogoh', 'Payme hozir ishlamayapti — karta orqali to‘lang.'));
              },
            }),
          )
        : null,
      J.card
        ? h(
            // 20.12 (Sultan «faqat matn»): Payme bor bo'lsa karta+chek yo'li yig'ilgan holda
            J.payme ? 'details.karta.ap-kirish.ap-karta-yol' : 'section.karta.ap-kirish',
            J.payme ? h('summary.h3', 'Karta orqali (chek bilan)') : h('h2.h3', 'Karta orqali'),
            h('p.kichik', (o ? som(o.price_uzs) + 'ni' : 'To‘lovni') + ' kartaga o‘tkazing va chek rasmini yuklang.' + (J.card.note ? ' ' + J.card.note : '')),
            h('button.qator', { type: 'button', onclick: () => navigator.clipboard?.writeText(J.card.number) }, h('span.qator__ikon', ikon('hamyon')), h('span.qator__matn', h('strong', J.card.number), h('small', (J.card.holder || '') + ' · nusxalash'))),
            h('label.ap-chek', fayl, st.img ? [h('img', { src: st.img, alt: 'Chek' }), h('span', 'Chek tanlandi · almashtirish')] : [h('strong', 'Chek rasmini tanlang'), h('small.kichik', 'JPG, PNG · telefon skrinshoti ham bo‘ladi')]),
            tugma('Chekni yuborish', { tur: J.payme ? 'oq' : 'sariq', keng: true, onclick: yubor }),
          )
        : null,
      xabar,
      // P74 (12.12): kompyuterda o'ngda buyurtma xulosasi
      h('aside.karta.ap-xulosa', h('h2.h3', 'Buyurtma'), h('dl', h('dt', 'Guruh'), h('dd', g.name), h('dt', 'Tarif'), h('dd', o ? tarifNom(o.title) : '—'), h('dt', 'Jami'), h('dd', h('strong', o ? som(o.price_uzs) : '—'))), o?.list_price_uzs ? h('p.kichik', 'Tejaysiz: ' + som(o.list_price_uzs - o.price_uzs)) : null),
    );
  }
  chiz();
  if (bahorMi) return { title: (fmt.k === 'bahor' ? 'A+ BAHOR 2027' : fmt.nom) + ' · yozilish', node: h('div.sahifa', joy) };
  return sahifa(nom, joy);
}

const narxDan = g => {
  const P = (g.options || []).map(o => o.price_uzs).filter(Boolean);
  return P.length ? Math.min(...P).toLocaleString('ru-RU').replace(/,/g, ' ') + ' so‘mdan' : '';
};

function guruhHaqida(g) {
  return {
    title: g.name,
    node: h(
      'div.sahifa',
      sarlavha({ yol: [...YOL, { nom: 'Guruhga yozilish', url: '/dars/yozilish' }], nom: g.name, izoh: [g.teacher_name, g.members && g.members + ' a’zo'].filter(Boolean).join(' · ') }),
      h(
        'section.karta.ap-haqida',
        g.description ? h('p', g.description) : null,
        h(
          'ul.ap-haqida__ruyxat',
          h('li', ikon('kalendar', { o: 18 }), 'Har kuni dars, material va uyga vazifa'),
          h('li', ikon('vazifa', { o: 18 }), 'Testlar, kazuslar va haftalik reyting'),
          h('li', ikon('ustoz', { o: 18 }), (g.teacher_name || 'Ustoz') + ' — savollaringizga javob beradi'),
          h('li', ikon('telegram', { o: 18 }), 'Telegram guruh va Doyse «Dars» bo‘limi'),
        ),
        (g.options || []).length > 0 && h('div.ap-tarif', ...g.options.map(o => h('div.karta', h('small', tarifNom(o.title)), h('strong', som(o.price_uzs)), o.list_price_uzs ? h('span.kichik', h('s', som(o.list_price_uzs))) : null))),
      ),
      h('div.qator-amal', tugma('Yozilish', { href: '/dars/yozilish?g=' + g.id + '&f=1', ikonka: 'strelka' }), tugma('Boshqa guruhlar', { tur: 'oq', href: '/dars/yozilish' })),
    ),
  };
}
