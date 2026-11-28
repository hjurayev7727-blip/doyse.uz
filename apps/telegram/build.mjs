// @doyse/telegram build → dist/ (Cloudflare Pages, mini.doyse.uz).
// src/ — faqat Mini App'ga xos fayllar (index.html, mini.css, manifest, _headers).
// Qolgan hamma narsa (JS/CSS qatlamlari, shriftlar, ikonkalar) NUSXALANMAYDI: build vaqtida apps/web/site dan olinadi —
// ular hozir prod talaba.html va sayt sahifalari bilan umumiy, manba bitta bo'lib qoladi.
// Ranglar: packages/ui/tokens.css ning 1-bo'limi (tokenlar) → dist/tokens.css. 2–7-bo'limlar sayt klasslariga (.pill, .ghost, .av…) yozilgan, Mini App klasslari bilan to'qnashadi.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildEngine } from './ug-build.mjs';

const HERE = import.meta.dirname;
const SRC = path.join(HERE, 'src'), DIST = path.join(HERE, 'dist');
const SITE = path.join(HERE, '../web/site'), UI = path.join(HERE, '../../packages/ui'), TOKENS = path.join(UI, 'tokens.css');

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
export const MINJS = ['m6.js', 'm6xona.js', 'm6y.js', 'ug-engine.js'];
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
  const own = new Set(fs.readdirSync(SRC));
  const missing = [];
  for (const f of localRefs(fs.readFileSync(path.join(SRC, 'index.html'), 'utf8'))) {
    if (own.has(f) || f === 'tokens.css') continue;
    const from = path.join(SITE, f);
    if (!fs.existsSync(from)) { missing.push(f); continue; }
    fs.mkdirSync(path.dirname(path.join(DIST, f)), { recursive: true });
    fs.copyFileSync(from, path.join(DIST, f));
  }
  fs.cpSync(path.join(SITE, 'fonts'), path.join(DIST, 'fonts'), { recursive: true });   // m6.css @font-face
  // 16.11: Mashq'dagi fan muqovasi (m6.js fcov) — saytning fan muqovalari; kurs (k-*) va banner (b-*) rasmlari kerak emas
  fs.cpSync(path.join(SITE, 'sayt/muqova'), path.join(DIST, 'muqova'), { recursive: true, filter: f => !/[\\/](?:[kb]-[^\\/]*|[^\\/]+\.jpg)$/.test(f) });
  // 17.11: saytdagi 3D rasmlar (sayt/r17) — nishon medallari (n-*), do'kon predmetlari (d-*) va 3 banner; CSP img-src 'self' bo'lgani uchun o'z domenidan
  fs.cpSync(path.join(SITE, 'oyin/m'), path.join(DIST, 'tm'), { recursive: true });   // 17.11: mavzu oynasi tepasidagi mavzu rasmi (<fan>-<mavzu>.webp)
  fs.cpSync(path.join(SITE, 'sayt/r17'), path.join(DIST, 'r17'), { recursive: true, filter: f => !/\.webp$/.test(f) || /[\\/](?:[nd]-[^\\/]+|b-(?:imtihon|sertifikat|seminar|duel|musobaqa|reyting|taklif|konspekt|yarat|narx|kashf|savollar-bank|ustozlar|dars))\.webp$/.test(f) });
  // 28.11: o'yin dvigatellari (18 tur) — alohida fayl, faqat o'yin boshlanganda yuklanadi
  const eng = buildEngine(path.join(SITE, '..'));
  fs.writeFileSync(path.join(DIST, 'ug-engine.js'), eng);
  const m6 = path.join(DIST, 'm6.js');
  fs.writeFileSync(m6, fs.readFileSync(m6, 'utf8').replace('__UGV__', crypto.createHash('sha1').update(eng).digest('hex').slice(0, 8)));
  await minify();
  if (!missing.length) stamp();
  if (missing.length) throw new Error('apps/web/site da yo\'q: ' + missing.join(', ') + ' (doysecha.js — avval @doyse/web build)');
  console.log('dist:', fs.readdirSync(DIST).length, 'ta fayl/papka');
}

if (process.argv[1] === import.meta.filename) await build();
