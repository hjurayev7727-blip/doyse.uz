// 05.10.2026 — o'qituvchi tasdiqlagan 105-guruh ro'yxati va bir martalik tartiblash rejasi (src/roster.mjs rosterApply)
export const PLAN105 = {
  gr: '105',
  moveTo: 'MEHMON',
  text: `Tergovchilar: Oblaqulov Sherozi, Saburova Nozima, Sharipov Jasurbek, Sanginov Yunusbek, Ochilov Shoxob;
Prokurorlar: Qurbonov Ogʻabek, Nusrullayev Azamat, Soliyev Ozodbek, Dilmurodov Shaxzod, Narmamatova Zulfiya;
Senatorlar: Usmonqulov Shoxrux, Imomov Ozodbek, Ilyasova Azima, Azatova Diana, Qurbonboyev Sarvar;
Departament: Umirzoqova Barchinoy, Suyunova Mardona, Maʼrufjonov Jamshid, Aliqulov Jaloliddin, Amonov Muhammadali`,
  // ro'yxatdagi ism ← mavjud profillar (kalitdagi ism)
  merge: {
    'Oblaqulov Sherozi': ['obloqulov sherozi', 'sherozi obloqulov', 'sherozi obloulov'],
    'Saburova Nozima': ['saaburova nozima'],
    'Sharipov Jasurbek': ['sharipov jasur'],
    'Ochilov Shoxob': ['shoxob ochilov shavkat oʻgʻli', 'shoxob ochilov'],
    'Soliyev Ozodbek': ['ozodbek soliyev'],
    'Dilmurodov Shaxzod': ['shahzod dilmurodov'],
    'Narmamatova Zulfiya': ['zulfiya narmamatova'],
    'Usmonqulov Shoxrux': ['usmonqulov shohrux', 'shohrux'],
    'Imomov Ozodbek': ['imamov ozodbek'],
    'Ilyasova Azima': ['azima ilyasova', 'ильясова азима'],
    'Umirzoqova Barchinoy': ['barchinoy umirzoqova'],
    'Maʼrufjonov Jamshid': ['jamshidbek marufjonov', 'жамшидбек маруфжонов', 'жамшидбек'],
    'Aliqulov Jaloliddin': ['jaloliddin aliqulov'],
    'Amonov Muhammadali': ['muhammadali amonov'],
  },
  move: [
    'a:105:abdumannonov dilshod',
    'a:105:adizov husen homidovich',
    'a:105:salimov xasan',
    'a:105:tangirbergenov akbarbek',
    'a:105:the best ever',
    'a:105:tuychiyev sardor',
    'a:105:xolikulova nodira',
    'a:105:xoʻjaqulov nurbek',
  ],
};

// 05.10.2026 — 103 va 104 ro'yxatlari (o'tgan seminarlardagi jamoalar asosida tuzildi, o'qituvchi tasdiqladi). PIN'lar o'zgarmaydi.
export const PLAN103 = {
  gr: '103',
  pin: false,
  moveTo: 'MEHMON',
  move: [],
  text: `Agressiya: Husanova Shabbona, Ortiqova Marjona, Rashidov Otajon, Akromxoʻjayev Boisxon, Botirboyev Javohir, Axmedova Amira, Muxamedova Madina;
Criminal: Oʻralova Xolida, Abdufattohov Abduvohid, Abduxakimova Shaxnoza, Mubinov Sunnatillo, Obilov Azamat, Jaxongirov Javoxir, Xudoyorova Gulzoda;
Departament: Ikromova Robiya, Mardaliyev Bekali, Oʻralova Zarnigor, Qosimov Samandar, Raimjonova Durdona, Usmonov Jafar, Usmonova Robiya;
Prokurorlar: Xolmurodova Visola, Abdullayev Rasul, Shokirov Ibrohim, Toxirova Guzal, Suvonqulov Davronbek, Abdugʻaniyevna Odina, Mustafoyev Komron, Azizqulov Suhrob, Ismoilova Mubina`,
  merge: {
    'Mardaliyev Bekali': ['mr bekali', 'abdullayev bekali'],
    'Ismoilova Mubina': ['ismailova mubina'],
    'Obilov Azamat': ['azamat abilov'],
    'Raimjonova Durdona': ['раимжонова дурдона'],
    'Mustafoyev Komron': ['kamron mustafoyev'],
    'Usmonova Robiya': ['usmonova robiyaa'],
  },
};
export const PLAN104 = {
  gr: '104',
  pin: false,
  moveTo: 'MEHMON',
  move: [],
  text: `The Mentalist: Davlatboyev Sarvarbek, Toʻrayev Ravshanbek, Tursunov Mehroj, Toshpoʻlatova Gulsanam, Aysakova Saboxat, Tuychiyev Bahodir, Baxodirov Azizbek;
Lawyers: Ibragimov Davlatbek, Abdullayev Asilbek, Islomov Ruslanbek, Xidirova Hilola, Suyunova Parizoda, Nusratov Sevinchpolvon, Ovlaqulov Ogʻabek;
404: Muhitdinov Muhammad Abdulaziz, Bekbergenova Bibinaz, Otamirzayev Ozodbek, Obidov Ozodbek, Xursandova Anora;
Flouu: Kurbonov Muxammad, Zoyirova Sarvinoz, Husanova Sabrina, Abdulaziz Sherzodovich`,
  merge: { 'Abdulaziz Sherzodovich': ['абдулазиз щерзодович'] },
};
