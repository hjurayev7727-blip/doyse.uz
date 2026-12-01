// Faqat skrinshot uchun (docs/shots.mjs uni dist nusxasiga qo'shadi; prod dist ga KIRMAYDI).
// /api so'rovlarini sahifa ichida javob beradi — serversiz, prodga hech narsa ketmaydi. ?shot=home|test|result
(function () {
  const ME = { sid: 'demo00000000000', name: 'Saidova Gulnoza', gr: '103', team: 'BAYT', fan: 'JH', stok: 'demo', tg: 1 };
  try {
    localStorage.clear();
    const s = (k, v) => localStorage.setItem('dy_' + k, JSON.stringify(v));
    if (!/[?&]guest=1/.test(location.search)) { s('me', ME); s('owner', 'demo00000000000'); } s('intro6', 1); s('ob33', 1); s('news20', 1); s('news21', 1); s('pinAsk', 1); s('chnSub', '1'); s('tgNudge', Date.now());
    localStorage.setItem('m6_lite', '0'); // sekin telefon so'rovi suratga tushmasin
    if (!/[?&]guest=1/.test(location.search)) localStorage.setItem('dy_web', 'w'.repeat(32)); // 25.11: brauzer yo'li (ws:<token>); ?guest=1 — kirish ekrani
  } catch (e) {}
  window.__API = [];
  const R = { 'tg.auth': { ok: true, stok: 'demo', gr: '103', name: ME.name }, teams: { ok: true, teams: ['BAYT', 'LOGOS', 'SIGMA'] },
    // 16.11: m6 (yangi interfeys) uchun minimal javoblar — Bosh/Mashq/DOYSE ekranlari to'ladi
    'v33.home': { ok: true, fan: 'jh', coins: 120, streak: { streak: 4, best: 7 }, dt: { n: 10, answered: 3 }, ser: { ep: 1, t: 'Tungi ariza', total: 8, ready: 1 }, sud: {}, fr: 'fr_olmos', nc: 'nc_tilla', un: 'un_sudya', dk: 'dk_toj', own: ['fr_olmos', 'nc_tilla', 'un_sudya', 'dk_toj'], more: { ai: 30, tq: 60, fu: 60 },
      shop: [{ id: 'fr_bronza', ic: '🟤', n: 'Bronza ramka', p: 300, cos: 'fr', r: 'o' }, { id: 'fr_olmos', ic: '💎', n: 'Olmos ramka', p: 6000, cos: 'fr', r: 'a', left: 87 }, { id: 'fr_jonli', ic: '✨', n: 'Jonli ramka', p: 9000, cos: 'fr', r: 'a', left: 12 }, { id: 'nc_tilla', ic: '🟡', n: 'Tilla ism', p: 2000, cos: 'nc', r: 'e' }, { id: 'nc_kamalak', ic: '🌈', n: 'Kamalak ism', p: 4900, was: 7000, cos: 'nc', r: 'a', left: 40 }, { id: 'un_sudya', ic: '⚖️', n: '«Sudya» unvoni', p: 2500, cos: 'un', r: 'e' }, { id: 'un_100kun', ic: '💯', n: '«100 kun» unvoni', p: 0, cos: 'un', r: 'a', ach: 1, d: '100 kunlik seriya yutug‘i' }, { id: 'dk_toj', ic: '👑', n: 'Doysecha toji', p: 10000, cos: 'dk', r: 'a', left: 3 }, { id: 'dk_kozoynak', n: 'Doysecha ko‘zoynagi', p: 90, cos: 'dk', r: 'o' }, { id: 'dk_mantiya', n: 'Sudya mantiyasi', p: 360, cos: 'dk', r: 'e' }, { id: 'gb_konst', n: '«Konstitutsiya» guvohnomasi', p: 180, cos: 'gb', r: 'n' }, { id: 'gb_oltin', n: 'Oltin guvohnoma', p: 440, cos: 'gb', r: 'e' }, { id: 'th_konst', n: '«Konstitutsiya» mavzusi', p: 300, cos: 'th', r: 'n' }, { id: 'th_oltin', n: 'Oltin mavzu', p: 600, cos: 'th', r: 'e' }, { id: 'pr_oy', ic: '⭐', n: 'Premium · 1 oy', p: 3000 }] },
    'dt.get': { ok: true, qs: [{ q: 'Ehtiyotsizlik oqibatidagi jinoyat ijtimoiy xavfi katta bo‘lmagan hisoblanishi uchun sanksiya necha yildan oshmasligi kerak?', o: ['3 yil', '5 yil', '7 yil', '4 yil'], c: 1, e: 'JK 15-m. 2-q.: ehtiyotsizlik oqibatida, 5 yildan ko‘p bo‘lmagan ozodlikdan mahrum qilish.', s: 'JK 15-m. 2-q.' }, { q: 'Jinoyat javobgarligi umumiy yoshi?', o: ['14', '16', '18', '13'], c: 1, e: 'JK 17-m.', s: 'JK 17-m.' }] }, // 30.11: test ekrani suratga
    'm6.cal': { ok: true, days: Array.from({ length: 84 }, (_, i) => (i > 70 && i % 3 ? 12 : i % 5 ? 0 : 4)) }, // 28.11: faollik (Hafta halqasi, Profil)
    'm6.fr': { ok: true, list: [{ id: 'a1b2c3d4e5', name: 'Bekzod A.', ini: 'BA', streak: 3, xp: 240 }] }, 'm6.grp': { ok: true, grp: { gid: '103', teacher: 'Jo‘rayev S.', n: 28, faces: ['DR', 'MS'], days: [1, 3], rank: 2 } },
    'y9.shop': { ok: 1, yb: 120, goal: 1e6, packs: [{ k: '300', n: 300, p: 4900 }, { k: '1k', n: 1000, p: 19900 }, { k: '5k', n: 5500, p: 89900, b: 10 }, { k: '12k', n: 14400, p: 238800, b: 20 }], items: [{ id: 'g1', n: 'iPhone 18 Pro Max', d: '', p: 0, q: 0, grand: 1 }], orders: [], season: null }, // 28.11: hamyon/tanga olish
    'bz.list': { ok: 1, list: [{ l: 'L1', id: 'fr_kumush', n: 'Kumush ramka', ic: '⚪', r: 'n', p: 700, who: 'Bekzod A.' }] }, 'y9.tops': { ok: 1, boy: [{ name: 'Dilnoza R.', v: 18400, lk: { fr: 'fr_jonli', nc: 'nc_kamalak', un: 'un_raisi' } }, { name: 'Bekzod A.', v: 9200, lk: { fr: 'fr_olmos' } }], kol: [{ name: 'Dilnoza R.', v: 9, lk: { fr: 'fr_jonli', nc: 'nc_kamalak' } }] },
    'm6.av': { ok: true, url: '' }, 'm6.av.set': { ok: true, url: 'img/dz-yozadi.webp' },
    'm6.topics': { ok: true, list: [['t1', 'Jinoyat qonuni'], ['t2', 'Jinoyat tushunchasi'], ['t3', 'Jinoyat tarkibi'], ['t4', 'Ishtirokchilik']].map(([id, name]) => ({ id, name, cnt: 30 })) },
    'nz.my': { ok: true, topics: [{ t: 't1', n: 10, acc: 0.8 }, { t: 't2', n: 6, acc: 0.5 }] },
    // 24.11: sertifikat va jonli duel (?cert=C123, ?duel=D1234567, ?duel=W1234567 — kutish, ?duel=E1234567 — natija)
    'cert.get': b => (b.id === 'C123' ? { ok: 1, id: 'C123', name: ME.name, gr: '103', pct: 92, grade: 'A’lo', ex: 0, ts: Date.parse('2026-11-20') } : { err: 'none' }),
    'duel.join': { ok: 1, me: 'b' }, 'duel.ans': { ok: 1, right: 0, c: 1 }, 'duel.cancel': { ok: 1 }, cheat: { ok: 1 },
    'duel.state': b => {
      const st = /^W/.test(b.id) ? 'wait' : /^E/.test(b.id) ? 'end' : 'run', t0 = T0 - 3000;
      const qs = Array.from({ length: 10 }, (_, i) => ({ q: (i + 1) + '. Jinoyat javobgarligiga necha yoshdan tortiladi (umumiy qoida)?', o: ['14 yosh', '16 yosh', '18 yosh', '13 yosh'], s: 'JK 17-m.' }));
      return { ok: 1, me: 'b', st, a: { name: 'Karimov Aziz', n: 2, s: 1 }, b: st === 'wait' ? null : { name: ME.name, n: 0, s: 0 }, t0, now: Date.now(), per: 12, n: 10,
        qs: st === 'run' ? qs : undefined, res: st === 'end' ? { a: 6, b: 8, win: 'b' } : undefined };
    } };
  // 25.11: «Milliy sertifikat» rejimi (?rejim=sert). ?ap=0 — A+ a'zosi emas (bugungi qadam, reyting va guruh yo'q)
  const AP0 = /[?&]ap=0/.test(location.search);
  // 25.11 (5-qadam): ?dars=join|pending|renew — A+ guruh to'lovi holatlari
  const DM = (/[?&]dars=(\w+)/.exec(location.search) || [])[1];
  const OPTS = [{ code: 'oy', title: '1 oy', price_uzs: 290000, list_price_uzs: 390000 }, { code: 'kurs', title: 'Butun kurs (4 oy)', price_uzs: 990000, list_price_uzs: 1560000 }];
  const CARD = { number: '8600 1234 5678 9012', holder: 'A+ HUQUQ' };
  const JOIN = { status: DM === 'pending' ? 'pending' : 'open', last_group: 'GIPER', groups: [{ id: 7, name: 'A+ GIPER GROUP', teacher_name: 'Jo‘rayev S.', members: 24, options: OPTS }, { id: 8, name: 'A+ LEADER GROUP', teacher_name: 'Karimova D.', options: OPTS.slice(0, 1) }], card: CARD, payme: true, credit: 0, name: ME.name, has_phone: false };
  const GIPER = { id: 7, name: 'GIPER', paid_until: new Date(Date.now() + (DM === 'renew' ? 2 : 20) * 864e5).toISOString() };
  const QL = [[1, 'Davlat va huquq nazariyasi asoslari', 1, 60], [2, 'Huquqiy davlat tushunchasi', 1, 42], [3, 'O‘zbekiston Respublikasi Konstitutsiyasi', 2, 120], [4, 'Saylov kodeksi', 2, 38], [5, 'Fuqarolik kodeksi (umumiy qism)', 3, 74], [6, 'Jinoyat kodeksi (umumiy qism)', 3, 3]];
  const SQ = i => ({ q: 'Konstitutsiyaga ko‘ra O‘zbekiston Respublikasi qanday davlat hisoblanadi?', o: ['Suveren demokratik respublika', 'Monarxiya', 'Federativ davlat', 'Konfederatsiya'], c: 0, e: 'Konstitutsiyaning 1-moddasi.', s: 'Konstitutsiya 1-m.' });
  Object.assign(R, {
    'sert.home': { ok: 1, kirgan: 1, rasmiy: { y1: 32, y2: 3, o: 10, vaqt: 5400 }, bestRasmiy: 64,
      qonunlar: QL.map(([n, nom, bolim, k]) => ({ id: n === 3 ? 'konst' : 'q' + n, n, nom, bolim, soni: { y1: k, y2: 0, o: 0 }, best: n === 3 ? 80 : null })) },
    'sert.set': { ok: 1, qonun: 'q3', title: 'O‘zbekiston Respublikasi Konstitutsiyasi', q: Array.from({ length: 10 }, (_, i) => SQ(i)), p: [], t: [], w: [] },
    'sert.test': b => ({ ok: 1, id: 'T1', vaqt: b.tur === 'rasmiy' ? 5400 : 1080, title: b.tur === 'rasmiy' ? 'Rasmiy formatdagi sinov' : 'O‘zbekiston Respublikasi Konstitutsiyasi',
      savollar: [0, 1, 2].map(i => ({ tur: 'y1', q: SQ(i).q, o: SQ(i).o })).concat([{ tur: 'o', q: 'Konstitutsiya qaysi yili qabul qilingan?' }]) }),
    'sert.finish': { ok: 1, togri: 3, jami: 4, tur: { y1: { togri: 3, jami: 3 }, o: { togri: 0, jami: 1 } }, res: [{ i: 3, ok: 0, tur: 'o', sizniki: '1991', javob: '1992', e: '1992-yil 8-dekabrda qabul qilingan.', s: 'Konstitutsiya' }] },
    'sert.kun': { ok: 1, day: '2026-12-01', seriya: 3, q: { id: 10, stem: 'Konstitutsiyaga ko‘ra Oliy Majlis qanday palatalardan iborat?', options: ['Qonunchilik palatasi va Senat', 'Faqat Senat', 'Vazirlar Mahkamasi', 'Prezident devoni'], tm: 'Konstitutsiya' } },
    'sert.kunjav': b => ({ ok: 1, togri: b.i === 0, c: 0, iz: 'Konstitutsiyaning 92-moddasi.', seriya: 4, coin: b.i === 0 ? 5 : 0 }),
    'sert.chl': { ok: 1, week: '2026-11-30', group: 'GIPER', sovrin: 50, mine: null, top: [{ name: 'Rahimova Malika', ok: 24 }], qs: [{ id: 1, stem: 'Davlat tili qaysi?', options: ['Rus tili', 'O‘zbek tili'] }, { id: 2, stem: 'Saylov huquqi necha yoshdan?', options: ['16', '18'] }] },
    'sert.chljav': { ok: 1, togri: 1, n: 2 },
    'sert.note': b => (b.m === 'konst' ? { ok: 1, html: '<h2>' + b.m + '</h2>' } : { ok: 1, locked: 1, html: '<h2>' + b.m + '</h2><p>Boshlanishi</p>' }),
    'sert.giper': b => (window.__PREM ? { ok: 1, html: '<h1>' + b.n + '-KUN</h1><p>Material matni.</p>' } : { err: 'premium' }),
    'sert.apxato': { ok: 1, list: [{ id: 1, answer: { index: 1 }, explanation: '1992-yil 8-dekabrda qabul qilingan.', source_note: 'Konstitutsiya', slug: 'hujjat-1', title: 'Konstitutsiya' }] },
    'sub.status': { ok: 1, plans: [{ k: 'm', price: 49000, days: 30 }, { k: 'q', price: 119000, days: 90 }, { k: 'y', price: 390000, days: 365 }] }, // 30.11
    'web.login.init': { ok: 1, token: 'w'.repeat(32), name: ME.name }, 'web.login.start': { ok: 1, code: 'abc123', k: 'k1', num: 37, bot: 'doyse_uz_bot' }, 'web.login.poll': { ok: 1, wait: 1 },
    'web.aplus': b => AP0 ? { err: 'none' } : ({
      home: { ok: true, days_left: 47, streak: 6, forecast: 58, premium: false, variants: [{ id: 21, number: 21, title: 'T-760 — rasmiy namuna', is_free: true }, { id: 22, number: 22, title: 'G-01 — GIPER', is_free: false }], mocks: [{ variant_id: 21, finished_at: new Date(Date.now() - 9 * 864e5).toISOString(), scaled_score: 52 }], plan: { steps: [{ key: 'daily', title: 'Kunlik test', detail: '20 savol · 15 daqiqa', done: true }, { key: 'variant', title: '3-variant (sinov imtihoni)', detail: 'Rasmiy format · 90 daqiqa', done: false }, { key: 'review', title: 'Xatolar ustida ishlash', detail: '12 ta savol', done: false }] } },
      rating: { ok: true, list: [['Karimov Aziz', 'Toshkent', 182], ['Rahimova Malika', 'Samarqand', 176], [ME.name, 'Toshkent', 171, 1], ['Yusupov Bekzod', 'Andijon', 160]].map(([name, region, score, me], k) => ({ rank: k + 1, name, region, score, is_me: !!me })) },
      'dars.home': DM === 'join' || DM === 'pending' ? { ok: true, exam_days: 47, student: null, join: JOIN } : { ok: true, teacher: true, exam_days: 47, student: { group: GIPER, renew: DM === 'renew' ? { groups: [{ id: 7, name: 'GIPER', teacher_name: '' }], options: OPTS, card: CARD, payme: true, hasPhone: true, credit: 0 } : undefined, my_place: 3, current: 1, is_today: true, current_label: '25-noyabr', topic: 'Konstitutsiyaviy tuzum asoslari',
        material: { id: 5, topic: 'Konstitutsiyaviy tuzum asoslari', read: false, files: [{ title: 'Ma’ruza (PDF)', url: 'https://example.com/m.pdf' }], key_numbers: [{ n: '1-modda', l: 'davlat shakli' }] }, past: [{ label: '23-noyabr', topic: 'Davlat', files: 1, material_id: 4, steps: [{ state: 'done' }, { state: 'late' }] }], debts: [{ id: 12, title: 'Uy vazifasi', sub: '2 kun kechikdi' }],
        steps: [{ key: 'read', title: 'Materialni o‘qish', sub: '15 bet', state: 'done' }, { key: 'test', title: 'Test', sub: '20 savol', state: 'open', assignmentId: 11 }, { key: 'live', title: 'Jonli quiz', sub: '20:00 da', state: '' }] } },
      'dars.join': b.data && b.group ? { ok: true, message: 'So‘rov va chek qabul qilindi! To‘lov tasdiqlangach guruhga avtomatik qo‘shilasiz — botda xabar keladi.' } : { ok: false, message: 'Chek rasmini yuklang' },
      'dars.payme': { url: null },
      'mashq.home': { ok: 1, review_due: 4, premium: false, topics: [{ slug: 'hujjat-1', title: 'Konstitutsiya', kind: 'modul', n: 501, answered: 12, correct: 6 }, { slug: 'sert-darslik-8-3', title: '3-dars. Davlat shakllari', grp: '8-sinf', kind: 'darslik', n: 40, answered: 0, correct: 0 }].concat([['Davlat va huquq asoslari 9-sinf', 3], ['Davlat va huquq asoslari 10-sinf', 4], ['Huquqshunoslik 11-sinf', 3], ['Konstitutsiyaviy huquq 8-sinf', 2]].flatMap(([g, k], j) => Array.from({ length: k }, (_, i) => ({ slug: 'd' + j + '-' + i, title: (i + 1) + '-mavzu: ' + ['Davlat tushunchasi', 'Huquq manbalari', 'Huquqiy ong', 'Fuqarolik'][i % 4], grp: g, kind: 'darslik', n: 20, answered: i === 0 ? 12 : 0, correct: i === 0 ? 9 : 0 })))) }, // 30.11
      'dars.notes': { ok: 1, doc: b.doc, member: false, norms: [{ n: '1-modda', l: 'O‘zbekiston — suveren demokratik respublika' }, { n: '7-modda', l: 'Xalq davlat hokimiyatining yagona manbai' }], files: [{ title: 'Konspekt (PDF)', url: null }] }, // 30.11
      contests: { ok: 1, list: [{ id: 3, title: 'Haftalik musobaqa', starts_at: new Date(Date.now() - 36e5).toISOString(), ends_at: new Date(Date.now() + 36e5).toISOString(), is_premium: false, my: null }] },
      'contest.start': { ok: true, id: '00000000-0000-0000-0000-000000000001' }, 'contest.save': { ok: true }, 'contest.seen': { ok: true }, 'contest.finish': { ok: true },
      'dars.teacher': { ok: 1, groups: [{ id: 7, name: 'GIPER' }], group: { id: 7, name: 'GIPER' }, today_label: '28-noyabr', students: [{ name: 'Karimov Aziz', done: false, in_tg: true }, { name: 'Rahimova Malika', done: true }], has_tasks: true, done_count: 1, debts: [{ name: 'Karimov Aziz', title: 'Uy vazifasi' }], rating: [{ place: 1, name: 'Rahimova Malika', total: 92 }], materials: [{ label: '28-noyabr', topic: 'Davlat', files: [{ title: 'Ma’ruza', url: 'https://example.com/a.pdf' }] }] },
      'dars.extra': { ok: 1, telegram: true, paid_until: new Date(Date.now() + 5 * 864e5).toISOString(), ext_requested: false, tasks: [{ id: 41, title: 'Konstitutsiya bo‘yicha qo‘shimcha test', question_count: 15, done: false }], attendance: [{ day: '28.11', ok: true }, { day: '29.11', ok: false }, { day: '30.11', ok: true }], quizzes: [{ id: 5, title: '30-noyabr jonli quiz', total: 3, started_at: new Date().toISOString() }], questions: [{ id: 1, name: 'Anonim', body: 'Referendum natijasi qachon kuchga kiradi?', answered: false, votes: 3, voted: false }] },
      'dars.quiz': { ok: 1, title: '30-noyabr jonli quiz', total: 3, my_place: 2, top: [{ name: 'Rahimova Malika', ok: 3 }, { name: ME.name, ok: 2, me: true }], polls: [{ n: 1, q: 'Konstitutsiya qachon qabul qilingan?', o: ['1991', '1992'], c: 1, e: '8-dekabr 1992.', my: 0 }] },
      'dars.tg': { ok: 1, url: 'https://t.me/x' }, 'dars.ask': { ok: 1 }, 'dars.vote': { ok: 1 }, 'dars.ext': { ok: 1, message: 'So‘rov yuborildi' },
      'dars.read': { ok: 1 }, 'dars.material': { ok: 1, id: 4, label: '23-noyabr', topic: 'Davlat', files: [], key_numbers: [] },
      'dars.start': { ok: true, id: '00000000-0000-0000-0000-000000000001' },
      'mock.start': { ok: true, id: '00000000-0000-0000-0000-000000000002' },
      attempt: b.id === '00000000-0000-0000-0000-000000000002' ? { ok: 1, attempt: { id: b.id, mode: 'mock', variant_id: 21, plan: [{ q: 1 }, { q: 5 }], finished_at: new Date().toISOString(), scaled_score: 52, grade: 'C', correct_count: 1 }, answers: [{ question_id: 1, response: { index: 0 }, is_correct: false }, { question_id: 5, response: { index: 1 }, is_correct: true }],
        questions: [{ id: 1, type: 'single', stem: 'Konstitutsiya qachon qabul qilingan?', context: null, payload: { options: ['1991', '1992', '1993'] } }, { id: 5, type: 'single', stem: 'Davlat tili qaysi?', payload: { options: ['Rus', 'O‘zbek'] } }] } : { ok: 1, attempt: { id: '00000000-0000-0000-0000-000000000001', mode: 'practice', question_ids: [1, 2, 3, 4], finished_at: null, correct_count: 3 }, answers: [],
        questions: [{ id: 1, type: 'single', stem: 'Konstitutsiya qachon qabul qilingan?', context: null, payload: { options: ['1991', '1992', '1993'] } }, { id: 2, type: 'matching', stem: 'Moslashtiring', payload: { left: ['Parlament', 'Hukumat'], right: ['Ijro', 'Qonun chiqaruvchi'] } }, { id: 3, type: 'ordering', stem: 'Tartiblang', payload: { items: ['Qonun', 'Konstitutsiya'] } }, { id: 4, type: 'open', stem: 'Poytaxt?', payload: {} }] },
      answer: { ok: true, correct: true, explanation: 'Izoh.' }, finish: { ok: true },
    })[b.x] || { err: 'x' },
  });
  R['y9.rooms'] = { ok: 1, rooms: [{ room: 'f:abc', title: 'Aziz', unread: 0 }] };
  R['y9.chat'] = R['y9.say'] = { ok: 1, list: [{ id: 'a', n: 'Aziz', t: '', duel: 'Dabcdefg', ts: Date.now(), me: 0 }, { id: 'b', n: 'Men', t: '', aud: '/api/voice/' + 'a'.repeat(20) + '.mp4', ts: Date.now(), me: 1 }] };
  R['y8.prog'] = { ok: 1, n: 240, right: 180 };
  R['team.home'] = R['team.new'] = R['team.leave'] = { ok: 1, max: 5, team: { name: 'Adolat', place: 2, xp: 340, link: 'https://t.me/x?startapp=team_abcd2345', members: [{ name: 'Men', xp: 200, me: 1 }, { name: 'Aziz', xp: 140 }] }, top: [{ name: 'Mizon', xp: 500, n: 5 }, { name: 'Adolat', xp: 340, n: 2 }] };
  R['mk.home'] = R['mk.add'] = R['mk.buy'] = { ok: 1, coin: 120, min: 10, max: 500, items: [{ id: 'a1', title: 'Konstitutsiyaviy huquq konspekti', n: 'Aziz K.', price: 30, sold: 4 }, { id: 'a2', title: 'Fuqarolik kodeksi sxemalari', n: 'DOYSE', price: 50, sold: 0, off: 1, own: 1 }] };
  R['mk.read'] = { ok: 1, title: 'Fuqarolik kodeksi sxemalari', n: 'DOYSE', text: 'Birinchi bo‘lim.\nIkkinchi bo‘lim.' };
  R['sh.home'] = R['sh.rsvp'] = R['sh.rate'] = { ok: 1, events: [{ id: 'e1', title: 'Konstitutsiya bo‘yicha ochiq efir', ts: Date.now() + 864e5, n: 12, me: 0 }], items: [{ id: 's1', title: 'Sud nutqi mashqi', n: 'Malika R.', aud: '/api/sahna/' + 'a'.repeat(20) + '.mp4', avg: 4.5, votes: 8, my: 0 }] };
  R['elo.home'] = { ok: 1, fan: 'jh', top: [{ place: 1, name: 'Sevara M.', r: 1112 }, { place: 2, name: 'Siz', r: 1040, me: 1 }], mine: [{ fan: 'jh', r: 1040 }] };
  R['y9.start'] = { ok: 1, bonus: 50, coin: 170, until: Date.now() + 28 * 864e5 };
  R['y8.liga'] = { ok: 1, my: 'tdyu', otm: { tdyu: 'TDYU' }, week: 1, rows: [{ u: 'tdyu', name: 'TDYU', n: 12, xp: 840 }] };
  window.__MOCKR = R; // 25.11: xona-sim.js jonli seminar javoblarini shu yerga qo'shadi
  const T0 = Date.now();
  const real = window.fetch;
  window.fetch = async (u, o) => {
    if (!/\/api\b/.test(String(u))) return real(u, o);
    let a = '', body = {}; try { body = JSON.parse(o && o.body || '{}'); a = body.a || ''; } catch (e) {}
    if (!a) a = new URL(String(u), 'https://mini.doyse.uz').searchParams.get('action') || '';
    window.__API.push(a);
    const v = typeof R[a] === 'function' ? R[a](body) : R[a];
    if (!v) (window.__MISS = window.__MISS || []).push(a + (body.x ? '/' + body.x : '')); // bosib-test: soxta javob yo'q
    return new Response(JSON.stringify(v || { ok: false, err: 'mock' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  // animatsiyasiz — yakuniy holat suratga tushsin
  document.addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important}</style>'));
})();
