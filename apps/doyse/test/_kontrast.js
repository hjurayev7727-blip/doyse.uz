// Kontrast auditi (brauzerda): .v2 ichidagi har ko'rinadigan matn — rang va orqa fon (shaffof qatlamlar fon ustiga qo'shiladi). WCAG 4.5:1 (katta matn 3:1).
async () => {
  const rgba = s => { const m = (s.match(/[\d.]+/g) || []).map(Number), k = /^color\(srgb/.test(s) ? 255 : 1; return [(m[0] || 0) * k, (m[1] || 0) * k, (m[2] || 0) * k, m.length > 3 ? m[3] : 1]; };   // color(srgb r g b / a) — 0..1
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const dark = document.documentElement.dataset.theme !== 'light';
  const page = dark ? [11, 11, 13, 1] : [250, 249, 246, 1];
  const bgOf = el => { const L = []; for (let e = el; e; e = e.parentElement) { const st = getComputedStyle(e); if (st.backgroundImage !== 'none' && /gradient/.test(st.backgroundImage) && e.classList.contains('hb2')) { L.push([11, 11, 13, 1]); break; } const c = rgba(st.backgroundColor); if (c[3] > 0) { L.push(c); if (c[3] >= 1) break; } } let b = page; for (let i = L.length - 1; i >= 0; i--) b = over(L[i], b); return b; };
  const bad = []; let n = 0;
  const W = document.createTreeWalker(document.querySelector('.v2') || document.body, NodeFilter.SHOW_TEXT);
  for (let t = W.nextNode(); t; t = W.nextNode()) {
    const el = t.parentElement; if (!t.textContent.trim() || !el) continue; const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none' || +st.opacity === 0 || el.closest('[aria-hidden=true],.soon,svg')) continue;
    if (/transparent/.test(st.color) && /text/.test(st.webkitBackgroundClip || '')) continue; // gradient matn
    const r = el.getBoundingClientRect(); if (!r.width) continue; n++;
    const fg = over(rgba(st.color), bgOf(el)), bg = bgOf(el), L1 = lum(fg), L2 = lum(bg), cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const big = parseFloat(st.fontSize) >= 24 || (parseFloat(st.fontSize) >= 18.66 && +st.fontWeight >= 700);
    if (cr < (big ? 3 : 4.5)) bad.push(`${cr.toFixed(2)} ${el.tagName}.${String(el.className).slice(0, 24)} «${t.textContent.trim().slice(0, 30)}»`);
  }
  return { theme: dark ? 'tun' : 'kun', tekshirildi: n, yomon: bad.length, list: bad.slice(0, 25) };
}
