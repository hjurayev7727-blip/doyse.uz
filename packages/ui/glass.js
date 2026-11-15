/* DOYSE Liquid Glass (15.11, 10-poll) — sayt, Mini App, admin va A+ uchun bitta skript.
   Eski 60+ CSS qatlamga qo'lda selektor yozmaslik uchun elementlarni hisoblangan stiliga qarab tanlaydi va lg-* klass qo'yadi:
   panel/menyu/oyna → lg-s, tugma/chip → lg-b, karta → lg-c (glass.css chizadi).
   Chromium'da (lg-lens) orqa fon haqiqiy linzadek egiladi: har o'lcham uchun SVG feDisplacementMap filtri (backdrop-filter:url()).
   Yengil rejim (lg-lite): Telegram Android, kuchsiz qurilma, reduced-motion yoki foydalanuvchi tanlovi — linza va harakat o'chadi.
   Chetlab o'tish: elementga yoki ota-onaga data-lg="off".
   iOS 27 (docs/IOS27-TIZIM.md): shisha faqat navigatsiya qatlamida (panel/menyu/oyna, tugma) — kontent kartalari shishasiz;
   shaffoflik 3 daraja: html[data-lgt=aniq|std|tint] (profil: LG.toggle()). */
(() => {
  if (window.LG) return;
  const D = document, H = D.documentElement, UA = navigator.userAgent;
  const KEY = 'lg-lvl', CAND = 'button,a,[role=button],[role=dialog],dialog,nav,header,aside,footer,section,article,li,div,label';
  const GLASS = 'lg-s lg-b lg-c lg-in lg-solid lg-kb lg-clear lg-stage'.split(' ');
  const seen = new WeakSet(), lensSize = new WeakMap(), memo = new WeakMap(), filters = new Map();
  const mq = (q) => matchMedia(q).matches;
  let page = [255, 255, 255], defs = null, io = null, ro = null;

  const LVL = ['aniq', 'std', 'tint'], LBL = { aniq: 'Aniq', std: 'Standart', tint: 'Tint' };
  const pref = () => { try { const v = localStorage.getItem(KEY); return LVL.includes(v) ? v : localStorage.getItem('lg-lite') === '1' ? 'tint' : null; } catch { return null; } };
  function autoLite() {
    const tgAndroid = /Android/.test(UA) && (!!window.TelegramWebviewProxy || /Telegram/i.test(UA) || window.Telegram?.WebApp?.platform === 'android');
    const weak = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    return tgAndroid || (weak && /Android|Mobile/.test(UA)) || mq('(prefers-reduced-motion: reduce)');
  }
  const level = () => pref() || (autoLite() ? 'tint' : 'std');
  const isLite = () => !pref() && autoLite();   // kuchsiz qurilma: linza/harakat o'chadi (foydalanuvchi daraja tanlasa — uning tanlovi)
  const chromium = () => !!window.chrome && !/iPhone|iPad|iPod/.test(UA) && !/Version\/[\d.]+ .*Safari/.test(UA);

  const rgba = (s) => {
    const n = (s.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number).concat(1).slice(0, 4);
    return s.startsWith('color(') ? [n[0] * 255, n[1] * 255, n[2] * 255, n[3]] : n;   // color-mix() natijasi: color(srgb 0.96 0.7 0 / 0.5)
  };
  const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const chroma = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
  const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 18;

  // --- linza: chetda kuchli, markazda nol egilish (dumaloq to'rtburchak SDF bo'yicha)
  function sdf(x, y, w, h, r) {
    const qx = Math.abs(x - w / 2) - (w / 2 - r), qy = Math.abs(y - h / 2) - (h / 2 - r);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }
  function lensMap(w, h, r, bez) {
    const k = 2, cw = Math.ceil(w / k), ch = Math.ceil(h / k), c = D.createElement('canvas');
    c.width = cw; c.height = ch;
    const ctx = c.getContext('2d'), img = ctx.createImageData(cw, ch), px = img.data;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = i * k + k / 2, y = j * k + k / 2, d = -sdf(x, y, w, h, r), o = (j * cw + i) * 4;
      let dx = 0, dy = 0;
      if (d < bez && d > -2) {
        const t = Math.min(1, 1 - d / bez), m = 1 - Math.sqrt(1 - t * t);
        const gx = sdf(x + 1, y, w, h, r) - sdf(x - 1, y, w, h, r), gy = sdf(x, y + 1, w, h, r) - sdf(x, y - 1, w, h, r), n = Math.hypot(gx, gy) || 1;
        dx = (-gx / n) * m; dy = (-gy / n) * m;   // ichkaridan olinadi — chet kattalashib, egilib ko'rinadi
      }
      px[o] = 128 + dx * 127; px[o + 1] = 128 + dy * 127; px[o + 2] = 128; px[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }
  function filterFor(w, h, r) {
    const id = `lg-f-${w}-${h}-${r}`;
    if (filters.has(id)) return id;
    if (!defs) {
      const svg = D.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      defs = D.createElementNS(svg.namespaceURI, 'defs');
      svg.appendChild(defs); D.body.appendChild(svg);
    }
    const s = Math.min(w, h), bez = Math.min(36, Math.max(9, s * 0.36)), scale = Math.round(Math.min(72, Math.max(18, s * 0.62)));   // 15.11: Apple darajasida aniq egilish
    const blur = s < 64 ? 0.8 : 2;   // iOS 26: kam xiralik — orqadagi rang aniq egilib ko'rinadi
    defs.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/>
<feImage href="${lensMap(w, h, r, bez)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>
<feDisplacementMap in="b" in2="m" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feColorMatrix in="d" type="saturate" values="1.8"/></filter>`);
    filters.set(id, 1);
    return id;
  }
  function lens(el) {
    if (!H.classList.contains('lg-lens') || el.classList.contains('lg-in')) return;
    const w = Math.round(el.offsetWidth / 4) * 4, h = Math.round(el.offsetHeight / 4) * 4;
    if (w < 24 || h < 20 || w * h > 900000) return;
    const key = `${w}x${h}`;
    if (lensSize.get(el) === key) return;
    lensSize.set(el, key);
    const r = Math.min(el.classList.contains('lg-b') ? h / 2 : Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    el.style.setProperty('--lg-bf', `url(#${filterFor(w, h, Math.round(r))})`);
  }

  // --- tanlash
  function kind(el, cs, r) {
    const bg = rgba(cs.backgroundColor), img = cs.backgroundImage, rad = cs.borderTopLeftRadius;
    if (img.includes('url(')) return null;
    if (el.matches('[class*=qr i],[id*=qr i]')) return null;   // QR oq va aniq qolsin (skaner)
    const vw = innerWidth, vh = innerHeight, fixed = cs.position === 'fixed' || cs.position === 'sticky';
    const filled = bg[3] > 0.05 || img.includes('gradient');
    const round = rad.includes('%') || Number.parseFloat(rad) >= 10;
    if (fixed && r.width >= vw * 0.95 && r.height >= vh * 0.95) return bg[3] >= 0.9 ? 'stage' : null;
    if (!fixed && r.width >= vw * 0.9 && bg[3] >= 0.9 && near(bg, page) && !round) return 'clear';
    if (cs.backdropFilter !== 'none' || el.getAttribute('role') === 'dialog' || el.tagName === 'DIALOG' || (fixed && filled && (round || r.width < vw * 0.98 || r.height < 140))) return filled || cs.backdropFilter !== 'none' ? 's' : null;
    if (!filled || !round) return null;
    if (el.matches('button,a,[role=button],label') && r.height >= 24 && r.height <= 84 && r.width < 520) return 'b';
    return null;   // iOS 27: kontent kartalari shishasiz (Apple HIG — shisha faqat navigatsiya qatlamida)
  }
  function apply(el, k, cs) {
    // cs — jonli obyekt: klass qo'yilgach o'z gradientimizni qaytaradi, shuning uchun hammasi oldin o'qiladi
    const bg = rgba(cs.backgroundColor), img = cs.backgroundImage, bw = cs.borderTopWidth, bc = cs.borderTopColor, sh = cs.boxShadow, inner = !!el.parentElement?.closest('.lg-s,.lg-c,.lg-b');
    if (k === 'clear' || k === 'stage') { el.classList.add(`lg-${k}`); return; }
    el.classList.add(`lg-${k}`);
    if (inner) el.classList.add('lg-in');
    if (bg[3] >= 0.3) el.style.setProperty('--lg-rgb', bg.slice(0, 3).map(Math.round).join(','));   // xira oq qatlam (rgba(255,255,255,.07)) — rangsiz shisha, oq emas
    if (bg[3] > 0.05 && (Math.abs(lum(bg) - lum(page)) > 0.35 || Math.max(...bg.slice(0, 3)) - Math.min(...bg.slice(0, 3)) > 100)) el.classList.add('lg-solid');   // to'q yoki yorqin rang (sariq CTA) xiralashmasin
    if (img.includes('gradient')) el.style.setProperty('--lg-oimg', img);
    // tanlangan holat (rangli ramka yoki halqa) — egasi 15.11: ramka emas, shisha rangi bilan
    const sel = Number.parseFloat(bw) > 0 && chroma(rgba(bc)) > 80 ? rgba(bc) : sh.split(/,(?![^(]*\))/).map(rgba).find((c) => chroma(c) > 80 && c[3] > 0.3);
    if (sel) { el.classList.add('lg-kb'); el.style.setProperty('--lg-rgb', tint(sel)); }
    memo.set(el, Object.fromEntries(['--lg-rgb', '--lg-oimg', '--lg-osh'].map((k) => [k, el.style.getPropertyValue(k)])));
    if (!inner && io) io.observe(el);
  }
  // --- ramkasiz (egasi 15.11, iOS 27): ko'rinadigan chegara, halqa va qattiq «3D» pastki soya olib tashlanadi; ajratish — material, nozik soya, yorug'lik.
  // O'yin sahnalari (chizilgan elementlar), jadval, forma maydonlari, rasm — tegilmaydi. Fokus halqasi — glass.css (:focus-visible).
  const NOFRAME = '.zj,.o3play,.o3ov,.lg-stage,[class*=stage],canvas,svg,table,input,textarea,select,hr,img,video,[data-lg=off]';
  const framed = new WeakMap();
  const tint = (c) => c.slice(0, 3).map((v) => Math.round(v * 0.24 + 255 * 0.76)).join(',');
  function deframe(el) {
    if (framed.has(el) || el.closest(NOFRAME)) return;
    const cs = getComputedStyle(el), p = {};
    if (['Top', 'Right', 'Bottom', 'Left'].some((s) => Number.parseFloat(cs[`border${s}Width`]) > 0 && rgba(cs[`border${s}Color`])[3] > 0.05)) {
      const bc = rgba(cs.borderTopColor), bg = rgba(cs.backgroundColor);
      if (chroma(bc) > 80 && (bg[3] < 0.3 || chroma(bg) < 60) && !isGlass(el)) p['background-color'] = `rgb(${tint(bc)})`;   // tanlov — fon bilan
      p['border-color'] = 'transparent';
    }
    if (cs.boxShadow !== 'none' && !isGlass(el)) {
      const parts = cs.boxShadow.split(/,(?![^(]*\))/);
      const keep = parts.filter((x) => {
        const [ox = 0, oy = 0, b = 0, s = 0] = (x.replace(/(rgba?|color)\([^)]*\)/g, '').match(/-?[\d.]+px/g) || []).map(Number.parseFloat);
        if (!ox && !oy && !b && s) return false;   // halqa (0 0 0 Npx) — ramka
        if (!b && (ox || oy)) return false;   // qattiq pastki «3D» soya
        return true;
      });
      if (keep.length !== parts.length) p['box-shadow'] = keep.join(',') || 'none';
    }
    framed.set(el, p);
    for (const [k, v] of Object.entries(p)) el.style.setProperty(k, v, 'important');
  }
  function unframe(el) {
    const p = framed.get(el);
    if (!p) return;
    framed.delete(el);
    for (const k of Object.keys(p)) el.style.removeProperty(k);
  }
  function strip(el) {
    el.classList.remove(...GLASS, 'lg-press');
    for (const p of ['--lg-rgb', '--lg-oimg', '--lg-osh', '--lg-bf']) el.style.removeProperty(p);
    lensSize.delete(el); io?.unobserve(el);
  }
  function check(el) {
    if (seen.has(el) || el.closest('[data-lg=off],svg')) return;
    if (el.className && typeof el.className === 'string' && el.className.includes('lg-')) strip(el);   // innerHTML keshidan qaytgan nusxa: asl fonni o'qish uchun
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;   // yashirin: keyin ko'ringanda (mutatsiya) qayta ko'riladi
    seen.add(el);
    const cs = getComputedStyle(el), k = kind(el, cs, r);
    if (k) apply(el, k, cs);
  }
  function scan(root = D.body) {
    if (root?.nodeType !== 1) return;
    for (const t of root.querySelectorAll('[data-lg-tg]')) t.replaceWith(toggle());   // profil: «Yengil ko'rinish» joyi
    if (root.matches(CAND)) check(root);
    for (const el of root.querySelectorAll(CAND)) check(el);
    deframe(root);
    for (const el of root.querySelectorAll('*')) deframe(el);
  }

  // --- yorug'lik: sichqoncha/giroskop global o'zgaruvchilarni suradi (bitta stil yozuvi)
  let lx = 0, ly = 0, raf = 0;
  function light(nx, ny) {
    lx = nx; ly = ny;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const s = H.style;
      s.setProperty('--lg-sx', `${(lx * 100).toFixed(1)}%`); s.setProperty('--lg-sy', `${(ly * 100).toFixed(1)}%`);
      s.setProperty('--lg-lx', ((0.5 - lx) * 2).toFixed(2)); s.setProperty('--lg-ly', (0.5 + (0.5 - ly) * 1.2).toFixed(2));
    });
  }
  const onMove = (e) => e.pointerType === 'mouse' && light(e.clientX / innerWidth, e.clientY / innerHeight);
  const onTilt = (e) => e.gamma !== null && light(Math.min(1, Math.max(0, 0.5 + e.gamma / 60)), Math.min(1, Math.max(0, 0.5 - (e.beta - 40) / 80)));

  // --- suyuq bosilish: bosganda kattalashadi, sudrash tomonga cho'ziladi, qo'yganda prujina bilan qaytadi
  let pr = null;
  function press(e) {
    const el = e.target.closest?.('.lg-b,.lg-c');
    if (!el || H.classList.contains('lg-lite')) return;
    pr = { el, x: e.clientX, y: e.clientY, s: el.classList.contains('lg-b') ? 1.08 : 1.025 };
    el.classList.add('lg-press'); el.style.scale = String(pr.s);
  }
  function drag(e) {
    if (!pr) return;
    const dx = Math.max(-60, Math.min(60, e.clientX - pr.x)), dy = Math.max(-60, Math.min(60, e.clientY - pr.y));
    const sx = pr.s + Math.abs(dx) / 500 - Math.abs(dy) / 1000, sy = pr.s + Math.abs(dy) / 500 - Math.abs(dx) / 1000;
    pr.el.style.translate = `${dx * 0.12}px ${dy * 0.12}px`; pr.el.style.scale = `${sx.toFixed(3)} ${sy.toFixed(3)}`;
  }
  function release() {
    if (!pr) return;
    pr.el.classList.remove('lg-press'); pr.el.style.scale = ''; pr.el.style.translate = '';
    pr = null;
  }

  // --- holat
  function reset() {
    for (const el of D.querySelectorAll('.lg-s,.lg-b,.lg-c,.lg-clear,.lg-stage')) strip(el);
    for (const el of D.querySelectorAll(CAND)) seen.delete(el);
    for (const el of D.querySelectorAll('*')) unframe(el);
  }
  function mode() {
    if (H.classList.contains('lg-on')) reset();
    const lite = isLite();
    H.classList.add('lg-on');
    H.dataset.lgt = level();
    H.classList.toggle('lg-lite', lite);
    H.classList.toggle('lg-lens', !lite && chromium());
    const cs = getComputedStyle(H);
    page = rgba(cs.backgroundColor);
    if (page[3] < 0.5) page = rgba(getComputedStyle(D.body).backgroundColor);
    H.classList.toggle('lg-dark', lum(page) < 0.45);
    scan();
  }
  function restore(el) {   // ilova style="" ni qayta yozsa, rangimiz yo'qolmasin
    const m = memo.get(el);
    if (m) for (const [k, v] of Object.entries(m)) if (v && !el.style.getPropertyValue(k)) el.style.setProperty(k, v);
    if (lensSize.has(el) && !el.style.getPropertyValue('--lg-bf')) { lensSize.delete(el); lens(el); }
  }
  const isGlass = (el) => el.classList?.contains('lg-s') || el.classList?.contains('lg-b') || el.classList?.contains('lg-c');
  const appClass = (v) => (v || '').split(/\s+/).filter((c) => c && !c.startsWith('lg-')).sort().join(' ');
  let queued = new Set(), timer = 0;
  function onMutate(list) {
    for (const m of list) {
      if (m.type === 'attributes') {
        const t = m.target;
        if (framed.has(t)) {
          if (m.attributeName === 'style') { const p = framed.get(t); for (const [k, v] of Object.entries(p)) if (!t.style.getPropertyValue(k)) t.style.setProperty(k, v, 'important'); if (!isGlass(t)) continue; }
          else unframe(t);   // holat o'zgardi — asl ramka/rangni qayta o'qish uchun
        }
        if (isGlass(t)) {
          if (m.attributeName === 'style') { restore(t); continue; }
          if (m.attributeName === 'class' && appClass(m.oldValue) === appClass(t.getAttribute('class'))) continue;   // faqat lg-* o'zgardi — o'zimiz
          strip(t);   // holat o'zgardi (tanlandi, aria-pressed…): asl rangni qayta o'qish uchun
        }
        seen.delete(t); queued.add(t);
      }
      for (const n of m.addedNodes) if (n.nodeType === 1) queued.add(n);
    }
    if (!queued.size || timer) return;
    timer = setTimeout(() => {
      const roots = queued;
      queued = new Set(); timer = 0;
      for (const n of roots) if (n.isConnected) scan(n);
    }, 120);
  }
  const noLight = () => { if (H.dataset.theme !== 'light') H.dataset.theme = 'light'; };   // 15.11 kech (egasi, v3): faqat yorug' tema — eski skriptlar o'zgartirsa ham
  function themeWatch(list) {
    noLight();
    if (list.some((m) => m.attributeName === 'data-theme' || m.attributeName === 'data-tema')) setTimeout(mode, 60);
  }

  function setLevel(v) {
    try { localStorage.removeItem('lg-lite'); LVL.includes(v) ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* xususiy rejim */ }
    mode();
  }
  const setLite = (v) => setLevel(v === null ? null : v ? 'tint' : 'std');   // eski API
  // Profil: iOS 27 shaffoflik slayderi o'rniga 3 darajali tanlov — LG.toggle() → <div class="lg-tg" role="radiogroup">
  function toggle() {
    const w = D.createElement('div');
    w.className = 'lg-tg'; w.setAttribute('role', 'radiogroup'); w.setAttribute('aria-label', 'Shaffoflik'); w.dataset.lg = 'off';
    w.innerHTML = `<span>Shaffoflik<small>Aniq — ko'proq shisha, Tint — o'qish oson va kuchsiz telefonda tez</small></span><div>${LVL.map((k) => `<button type="button" role="radio" data-lvl="${k}">${LBL[k]}</button>`).join('')}</div>`;
    const sync = () => { for (const b of w.querySelectorAll('[data-lvl]')) b.setAttribute('aria-checked', String(b.dataset.lvl === level())); };
    w.onclick = (e) => { const b = e.target.closest('[data-lvl]'); if (b) { setLevel(b.dataset.lvl); sync(); } };
    sync();
    return w;
  }

  function start() {
    io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) lens(e.target); }) : null;
    ro = 'ResizeObserver' in window ? new ResizeObserver((es) => { for (const e of es) if (lensSize.has(e.target)) lens(e.target); }) : null;
    const origObserve = io?.observe.bind(io);
    if (io && ro) io.observe = (el) => { origObserve(el); ro.observe(el); };
    noLight(); mode();
    new MutationObserver(onMutate).observe(D.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'aria-selected', 'aria-pressed', 'aria-checked'] });
    new MutationObserver(themeWatch).observe(H, { attributes: true, attributeFilter: ['data-theme', 'data-tema'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => setTimeout(mode, 60));
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('deviceorientation', onTilt, { passive: true });
    addEventListener('pointerdown', press, { passive: true });
    addEventListener('pointermove', drag, { passive: true });
    for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, release, { passive: true });
  }

  window.LG = { scan, setLevel, setLite, toggle, level, refresh: mode, lite: () => H.classList.contains('lg-lite') };
  D.readyState === 'loading' ? D.addEventListener('DOMContentLoaded', start) : start();
})();
