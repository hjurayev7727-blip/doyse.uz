/* 21.11 (egasi 8-poll): oddiy ro'yxat qolgan kartalarga mos sahna rasmi — Sertifikat «Ichkarida», Kurslar «Tez orada», Studiya kutubxonasi (Kazus, Metodika, Tayyor dars).
   Mantiq o'zgarmaydi: render'dan keyin kartaga --im va .rz qo'yiladi, ko'rinish kreativ.css da. */
(() => {
  const R = n => `/sayt/r17/${n}.webp`,
    O = n => `/sayt/oyin/${n}.webp`;
  const TL = {
    'Kunlik test': R('b-vazifa'),
    Blits: R('b-mashq-blits'),
    'Mavzu mashqlari': R('b-konspekt'),
    Takrorlash: R('b-mashq-aqlli'),
    '10 ta variant': R('b-imtihon'),
    Variantlar: R('b-imtihon'),
    'Reyting va musobaqa': R('b-reyting'),
    Musobaqa: R('b-musobaqa'),
    'Natija va tahlil': R('b-mashq-diag'),
    Natija: R('b-mashq-diag'),
    Diagnostika: R('b-mashq-diag'),
    'Guruh darslari': R('b-sinf'),
    'AI tushuntirish': R('b-yordam'),
  };
  const LIB = [
    [/o[ʻ‘']z kazus/i, R('b-yarat')],
    [/jigsaw/i, R('b-sinf')],
    [/dalil devori/i, O('dalil')],
    [/so[ʻ‘']roq/i, R('b-soya')],
    [/muammoli/i, R('b-arena')],
    [/real sud/i, O('court')],
    [/blits/i, R('b-mashq-blits')],
    [/mini sud/i, O('byuro')],
    [/burchak/i, R('b-duel')],
    [/escape|arxiv/i, R('b-savollar-bank')],
    [/fakt/i, R('b-kartochka')],
    [/chiqish chiptasi/i, R('b-konspekt')],
    [/teskari sinf/i, R('b-dars')],
    [/o[ʻ‘']yinli dars/i, O('quiz')],
    [/tushuntirish/i, O('kodeks')],
    [/nazorat/i, R('b-nazorat')],
    [/seminar/i, R('b-seminar')],
  ];
  const KAZUS = [
    O('court'),
    R('b-kazus'),
    O('dalil'),
    R('b-soya'),
    O('byuro'),
    R('b-nazorat'),
    R('b-savollar-bank'),
    R('b-kartochka'),
    O('norma'),
  ];
  const set = (el, src) => {
    if (!src || el.dataset.rz === src) return;
    el.dataset.rz = src;
    el.style.setProperty('--im', `url("${src}")`);
    el.classList.add('rz');
  };
  const bad = new Set(); // muqovasi yo'q kurs — rasmsiz afisha qoladi
  function kurs(li) {
    // darhol rasmli: yuklanishini kutmaydi (kutganda eski raqamli karta ko'rinib turardi)
    const kod = (li.querySelector('a[href^="#/akademiya/"]')?.getAttribute('href') || '').split('/')[2];
    if (!kod) return;
    const src = `/sayt/muqova/k-${kod}.webp`;
    if (bad.has(src)) return;
    if (li.dataset.rz !== src) {
      const im = new Image();
      im.onerror = () => {
        bad.add(src);
        li.classList.remove('rz');
        delete li.dataset.rz;
      };
      im.src = src;
    }
    set(li, src);
  }
  function run() {
    document.querySelectorAll('.ab-tl').forEach(t => {
      set(t, TL[t.querySelector('b')?.textContent.trim()]);
    });
    document.querySelectorAll('.ak2-s').forEach(kurs);
    document.querySelectorAll('.ab-tk b').forEach(b => {
      const m = /^(\d+)-variant$/.exec(b.textContent.trim());
      if (m) b.innerHTML = m[1] + '<i>-variant</i>';
    }); // bilet: raqam katta, «-variant» kichik
    const TLF = {
      game: O('mill'),
      wheel: O('bal'),
      grp: R('b-ustozlar'),
      timer: O('race'),
      att: R('b-sinf'),
      dav: R('b-sinf'),
    };
    document.querySelectorAll('.tlf-tl1').forEach(t => {
      set(t, TLF[t.dataset.v] || R('b-sinf'));
    }); // Studiya «Telefonsiz dars»
    document.querySelectorAll('.stu-new').forEach(t => {
      set(t, R('b-yarat'));
    });
    let k = 0;
    document.querySelectorAll('.stu-lib').forEach(c => {
      const t = c.querySelector('b')?.textContent || '',
        m = LIB.find(([re]) => re.test(t));
      set(c, m ? m[1] : c.querySelector('[style*="stu-kazus"]') ? KAZUS[k++ % KAZUS.length] : null);
    });
  }
  let q = 0;
  new MutationObserver(() => {
    if (!q)
      q = requestAnimationFrame(() => {
        q = 0;
        run();
      });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
