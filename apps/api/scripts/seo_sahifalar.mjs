// 14.11 (24-poll 20): Google uchun statik fan/mavzu sahifalari — site/fan/<fan>.html, site/fan/<fan>/<t>.html + sitemap.
// Ishga tushirish (build_site.py chaqiradi): node --import ./test/_cfstub.mjs scripts/seo_sahifalar.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FAN_DEF } from '../src/fan.mjs';
import { topics } from '../src/sayt.mjs';

const SITE = fileURLToPath(new URL('../../web/site/', import.meta.url)),
  U = 'https://doyse.uz';
const h = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const cut = (s, n) => {
  s = String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`;
};
const APP = 'https://t.me/doyse_uz_bot/app';

const page = ({ path, title, desc, body, ld }) => `<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${h(title)}</title>
<meta name="description" content="${h(desc)}">
<meta name="theme-color" content="#FAF7F0">
<link rel="canonical" href="${U}${path}">
<link rel="icon" href="/favicon.svg?v=1" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-192.png?v=2">
<link rel="stylesheet" href="/sayt.css?v=1">
<style>.tl{display:grid;gap:10px;padding:0;list-style:none}.tl a{display:flex;gap:12px;align-items:center;padding:14px 16px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:inherit;text-decoration:none}.tl small{margin-left:auto;opacity:.7}
.kc{display:grid;gap:10px;padding:0;list-style:none}.kc li{padding:14px 16px;border-radius:14px;border:1px solid var(--line);background:var(--card)}.kc b{display:block;margin-bottom:4px}
.qz{display:grid;gap:14px}.qz article{padding:16px;border-radius:14px;border:1px solid var(--line);background:var(--card)}.qz ol{margin:8px 0 0;padding-left:22px}.qz details{margin-top:10px}.qz summary{cursor:pointer;font-weight:700}
.yopiq{position:relative;max-height:420px;overflow:hidden;-webkit-mask-image:linear-gradient(#000 30%,transparent);mask-image:linear-gradient(#000 30%,transparent);pointer-events:none;user-select:none}.devor{margin:16px 0 0;padding:22px;border-radius:16px;border:1px solid var(--line);background:var(--card);text-align:center}.devor p{opacity:.8;margin:6px 0 14px}\n.bc{font-size:14px;opacity:.8}.bc a{color:inherit}.nx{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:28px}</style>
<meta property="og:type" content="article">
<meta property="og:url" content="${U}${path}">
<meta property="og:title" content="${h(title)}">
<meta property="og:description" content="${h(desc)}">
<meta property="og:image" content="${U}/sayt/r-hero.jpg">
<meta property="og:locale" content="uz_UZ">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="nav"><div class="w">
 <a class="brand" href="/"><img src="/favicon.svg?v=1" alt="" width="26" height="26">Doyse</a>
 <ul><li><a href="/#/narx">Narxlar</a></li><li><a href="/ustozlar">Ustozlar</a></li><li><a href="/talabalar">Talabalar</a></li><li><a href="/fanlar">Fanlar</a></li><li><a href="/savollar">Savollar</a></li></ul>
 <a class="pill" href="/">Ochish</a>
</div></header>
<main>${body}</main>
<footer><div class="w"><a href="/#/narx">Narxlar</a><a href="/ustozlar">Ustozlar</a><a href="/talabalar">Talabalar</a><a href="/fanlar">Fanlar</a><a href="/savollar">Savollar</a><a href="https://t.me/doyse_uz_bot">Bot</a><a href="https://t.me/huquq_juraev">Kanal</a><a href="https://femidaedu.uz/">Femida — huquq platformasi</a><span>© 2026 Doyse · huquqiy ta’lim platformasi</span></div></footer>
<script src="/sayt.js?v=1" defer></script>
</body>
</html>
`;

const crumbs = L => ({
  '@type': 'BreadcrumbList',
  itemListElement: L.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: U + p })),
});

// Namuna savol: to'g'ri javob bankda q.c (jh bo'ronida — 0); javob yopiq <details> ichida
const sample = (fan, q) => {
  const c = fan === 'jh' ? 0 : q.c;
  return `<article><b>${h(q.q)}</b><ol type="A">${q.o.map(o => `<li>${h(o)}</li>`).join('')}</ol><details><summary>Javob</summary><p><b>${'ABCD'[c]}) ${h(q.o[c])}</b>${q.e ? ` — ${h(q.e)}` : ''}${q.s ? ` <small>(${h(q.s)})</small>` : ''}</p></details></article>`;
};

export function build() {
  rmSync(`${SITE}fan`, { recursive: true, force: true });
  const urls = [];
  for (const [fan, F] of Object.entries(FAN_DEF)) {
    const T = topics(fan).filter(t => t.mc.length || t.k.length);
    if (!T.length) continue;
    mkdirSync(`${SITE}fan/${fan}`, { recursive: true });
    const fp = `/fan/${fan}`,
      fd = `${F.n}: ${T.length} mavzu bo‘yicha asosiy tushunchalar, namuna test savollari va javoblar. Doyse — yuristlar uchun ta’lim platformasi.`;
    writeFileSync(
      `${SITE}fan/${fan}.html`,
      page({
        path: fp,
        title: `${F.n} — mavzular va test savollari | Doyse`,
        desc: cut(fd, 160),
        ld: {
          '@context': 'https://schema.org',
          '@graph': [
            crumbs([
              ['Fanlar', '/fanlar'],
              [F.n, fp],
            ]),
            {
              '@type': 'Course',
              name: F.n,
              description: fd,
              inLanguage: 'uz',
              provider: { '@type': 'Organization', name: 'Doyse', url: U },
            },
          ],
        },
        body: `<section class="ph"><div class="w"><p class="bc"><a href="/fanlar">Fanlar</a> / ${h(F.n)}</p><span class="k">Fan</span><h1>${h(F.n)}</h1><p class="sub">${T.length} mavzu. Har mavzuda asosiy tushunchalar, namuna savollar va ilovada mashq.</p></div></section>
<section class="sec" style="padding-top:0"><div class="w"><ol class="tl">${T.map((t, i) => `<li><a href="${fp}/${t.t}"><b>${i + 1}</b><span>${h(t.name)}</span><small>${t.mc.length} savol</small></a></li>`).join('')}</ol>
<div class="ctas" style="margin-top:28px"><a class="pill" href="/#/daraja">Bepul daraja testi</a></div></div></section>`,
      }),
    );
    urls.push(fp);
    T.forEach((t, i) => {
      const p = `${fp}/${t.t}`,
        K = t.k.filter(c => c.f && c.b),
        Q = t.mc.filter(q => q.o?.length >= 2); // 18.11 (10-poll, 3/5): hammasi HTML da; mehmonga ochiq qism + registration wall
      const d = cut(
        `${t.name} — ${F.n}. ${K.slice(0, 2)
          .map(c => `${c.f}: ${c.b}`)
          .join('. ')}`,
        160,
      );
      const pv = T[i - 1],
        nx = T[i + 1];
      writeFileSync(
        `${SITE}fan/${fan}/${t.t}.html`,
        page({
          path: p,
          title: `${cut(t.name, 60)} — ${F.n} | Doyse`,
          desc: d,
          ld: {
            '@context': 'https://schema.org',
            '@graph': [
              crumbs([
                ['Fanlar', '/fanlar'],
                [F.n, fp],
                [t.name, p],
              ]),
              {
                '@type': 'LearningResource',
                isAccessibleForFree: false,
                hasPart: { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.yopiq' },
                name: t.name,
                about: F.n,
                inLanguage: 'uz',
                learningResourceType: 'Mavzu konspekti va test',
                provider: { '@type': 'Organization', name: 'Doyse', url: U },
              },
            ],
          },
          body: `<section class="ph"><div class="w"><p class="bc"><a href="/fanlar">Fanlar</a> / <a href="${fp}">${h(F.n)}</a></p><span class="k">${i + 1}-mavzu</span><h1>${h(t.name)}</h1>
<div class="ctas"><a class="pill" href="/#/darslar/m/${fan}-${t.t}">Mashqni boshlash</a><a class="pill" style="background:transparent;border:1px solid currentColor;color:inherit" href="${APP}">Telegram ilovasi</a></div></div></section>
<section class="sec" style="padding-top:0"><div class="w">${
            K.length
              ? `<h2 class="h2">Asosiy tushunchalar</h2><ul class="kc">${K.slice(0, 3)
                  .map(c => `<li><b>${h(c.f)}</b>${h(c.b)}</li>`)
                  .join('')}</ul>`
              : ''
          }
${
  Q.length
    ? `<h2 class="h2" style="margin-top:32px">Namuna savollar</h2><div class="qz">${Q.slice(0, 2)
        .map(q => sample(fan, q))
        .join('')}</div>`
    : ''
}
${
  K.length > 3 || Q.length > 2
    ? `<div class="yopiq">${
        K.length > 3
          ? `<h2 class="h2" style="margin-top:32px">Yana ${K.length - 3} ta tushuncha</h2><ul class="kc">${K.slice(3)
              .map(c => `<li><b>${h(c.f)}</b>${h(c.b)}</li>`)
              .join('')}</ul>`
          : ''
      }${
        Q.length > 2
          ? `<h2 class="h2" style="margin-top:32px">Barcha savollar (${Q.length})</h2><div class="qz">${Q.slice(2)
              .map(q => sample(fan, q))
              .join('')}</div>`
          : ''
      }</div>
<div class="devor"><b>Davomi ro‘yxatdan o‘tganlar uchun</b><p>Yana ${Math.max(0, K.length - 3)} ta tushuncha va ${Math.max(0, Q.length - 2)} ta savol javoblari bilan. Kirish — Telegram orqali, bepul.</p><a class="pill" href="/#/darslar/m/${fan}-${t.t}">Ro‘yxatdan o‘tib davom etish</a></div>`
    : ''
}
<nav class="nx">${pv ? `<a href="${fp}/${pv.t}">← ${h(cut(pv.name, 50))}</a>` : '<span></span>'}${nx ? `<a href="${fp}/${nx.t}">${h(cut(nx.name, 50))} →</a>` : ''}</nav></div></section>`,
        }),
      );
      urls.push(p);
    });
  }
  const sm = `${SITE}sitemap.xml`,
    old = readFileSync(sm, 'utf8').replace(/\s*<url><loc>https:\/\/doyse\.uz\/fan\/[^<]*<\/loc><\/url>/g, '');
  writeFileSync(
    sm,
    old.replace('</urlset>', `${urls.map(u => `<url><loc>${U}${u}</loc></url>`).join('\n')}\n</urlset>`),
  );
  return urls.length;
}
console.log(`seo: ${build()} sahifa`);
