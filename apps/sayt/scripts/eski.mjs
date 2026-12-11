// N2/N4 (11.12): eski o'yin, test, jonli o'yin va Studiya dvigatellari yangi saytga ulanadi (K7: dvigatel saqlanadi, qobiq yangi).
// Eski yig'ilgan sayt (apps/web/site, build_site.py) chiqish papkasiga ko'chiriladi; uning index.html i → /ilova.html.
// Yangi sayt fayllari ustiga yozilmaydi (index.html, sw.js, favicon...). /ilova.html?ichki=1 — eski menyusiz (to'liq ekran oyna).
// Mavzu matni (P11/M11): /fan/<fan>/<t>.json — asosiy tushunchalar (SEO sahifalardagi ochiq ma'lumot bilan bir xil).
// node scripts/eski.mjs [chiqish=dist]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const SAYT = resolve(import.meta.dirname, '..');
const WEB = resolve(SAYT, '../web');
const ESKI = join(WEB, 'site');
const OUT = resolve(SAYT, process.argv[2] || 'dist');

if (!existsSync(join(ESKI, 'index.html')) || !readdirSync(ESKI).some(f => /^platforma\.\w+\.js$/.test(f))) {
  console.log('eski: apps/web/site yig\'ilmagan — build_site.py ishga tushadi');
  execFileSync('python3', ['dizayn/platforma-v6/build_site.py'], { cwd: WEB, stdio: 'inherit' });
}

// Yangi sayt egalik qiladigan va ko'chirilmaydigan fayllar
const TASHLA = new Set(['index.html', '_headers', '_redirects', 'sw.js', 'sw-reg.js', 'manifest.json', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'favicon.svg', 'icon-192.png', 'icon-512.png']);
const MAXFIY = /\.(md|sql|map|pem|key|env)$|^\.|\.dev\.vars$/;
mkdirSync(OUT, { recursive: true });
let n = 0;
for (const f of readdirSync(ESKI)) {
  if (TASHLA.has(f) || MAXFIY.test(f)) continue;
  const dst = join(OUT, f);
  if (existsSync(dst) && statSync(dst).isFile()) continue; // yangi fayl ustun
  cpSync(join(ESKI, f), dst, { recursive: true, force: false, errorOnExist: false, filter: s => !MAXFIY.test(s.split('/').pop()) });
  n++;
}

// /ilova.html — eski ilova, ichki (oyna) rejimi uchun alohida JS/CSS (CSP inline skriptni taqiqlaydi)
const ilova = readFileSync(join(ESKI, 'index.html'), 'utf8')
  .replace('<head>', '<head>\n<meta name="robots" content="noindex">\n<script src="/ilova-ichki.js"></script>')
  .replace('</head>', '<link rel="stylesheet" href="/ilova-ichki.css">\n</head>'); // oxirida — eski uslublardan keyin (yangi dizayn qatlami ustun)
