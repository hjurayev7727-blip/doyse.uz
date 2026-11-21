// Lokal sinov: A+ /api/doyse o'rnida soxta server (barcha savol turlari). Ishga tushirish: node test/aplus_mock.mjs (port 8829)
import http from 'node:http';
const OWN = [9104, 9188]; // A+ ning o'z obunasi bor sinov foydalanuvchilari ('home' va 'exists' bir xil javob bersin)
const SEC = 'lokal-sinov-kaliti-0123456789abcdef0123';
const Q = [
  {
    id: 1,
    type: 'single',
    stem: 'Konstitutsiya qachon qabul qilingan?',
    context: null,
    payload: { options: ['1991', '1992', '2023', '1995'] },
    ans: { index: 1 },
  },
  {
    id: 2,
    type: 'multi',
    stem: 'Qaysilari davlat organi?',
    context: null,
    payload: { options: ['Oliy Majlis', 'Kasaba uyushmasi', 'Prezident', 'Partiya'] },
    ans: { indexes: [0, 2] },
  },
  {
    id: 3,
    type: 'matching',
    stem: 'Moslang',
    context: null,
    payload: { left: ['JK', 'FK'], right: ['Fuqarolik kodeksi', 'Jinoyat kodeksi'] },
    ans: { map: [1, 0] },
  },
  {
    id: 4,
    type: 'ordering',
    stem: 'Tartiblang',
    context: null,
    payload: { items: ['Hukm', 'Tergov', 'Sud'] },
    ans: { order: [1, 2, 0] },
  },
  {
    id: 5,
    type: 'case',
    stem: 'Kazus: qaysi modda?',
    context: 'A. B ning uyiga kirdi.',
    payload: { options: ['164', '169', '165', '166'], statements: ['Yashirin', 'Ochiq'] },
    ans: { index: 1 },
  },
  {
    id: 6,
    type: 'open',
    stem: 'Atama nima?',
    context: null,
    payload: { kind: 'term' },
    ans: { accepted: ['huquq'], show: 'huquq' },
  },
];
const at = {};
let n = 0;
// Dars (146): tg 1 — talaba (MAGIC a'zosi), tg 5 — ustoz (guruhsiz: qo'shilish formasi ham), boshqalar — faqat qo'shilish
const PDF = 'data:application/pdf;base64,JVBERi0xLjQKJSBtb2NrCg==';
const DREAD = new Set(),
  DREQ = {};
