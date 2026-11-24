// @doyse/telegram build → dist/ (Cloudflare Pages, mini.doyse.uz).
// src/ — faqat Mini App'ga xos fayllar (index.html, mini.css, manifest, _headers).
// Qolgan hamma narsa (JS/CSS qatlamlari, shriftlar, ikonkalar) NUSXALANMAYDI: build vaqtida apps/web/site dan olinadi —
// ular hozir prod talaba.html va sayt sahifalari bilan umumiy, manba bitta bo'lib qoladi.
// Ranglar: packages/ui/tokens.css ning 1-bo'limi (tokenlar) → dist/tokens.css. 2–7-bo'limlar sayt klasslariga (.pill, .ghost, .av…) yozilgan, Mini App klasslari bilan to'qnashadi.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const HERE = import.meta.dirname;
const SRC = path.join(HERE, 'src'), DIST = path.join(HERE, 'dist');
const SITE = path.join(HERE, '../web/site'), UI = path.join(HERE, '../../packages/ui'), TOKENS = path.join(UI, 'tokens.css');
const GLASS = ['glass.css', 'glass.js'];   // 15.11: Liquid Glass — packages/ui dan to'g'ridan-to'g'ri

// index.html dagi src="…"/href="…" (document.write ichidagilar ham) + JS ichida nomi bilan yuklanadigan fayllar
export function localRefs(html) {
  const refs = new Set(['sw.js', 'icon-512.png']);   // sw.js — register('sw.js'); icon-512 — manifest.json
  for (const [, u] of html.matchAll(/(?:src|href)="([^"'#:+]+?)(?:\?[^"]*)?"/g)) if (!u.startsWith('/')) refs.add(u);
  return [...refs];
}

export function tokensOnly(css) {
  const i = css.indexOf('/* 2.');
  if (i < 0 || !css.slice(0, i).includes('--c-bg:')) throw new Error('tokens.css tuzilmasi o\'zgargan: "/* 2." belgisi yoki --c-bg topilmadi');
  return css.slice(0, i).trimEnd() + '\n';
}

// x.css / v33.css / arena.css — sayt bilan umumiy bo'lgani uchun manbada o'zgartirilmaydi; faqat dist nusxasida
// eski DOYSE palitrasi — zumrad (hue 163–178) va marjon (hue 8–18) — sayt tokenlariga almashtiriladi.
// Holat ranglari (qizil/yashil), fan ranglari, neytrallar tegilmaydi. «Tungi sud» (th-tungi) va .dk qoidalari — o'z rangida.
export const RECOLOR = ['arena.css', 'x.css', 'v33.css'];
const TEXT = /^(color|-webkit-text-fill-color|caret-color)$/;
function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
export function family(r, g, b) {
  const [h, s] = hsl(r, g, b);
  if (s < 0.25) return '';
  return h >= 163 && h <= 178 ? 'zumrad' : h >= 8 && h <= 18 ? 'marjon' : '';
}
function token(fam, l, text) {
  if (fam === 'zumrad') return text ? (l > 0.6 ? '--c-primary-ink' : l > 0.3 ? '--c-primary' : '--c-text') : (l >= 0.85 ? '--c-surface-2' : l >= 0.55 ? '--c-brand' : '--c-primary');
  return text ? (l > 0.6 ? '--c-brand' : l > 0.3 ? '--c-brand-text' : '--c-brand-ink') : (l >= 0.85 ? '--c-p3' : l >= 0.55 ? '--c-brand' : l >= 0.3 ? '--c-brand-text' : '--c-primary');
}
export function recolor(css) {
  let n = 0;
  const out = css.replace(/([^{}]+)\{([^{}]*)\}/g, (all, sel, body) => {
    if (/th-tungi|\.dk\b/.test(sel)) return all;
    return sel + '{' + body.replace(/([-\w]+)\s*:([^;]+)/g, (d, prop, val) => prop + ':' + val.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g, (c, hex, R, G, B, A) => {
      let rgb;
      if (hex) { const x = hex.length === 3 ? [...hex].map(h => h + h).join('') : hex; rgb = [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)); }
      else rgb = [+R, +G, +B];
      const fam = family(...rgb);
      if (!fam) return c;
      n++;
      const v = `var(${token(fam, hsl(...rgb)[2], TEXT.test(prop.trim()))})`;
      return A !== undefined && +A < 1 ? `color-mix(in srgb,${v} ${Math.round(A * 100)}%,transparent)` : v;
    })) + '}';
  });
  return { css: out, n };
}

