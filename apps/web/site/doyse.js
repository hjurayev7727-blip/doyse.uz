// Doyse · ISH MA'LUMOTLARI (ochiq qism). Dalil matnlari serverda — faqat ochilganda yuklanadi.
const CASE = {
  nom: 'ISH № 26-0203 · «SOYA»',
  qisqa:
    '03.02.2026 tunda Qarshidagi «NurPay» to‘lov tashkilotining tizimidan 3 840 000 000 so‘m 212 ta bank kartasiga o‘tkazildi. Xuddi shu tunda NurPay arxiv omborida zaxira server disklari o‘g‘irlanmoqchi bo‘ldi, qorovul bilan to‘qnashuvda odam og‘ir jarohatlandi. Hamma buyruqlar Telegramdagi «SOYA» laqabli shaxsdan kelgan.',
  shaxslar: [
    {
      id: 'AK',
      ism: 'Aziz Karimov',
      q: 'A.K.',
      rol: 'NurPay IT direktori, 34 yosh',
      izoh: 'Admin-tokeni ishlatilgan; ommaviy ayblangan.',
    },
    {
      id: 'LN',
      ism: 'Lola Nazarova',
      q: 'L.N.',
      rol: 'NurPay direktor o‘rinbosari, 45 yosh',
      izoh: 'Seyf va xavfsizlik bo‘limini nazorat qiladi.',
    },
    {
      id: 'DR',
      ism: 'Dilnoza Rahimova',
      q: 'D.R.',
      rol: 'NurPay bosh buxgalteri, 29 yosh',
      izoh: 'Fishing xatiga aldanib login va SMS-kodni bergan.',
    },
    {
      id: 'BS',
      ism: 'Botir Sodiqov',
      q: 'B.S.',
      rol: 'kollej talabasi, 20.01.2010 da tug‘ilgan',
      izoh: '«NurLoader» dasturini yozgan; 03.02 da loglarni o‘chirgan.',
    },
    {
      id: 'PO',
      ism: 'Pavel Orlov',
      q: 'P.O.',
      rol: 'Rossiya Federatsiyasi fuqarosi, 36 yosh, Almatida yashaydi',
      izoh: 'Tizimga masofadan kirib pulni o‘tkazgan.',
    },
    {
      id: 'RX',
      ism: 'Rustam Xolmatov',
      q: 'R.X.',
      rol: 'NurPay ombor ishchisi, 31 yosh',
      izoh: 'Arxiv omboriga kirgan; 2022 yilda sudlangan.',
    },
    {
      id: 'JE',
      ism: 'Jamshid Ergashev',
      q: 'J.E.',
      rol: 'NurPay arxiv ombori qorovuli, 42 yosh',
      izoh: 'R.X. bilan to‘qnashgan; 2018 yilda sudlangan.',
    },
    {
      id: 'FT',
      ism: 'Farrux Tojiyev',
      q: 'F.T.',
      rol: '«KriptoMarkaz» MChJ egasi, 38 yosh',
      izoh: 'Pulni USDT ga aylantirgan; maxfiy mayning fermasi bor.',
    },
    {
      id: 'ShA',
      ism: 'Sherzod Aliyev',
      q: 'Sh.A.',
      rol: 'kuryer, 23 yosh, tuman hokimi o‘rinbosarining jiyani',
      izoh: 'Talabalardan 40 ta karta yig‘gan.',
    },
  ],
  gumon: ['AK', 'LN', 'DR', 'FT', 'PO', 'RX'],
  m: {
    m01: {
      oldin: ['Bu — ishning birinchi kuni.', 'Siz tergov guruhiga biriktirildingiz.', 'Dalillarni o‘qing, shoshmang.'],
      vazifa: 'Ish qonuniy yo‘ldan ketyaptimi? Har bir talab va harakatni JK prinsiplari (1–10-m.) bilan tekshiring.',
      ev: [
        { id: 'm01e1', n: 'Doyse 01·1' },
        { id: 'm01e2', n: 'Doyse 01·2' },
        { id: 'm01e3', n: 'Doyse 01·3' },
        { id: 'm01e4', n: 'Doyse 01·4' },
      ],
    },
    m02: {
      oldin: [
        'Pul 212 kartaga o‘tkazilgan, A.K. ommaviy ayblangan.',
        'Hokim o‘rinbosari jiyanini ishdan chiqarishni so‘ragan.',
        'Prokurorning 4 taklifi prinsiplarga zid chiqdi.',
      ],
      vazifa: 'Kim, qayerda va qachon jinoyat qilgan? Qaysi davlat qonuni, qaysi vaqtdagi qonun qo‘llanadi (11–13-m.)?',
      ev: [
        { id: 'm02e1', n: 'Doyse 02·1' },
        { id: 'm02e2', n: 'Doyse 02·2' },
        { id: 'm02e3', n: 'Doyse 02·3' },
        { id: 'm02e4', n: 'Doyse 02·4' },
      ],
    },
    m03: {
      oldin: [
        'Jinoyat O‘zbekiston hududida sodir etilgan deb topildi (11-m.).',
        'P.O. — chet el fuqarosi, B.S. — O‘zbekiston fuqarosi.',
        'Qonun o‘zgarishi: yengillatuvchi orqaga qaytadi, og‘irlashtiruvchi — yo‘q.',
      ],
      vazifa:
        'Har bir qilmish jinoyatmi? Qaysi toifaga kiradi (14–16-m.)? Toifa keyin muddat, jazo va ozod qilishni belgilaydi.',
      ev: [
        { id: 'm03e1', n: 'Doyse 03·1' },
        { id: 'm03e2', n: 'Doyse 03·2' },
        { id: 'm03e3', n: 'Doyse 03·3' },
        { id: 'm03e4', n: 'Doyse 03·4' },
      ],
    },
    m04: {
      oldin: [
        'P.O. qilmishi — o‘ta og‘ir, F.T. — og‘ir toifada.',
        'D.R. «xato qildim» demoqda; U.Q. signalni ko‘rib jim turgan.',
        '40 ta karta sotgan talabalar tekshirilmoqda.',
      ],
      vazifa: 'Nimaga tajovuz qilingan va qanday usulda? Obyekt, predmet, oqibat va sababiy bog‘lanishni aniqlang.',
      ev: [
        { id: 'm04e1', n: 'Doyse 04·1' },
        { id: 'm04e2', n: 'Doyse 04·2' },
        { id: 'm04e3', n: 'Doyse 04·3' },
        { id: 'm04e4', n: 'Doyse 04·4' },
      ],
    },
    m05: {
      oldin: [
        'Pul egasining xabarisiz, yashirin olingan — usul o‘g‘rilikka ishora qiladi.',
        'R.X. ning jarohati J.E. ning 2-zarbasidan.',
        'Ikkinchi to‘lqin bank tomonidan to‘xtatildi.',
      ],
      vazifa:
        'Kim nimani anglagan va nimani istagan? Qasd turi, ehtiyotsizlik turi, murakkab ayb va aybsiz zararni ajrating (20–24-m.).',
      ev: [
        { id: 'm05e1', n: 'Doyse 05·1' },
        { id: 'm05e2', n: 'Doyse 05·2' },
        { id: 'm05e3', n: 'Doyse 05·3' },
        { id: 'm05e4', n: 'Doyse 05·4' },
      ],
    },
    m06: {
      oldin: [
        'B.S. dastur pul uchun kerakligini bilgan va bunga befarq bo‘lgan.',
        'R.X. — T.R. haqida bilishi lozim va mumkin edi.',
        'Fishing domeni telefoni ...44-17 bilan ro‘yxatdan o‘tgan.',
      ],
      vazifa: 'Kim javobgar bo‘la oladi? Yosh, aqli rasolik, 18¹-holat va mastlikni tekshiring (17–19-m.).',
      ev: [
        { id: 'm06e1', n: 'Doyse 06·1' },
        { id: 'm06e2', n: 'Doyse 06·2' },
        { id: 'm06e3', n: 'Doyse 06·3' },
        { id: 'm06e4', n: 'Doyse 06·4' },
      ],
    },
    m07: {
      oldin: [
        'B.S. dasturni 15 yoshida yozgan, loglarni 16 yoshida o‘chirgan.',
        'R.X. — aqli raso, lekin 18¹-holat.',
        'U.Q. qilmish paytida aqli noraso.',
      ],
      vazifa:
        'Qaysi jinoyat tugagan, qaysi biri tayyorgarlik yoki suiqasd bosqichida qolgan, kim ixtiyoriy qaytgan (25–26-m.)?',
      ev: [
        { id: 'm07e1', n: 'Doyse 07·1' },
        { id: 'm07e2', n: 'Doyse 07·2' },
        { id: 'm07e3', n: 'Doyse 07·3' },
        { id: 'm07e4', n: 'Doyse 07·4' },
      ],
    },
    m08: {
      oldin: [
        'Ikkinchi to‘lqin — suiqasd: bank to‘xtatgan.',
        'Sh.A. yechish mumkinligini bilib turib to‘xtagan.',
        '«NurPay-3» rejasi — tayyorgarlik bosqichida qolgan.',
      ],
      vazifa: 'Kim kim? Bajaruvchi, tashkilotchi, dalolatchi, yordamchi — va guruh shakli (27–31-m.).',
      ev: [
        { id: 'm08e1', n: 'Doyse 08·1' },
        { id: 'm08e2', n: 'Doyse 08·2' },
        { id: 'm08e3', n: 'Doyse 08·3' },
        { id: 'm08e4', n: 'Doyse 08·4' },
      ],
    },
    m09: {
      oldin: [
        'Guruh 05.12.2025 da rollar bilan tuzilgan, 3 ta sinov o‘tkazgan.',
        'F.T. yashirishni oldindan va’da qilgan; A.X. — yo‘q.',
        'SOYA kengashdagi qarorni bilgan.',
      ],
      vazifa:
        'Qaysi zarar qonuniy? Zaruriy mudofaa, oxirgi zarurat, ushlash, buyruq, tavakkal va majburlashni farqlang (35–41¹-m.).',
      ev: [
        { id: 'm09e1', n: 'Doyse 09·1' },
        { id: 'm09e2', n: 'Doyse 09·2' },
        { id: 'm09e3', n: 'Doyse 09·3' },
        { id: 'm09e4', n: 'Doyse 09·4' },
      ],
    },
    m10: {
      oldin: [
        'J.E. ning 1-zarbasi — zaruriy mudofaa; 2-zarba — mudofaa chegarasidan chetga chiqish (107-m.).',
        'Buyruq qalbaki, uni bajargan S.B. buni bilmagan.',
        'Sh.A. ga tahdid — faqat obro‘ga.',
      ],
      vazifa: 'Bir necha qilmish: takrorlik, majmui, retsidiv yoki bitta davomli jinoyat (32–34-m.)?',
      ev: [
        { id: 'm10e1', n: 'Doyse 10·1' },
        { id: 'm10e2', n: 'Doyse 10·2' },
        { id: 'm10e3', n: 'Doyse 10·3' },
        { id: 'm10e4', n: 'Doyse 10·4' },
      ],
    },
    m11: {
      oldin: [
        'R.X. — avval o‘g‘rilik uchun sudlangan, yana o‘g‘rilikka suiqasd: xavfli retsidiv.',
        'J.E. ning sudlanganligi 2024 da tugagan.',
        'P.O. — bir kechadagi 212 o‘tkazma davomli; sinovlar bilan — takroran.',
      ],
      vazifa: 'Qaysi jazo kimga qo‘llanishi mumkin? Jazo turlari, asosiy va qo‘shimcha jazolar (42–52-m.).',
      ev: [
        { id: 'm11e1', n: 'Doyse 11·1' },
        { id: 'm11e2', n: 'Doyse 11·2' },
        { id: 'm11e3', n: 'Doyse 11·3' },
        { id: 'm11e4', n: 'Doyse 11·4' },
      ],
    },
    m12: {
      oldin: [
        'Prokuror loyihasidagi 6 taklifning ko‘pi qonunga zid.',
        'Harbiy xizmatchiga oid jazolar fuqarolarga qo‘llanmaydi.',
        'Sanksiyalar ko‘chirmasi qo‘lda.',
      ],
      vazifa:
        'Jazoni aniq tayinlang: yengillashtiruvchi va og‘irlashtiruvchi holatlar, 57, 58, 59, 61, 62-m. hisob-kitoblari.',
      ev: [
        { id: 'm12e1', n: 'Doyse 12·1' },
        { id: 'm12e2', n: 'Doyse 12·2' },
        { id: 'm12e3', n: 'Doyse 12·3' },
        { id: 'm12e4', n: 'Doyse 12·4' },
      ],
    },
    m13: {
      oldin: [
        'Sh.A. da bir qator yengillashtiruvchi holatlar bor.',
        'R.X. — 2 oy qamoq, 4 oy uy qamog‘i.',
        'Prokuror nutqida ortiqcha og‘irlashtiruvchi holatlar bor.',
      ],
      vazifa:
        'Kim javobgarlikdan ozod bo‘lishi mumkin? Muddat, vaziyat o‘zgarishi, pushaymonlik, yarashuv, kasallik, amnistiya (64–68-m.).',
      ev: [
        { id: 'm13e1', n: 'Doyse 13·1' },
        { id: 'm13e2', n: 'Doyse 13·2' },
        { id: 'm13e3', n: 'Doyse 13·3' },
        { id: 'm13e4', n: 'Doyse 13·4' },
      ],
    },
    m14: {
      oldin: [
        'J.E. — 107-m., yarashuv (66¹-m.) mumkin.',
        'D.R. — birinchi marta, arz qilgan, zararni qoplagan.',
        'L.N. ning 2017 yilgi epizodi bo‘yicha muddat o‘tgan.',
      ],
      vazifa:
        'Hukmdan keyin: shartli hukm, muddatidan ilgari ozod qilish, jazoni almashtirish, kasallik, amnistiya (69–76-m.).',
      ev: [
        { id: 'm14e1', n: 'Doyse 14·1' },
        { id: 'm14e2', n: 'Doyse 14·2' },
        { id: 'm14e3', n: 'Doyse 14·3' },
        { id: 'm14e4', n: 'Doyse 14·4' },
      ],
    },
    m15: {
      oldin: [
        'F.T. — og‘ir jinoyat, 2/3 muddat talab qilinadi.',
        'R.X. SOYA rahbariyatdan ekanini aytdi.',
        'Amnistiya og‘ir va o‘ta og‘irga tatbiq etilmaydi.',
      ],
      vazifa: 'Sudlanganlik oqibatlari va voyaga yetmagan B.S. ning javobgarligi (77–90-m.). Oxirida — SOYA kim?',
      ev: [
        { id: 'm15e1', n: 'Doyse 15·1' },
        { id: 'm15e2', n: 'Doyse 15·2' },
        { id: 'm15e3', n: 'Doyse 15·3' },
        { id: 'm15e4', n: 'Doyse 15·4' },
      ],
    },
  },
};
const EVTXT = {}; // id -> {id,n,tur,sana,sarlavha,matn} (serverdan)
function evLoad(list) {
  (list || []).forEach(d => {
    if (d && d.id) EVTXT[d.id] = d;
  });
}
function evGet(id) {
  if (EVTXT[id]) return EVTXT[id];
  const mid = String(id).slice(0, 3);
  const m = CASE.m[mid];
  if (!m) return null;
  const e = m.ev.find(x => x.id === id);
  return e ? { id: e.id, n: e.n, tur: '', sana: '', sarlavha: '', matn: '', _locked: 1 } : null;
}
function evList(mid) {
  const m = CASE.m[mid];
  return m ? m.ev.map(e => evGet(e.id)) : [];
}
function person(id) {
  return CASE.shaxslar.find(p => p.id === id) || { ism: id, q: id, rol: '' };
}
