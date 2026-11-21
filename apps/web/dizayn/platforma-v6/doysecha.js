/* Doysecha (199–200) — site/x.js dagi Tergovchi papka maskoti, asl zumrad+marjon. Bundle nomlari bilan to'qnashmasligi uchun alohida IIFE; window.XD(kayfiyat,o'lcham,yorliq,jonli). */
(() => {
  const EM = '#F5B400',
    EMD = '#D99A00',
    CO = '#E8A600',
    INK = '#1D1C19',
    CR = '#FFF7EA'; // 328: brend — sariq papka + to'q ko'k (oldin zumrad+marjon)
  const FAN = ['#F5B83D', '#12A27A', '#F5C451', '#F28B9C', '#D9D4CB', '#10B981', '#84CC16', '#F97316'];
  const svg = (vb, s, inner, c) =>
    '<svg viewBox="' +
    vb +
    '" width="' +
    s +
    '" height="' +
    s +
    '"' +
    (c ? ' class="' + c + '"' : '') +
    ' aria-hidden="true">' +
    inner +
    '</svg>';
  const XL = {
    FAN,
    full: s => {
      let t = '';
      FAN.forEach((c, i) => {
        const a = -56 + i * 16;
        t +=
          '<g transform="rotate(' +
          a +
          ' 100 156)"><path d="M86 66v-8a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v8h4a5 5 0 0 1 5 5v80h-50v-80a5 5 0 0 1 5-5z" fill="' +
          c +
          '" stroke="' +
          INK +
          '" stroke-width="3" stroke-linejoin="round"/></g>';
      });
      return svg(
        '0 0 200 200',
        s,
        t +
          '<path d="M40 108a8 8 0 0 1 8-8h104a8 8 0 0 1 8 8v54a12 12 0 0 1-12 12H52a12 12 0 0 1-12-12z" fill="' +
          EM +
          '" stroke="' +
          INK +
          '" stroke-width="4.5" stroke-linejoin="round"/><path d="M48 112h104" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>' +
          '<path d="M84 128h14c14 0 22 8 22 19s-8 19-22 19H84z" fill="#fff" stroke="' +
          INK +
          '" stroke-width="3.5" stroke-linejoin="round"/><path d="M95 138v18h3c6 0 10-3 10-9s-4-9-10-9z" fill="' +
          EM +
          '"/><path d="M162 92l10-8M168 104l12-2M156 82l4-12" stroke="' +
          CO +
          '" stroke-width="4" stroke-linecap="round"/>',
        'xlg',
      );
    },
    small: (s, inv) => {
      let t = '';
      [0, 3, 7].forEach((k, i) => {
        const a = -34 + i * 34;
        t +=
          '<g transform="rotate(' +
          a +
          ' 100 156)"><rect x="80" y="54" width="40" height="100" rx="8" fill="' +
          FAN[k] +
          '" stroke="' +
          INK +
          '" stroke-width="7"/></g>';
      });
      return svg(
        '30 40 140 140',
        s,
        t +
          '<path d="M40 104a8 8 0 0 1 8-8h104a8 8 0 0 1 8 8v58a12 12 0 0 1-12 12H52a12 12 0 0 1-12-12z" fill="' +
          (inv ? CR : EM) +
          '" stroke="' +
          INK +
          '" stroke-width="8" stroke-linejoin="round"/>',
        'xlg',
      );
    },
    wm: () =>
      '<span class="xwm"><b>Doyse</b><i>' +
      FAN.map(c => '<u style="background:' + c + '"></u>').join('') +
      '</i></span>',
  };
  window.XL = XL;
  // 333: Doysecha A shaklida qayta chizildi — tabli sariq papka, ichidan oq varaq, oddiy yuz, oq qo'l-oyoq; kontur to'q ko'k.
  const LIMB = '#F6F4EE',
    SH = '#E09A00';
  const ln = (d, w, c) =>
    '<path d="' +
    d +
    '" fill="none" stroke="' +
    (c || INK) +
    '" stroke-width="' +
    (w || 3.4) +
    '" stroke-linecap="round" stroke-linejoin="round"/>';
  const arm = (d, hx, hy) =>
    ln(d, 10.5) +
    ln(d, 7, LIMB) +
    '<circle cx="' +
    hx +
    '" cy="' +
    hy +
    '" r="5.6" fill="' +
    LIMB +
    '" stroke="' +
    INK +
    '" stroke-width="1.8"/>'; // ingichka kontur — oq fonda ham ko'rinadi
  const spark = (x, y, s) =>
    '<path transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    s +
    ')" d="M0-9 2.4-2.4 9 0 2.4 2.4 0 9-2.4 2.4-9 0-2.4-2.4z" fill="' +
    EM +
    '"/>';
  const eye = (x, y, px, py, big) =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    (big ? 11 : 9) +
    '" ry="' +
    (big ? 12.5 : 10.5) +
    '" fill="#fff" stroke="' +
    INK +
    '" stroke-width="3.2"/>' +
    '<circle cx="' +
    (x + px) +
    '" cy="' +
    (y + py) +
    '" r="' +
    (big ? 5.6 : 4.8) +
    '" fill="' +
    INK +
    '"/><circle cx="' +
    (x + px + 1.7) +
    '" cy="' +
    (y + py - 1.9) +
    '" r="1.7" fill="#fff"/>';
  const happy = (x, y) => ln('M' + (x - 8) + ' ' + (y + 2) + 'q8-10 16 0', 4);
  const L = 52,
    R = 88,
    EY = 72,
    MY = 91;
  const FACE = {
    salom: () => [
      eye(L, EY, 1, 1) + eye(R, EY, 1, 1),
      ln('M44 56q8-6 16-2') + ln('M80 54q8-4 16 2'),
      ln('M61 ' + MY + 'q9 8 18 0', 3.6),
    ],
    togri: () => [
      happy(L, EY) + happy(R, EY),
      ln('M44 55q8-6 16-2') + ln('M80 53q8-4 16 2'),
      '<path d="M59 ' +
        (MY - 3) +
        'h22q-2 13-11 13t-11-13z" fill="' +
        INK +
        '"/><path d="M64 ' +
        (MY + 6) +
        'q6 4 12 0" fill="#F37E6B"/>',
    ],
    hechqisi: () => [
      eye(L, EY, 0, 2) + eye(R, EY, 0, 2),
      ln('M44 58l15-5') + ln('M96 58l-15-5'),
      ln('M62 ' + (MY + 1) + 'q8 5 16 0', 3.4),
    ],
    oylayapti: () => [
      eye(L, EY, 2, -3) + eye(R, EY, 2, -3),
      ln('M44 58l15 1') + ln('M80 51q8-6 16 0'),
      ln('M64 ' + (MY + 1) + 'h11', 3.4),
    ],
    hayrat: () => [
      eye(L, EY - 1, 0, 0, 1) + eye(R, EY - 1, 0, 0, 1),
      ln('M42 52q9-7 18-1') + ln('M80 51q9-6 18 1'),
      '<ellipse cx="70" cy="' + (MY + 2) + '" rx="5" ry="6.5" fill="' + INK + '"/>',
    ],
    golib: () => [
      happy(L, EY) + happy(R, EY),
      ln('M44 55q8-6 16-2') + ln('M80 53q8-4 16 2'),
      '<path d="M56 ' +
        (MY - 4) +
        'h28q-3 16-14 16t-14-16z" fill="' +
        INK +
        '"/><path d="M62 ' +
        (MY + 6) +
        'q8 5 16 0" fill="#F37E6B"/>',
    ],
  };
  const ARMS = {
    salom: arm('M16 82q-12 8-10 22', 6, 104) + arm('M124 76q15-6 13-26', 137, 50),
    togri: arm('M16 78q-14-6-12-26', 4, 52) + arm('M124 78q14-6 12-26', 136, 52),
    hechqisi: arm('M16 82q-12 8-10 22', 6, 104) + arm('M124 72q16-14 2-30', 126, 42),
    oylayapti: arm('M16 82q-12 8-10 22', 6, 104) + arm('M125 80q15-10 4-28', 127, 50),
    hayrat: arm('M16 74q-16-2-14-24', 2, 50) + arm('M124 74q16-2 14-24', 138, 50),
    golib: arm('M16 76q-14-8-10-30', 6, 46) + arm('M124 76q14-8 10-30', 134, 46),
  };
  const FX = {
    togri: spark(14, 30, 0.9) + spark(128, 26, 0.7),
    hechqisi: '',
    oylayapti:
      '<circle cx="108" cy="14" r="6" fill="#fff" stroke="' +
      INK +
      '" stroke-width="2.4"/><circle cx="98" cy="25" r="3.2" fill="#fff" stroke="' +
      INK +
      '" stroke-width="2"/>',
    hayrat: ln('M18 30l-7-6M24 20l-3-8M122 30l7-6M116 20l3-8', 3),
    golib:
      spark(10, 28, 1) +
      spark(130, 22, 0.8) +
      spark(70, 4, 0.6) +
      '<circle cx="28" cy="12" r="2.4" fill="#5FD6C1"/><circle cx="114" cy="8" r="2.4" fill="#F37E6B"/>',
    salom: '',
  };
  function mA(m, tiny) {
    const f = FACE[m] ? m : 'salom',
      fc = FACE[f](),
      tilt = f === 'hechqisi' ? ' transform="rotate(-6 70 100)"' : '';
    return (
      FX[f] +
      '<g class="xbr"><g' +
      tilt +
      '>' +
      ln('M50 112v9', 11.5) +
      ln('M90 112v9', 11.5) +
      ln('M50 112v9', 8, LIMB) +
      ln('M90 112v9', 8, LIMB) +
      '<ellipse cx="47" cy="123" rx="8.5" ry="4.2" fill="' +
      LIMB +
      '" stroke="' +
      INK +
      '" stroke-width="1.8"/><ellipse cx="93" cy="123" rx="8.5" ry="4.2" fill="' +
      LIMB +
      '" stroke="' +
      INK +
      '" stroke-width="1.8"/>' +
      '<path d="M18 34a8 8 0 0 1 8-8h20a8 8 0 0 1 6.5 3.4L57 36h57a8 8 0 0 1 8 8v52H18z" fill="' +
      EMD +
      '" stroke="' +
      INK +
      '" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="54" y="28" width="58" height="26" rx="3.5" fill="#fff" stroke="' +
      INK +
      '" stroke-width="3"/>' +
      (tiny ? '' : ln('M62 37h36', 2.6, '#C9D3D1') + ln('M62 44h26', 2.6, '#C9D3D1')) +
      '<rect x="13" y="44" width="114" height="70" rx="13" fill="' +
      EM +
      '" stroke="' +
      INK +
      '" stroke-width="4.5"/>' +
      '<path d="M15.5 92q54.5 13 109 0v9a11 11 0 0 1-11 11h-87a11 11 0 0 1-11-11z" fill="' +
      SH +
      '" opacity=".55"/>' +
      (tiny ? '' : ln('M24 53h26', 3, 'rgba(255,255,255,.55)')) +
      ARMS[f] +
      '<g class="xey">' +
      fc[0] +
      '</g>' +
      fc[1] +
      fc[2] +
      '</g></g>'
    );
  }
  // XD(kayfiyat, o'lcham, yorliq rangi, jonli) — kayfiyatlar: salom, togri, hechqisi, oylayapti, hayrat, golib. Jonli faqat ekrandagi birinchi maskot (#39).
  window.XD = (m, s, _tab, live) =>
    '<svg viewBox="-6 -4 152 140" width="' +
    s +
    '" height="' +
    s +
    '" class="xd' +
    (live ? ' live' : '') +
    '" role="img" aria-label="Doysecha">' +
    mA(m || 'salom', s < 84) +
    '</svg>';
})();