// 15.11: ?v= qo'lda yozilardi — 8 ta o'zgargan fayl (x.css, arena.css, center.js…) eski raqamda qoldi, *.css/*.js bir yilga
// keshlangani uchun Telegram eski nusxani berdi va eski zumrad yangi sariq bilan aralashdi. Endi ?v= — dist dagi faylning
// mazmunidan (sha1, 8 belgi): fayl o'zgarsa manzil o'zgaradi, o'zgarmasa kesh ishlayveradi. Manbadagi ?v= raqamlari e'tiborga olinmaydi.
export function stampHtml(html, hashOf) {
  return html.replace(/((?:src|href)=")([^"'#:+?]+\.(?:css|js))(?:\?[^"]*)?(")/g, (all, a, f, z) => {
    if (f.startsWith('/')) return all;
    const h = hashOf(f);
    return h ? a + f + '?v=' + h + z : all;
  });
}
function stamp() {
  const p = path.join(DIST, 'index.html');
  const hashOf = f => { const q = path.join(DIST, f); return fs.existsSync(q) ? crypto.createHash('sha1').update(fs.readFileSync(q)).digest('hex').slice(0, 8) : ''; };
  fs.writeFileSync(p, stampHtml(fs.readFileSync(p, 'utf8'), hashOf));
}

// 16.11 (I4): Mini App o'z JS fayllari dist da minifikatsiya qilinadi (esbuild — umumiy node_modules da, apps/web devDependency).
// esbuild topilmasa — ogohlantirish, fayl o'zgarmaydi. CSS siqilmaydi: test.mjs m6.css token blokidagi #RRGGBB qiymatlarini o'qiydi.
export const MINJS = ['m6.js', 'm6xona.js'];
async function minify() {
  let esb;
  try { esb = await import('esbuild'); } catch { console.warn('esbuild topilmadi — minifikatsiyasiz'); return; }
  for (const f of MINJS) {
    const p = path.join(DIST, f), src = fs.readFileSync(p, 'utf8'), out = esb.transformSync(src, { loader: 'js', minify: true, legalComments: 'none', charset: 'utf8' }).code;
    fs.writeFileSync(p, out);
    console.log(f + ':', Math.round(src.length / 1024), '→', Math.round(out.length / 1024), 'KB');
  }
}

async function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.cpSync(SRC, DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, 'tokens.css'), tokensOnly(fs.readFileSync(TOKENS, 'utf8')));
  for (const f of GLASS) fs.copyFileSync(path.join(UI, f), path.join(DIST, f));
  const own = new Set(fs.readdirSync(SRC));
  const missing = [];
  for (const f of localRefs(fs.readFileSync(path.join(SRC, 'index.html'), 'utf8'))) {
    if (own.has(f) || f === 'tokens.css' || GLASS.includes(f)) continue;
    const from = path.join(SITE, f);
    if (!fs.existsSync(from)) { missing.push(f); continue; }
    fs.mkdirSync(path.dirname(path.join(DIST, f)), { recursive: true });
    fs.copyFileSync(from, path.join(DIST, f));
  }
  fs.cpSync(path.join(SITE, 'fonts'), path.join(DIST, 'fonts'), { recursive: true });   // x.css/v33.css @font-face
  // 16.11: Mashq'dagi fan muqovasi (m6.js fcov) — saytning fan muqovalari; kurs (k-*) va banner (b-*) rasmlari kerak emas
  fs.cpSync(path.join(SITE, 'sayt/muqova'), path.join(DIST, 'muqova'), { recursive: true, filter: f => !/[\\/](?:[kb]-[^\\/]*|[^\\/]+\.jpg)$/.test(f) });
  // 17.11: saytdagi 3D rasmlar (sayt/r17) — nishon medallari (n-*), do'kon predmetlari (d-*) va 3 banner; CSP img-src 'self' bo'lgani uchun o'z domenidan
  fs.cpSync(path.join(SITE, 'oyin/m'), path.join(DIST, 'tm'), { recursive: true });   // 17.11: mavzu oynasi tepasidagi mavzu rasmi (<fan>-<mavzu>.webp)
  fs.cpSync(path.join(SITE, 'sayt/r17'), path.join(DIST, 'r17'), { recursive: true, filter: f => !/\.webp$/.test(f) || /[\\/](?:[nd]-[^\\/]+|b-(?:musobaqa|reyting|dars))\.webp$/.test(f) });
  for (const f of RECOLOR) {
    const p = path.join(DIST, f), r = recolor(fs.readFileSync(p, 'utf8'));
    fs.writeFileSync(p, r.css);
    console.log(f + ':', r.n, 'ta zumrad/marjon rang tokenga');
  }
  await minify();
  if (!missing.length) stamp();
  if (missing.length) throw new Error('apps/web/site da yo\'q: ' + missing.join(', ') + ' (oyin3core.js/oyin3.css — avval @doyse/web build)');
  console.log('dist:', fs.readdirSync(DIST).length, 'ta fayl/papka');
}

if (process.argv[1] === import.meta.filename) await build();