writeFileSync(join(OUT, 'ilova.html'), ilova);
writeFileSync(
  join(OUT, 'ilova-ichki.js'),
  `/* yangi sayt oynasi ichida (N4): eski menyu va panellar yashiriladi; ?bos=rasmiy|qonun:<id>|apd:<id>|mat — faqat shu sertifikat va A+ dars tugmalari (oq ro'yxat), paydo bo'lganda bir marta bosiladi */
(function(){var q=new URLSearchParams(location.search);if(q.get('ichki')==='1'||window.top!==window){document.documentElement.classList.add('ichki')}
var v=q.get('bos')||'',m=/^qonun:([a-z0-9_-]{1,40})$/.exec(v),a=/^apd:(\d{1,12})$/.exec(v),s=v==='rasmiy'?'[data-sx="rasmiy"]':m?'[data-sx="test"][data-q="'+m[1]+'"]':a?'[data-apdstart="'+a[1]+'"]':v==='mat'?'[data-apdmat]':'';if(!s)return;var n=0,t=setInterval(function(){var b;try{b=document.querySelector(s)}catch(e){clearInterval(t);return}
if(b){clearInterval(t);b.click()}else if(++n>40)clearInterval(t)},250)})();
/* ?yarat=<to'plam>|<qolip>|<o'yinlar soni>|<to'plam turi> — yangi sayt Studiya generatori: eski konstruktor (STU15.yarat) darsni bir marta quradi */
(function(){var v=new URLSearchParams(location.search).get('yarat')||'',p=v.split('|'),set=p[0]||'',tpl=p[1]||'toliq',k=p[2]||'',pre=p[3]||'Avto';
if(!/^[a-z0-9_]{1,20}-[a-z0-9_-]{1,40}$/.test(set)||!/^(toliq|maruza|nazorat|klassik)$/.test(tpl)||!/^(|3|5|7)$/.test(k)||!/^(Avto|Klassik|Qiziqarli|Tezkor)$/.test(pre))return;
var n=0,t=setInterval(function(){var S=window.STU15;if(S&&S.tayyor&&S.tayyor(set)){clearInterval(t);var u=new URLSearchParams(location.search);u.delete('yarat');history.replaceState(history.state,'',location.pathname+'?'+u+location.hash);S.yarat(set,tpl,k?+k:0,pre)}else if(++n>120)clearInterval(t)},250)})();
`,
);
writeFileSync(
  join(OUT, 'ilova-ichki.css'),
  `/* yangi sayt oynasi ichida (N4) */
html.ichki .sb,html.ichki header.tb,html.ichki .bt,html.ichki .bt3x,html.ichki .mtb,html.ichki .nmb,html.ichki .skip11,html.ichki .tabbar,html.ichki .mnav,html.ichki .ck4,html.ichki .gai,html.ichki .bk10,html.ichki .bb14,html.ichki .mm9{display:none!important}
html.ichki .ap{display:block!important;grid-template-columns:1fr!important}
html.ichki .mn{margin:0!important;padding:0!important;max-width:none!important}
html.ichki .vw{padding:12px max(16px,env(safe-area-inset-right)) 24px max(16px,env(safe-area-inset-left))!important;max-width:1200px;margin:0 auto}
` + readFileSync(join(SAYT, 'scripts/ilova-qayta.css'), 'utf8'),
);
// yangi dizayn shriftlari eski ekranlar uchun ham (ilova-qayta.css)
mkdirSync(join(OUT, 'ilova-shrift'), { recursive: true });
for (const [pk, f] of [['montserrat', 'montserrat-latin-wght-normal'], ['montserrat', 'montserrat-latin-ext-wght-normal'], ['inter', 'inter-latin-wght-normal'], ['inter', 'inter-latin-ext-wght-normal']])
  cpSync(join(SAYT, '../../node_modules/@fontsource-variable', pk, 'files', f + '.woff2'), join(OUT, 'ilova-shrift', f + '.woff2'));

// Mavzu matnlari: /fan/<fan>/<t>.json
try {
  const { FAN_DEF } = await import(join(WEB, '../api/src/fan.mjs'));
  const { topics } = await import(join(WEB, '../api/src/sayt.mjs'));
  let m = 0;
  for (const fan of Object.keys(FAN_DEF)) {
    const T = topics(fan);
    if (!T.length) continue;
    mkdirSync(join(OUT, 'fan', fan), { recursive: true });
    for (const t of T) {
      const k = (t.k || []).filter(x => x.f && x.b).map(x => ({ f: String(x.f), b: String(x.b) }));
      writeFileSync(join(OUT, 'fan', fan, t.t + '.json'), JSON.stringify({ nom: t.name, tushunchalar: k, savollar: (t.mc || []).length + (t.tn || []).length }));
      m++;
    }
  }
  console.log(`eski: ${n} ta element ko'chirildi, /ilova.html tayyor, ${m} ta mavzu matni`);
} catch (e) {
  console.warn('eski: mavzu matnlari yozilmadi —', e.message);
  console.log(`eski: ${n} ta element ko'chirildi, /ilova.html tayyor`);
}
