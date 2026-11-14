// Skrinshot paytida: ko'rinib turgan har bir matnning rangi va orqa fonini hisoblab, WCAG AA dan pastlarini qaytaradi (chrome-devtools evaluate_script sourcePath).
() => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const L = ([r, g, b]) => { const f = v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (top, bot) => { const a = top[3]; return [0, 1, 2].map(i => top[i] * a + bot[i] * (1 - a)).concat(1); };
  const bgOf = e => { const st = []; let gradient = false; for (let n = e; n; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.backgroundImage !== 'none' && /gradient/.test(cs.backgroundImage)) { gradient = true; const m = cs.backgroundImage.match(/(rgba?\([^)]*\)|color\([^)]*\))/); if (m) { st.push(rgba(m[1])); break; } } const b = rgba(cs.backgroundColor); if (b[3] > 0) { st.push(b); if (b[3] >= 1) break; } } let c = [255, 251, 242, 1]; for (let i = st.length - 1; i >= 0; i--) c = over(st[i], c); return [c, gradient]; };
  const bad = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode());) {
    const e = t.parentElement, s = t.textContent.trim(); if (!s || !e) continue;
    const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0 || e.closest('[aria-hidden=true]')) continue;
    const [bg, gr] = bgOf(e), fg = over(rgba(cs.color), bg);
    const a = L(fg), b = L(bg), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
    if (k < (big ? 3 : 4.5)) bad.push(`${k.toFixed(2)} ${s.slice(0, 28)} | ${e.tagName}.${String(e.className).slice(0, 20)} | ${cs.color} on rgb(${bg.slice(0, 3).map(Math.round)})${gr ? ' grad' : ''}`);
  }
  return [...new Set(bad)].slice(0, 40);
}