const day = (o = 0) => {
  const d = new Date(Date.now() + 5 * 3600e3 + o * 86400e3);
  return d.toISOString().slice(0, 10);
};
const lab = iso => {
  const d = new Date(iso + 'T00:00:00Z');
  return (
    ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'][d.getUTCDay()] +
    ', ' +
    d.getUTCDate() +
    '-noyabr'
  );
};
const step = o => ({ n: 1, state: 'todo', ...o });
const OPTS = [
  { code: 'oy', title: '1 oy', price_uzs: 149000, months: 1 },
  { code: 'kurs', title: 'To‘liq kurs (2 oy)', price_uzs: 239000, months: 2, list_price_uzs: 299000 },
];
const joinInfo = tg => ({
  status: DREQ[tg] ? 'pending' : 'open',
  last_group: DREQ[tg] || null,
  groups: [
    { id: 7, name: 'MAGIC', teacher_name: 'Sulton Juraev', members: 24, options: OPTS },
    { id: 9, name: 'LEADER', teacher_name: 'Fayzbek', members: 12, options: OPTS.slice(0, 1) },
  ],
  card: { number: '8600 1234 5678 9012', holder: 'S. JURAEV', note: 'Izohga ism-familiyangizni yozing' },
  payme: true,
  credit: 0,
  name: tg === 5 ? 'Ustoz Sinov' : 'Mehmon',
  has_phone: false,
});
function darsHome(tg) {
  const teacher =
    tg === 5
      ? [
          { id: 7, name: 'MAGIC' },
          { id: 9, name: 'LEADER' },
        ]
      : [];
  if (tg !== 1) return { ok: 1, exam_days: 45, teacher, student: null, join: joinInfo(tg) };
  const t = day(),
    read = DREAD.has(101),
    st = id => Object.values(at).find(a => a.asg === id);
  const s1 = st(501),
    s2 = st(502);
  return {
    ok: 1,
    exam_days: 45,
    teacher,
    join: null,
    student: {
      group: { id: 7, name: 'MAGIC', paid_until: '2026-12-01' },
      today: t,
      current: t,
      current_label: lab(t),
      is_today: true,
      next_label: lab(day(1)),
      topic: 'Konstitutsiyaviy tuzum asoslari',
      steps: [
        step({
          key: 'read',
          n: 1,
          title: 'O‘qish',
          sub: 'PDF material',
          state: read ? 'done' : 'todo',
          href: '/app/dars/oqish/101',
        }),
        step({
          key: 'a501',
          n: 2,
          title: 'Kunlik test · 6 savol',
          assignmentId: 501,
          ...(s1 && s1.finished_at
            ? { state: 'done', sub: 'Bajarildi', score: (s1.correct_count || 0) + '/6' }
            : s1
              ? { state: 'partial', sub: Object.keys(s1.ans).length + '/6 javob · 23:59 gacha', chip: 'Davom' }
              : { sub: '8-noyabr, 23:59 gacha' }),
        }),
        step({
          key: 'a502',
          n: 3,
          title: 'Uy vazifasi · 5 test + 1 yozma',
          assignmentId: 502,
          ...(s2 && s2.finished_at
            ? { state: 'done', sub: 'Bajarildi', score: (s2.correct_count || 0) + '/6' }
            : { sub: '8-noyabr, 23:59 gacha' }),
        }),
        step({
          key: 'live',
          n: 4,
          title: 'Jonli quiz · natija',
          sub: '3-o‘rin · 18 kishi',
          state: 'done',
          score: '8/10',
          href: '/app/dars/quiz/77',
        }),
      ],
      kinds: { 501: 'quiz', 502: 'vazifa' },
      material: {
        id: 101,
        topic: 'Konstitutsiyaviy tuzum asoslari',
        read,
        files: [
          { title: '1-dars · Konstitutsiya 1–15-moddalar', url: PDF },
          { title: 'Tayanch sxema', url: PDF },
        ],
        key_numbers: [
          { doc: 1, n: '7-m.', l: 'Xalq hokimiyati' },
          { doc: 1, n: '15-m.', l: 'Konstitutsiya ustunligi' },
        ],
      },
      debts: [
        {
          id: 499,
          kind: 'vazifa',
          title: lab(day(-1)) + ' · Uy vazifasi · 4 test',
          sub: 'Muddat o‘tdi · 9-noyabr, 23:59 gacha — 80% ball, keyin 50%',
        },
        {
          id: 498,
          kind: 'haftalik',
          title: lab(day(-3)) + ' · ★ Haftalik test · sertifikat formati',
          sub: 'Muddat o‘tgan · 50% ball yoziladi',
        },
      ],
      week: ['Du', 'Se', 'Ch', 'Pa', 'Ju'].map((l, i) => ({
        day: day(i - 4),
        label: l,
        state: ['done', 'partial', 'late', 'done', 'today'][i],
      })),
      live: {
        id: 77,
        title: 'Konstitutsiya · jonli quiz',
        status: 'finished',
        startedAt: new Date().toISOString(),
        total: 10,
        mine: 8,
        answered: 10,
        place: 3,
        people: 18,
        top: [
          { name: 'Aziza R.', ok: 10 },
          { name: 'Bekzod T.', ok: 9 },
          { name: 'Sinov', ok: 8, me: true },
          { name: 'Dilnoza K.', ok: 7 },
          { name: 'Jasur M.', ok: 6 },
        ],
      },
      rating: [
        { place: 1, name: 'Aziza Rahimova', total: 48.5 },
        { place: 2, name: 'Bekzod Tursunov', total: 44 },
        { place: 3, name: 'Sinov', total: 41.2, me: true },
        { place: 4, name: 'Dilnoza Karimova', total: 37 },
        { place: 5, name: 'Jasur Mirzaev', total: 30 },
      ],
      my_place: 3,
      past: [1, 2, 3].map(k => ({
        day: day(-k),
        label: lab(day(-k)),
        topic: ['Inson huquqlari', 'Fuqarolik', 'Saylov tizimi'][k - 1],
        files: 1,
        material_id: 100 - k,
        steps: [
          step({
            key: 'a' + (490 + k),
            n: 1,
            title: 'Kunlik test · 6 savol',
            state: k === 1 ? 'late' : 'done',
            sub: k === 1 ? 'Muddat o‘tdi' : 'Bajarildi',
            score: k === 1 ? undefined : 6 - k + '/6',
            assignmentId: 490 + k,
          }),
        ],
      })),
    },
  };
}
const darsTeacher = g => {
  const G = g === 9 ? { id: 9, name: 'LEADER' } : { id: 7, name: 'MAGIC' };
  const names =
    g === 9
      ? ['Kamola Y.', 'Otabek S.']
      : ['Aziza Rahimova', 'Bekzod Tursunov', 'Sinov', 'Dilnoza Karimova', 'Jasur Mirzaev'];
  return {
    ok: 1,
    groups: [
      { id: 7, name: 'MAGIC' },
      { id: 9, name: 'LEADER' },
    ],
    group: { ...G, tg: true },
    today: day(),
    today_label: lab(day()),
    students: names.map((nm, i) => ({
      name: nm,
      done: i < 2,
      in_tg: i !== 4,
      tasks: [
        { kind: 'quiz', total: 6, answered: i < 3 ? 6 : 0, correct: 6 - i, done: i < 3, late: i === 2 },
        { kind: 'vazifa', total: 6, answered: i < 2 ? 6 : i === 2 ? 3 : 0, correct: 5 - i, done: i < 2, late: false },
      ],
      quiz: i < 4 ? { ok: 10 - i, n: 10 } : null,
    })),
    has_tasks: true,
    done_count: 2,
    quiz: { id: 77, status: 'finished', total: 10, next_idx: 10, people: 4 },
    debts: [
      { name: 'Jasur Mirzaev', title: 'Uy vazifasi · 4 test', due: new Date(Date.now() - 86400e3).toISOString() },
      { name: 'Dilnoza Karimova', title: 'Haftalik test', due: new Date(Date.now() - 3 * 86400e3).toISOString() },
    ],
    hard: [
      { question_id: 3, wrong: 4, answered: 5, stem: 'Konstitutsiyaning ustunligi qaysi moddada mustahkamlangan?' },
      { question_id: 5, wrong: 3, answered: 5, stem: 'Xalq hokimiyatchiligi qanday shakllarda amalga oshiriladi?' },
    ],
    open_answers: 2,
    only_tg: 1,
    only_app: 1,
    members: names.map((nm, i) => ({
      name: nm,
      username: i % 2 ? null : 'user' + i,
      paid_until: i === 3 ? new Date(Date.now() + 2 * 86400e3).toISOString() : '2026-12-01',
      last_day: i === 4 ? null : day(-i),
      done: 12 - i * 2,
      avg: 85 - i * 9,
    })),
    report: { assignments7: 8, active7: 4, done7: 26, avg: 72, expiring: 1 },
    rating: names.map((nm, i) => ({ place: i + 1, name: nm, course: 40 - i * 4, quiz: 8 - i, total: 48 - i * 5 })),
    requests: [
      { id: 31, full_name: 'Mehmon', phone: '+998901234567', status: 'pending', created_at: new Date().toISOString() },
      {
        id: 30,
        full_name: 'Shahzod N.',
        phone: '+998935551122',
        status: 'joined',
        created_at: new Date(Date.now() - 2 * 86400e3).toISOString(),
      },
    ],
    materials: [-1, 0, 1].map(k => ({
      id: 101 + k,
      day: day(k),
      label: lab(day(k)),
      topic: ['Inson huquqlari', 'Konstitutsiyaviy tuzum asoslari', 'Davlat hokimiyati'][k + 1],
      files: [{ title: 'Dars PDF', url: PDF }],
    })),
  };
};
const json = (res, o, s = 200) => {
  res.writeHead(s, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(o));
};
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const GDONE = {},
  GATT = {}; // o'yin javoblari: slug → { n, ok } (mashq.home foiziga qo'shiladi)
