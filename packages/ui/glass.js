/* DOYSE Liquid Glass (15.11, 10-poll) — sayt, Mini App, admin va A+ uchun bitta skript.
   16.11 (egasi qarori 2b): avtomatik DOM skaneri (querySelectorAll('*') + getComputedStyle) va body kuzatuvchisi olib tashlandi —
   kuchsiz Android'da har DOM o'zgarishida butun sahifani o'lchardi. Endi shisha faqat shablonda aniq berilgan elementda:
   lg-s — sarlavha, tab-bar, oyna (modal); lg-b — tugma/chip. Ranglar glass.css da (glass.js ularni o'lchamaydi).
   Bu skript faqat: yorug' tema, shaffoflik darajasi (html[data-lgt]), yengil rejim, Chromium linzasi (lg-lens), yorug'lik va suyuq bosilish.
   Yangi chizilgan qism uchun: LG.scan(root) — root ichidagi .lg-s/.lg-b ga linza va [data-lg-tg] o'rniga shaffoflik tanlovi. */
(() => {
  if (window.LG) return;
  const D = document, H = D.documentElement, UA = navigator.userAgent;
  const KEY = 'lg-lvl', SEL = '.lg-s,.lg-b';
  const lensSize = new WeakMap(), filters = new Map();
  const mq = (q) => matchMedia(q).matches;
  let defs = null, io = null, ro = null;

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

  // --- aniq elementlar: shablonda .lg-s / .lg-b berilgan; skaner yo'q
  function scan(root = D.body) {
    if (root?.nodeType !== 1) return;
    for (const t of root.querySelectorAll('[data-lg-tg]')) t.replaceWith(toggle());   // profil: «Shaffoflik» joyi
    if (!io) return;
    if (root.matches(SEL)) io.observe(root);
    for (const el of root.querySelectorAll(SEL)) if (!el.parentElement?.closest(SEL)) io.observe(el);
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
    const el = e.target.closest?.('.lg-b');
    if (!el || H.classList.contains('lg-lite')) return;
    pr = { el, x: e.clientX, y: e.clientY, s: 1.08 };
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
  function mode() {
    const lite = isLite();
    H.classList.add('lg-on');
    H.dataset.lgt = level();
    H.classList.toggle('lg-lite', lite);
    H.classList.toggle('lg-lens', !lite && chromium());
    for (const el of D.querySelectorAll(SEL)) { lensSize.delete(el); el.style.removeProperty('--lg-bf'); }
    scan();
  }
  const noLight = () => { if (H.dataset.theme !== 'light') H.dataset.theme = 'light'; };   // 15.11 kech (egasi, v3): faqat yorug' tema — eski skriptlar o'zgartirsa ham
  function themeWatch() { noLight(); }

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
    new MutationObserver(themeWatch).observe(H, { attributes: true, attributeFilter: ['data-theme', 'data-tema'] });
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('deviceorientation', onTilt, { passive: true });
    addEventListener('pointerdown', press, { passive: true });
    addEventListener('pointermove', drag, { passive: true });
    for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, release, { passive: true });
  }

  window.LG = { scan, setLevel, setLite, toggle, level, refresh: mode, lite: () => H.classList.contains('lg-lite') };
  D.readyState === 'loading' ? D.addEventListener('DOMContentLoaded', start) : start();
})();
