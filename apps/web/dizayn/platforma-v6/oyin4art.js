/* ---------- O'yinlar v4 chizmalari (13.11 24-poll: emoji o'rniga o'zimiz chizgan SVG + CSS; har o'yin o'z dunyosi va rangi) ----------
   window.O3Art: ic — o'yin ikonkalari, col — o'yin rangi, world — fon dunyosi, bg(k) — fon qatlamlari, bunch(n) — sharlar, loco — parovoz,
   per(ism, kayfiyat, o'lcham) — Doysecha personaji, prop — yuridik buyumlar, town() — Doysecha shaharchasi (oraliq ekranlar).
   Dvigatel (oyin3core.js) va doska (zanjir.js) shu yerdan oladi; Mini App uchun build_site.py site/oyin3core.js boshiga qo'shadi. */
window.O3Art = (() => {
  const I = p =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  // [kalit, rang, dunyo, ikonka]
  const G = [
    ['quiz', '#625D55', 'std', '<path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18h.01"/>'],
    [
      'juft',
      '#12A27A',
      'desk',
      '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    ],
    [
      'xot',
      '#F28B9C',
      'desk',
      '<rect x="3" y="5" width="8" height="14" rx="2"/><rect x="13" y="5" width="8" height="14" rx="2"/>',
    ],
    ['tas', '#F97316', 'desk', '<path d="M3 8h18v12H3zM3 8l2-4h14l2 4M9 12h6"/>'],
    ['ana', '#F5C451', 'desk', '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>'],
    ['mill', '#C98F00', 'std', '<path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10"/>'],
    ['mole', '#8B5E34', 'field', '<path d="M14 4l6 6-3 3-6-6zM12 8L4 16l4 4 8-8"/>'],
    ['bal', '#918B80', 'sky', '<ellipse cx="12" cy="9" rx="6" ry="7"/><path d="M12 16v6M10 22h4"/>'],
    ['plane', '#7B766B', 'sky', '<path d="M2 14l20-8-6 16-4-7z"/>'],
    ['maze', '#6B665D', 'night', '<path d="M12 12a2 2 0 1 0 2 2 5 5 0 1 0-5 5 8 8 0 1 0-6-8"/>'],
    ['hang', '#E5484D', 'desk', '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z"/>'],
    ['ord', '#0B6E4F', 'desk', '<path d="M4 6h10M4 12h14M4 18h7"/>'],
    ['norma', '#6F6A61', 'desk', '<path d="M6 3h9l4 4v14H6zM9 12h2M14 12h2M9 16h6"/>'],
    ['gold', '#E0A100', 'cave', '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5h4a1.5 1.5 0 0 1 0 3h-3"/>'],
    ['race', '#EF4444', 'field', '<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>'],
    ['byuro', '#2B2B2B', 'desk', '<path d="M4 21V6l8-3 8 3v15M9 21v-5h6v5M8 10h.01M12 10h.01M16 10h.01"/>'],
    ['tower', '#2E9E4F', 'field', '<path d="M5 21V9H3V4h3v2h3V4h6v2h3V4h3v5h-2v12zM10 21v-5a2 2 0 0 1 4 0v5"/>'],
    ['fish', '#8A8478', 'sea', '<path d="M3 12s4-6 10-6 8 6 8 6-2 6-8 6-10-6-10-6zM3 7v10M16 11h.01"/>'],
    ['court', '#B4231B', 'std', '<path d="M12 4v16M6 20h12M5 8h14M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0z"/>'],
    ['surv', '#43403a', 'night', '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'],
    ['yol', '#B9773A', 'town', '<path d="M5 21L9 3M19 21L15 3M12 5v2M12 10v3M12 16v3"/>'], // 15.11 (12-poll 2–4): oyin4g_e.js
    ['dalil', '#6F6A61', 'desk', '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L21 21"/>'],
    ['kodeks', '#C2410C', 'sky', '<path d="M4 21h16M5 17h14v4H5zM6 13h12v4H6zM7 9h10v4H7zM12 3v6"/>'],
  ];
  const ic = {},
    col = {},
    world = {};
  for (const [k, c, w, p] of G) {
    ic[k] = I(p);
    col[k] = c;
    world[k] = w;
  }
  const pal = ['#E5484D', '#F5B400', '#1E9E57', '#F28B9C', '#D9D4CB'];
  // sharlar dastasi: n ta shar, iplari bir nuqtaga yig'iladi (seriya o'lchagichi)
  const bunch = n => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const o = i - (n - 1) / 2,
        x = 50 + o * 17,
        y = 26 + Math.abs(o) * 6,
        c = pal[i % 5];
      s += `<path d="M${x} ${y + 19}L50 84" stroke="rgba(29,28,25,.55)" stroke-width="1.2"/><ellipse cx="${x}" cy="${y}" rx="14" ry="17" fill="${c}"/><ellipse cx="${x - 5}" cy="${y - 7}" rx="4" ry="6" fill="#fff" opacity=".55"/><path d="M${x - 3} ${y + 17}h6l-3 4z" fill="${c}"/>`;
    }
    return `<svg class="o3bn" viewBox="0 0 100 86" aria-hidden="true">${s}</svg>`;
  };
  const wheel = x =>
    `<g class="o3wh"><circle cx="${x}" cy="84" r="13" fill="#1D1C19"/><path d="M${x} 72v24M${x - 12} 84h24" stroke="#F5B400" stroke-width="3"/><circle cx="${x}" cy="84" r="4" fill="#F5B400"/></g>`;
  const loco = `<div class="o3loco"><i></i><i></i><i></i><svg viewBox="0 0 150 100" aria-hidden="true"><rect x="36" y="38" width="86" height="38" rx="12" fill="#E5484D"/><rect x="36" y="38" width="86" height="10" rx="5" fill="#FF7A7E"/><rect x="100" y="12" width="46" height="64" rx="8" fill="#B4231B"/><rect x="108" y="22" width="30" height="20" rx="4" fill="#E2E0DD"/><rect x="48" y="14" width="14" height="26" rx="3" fill="#1D1C19"/><rect x="43" y="9" width="24" height="9" rx="4" fill="#1D1C19"/><circle cx="38" cy="56" r="9" fill="#FFD23F"/><path d="M36 76L10 90h26z" fill="#F5B400"/><rect x="74" y="28" width="14" height="12" rx="5" fill="#F5B400"/>${wheel(60)}${wheel(92)}${wheel(126)}</svg></div>`;
  const podium =
    '<svg class="o3pd" viewBox="0 0 120 70" aria-hidden="true"><path d="M12 10h96l-10 60H22z" fill="#F5B400"/><path d="M12 10h96l-3 18H15z" fill="#FFD95A"/><rect x="4" y="0" width="112" height="13" rx="6" fill="#fff"/><circle cx="60" cy="44" r="15" fill="#1D1C19"/><path d="M54 36h6a8 8 0 0 1 0 16h-6z" fill="#F5B400"/></svg>';
  // uzluksiz suriladigan qatlam: bir xil yo'l ikki marta (kenglikning yarmiga surilib, boshiga qaytadi)
  const tile = (d, f, c) =>
    `<div class="o3mt ${c}"><svg viewBox="0 0 2000 300" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="${f}"/><path d="${d}" fill="${f}" transform="translate(1000)"/></svg></div>`;
  const MT =
    'M0 300V180L80 120 150 170 230 90 320 160 400 110 470 175 560 100 650 165 740 120 830 180 920 130 1000 180V300Z';
  const CITY =
    'M0 300V230H60V200H70V230H120V210Q160 150 200 210V230H260V170H272V230H330V220H380V190Q420 140 460 190V220H520V230H580V180H590V160H596V180H606V230H680V215Q720 165 760 215V230H830V200H842V230H900V230H1000V300Z';
  const HILL = 'M0 300V240Q125 180 250 240T500 240T750 240T1000 240V300Z';
  const clouds = () =>
    [
      [6, 34],
      [20, 52],
      [40, 44],
      [58, 64],
    ]
      .map(
        ([t, d], i) =>
          `<i class="o3cl" style="top:${t}%;animation-duration:${d}s;animation-delay:-${i * 11}s;scale:${0.6 + (i % 3) * 0.25}"></i>`,
      )
      .join('');
  const stars = n =>
    Array.from(
      { length: n },
      (_, i) =>
        `<i class="o3st" style="left:${(i * 37) % 100}%;top:${(i * 53) % 72}%;animation-delay:-${(i % 7) * 0.35}s"></i>`,
    ).join('');
  const beams = '<i class="o3bm"></i><i class="o3bm b"></i><i class="o3bm c"></i>';
  const BG = {
    sky: () =>
      `<i class="o3sun"></i>${tile(MT, '#B8B4AD', 'm1')}${tile(CITY, '#938E83', 'm2')}${clouds()}${tile(HILL, '#6FC46A', 'm3')}<i class="o3grd"></i>`,
    std: () =>
      `${stars(22)}<i class="o3arch"></i><i class="o3arch b"></i>${beams}<i class="o3fl"></i><i class="o3cur l"></i><i class="o3cur r"></i>`,
    field: () =>
      `<i class="o3sun"></i>${clouds()}${tile(MT, 'rgba(255,255,255,.28)', 'm1')}${tile(HILL, 'rgba(0,0,0,.14)', 'm3')}<i class="o3grs"></i>`,
    sea: () =>
      `<i class="o3sun"></i>${clouds()}<i class="o3wv"></i><i class="o3wv b"></i><i class="o3wv c"></i>${Array.from({ length: 9 }, (_, i) => `<i class="o3bb" style="left:${8 + i * 11}%;animation-delay:-${i * 0.9}s;animation-duration:${5 + (i % 3)}s"></i>`).join('')}`,
    cave: () =>
      `${stars(16)}<i class="o3glow"></i>${tile(MT, 'rgba(0,0,0,.35)', 'm1')}${tile(HILL, 'rgba(0,0,0,.45)', 'm3')}${Array.from({ length: 10 }, (_, i) => `<i class="o3gem" style="left:${6 + i * 9.5}%;top:${30 + ((i * 29) % 50)}%;animation-delay:-${i * 0.4}s"></i>`).join('')}`,
    night: () =>
      `${stars(34)}<i class="o3moon"></i>${tile(CITY, 'rgba(0,0,0,.4)', 'm2')}${tile(HILL, 'rgba(0,0,0,.5)', 'm3')}`,
    desk: () =>
      `<i class="o3grid"></i>${beams}${Array.from({ length: 7 }, (_, i) => `<i class="o3pp" style="left:${4 + i * 14}%;animation-delay:-${i * 1.7}s;animation-duration:${14 + (i % 4) * 3}s"></i>`).join('')}`,
    dark: () => `${stars(34)}<i class="o3bm"></i><i class="o3bm b"></i>`,
  };
  // ——— yuridik buyumlar (24-poll + 4-poll: mavzu bezaklari) ———
  const P = (vb, inner, c) =>
    `<svg class="o3prop${c ? ' ' + c : ''}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
  const prop = {
    scales: c =>
      P(
        '0 0 100 90',
        '<path d="M50 8v70M28 82h44" stroke="#1D1C19" stroke-width="6" stroke-linecap="round"/><path d="M14 22h72" stroke="#1D1C19" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="10" r="7" fill="#F5B400" stroke="#1D1C19" stroke-width="4"/><path d="M4 50l10-26 10 26z" fill="none" stroke="#1D1C19" stroke-width="3"/><path d="M0 50h28a14 12 0 0 1-28 0z" fill="#F5B400" stroke="#1D1C19" stroke-width="4"/><path d="M76 50l10-26 10 26z" fill="none" stroke="#1D1C19" stroke-width="3"/><path d="M72 50h28a14 12 0 0 1-28 0z" fill="#F5B400" stroke="#1D1C19" stroke-width="4"/>',
        c,
      ),
    gavel: c =>
      P(
        '0 0 100 90',
        '<rect x="8" y="70" width="52" height="12" rx="6" fill="#8B5E34" stroke="#1D1C19" stroke-width="4"/><g transform="rotate(-38 56 40)"><rect x="50" y="34" width="12" height="52" rx="5" fill="#B9773A" stroke="#1D1C19" stroke-width="4"/><rect x="30" y="14" width="52" height="26" rx="8" fill="#8B5E34" stroke="#1D1C19" stroke-width="4"/><path d="M40 14v26M72 14v26" stroke="#F5B400" stroke-width="5"/></g>',
        c,
      ),
    stamp: c =>
      P(
        '0 0 100 90',
        '<rect x="14" y="62" width="72" height="18" rx="6" fill="#E5484D" stroke="#1D1C19" stroke-width="4"/><path d="M34 62c0-16 6-18 6-30a10 10 0 0 1 20 0c0 12 6 14 6 30z" fill="#1D1C19"/><circle cx="50" cy="22" r="12" fill="#F5B400" stroke="#1D1C19" stroke-width="4"/>',
        c,
      ),
    book: c =>
      P(
        '0 0 100 90',
        '<path d="M12 16h34a8 8 0 0 1 8 8v54a8 8 0 0 0-8-8H12z" fill="#fff" stroke="#1D1C19" stroke-width="4" stroke-linejoin="round"/><path d="M88 16H62a8 8 0 0 0-8 8v54a8 8 0 0 1 8-8h26z" fill="#FFE9A8" stroke="#1D1C19" stroke-width="4" stroke-linejoin="round"/><path d="M22 30h20M22 42h20M22 54h14M64 30h16M64 42h16" stroke="#1D1C19" stroke-width="3" stroke-linecap="round"/>',
        c,
      ),
    folder: c =>
      P(
        '0 0 100 90',
        '<path d="M8 22a8 8 0 0 1 8-8h22l8 10h38a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" fill="#F5B400" stroke="#1D1C19" stroke-width="4" stroke-linejoin="round"/><path d="M8 38h84" stroke="#1D1C19" stroke-width="4"/>',
        c,
      ),
  };
  // ——— Doysecha personajlari: har talabaga o'z rangi va buyumi (ismdan — har safar bir xil) ———
  const HUES = [0, 150, 205, 265, 320, 95, 180, 290],
    AV = '-6 -4 152 140';
  const ACC = [
    '',
    '<path d="M26 34l44-18 44 18-44 18z" fill="#1D1C19"/><path d="M104 38v20" stroke="#F5B400" stroke-width="4" stroke-linecap="round"/><circle cx="104" cy="60" r="5" fill="#F5B400"/>',
    '<g fill="rgba(255,255,255,.35)" stroke="#1D1C19" stroke-width="4.5"><circle cx="52" cy="72" r="14"/><circle cx="88" cy="72" r="14"/></g><path d="M66 72h8" stroke="#1D1C19" stroke-width="4.5"/>',
    '<path d="M40 34l7-22 11 13 12-18 12 18 11-13 7 22z" fill="#FFD23F" stroke="#1D1C19" stroke-width="4" stroke-linejoin="round"/>',
    '<path d="M70 104l-20-10v20zM70 104l20-10v20z" fill="#E5484D" stroke="#1D1C19" stroke-width="4" stroke-linejoin="round"/><circle cx="70" cy="104" r="5" fill="#1D1C19"/>',
    '<path d="M16 66a54 50 0 0 1 108 0" fill="none" stroke="#1D1C19" stroke-width="7" stroke-linecap="round"/><rect x="4" y="60" width="18" height="30" rx="8" fill="#E5484D" stroke="#1D1C19" stroke-width="4"/><rect x="118" y="60" width="18" height="30" rx="8" fill="#E5484D" stroke="#1D1C19" stroke-width="4"/>',
    '<rect x="36" y="6" width="68" height="26" rx="6" fill="#1D1C19"/><rect x="24" y="28" width="92" height="10" rx="5" fill="#1D1C19"/><rect x="36" y="20" width="68" height="7" fill="#F5B400"/>',
    '<path d="M16 96q54 16 108 0v14q-54 16-108 0z" fill="#1E9E57" stroke="#1D1C19" stroke-width="4" stroke-linejoin="round"/><path d="M96 108l8 24h-16z" fill="#1E9E57" stroke="#1D1C19" stroke-width="4" stroke-linejoin="round"/>',
  ];
  const hash = s => {
    let n = 0;
    for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    return n;
  };
  const per = (name, mood, size, live) => {
    const n = hash(name),
      xd = window.XD ? window.XD(mood || 'salom', size, null, live) : '';
    return `<span class="o3per" style="--hue:${HUES[n % 8]}deg;width:${size}px;height:${size}px">${xd}${ACC[(n >> 3) % 8] ? `<svg class="o3acc" viewBox="${AV}" aria-hidden="true">${ACC[(n >> 3) % 8]}</svg>` : ''}</span>`;
  };
  // ——— Doysecha shaharchasi: oraliq ekranlar foni (kutish, reyting, shohsupa) ———
  const COURT =
    '<svg class="o3court" viewBox="0 0 420 250" aria-hidden="true"><path d="M30 250v-14h360v14z" fill="#E9D3A6"/><path d="M46 236v-12h328v12z" fill="#F3E2BD"/><rect x="62" y="96" width="296" height="128" fill="#FFF6DE"/><path d="M40 96L210 20l170 76z" fill="#1D1C19"/><path d="M78 88L210 34l132 54z" fill="#FFF6DE"/><g transform="translate(183 44) scale(.54)"><path d="M50 8v54M32 66h36M14 22h72" stroke="#1D1C19" stroke-width="6" stroke-linecap="round"/><path d="M0 46h28a14 12 0 0 1-28 0zM72 46h28a14 12 0 0 1-28 0z" fill="#F5B400" stroke="#1D1C19" stroke-width="4"/></g><rect x="52" y="92" width="316" height="14" rx="3" fill="#1D1C19"/>' +
    [86, 134, 182, 238, 286, 334]
      .map(
        x =>
          `<rect x="${x - 11}" y="106" width="22" height="118" rx="5" fill="#fff" stroke="#E9D3A6" stroke-width="3"/><rect x="${x - 15}" y="104" width="30" height="9" rx="3" fill="#F5B400"/><rect x="${x - 15}" y="216" width="30" height="9" rx="3" fill="#F5B400"/>`,
      )
      .join('') +
    '<path d="M194 224v-56a16 16 0 0 1 32 0v56z" fill="#1D1C19"/><circle cx="220" cy="198" r="3" fill="#F5B400"/></svg>';
  const house = (x, w, h, c, r) =>
    `<g transform="translate(${x} ${300 - h})"><rect width="${w}" height="${h}" fill="${c}"/><path d="M-6 0L${w / 2} ${-h * 0.45} ${w + 6} 0z" fill="${r}"/><rect x="${w * 0.2}" y="${h * 0.3}" width="${w * 0.22}" height="${h * 0.26}" rx="3" fill="#E2E0DD"/><rect x="${w * 0.58}" y="${h * 0.3}" width="${w * 0.22}" height="${h * 0.26}" rx="3" fill="#E2E0DD"/></g>`;
  const tree = (x, s) =>
    `<g transform="translate(${x} ${300 - 70 * s}) scale(${s})"><rect x="-5" y="34" width="10" height="36" rx="4" fill="#8B5E34"/><circle cy="18" r="26" fill="#3FAE57"/><circle cx="-16" cy="30" r="16" fill="#57C26A"/><circle cx="16" cy="30" r="16" fill="#57C26A"/></g>`;
  const flags = () =>
    `<svg class="o3flags" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6Q500 46 1000 6" fill="none" stroke="#1D1C19" stroke-width="2"/>${Array.from(
      { length: 24 },
      (_, i) => {
        const x = 20 + i * 41.5,
          y = 7 + 38 * (1 - ((x - 500) / 500) ** 2) * 0.52;
        return `<path d="M${x - 12} ${y}h24l-12 22z" fill="${pal[i % 5]}"/>`;
      },
    ).join('')}</svg>`;
  BG.town = () =>
    `<i class="o3sun"></i>${clouds()}${flags()}${tile('M0 300V210Q125 150 250 210T500 210T750 210T1000 210V300Z', '#CDEBC2', 'm1')}` +
    `<svg class="o3hs" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${house(60, 90, 100, '#FFD9C9', '#E5484D')}${house(180, 70, 80, '#EBEAE7', '#D9D4CB')}${house(760, 80, 90, '#E1DFDC', '#F28B9C')}${house(870, 96, 110, '#FFF0C2', '#F97316')}${tree(30, 1)}${tree(280, 0.8)}${tree(720, 0.9)}${tree(980, 1.1)}</svg>${COURT}<i class="o3plz"></i>`;
  const bg = k => (BG[world[k]] || BG.town)();
  return { ic, col, world, pal, bunch, loco, podium, bg, dark: BG.town, town: BG.town, per, prop };
})();
