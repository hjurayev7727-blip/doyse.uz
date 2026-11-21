// 17.11: site/_headers dagi Content-Security-Policy ni lokal serverlarda ham qo'yish (Cloudflare Pages kabi: mos bloklar birlashadi, «! Content-Security-Policy» oldingisini olib tashlaydi).
// Inline skript yoki on*= handler qaytib kelsa — devserver va UI testlarda brauzer uni bloklaydi. CSP=0 — o'chirish.
import fs from 'node:fs';
import path from 'node:path';
export function cspFor(SITE) {
  if (process.env.CSP === '0') return () => null;
  const B = [];
  let cur = null;
  for (const l of fs.readFileSync(path.join(SITE, '_headers'), 'utf8').split('\n')) {
    if (!l.trim() || l.startsWith('#')) continue;
    if (!/^\s/.test(l)) {
      cur = { p: l.trim(), csp: null, det: 0 };
      B.push(cur);
      continue;
    }
    if (/^\s+!\s*Content-Security-Policy\s*$/.test(l) && cur) {
      cur.det = 1;
      continue;
    }
    const m = /^\s+Content-Security-Policy:\s*(.*)$/.exec(l);
    if (m && cur) cur.csp = m[1];
  }
  const hit = (p, u) => p === u || (p.endsWith('*') && u.startsWith(p.slice(0, -1)));
  return u => {
    let r = null;
    for (const b of B)
      if (hit(b.p, u)) {
        if (b.det) r = null;
        if (b.csp) r = r ? r + ', ' + b.csp : b.csp;
      }
    return r;
  };
}