const GSET = {
  q: [
    [
      'O‘zbekiston Respublikasi Konstitutsiyasi qachon qabul qilingan?',
      ['1991-yil 31-avgust', '1992-yil 8-dekabr', '1993-yil 2-sentabr', '1990-yil 20-iyun'],
      1,
      'Konstitutsiya 1992-yil 8-dekabrda qabul qilingan.',
      'Konstitutsiya',
    ],
    [
      'Yangi tahrirdagi Konstitutsiya nechta moddadan iborat?',
      ['128 ta', '140 ta', '155 ta', '160 ta'],
      2,
      'Yangi tahrirdagi Konstitutsiya 6 bo‘lim, 27 bob, 155 moddadan iborat.',
      'Konstitutsiya',
    ],
    [
      'Davlat hokimiyatining birdan-bir manbai kim?',
      ['Prezident', 'Oliy Majlis', 'Hukumat', 'Xalq'],
      3,
      'Xalq davlat hokimiyatining birdan-bir manbaidir.',
      'Konstitutsiya, 7-modda',
    ],
    [
      'O‘zbekiston Respublikasining davlat tili qaysi?',
      ['O‘zbek tili', 'O‘zbek va rus tillari', 'O‘zbek va qoraqalpoq tillari', 'Belgilanmagan'],
      0,
      'Davlat tili — o‘zbek tili.',
      'Konstitutsiya, 4-modda',
    ],
    [
      'Yangi tahrirdagi Konstitutsiya bo‘yicha referendum qachon o‘tkazilgan?',
      ['2022-yil 8-dekabr', '2023-yil 30-aprel', '2023-yil 9-iyul', '2021-yil 24-oktabr'],
      1,
      'Referendum 2023-yil 30-aprelda o‘tkazilgan.',
      'Konstitutsiya',
    ],
    [
      'Poytaxt Konstitutsiyaning qaysi moddasida belgilangan?',
      ['4-modda', '5-modda', '6-modda', '7-modda'],
      2,
      'Poytaxt — Toshkent shahri.',
      'Konstitutsiya, 6-modda',
    ],
    [
      '1-moddaga ko‘ra O‘zbekiston qanday davlat?',
      [
        'Suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlat',
        'Suveren, federativ va demokratik davlat',
        'Unitar, prezidentlik va dunyoviy davlat',
        'Mustaqil, parlamentar va ijtimoiy davlat',
      ],
      0,
      'O‘zbekiston — boshqaruvning respublika shakliga ega bo‘lgan suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlat.',
      'Konstitutsiya, 1-modda',
    ],
    [
      'Davlat hokimiyati tizimi qaysi prinsipga asoslanadi?',
      [
        'Hokimiyatning yagonaligi',
        'Hokimiyatning qonun chiqaruvchi, ijro etuvchi va sud hokimiyatiga bo‘linishi',
        'Ijro hokimiyatining ustunligi',
        'Parlament ustunligi',
      ],
      1,
      'Davlat hokimiyati tizimi hokimiyatning bo‘linishi prinsipiga asoslanadi.',
      'Konstitutsiya, 11-modda',
    ],
    [
      'Konstitutsiya mamlakat hududida qanday kuchga ega?',
      [
        'Qonunlar bilan teng kuchga ega',
        'Tavsiyaviy kuchga ega',
        'Oliy yuridik kuchga ega, to‘g‘ridan-to‘g‘ri amal qiladi',
        'Faqat qonun qabul qilingach amal qiladi',
      ],
      2,
      'Konstitutsiya oliy yuridik kuchga ega va to‘g‘ridan-to‘g‘ri amal qiladi.',
      'Konstitutsiya',
    ],
    [
      'Davlat ramzlariga nimalar kiradi?',
      ['Bayroq, gerb va madhiya', 'Bayroq va poytaxt', 'Gerb va davlat tili', 'Madhiya va milliy valyuta'],
      0,
      'Davlat ramzlari — bayroq, gerb va madhiya.',
      'Konstitutsiya, 5-modda',
    ],
  ].map(([q, o, c, e, s]) => ({ q, o, c, e, s })),
  p: [
    ['1-modda', 'Davlatning tavsifi'],
    ['4-modda', 'Davlat tili'],
    ['5-modda', 'Davlat ramzlari'],
    ['6-modda', 'Poytaxt'],
    ['7-modda', 'Xalq — hokimiyat manbai'],
    ['11-modda', 'Hokimiyatning bo‘linishi'],
  ],
  o: [
    {
      title: 'Yuridik kuchi bo‘yicha tartiblang: eng yuqorisidan boshlang',
      items: ['Konstitutsiya', 'Qonun', 'Prezident farmoni', 'Vazirlar Mahkamasi qarori', 'Vazirlik buyrug‘i'],
      years: ['1', '2', '3', '4', '5'],
    },
  ],
  lesson: [
    [
      'Asosiy qonun',
      'Konstitutsiya 1992-yil 8-dekabrda qabul qilingan. Yangi tahriri 2023-yil 30-apreldagi referendumda qabul qilinib, 1-maydan kuchga kirgan. U 6 bo‘lim, 27 bob, 155 moddadan iborat, oliy yuridik kuchga ega va to‘g‘ridan-to‘g‘ri amal qiladi.',
    ],
    [
      'Davlatning tavsifi · 1-modda',
      'O‘zbekiston — boshqaruvning respublika shakliga ega bo‘lgan suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlat.',
    ],
    [
      'Hokimiyat kimga tegishli · 7 va 11-moddalar',
      'Xalq davlat hokimiyatining birdan-bir manbaidir. Davlat hokimiyati tizimi hokimiyatning qonun chiqaruvchi, ijro etuvchi va sud hokimiyatiga bo‘linishi prinsipiga asoslanadi.',
    ],
    [
      'Til, ramzlar, poytaxt · 4, 5, 6-moddalar',
      'Davlat tili — o‘zbek tili. Davlat ramzlari — bayroq, gerb va madhiya. Poytaxt — Toshkent shahri.',
    ],
  ],
};
http
  .createServer((req, res) => {
    let body = '';
    req.on('data', d => (body += d));
    req.on('end', () => {
      if (req.headers['x-doyse-secret'] !== SEC) return json(res, { err: 'auth' }, 401);
      const b = JSON.parse(body || '{}'),
        mk = (mode, label) => {
          const id = '00000000-0000-0000-0000-' + String(++n).padStart(12, '0');
          at[id] = {
            id,
            mode,
            label,
            question_ids: Q.map(q => q.id),
            plan: mode === 'mock' ? Q.map((q, i) => ({ n: i + 1, q: q.id })) : null,
            deadline_at: new Date(Date.now() + 3 * 3600e3).toISOString(),
            finished_at: null,
            ans: {},
          };
          return id;
        };
      switch (b.a) {
        case 'exists':
          return json(
            res,
            b.tg === 9188
              ? { ok: 1, has: true, name: 'aliyev vali', own_premium: true, premium_until: '2026-12-31T00:00:00Z' }
              : { ok: 1, has: false },
          );
        case 'home':
          return json(res, {
            forecast: 52,
            streak: 4,
            days_left: 42,
            diagnostic_done: !!globalThis.DIAG,
            review_due: 7,
            news: { title: 'Yangi variant qo‘shildi', body: '10-variant ochildi.' },
            plan: {
              target: 20,
              steps: [
                ...(globalThis.DIAG
                  ? []
                  : [{ key: 'diagnostic', title: 'Diagnostika testi', detail: '12 savol · ~7 daqiqa', done: false }]),
                { key: 'smart', title: 'Inson huquqlari', detail: 'yana 20 ta savol', done: false },
                { key: 'daily', title: 'Kunlik test', detail: '10 savol', done: true },
                {
                  key: 'variant',
                  title: 'Haftalik sinov: 1-variant',
                  detail: '45 topshiriq · 90 daqiqa',
                  done: false,
                  variant: 1,
                },
              ],
            },
            ok: 1,
            name: 'Sinov',
            premium: b.doyse_premium === true || OWN.includes(b.tg),
            own_premium: OWN.includes(b.tg),
            premium_until: OWN.includes(b.tg) ? '2026-12-31T00:00:00Z' : null,
            profile_no: 1283,
            variants: [
              { id: 1, number: 1, title: '1-variant', is_free: true },
              { id: 2, number: 2, title: '2-variant', is_free: false },
            ],
            mocks: Object.values(at)
              .filter(a => a.mode === 'mock')
              .map(a => ({
                id: a.id,
                finished_at: a.finished_at,
                scaled_score: a.scaled_score,
                grade: a.grade,
                correct_count: a.correct_count,
                deadline_at: a.deadline_at,
                started_at: a.deadline_at,
              })),
            skills: [{ unit: 'd1', title: 'Konstitutsiya', level: 1, answered: 10, correct: 4 }],
            groups: [{ id: 7, name: 'MAGIC', paid_until: '2026-12-01' }],
          });
        case 'mock.start':
          return json(res, b.variant === 1 ? { ok: true, id: mk('mock') } : { ok: false, reason: 'premium' });
        case 'blitz.start':
          return json(res, { ok: true, id: mk('practice', 'blitz') });
        case 'daily.start':
          return json(res, { ok: true, id: mk('daily') });
        case 'attempt': {
          const a = at[b.id];
          if (!a) return json(res, { err: 'not_found' }, 404);
          return json(res, {
            ok: 1,
            attempt: { ...a, ans: undefined },
            questions: Q.map(({ ans, ...q }) => q),
            answers: Object.entries(a.ans).map(([k, v]) => ({
              question_id: +k,
              response: v.r,
              is_correct: a.finished_at ? v.c : undefined,
            })),
          });
        }
        case 'mock.save': {
          const a = at[b.attempt];
          a.ans[b.q] = { r: b.response };
          return json(res, { ok: true });
        }
        case 'mock.finish': {
          const a = at[b.attempt];
          let c = 0;
          for (const q of Q) {
            const v = a.ans[q.id];
            if (v && eq(v.r, q.ans)) {
              c++;
              v.c = true;
            }
          }
          Object.assign(a, {
            finished_at: new Date().toISOString(),
            correct_count: c,
            scaled_score: (c / Q.length) * 75,
            grade: c > 4 ? 'B+' : 'C',
            breakdown: { byDoc: [{ doc: 'd1', title: 'Konstitutsiya', earned: c, max: Q.length }] },
          });
          return json(res, { ok: true });
        }
        case 'answer': {
          const a = at[b.attempt],
            q = Q.find(x => x.id === b.q);
          if (a.ans[b.q]) return json(res, { ok: false, reason: 'duplicate' });
          const c =
            q.type === 'open' ? q.ans.accepted.includes(String(b.response.text).toLowerCase()) : eq(b.response, q.ans);
          a.ans[b.q] = { r: b.response, c };
          return json(res, {
            ok: true,
            correct: c,
            score: c ? 1 : 0,
            answer: q.ans,
            explanation: 'Izoh: ' + q.stem,
            sourceNote: 'Konstitutsiya 1-m.',
            usedToday: 1,
            limit: 10,
          });
        }
        case 'finish': {
          const a = at[b.attempt];
          a.finished_at = new Date().toISOString();
          a.correct_count = Object.values(a.ans).filter(v => v.c).length;
          return json(res, { ok: 1, attempt: a });
        }
        case 'dars.home':
          return json(res, darsHome(b.tg));
        case 'dars.material':
          return json(res, {
            ok: 1,
            id: b.id,
            label: lab(day(-1)),
            topic: 'O‘tgan dars',
            files: [{ title: 'Dars PDF', url: PDF }],
            key_numbers: [{ n: '18-m.', l: 'Tenglik' }],
          });
        case 'dars.read':
          DREAD.add(b.id);
          return json(res, { ok: 1 });
        case 'dars.start': {
          if (b.tg !== 1) return json(res, { ok: false, reason: 'not_found' });
          if (b.id === 498) {
            const id = mk('mock');
            at[id].asg = b.id;
            return json(res, { ok: true, id, mock: true });
          }
          const ex = Object.values(at).find(a => a.asg === b.id);
          if (ex) return json(res, { ok: true, id: ex.id });
          const id = mk('practice', 'dars');
          at[id].asg = b.id;
          return json(res, { ok: true, id });
        }
        case 'dars.join': {
          if (!b.group) return json(res, { ok: false, message: 'Guruhni tanlang' });
          if (!/^data:image\/(jpeg|png|webp);base64,/.test(b.data || ''))
            return json(res, { ok: false, message: 'Chek rasmini yuklang' });
          if (!b.phone || String(b.phone).replace(/\D/g, '').length < 9)
            return json(res, { ok: false, message: 'Telefon raqamini to‘g‘ri kiriting (masalan, 90 123 45 67)' });
          if (DREQ[b.tg])
            return json(res, {
              ok: false,
              message: 'Oldingi to‘lovingiz hali ko‘rib chiqilmoqda. Tasdiqlangach xabar beramiz.',
            });
          DREQ[b.tg] = b.group === 9 ? 'LEADER' : 'MAGIC';
          console.log('dars.join', b.tg, b.group, b.option, b.full_name, b.phone, String(b.data).length);
          return json(res, {
            ok: true,
            message:
              'So‘rov va chek qabul qilindi! To‘lov tasdiqlangach guruhga avtomatik qo‘shilasiz — botda xabar keladi.',
          });
        }
        case 'dars.payme':
          return json(res, { url: 'https://checkout.paycom.uz/mock?g=' + b.group + '&o=' + b.option });
        case 'dars.teacher':
          return json(res, b.tg === 5 ? darsTeacher(b.group) : { err: 'not_teacher' });
        case 'groups.open':
          return json(res, { ok: 1, list: [{ id: 9, name: 'LEADER', teacher_name: 'Ustoz', members: 12 }] });
        // 16-poll: Mini App funksiyalari (play.ts)
        case 'mashq.home':
          return json(res, {
            ok: 1,
            premium: false,
            review_due: 7,
            topics: [
              ['konstitutsiya-asoslari', 'Konstitutsiyaviy tuzum asoslari', 120, 40, 31],
              ['inson-huquqlari', 'Inson huquqlari', 95, 22, 12],
              ['davlat-hokimiyati', 'Davlat hokimiyati', 80, 0, 0],
              ['jinoyat-umumiy', 'Jinoyat qonuni: umumiy qism', 140, 55, 30],
            ].map(([slug, title, n, answered, correct], i) => ({
              slug,
              title,
              n,
              answered: answered + (GDONE[slug]?.n || 0),
              correct: correct + (GDONE[slug]?.ok || 0),
              kind: i < 3 ? 'modul' : 'darslik',
              grp: i < 3 ? '1-modul' : 'Jinoyat huquqi darsligi',
            })),
          });
        // O'yin kanali (Abituriyent, 14.11): mavzu mashq savollari javobi bilan — imtihon variantlari savollari bu kanalda berilmaydi
        case 'game.set': {
          const id = mk('practice', 'oyin');
          GATT[id] = b.slug;
          return json(res, {
            ok: 1,
            slug: b.slug,
            attempt: id,
            ...GSET,
            q: GSET.q.map((x, i) => ({ ...x, id: 100 + i })),
          });
        }
        case 'game.done': {
          const s = GATT[b.attempt],
            L = Array.isArray(b.answers) ? b.answers : [];
          if (!s || !L.length) return json(res, { ok: false, reason: 'args' });
          const g = (GDONE[s] ||= { n: 0, ok: 0 });
          g.n += L.length;
          g.ok += L.filter(x => x.ok === true).length;
          return json(res, { ok: 1, saved: L.length, limit: false });
        }
        case 'mashq.start':
        case 'smart.start':
        case 'review.start':
          return json(res, { ok: true, id: mk('practice', b.a.split('.')[0]) });
        case 'rating':
          return json(res, {
            ok: 1,
            period: b.period || 'week',
            list: [
              ['Aziza R.', 'Toshkent', 412, 91.2, 88.4],
              ['Bekzod T.', 'Samarqand', 380, 88, 85.1],
              ['Sinov', 'Toshkent', 120, 74, 70.2],
            ].map(([name, region, answered, accuracy, score], i) => ({
              rank: i + 1,
              name,
              region,
              answered,
              accuracy,
              score,
              is_me: name === 'Sinov',
              is_premium: i === 0,
            })),
          });
        case 'league':
          return json(res, {
            ok: 1,
            league: {
              tier: 'Kumush',
              rank: 4,
              size: 20,
              xp: 340,
              up: 3,
              down: 17,
              rows: [
                { name: 'Aziza R.', xp: 610 },
                { name: 'Bekzod T.', xp: 520 },
                { name: 'Malika S.', xp: 400 },
                { name: 'Sinov', xp: 340, me: true },
              ],
            },
          });
        case 'contests':
          return json(res, {
            ok: 1,
            premium: false,
            list: [
              {
                id: 3,
                title: 'Haftalik musobaqa #12',
                starts_at: new Date(Date.now() - 3600e3).toISOString(),
                ends_at: new Date(Date.now() + 86400e3).toISOString(),
                is_premium: false,
                finalized: false,
                my: null,
              },
              {
                id: 2,
                title: 'Haftalik musobaqa #11',
                starts_at: new Date(Date.now() - 8 * 86400e3).toISOString(),
                ends_at: new Date(Date.now() - 7 * 86400e3).toISOString(),
                is_premium: false,
                finalized: true,
                my: { contest_id: 2, rank: 14, attempt_id: null },
              },
            ],
          });
        case 'contest.start':
          return json(res, { ok: true, id: mk('contest') });
        case 'contest.save': {
          const a = at[b.attempt];
          a.ans[b.q] = { r: b.response };
          return json(res, { ok: true });
        }
        case 'contest.finish': {
          const a = at[b.attempt];
          a.finished_at = new Date().toISOString();
          return json(res, { ok: true, contest: 3 });
        }
        case 'results':
          return json(res, {
            ok: 1,
            review_due: 7,
            history: Object.values(at)
              .filter(a => a.finished_at)
              .map(a => ({
                id: a.id,
                mode: a.mode,
                label: a.label,
                finished_at: a.finished_at,
                correct_count: a.correct_count,
                scaled_score: a.scaled_score,
                grade: a.grade,
                n: Q.length,
              })),
            weekly: [
              {
                week_start: '2026-11-02',
                data: {
                  answered: 140,
                  correct: 98,
                  days: 5,
                  weak: [{ title: 'Saylov tizimi', pct: 41, why: 'Muddatlarga e’tibor bering.' }],
                },
              },
              { week_start: '2026-10-26', data: { answered: 90, correct: 55, days: 3 } },
            ],
          });
        // 8-poll 11.11
        case 'diag.start':
          globalThis.DIAG = 1;
          return json(res, { ok: true, id: mk('practice', 'diagnostic') });
        case 'mock.random':
          return json(
            res,
            b.doyse_premium === true || b.tg === 9104 ? { ok: true, id: mk('mock') } : { ok: false, reason: 'premium' },
          );
        case 'contest.seen': {
          const a = at[b.attempt];
          a.seen = a.seen || {};
          a.seen[b.q] = a.seen[b.q] || new Date().toISOString();
          return json(res, { ok: 1, seen: a.seen[b.q] });
        }
        case 'ai.explain':
          return json(res, { ok: true, value: 'AI izohi: ' + b.q + '-savol bo‘yicha tushuntirish.' });
        case 'ai.regrade':
          return json(res, { ok: true, value: { correct: true, comment: 'Javob mazmunan to‘g‘ri.' } });
        case 'report':
          return json(
            res,
            String(b.message || '').length < 3
              ? { ok: false, message: 'Kamida 3 ta belgi yozing' }
              : { ok: true, message: 'Rahmat! Ekspert tekshiradi.' },
          );
        case 'premium.payme':
          return json(res, { url: 'https://checkout.paycom.uz/mock?plan=' + b.plan });
        case 'promo':
          return json(
            res,
            b.code === 'SINOV' ? { ok: true, kind: 'days', days: 3 } : { ok: false, reason: 'not_found' },
          );
        case 'premium':
          return json(res, {
            ok: 1,
            premium: false,
            until: null,
            plans: [
              { code: 'm1', title: '1 oy', months: 1, price_uzs: 49000, list_price_uzs: 69000 },
              { code: 'm3', title: '3 oy', months: 3, price_uzs: 129000 },
              { code: 'm12', title: '1 yil', months: 12, price_uzs: 390000 },
            ],
          });
      }
      json(res, { err: 'action' }, 400);
    });
  })
  .listen(Number(process.env.PORT || 8829), '127.0.0.1', () => console.log('aplus mock ' + (process.env.PORT || 8829)));
