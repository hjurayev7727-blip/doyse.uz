// @doyse/telegram test (build'dan keyin): dist to'liqmi, qattiq rang qolmaganmi, token juftlari WCAG AA (≥ 4.5:1).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
for (const f of ['m6.js', 'm6y.js', 'm6xona.js']) execFileSync(process.execPath, ['--check', new URL('./src/' + f, import.meta.url).pathname.replace(/%20/g, ' ')]);
import vm from 'node:vm';
import { localRefs } from './build.mjs';

const HERE = import.meta.dirname, DIST = path.join(HERE, 'dist');
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

// 1. index.html ishlatadigan har bir lokal fayl dist da bor
const refs = localRefs(html);
assert.ok(refs.length > 12, 'havolalar juda kam: ' + refs.length);
for (const f of [...refs, 'tokens.css', 'mini.css', '_headers', 'fonts/golos-latin.woff2']) assert.ok(fs.existsSync(path.join(DIST, f)), 'dist da yo\'q: ' + f);
assert.ok(html.indexOf('href="m6.css?') > html.indexOf('href="mini.css?'), 'm6.css mini.css dan keyin bo\'lishi kerak');
// 25.11 tozalash: eski interfeys qatlamlari Mini App'ga yuklanmaydi
for (const f of ['x.js', 'xt.js', 'v33.js', 'v30.js', 'center.js', 'modes.js', 'dhn.js', 'games.js', 'g31.js', 'oyin3core.js', 'glass.js', 'x.css', 'v33.css', 'arena.css', 'glass.css'])
  assert.ok(!refs.includes(f), 'eski qatlam yuklanmoqda: ' + f);
// 15.11: tokens.css/mini.css versiyasiz edi — *.css bir yilga keshlanadi, eski ranglar yangi v33.css bilan aralashdi (to'q kartada to'q matn)
assert.deepEqual(html.match(/(?:href|src)="[^":?]+\.(?:css|js)"/g), null, 'versiyasiz (?v= siz) lokal css/js havolasi');
// har ?v= — dist dagi faylning sha1 (8 belgi): qo'lda yozilgan raqam qolmagan va mazmunga mos
for (const [, f, v] of html.matchAll(/(?:href|src)="([^"'#:+?/][^"'#:+?]*\.(?:css|js))\?v=([^"]*)"/g))
  assert.equal(v, crypto.createHash('sha1').update(fs.readFileSync(path.join(DIST, f))).digest('hex').slice(0, 8), f + ': ?v= fayl mazmuniga mos emas');

// 2. inline <style> va mini.css da qattiq rang yo'q (faqat tokenlar)
const COL = /#[0-9a-fA-F]{3,8}\b|rgba?\(/g;
const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
assert.deepEqual(css.match(COL), null, 'inline CSS da qattiq rang');
assert.deepEqual(fs.readFileSync(path.join(DIST, 'mini.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(COL), null, 'mini.css da qattiq rang');
assert.match(html, /<html[^>]*data-theme="light"/);   // 15.11 kech: faqat yorug' tema
assert.doesNotMatch(html, /setHeaderColor\('#/, 'Telegram sarlavhasi qattiq rang bilan');

// 3. tokenlar (faqat yorug' tema): matn/fon juftlari AA
const tok = fs.readFileSync(path.join(DIST, 'tokens.css'), 'utf8');
const root = tok.slice(tok.indexOf(':root,html[data-theme]{'), tok.indexOf('}', tok.indexOf(':root,html[data-theme]{')));   // 15.11: bitta (qora) tema bloki
const T = Object.fromEntries([...root.matchAll(/--([\w-]+):(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const PAIRS = [['c-text', 'c-bg'], ['c-text', 'c-surface-2'], ['c-text', 'c-surface-3'], ['c-muted', 'c-bg'], ['c-muted', 'c-surface-2'], ['c-subtle', 'c-bg'], ['c-subtle', 'c-surface'],
  ['c-brand-text', 'c-bg'], ['c-brand-text', 'c-surface'], ['c-brand-ink', 'c-brand'], ['c-primary-ink', 'c-primary'], ['c-ok', 'c-ok-bg'], ['c-danger', 'c-danger-bg'], ['c-ok', 'c-surface'], ['c-danger', 'c-surface'], ['c-text', 'c-p3']];
for (const [a, b] of PAIRS) {
  assert.ok(T[a] && T[b], 'token yo\'q: ' + a + '/' + b);
  const r = ratio(T[a], T[b]);
  assert.ok(r >= 4.5, `${a} / ${b}: ${r.toFixed(2)}:1 < 4.5`);
}
// 4. sw.js: tarmoq yiqilganda sahifa so'rovi xato tashlamaydi (15.11: brauzerning xato sahifasi chiqardi)
{
  const store = new Map(); let handler;
  const ctx = vm.createContext({ URL, Request, Response, Promise, setTimeout, location: { origin: 'https://mini.doyse.uz' },
    self: { addEventListener: (n, f) => { if (n === 'fetch') handler = f; } },
    caches: { match: async k => store.get(k.url)?.clone(), keys: async () => [], open: async () => ({ put() {}, keys: async () => [] }) },
    fetch: () => Promise.reject(new TypeError('Failed to fetch')) });
  vm.runInContext(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8'), ctx);
  const go = (url, mode) => new Promise(res => handler({ request: { url, method: 'GET', mode }, respondWith: res }));
  const r = await go('https://mini.doyse.uz/?ko=1', 'navigate');
  assert.equal(r.status, 503); assert.match(await r.text(), /Qayta urinish/);
  store.set('https://mini.doyse.uz/', new Response('bosh'));
  assert.equal(await (await go('https://mini.doyse.uz/yoq', 'navigate')).text(), 'bosh', 'keshdagi bosh sahifa qaytmadi');
  await assert.rejects(go('https://mini.doyse.uz/x.js', 'no-cors'), /Failed to fetch/);
  // 29.11: mini.doyse.uz da keshdagi sahifa darhol qaytadi (tarmoq javob bermasa ham kutilmaydi), yangisi fonda olinadi
  ctx.location.hostname = 'mini.doyse.uz';
  let asked = 0, bg;
  ctx.fetch = () => { asked++; return new Promise(() => {}); };
  const hit = await new Promise(res => handler({ request: { url: 'https://mini.doyse.uz/', method: 'GET', mode: 'navigate' }, respondWith: res, waitUntil: p => { bg = p; } }));
  assert.equal(await hit.text(), 'bosh');
  assert.ok(asked === 1 && bg, 'fonda yangilash boshlanmadi');
}
// 5. Mini App v6 (16.11): m6.js/m6.css ulangan; m6.css da qattiq rang faqat birinchi :root token blokida; asosiy juftlar AA
assert.ok(refs.includes('m6.js') && refs.includes('m6.css') && !refs.includes('doysecha.js'), 'index.html m6.js/m6.css ga havola beradi; eski papka-maskot (doysecha.js) yuklanmaydi (29.11)');
const m6css = fs.readFileSync(path.join(DIST, 'm6.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const m6i = m6css.indexOf(':root{'), m6e = m6css.indexOf('}', m6i);
assert.ok(m6i >= 0 && m6css.slice(0, m6i).match(COL) === null, 'm6.css: token bloki birinchi bo‘lishi kerak');
assert.deepEqual(m6css.slice(m6e).match(COL), null, 'm6.css: token blokidan tashqarida qattiq rang');
const K = Object.fromEntries([...m6css.slice(m6i, m6e).matchAll(/--(k-[\w-]+):(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
const M6P = [['k-ink', 'k-bg'], ['k-ink', 'k-card'], ['k-mute', 'k-bg'], ['k-mute', 'k-card'], ['k-mute', 'k-chip'], ['k-ink', 'k-brand'], ['k-brand-ink', 'k-brand'], ['k-brand-tx', 'k-brand-l'],
  ['k-white', 'k-dark'], ['k-dark-tx', 'k-dark'], ['k-ok', 'k-ok-l'], ['k-no', 'k-no-l'], ['k-white', 'k-live'], ['k-white', 'k-grn-d'], ['k-white', 'k-red-d'],
  ['k-white', 'k-sky-d'], ['k-paper-tx', 'k-paper'], ['k-white', 'k-ink'], ['k-ok', 'k-hukm'], ['k-gold-ink', 'k-gold2'],
  // 16.11: neytral palitra (tugun, hikoya, guvohnoma — oq matn to‘q fonda) va to‘lov oynasi kartalari
  ['k-white', 'k-dark'], ['k-white', 'k-dark2'], ['k-dark-tx', 'k-dark2'], ['k-ink', 'k-brand-l'], ['k-ink', 'k-chip'], ['k-ink', 'k-h2'],
  // 16.11 «Sud muhri va hujjat»: qog‘oz karta (nom, chizilgan narx, izoh, muhr), «−80%», «Tavsiya etamiz» lentasi, taymer lentasi
  ['k-ink', 'k-paper'], ['k-mute', 'k-paper'], ['k-red-d', 'k-paper'], ['k-white', 'k-red-d'], ['k-brand', 'k-ink']];
for (const [a, b] of M6P) {
  assert.ok(K[a] && K[b], 'm6 token yo\'q: ' + a + '/' + b);
  const r = ratio(K[a], K[b]);
  assert.ok(r >= 4.5, `m6 ${a} / ${b}: ${r.toFixed(2)}:1 < 4.5`);
}
// 6. lotin → kirill (m6.js boshidagi qoida): DOM siz ishlaydi
{
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(DIST, 'm6.js'), 'utf8'), ctx);
  const c = ctx.m6cyr;
  for (const [a, b] of [['O‘zbekiston', 'Ўзбекистон'], ['shahar choy', 'шаҳар чой'], ['yo‘l', 'йўл'], ['yoshlar yangi', 'ёшлар янги'], ['ma’lumot', 'маълумот'],
    ['ega emas', 'эга эмас'], ['konstitutsiya', 'конституция'], ['ketsa', 'кетса'], ['g‘alaba', 'ғалаба'], ['SHAHAR', 'ШАҲАР'], ['JK 4-m. 2-q.', 'ЖК 4-м. 2-қ.'],
    ['https://doyse.uz/#/live', 'https://doyse.uz/#/live'], ['Doyse Premium', 'Doyse Премиум'], ['poeziya', 'поэзия'], ['Yangi ko‘rinish', 'Янги кўриниш'],
    // 16.11: ts → ц istisnolari (bankdagi huquqiy atamalar) va -siz/-sin/-sa qo‘shimchalari
    ['retsidiv', 'рецидив'], ['retsidivist', 'рецидивист'], ['protsessual', 'процессуал'], ['protsess', 'процесс'], ['sotsial', 'социал'], ['sotsiologik', 'социологик'],
    ['litsenziya', 'лицензия'], ['genotsid', 'геноцид'], ['pretsedent', 'прецедент'], ['munitsipal', 'муниципал'], ['benefitsiar', 'бенефициар'], ['politsiya', 'полиция'],
    ['dispozitsiya', 'диспозиция'], ['ratifikatsiya', 'ратификация'], ['kvalifikatsiya', 'квалификация'], ['ekstraditsiya', 'экстрадиция'], ['restitutsiya', 'реституция'],
    ['institutsional', 'институционал'], ['natsionalizatsiya', 'национализация'], ['konstitutsiyaviy', 'конституциявий'], ['meditsina', 'медицина'], ['vaktsina', 'вакцина'], ['Petrajitskiy', 'Петражицкий'],
    ['ehtiyotsizlik', 'эҳтиётсизлик'], ['harakatsizlik', 'ҳаракатсизлик'], ['ruxsatsiz', 'рухсатсиз'], ['ahamiyatsiz', 'аҳамиятсиз'], ['muddatsiz', 'муддатсиз'],
    ['etsa', 'этса'], ['o‘tsa', 'ўтса'], ['tortsa', 'тортса'], ['ketsin', 'кетсин'], ['aytsin', 'айтсин'],
    // rim raqamlari o‘girilmaydi; rimga o‘xshagan oddiy so‘z o‘giriladi
    ['VI bo‘lim', 'VI бўлим'], ['XX asr', 'XX аср'], ['IV bob', 'IV боб'], ['III', 'III'], ['XII', 'XII'], ['MILLI', 'МИЛЛИ']])
    assert.equal(c(a), b, 'kirill: ' + a);
}
// 7. Kirish havolalari (m6route): v6 qaysi bo‘limni ochadi; 24.11: duel/sertifikat — m6 ekrani, noma’lum hub — Bosh; 25.11: jonli seminar xonasi ham m6 (m6xona.js)
{
  const ctx = vm.createContext({ URLSearchParams });
  vm.runInContext(fs.readFileSync(path.join(DIST, 'm6.js'), 'utf8'), ctx);
  const r = s => JSON.parse(JSON.stringify(ctx.m6route(s)));
  assert.deepEqual(r('?hub=daily'), { k: 'tab', tab: 0, a: 'daily' });
  assert.deepEqual(r('?hub=dt'), { k: 'tab', tab: 0, a: 'daily' });
  assert.deepEqual(r('?hub=contest'), { k: 'tab', tab: 2, a: '' });
  assert.deepEqual(r('?hub=nz'), { k: 'tab', tab: 1, a: '' });
  assert.deepEqual(r('?hub=badges'), { k: 'tab', tab: 4, a: '' });
  assert.deepEqual(r('?room=AB12&sp=r_AB12'), { k: 'room', id: 'AB12' }, 'jonli seminar xonasi — m6 (docs/ESKI-YOPISH.md)');
  assert.deepEqual(r('?room=ab12&spd=1'), { k: 'room', id: 'AB12' }, 'seminar o‘rtasida qayta yuklansa — xonaga qaytadi');
  assert.deepEqual(r('?duel=D1234567&sp=duel_D1234567'), { k: 'duel', id: 'D1234567' });
  assert.deepEqual(r('?cert=X1'), { k: 'cert', id: 'X1' });
  assert.deepEqual(r('?cert=X1&print=1'), { k: 'cert', id: 'X1' });
  for (const s of ['?hub=hw', '?hub=goal', '?hub=dhnc_ABC']) assert.deepEqual(r(s), { k: 'tab', tab: 0, a: '' }, s + ' — eski oqim emas, Bosh');
  assert.deepEqual(r('?hub=modes'), { k: 'tab', tab: 1, a: '' });
  assert.deepEqual(r('?paid=V12345678&sp=paid_V12345678'), { k: 'paid', id: 'V12345678' });
  assert.deepEqual(r('?prem=1&sp=pay'), { k: 'pay' });
  assert.deepEqual(r('?sp=pair_abcd2345'), { k: 'sp', sp: 'pair_abcd2345' });
  assert.deepEqual(r('?sp=j_ABCD12'), { k: 'sp', sp: 'j_ABCD12' });
  assert.equal(ctx.m6route('?hub=daily&spd=1'), null, 'ishlangan havola qayta ishlanmasin');
  assert.equal(ctx.m6route(''), null);
  // to‘lov tariflari: narx serverdan; yillik tejami oylik × 12 ga nisbatan; narxsiz tarif yo‘q; was — chizilgan odatiy narx (16.11 «Bugungi narx»)
  const P = { ok: 1, plans: [{ k: 'm', price: 19990, days: 30, was: 100000, aks_until: 4102444800000 }, { k: 'y', price: 99000, days: 365, perMonth: 8137, was: 0 }] }, T = { vip: { price: 49990, days: 30, was: 300000, aks_until: 4102444800000 } };
  // 29.11 (egasi): aksiya muddati bo'lmasa chizilgan narx va taymer yo'q
  assert.equal(ctx.m6plans({ plans: [{ k: 'm', price: 19990, days: 30, was: 100000 }] }, {}, 'free')[0].was, 0);
  const L = JSON.parse(JSON.stringify(ctx.m6plans(P, T, 'free')));
  assert.deepEqual(L.map(x => [x.k, x.price, x.was, x.off]), [['y', 99000, 0, Math.round((1 - 99000 / (19990 * 12)) * 100)], ['m', 19990, 100000, 80], ['vip', 49990, 300000, 83]]);
  assert.equal(L[0].save, Math.round((1 - 99000 / (19990 * 12)) * 100)); assert.equal(L[0].rec, undefined); assert.equal(L.find(x => x.k === 'vip').rec, 1, 'tavsiya — VIP (egasi 16.11)');
  const L0 = ctx.m6plans({ plans: [{ k: 'm', price: 19990 }] }, { vip: { price: 49990, was: 40000 } }, 'free');
  assert.deepEqual(JSON.parse(JSON.stringify(L0.map(x => [x.was, x.off]))), [[0, 0], [0, 0]], 'was yo‘q yoki narxdan kichik — chizilgan narx/foiz/muhr yo‘q');
  assert.equal(ctx.m6plans({ ok: 1, plans: [{ k: 'm', price: 19000, days: 30 }] }, T, 'free').map(x => x.k).join(), 'm,vip', 'yillik faqat aksiyada (yr_on=0 da server yubormaydi)');
  assert.ok(L.every(x => x.who), 'har tarifda «kim uchun» satri');
  assert.equal(ctx.m6plans(P, T, 'vip').map(x => x.k).join(), 'vip', 'VIP ga faqat VIP');
  assert.equal(ctx.m6plans({ plans: [{ k: 'm', price: 0 }] }, {}, 'free').length, 0, 'narxsiz tarif chiqmasin');
  assert.equal(ctx.m6plans(null, null, 'free').length, 0);
  // taymer: Toshkent (UTC+5) 23:59:59 gacha; keyingi soniyada yangi kun
  const tl = ctx.m6left, ts = s => Date.parse(s);
  assert.equal(tl(ts('2026-11-16T18:59:59Z')), '00:00:00', 'Toshkentda 23:59:59');
  assert.equal(tl(ts('2026-11-16T19:00:00Z')), '23:59:59', 'yarim tun — yangi kun');
  assert.equal(tl(ts('2026-11-16T19:00:00.999Z')), '23:59:59');
  assert.equal(tl(ts('2026-11-16T00:00:00Z')), '18:59:59', 'UTC 00:00 = Toshkent 05:00');
  assert.equal(tl(ts('2026-11-16T12:30:15Z')), '06:29:44');
}
// 8. Statik: v6 qoidalari (16.11 audit)
{
  const js = fs.readFileSync(path.join(HERE, 'src/m6.js'), 'utf8'), src = fs.readFileSync(path.join(HERE, 'src/index.html'), 'utf8'), m6c = fs.readFileSync(path.join(HERE, 'src/m6.css'), 'utf8');
  assert.doesNotMatch(src, /document\.write\((?!'<script src="i18n)|[?&]eski=|!M6/, 'index.html da eski ko‘rinish yo‘li qolmagan (25.11)');
  assert.doesNotMatch(js, /toOld\(\{duel/, 'duel eski oqimga yuborilmasin'); assert.match(js, /W\.certPage=certPage/, '?cert=…&print=1 — m6.js certPage');
  assert.match(js, /call\('cheat',\{kind:'duel'/, 'jonli duel: ilovadan chiqish serverga (2 — 0 ball, 3 — javobsiz)');
  assert.match(src, /preload" href="fonts\/golos-latin/, 'm6 shrifti oldindan yuklanadi'); assert.doesNotMatch(src, /manrope-latin/, 'Manrope (eski ko‘rinish shrifti) yuklanmaydi');
  assert.match(src, /return 'net'/, 'tgBoot tarmoq xatosini ro‘yxatdan ajratadi');
  assert.match(src, /function netGate\(\)[\s\S]{0,800}Qayta urinish/, '«Internet sekin · Qayta urinish» ekrani');
  assert.doesNotMatch(src.slice(src.indexOf('function regStart'), src.indexOf('function regSimilar')), /requestWriteAccess/, 'yozish ruxsati ism ekranida so‘ralmasin');
  assert.doesNotMatch(js, /'Xato: '\+/, 'xom xato kodi');
  assert.doesNotMatch(js, /font-size:[\d.]+px/, 'm6.js: inline px shrift');
  assert.doesNotMatch(m6c, /font-size:[\d.]+px/, 'm6.css: px shrift');
  for (const [, v] of m6c.matchAll(/font-size:([\d.]+)rem/g)) assert.ok(+v >= 0.75, 'shrift < 12px: ' + v + 'rem');
  assert.match(js, /'m6\.sud\.remind'/, 'Eslatma alohida amal');
  assert.match(js, /call\('m6\.sud\.remind',\{on:/, 'Eslatma {on} bilan'); assert.match(js, /call\('m6\.sud\.join',\{on:/, 'Qatnashaman {on} bilan');
  assert.match(js, /'m6\.tq\.done',Object\.assign\(\{fan:o\.fan,res:ans\}/, 'mavzu testi javoblari {id, a} bilan (server baholaydi)');
  assert.match(js, /'m6\.sinov\.done',\{res:ans\}/, 'sinov javoblari {id, a} bilan');
  assert.match(js, /\{id:q\.id,a:Z\.al\[i\]\}/);
  assert.match(js, /'fan\.bell'/, 'Tez kunda fan qo‘ng‘iroqchasi');
  assert.match(js, /if\(r\.sent\)\{toast\('Chaqiruv yuborildi/, 'duel.new sent:1 — xabar, sent:0 — ulashish'); assert.match(js, /friend:'/, 'friend xatosi matni');
  assert.match(js, /hm\?!!x\.me:/, 'reytingda «Siz» — top.me');
  assert.doesNotMatch(js, /sudrem:e=>A\.join/, 'Eslatma Qatnashaman bilan bir xil');
  assert.doesNotMatch(js, /Millioner|Viktorina|Xotira'/, 'yolg‘on o‘yin tanlovi');
  assert.doesNotMatch(js, /Doyse Premium'\]|'Doyse Premium<\/span>'\+\(why/, 'to‘lov sarlavhasi tarifga mos');
  assert.match(js, /Pul avtomatik yechilmaydi/, 'kafolat satri');
  assert.match(js, /Odatiy narx — kurs va material qiymati asosida belgilangan\. Bugungi narx Toshkent vaqti bilan 23:59 gacha amal qiladi\./, 'huquqiy izoh (NARX-SPEC 7)');
  assert.match(js, /if\(!e\)return clearInterval\(PT\)/, 'oyna yopilganda taymer to‘xtaydi');
  assert.doesNotMatch(js, /\/\/[^\n]*const p=L\.find/, 'to‘lov oynasida p izohda qolib ketmasin (ReferenceError)');
  assert.doesNotMatch(js, /19 ?000|49 ?000|19 ?990|49 ?990/, 'Mini App da qo‘lda yozilgan narx');
  assert.doesNotMatch(js, /trial/, '3 kunlik sinov tugmasi qo‘shilmaydi');
  assert.doesNotMatch(js, /\.toLowerCase\(\)===mn/, 'reytingda «Siz» ism bo‘yicha');
  assert.match(m6c, /#m6\{max-width:30rem;margin:0 auto\}/, 'keng oynada markazlash');
  assert.match(js, /setAttribute\('aria-modal','true'\)/, 'over() dialog aria-modal');
  const emo = (js.match(/\p{Extended_Pictographic}/gu) || []).length;
  assert.ok(emo <= 60, 'm6.js da emoji juda ko‘p: ' + emo);
  // bo‘sh/xato holatlar (main d077a06 bilan birlashtirildi): bitta xato bloki — netE + retry
  assert.doesNotMatch(js, /errBox|data-a="rld"/, 'ikkinchi xato bloki qolmasin');
  assert.match(js, /if\(NE\.home\)return netE\('home',NE\.home\)/, 'v33.home yiqilsa Bosh da xato + Qayta urinish');
  assert.match(js, /const eb=NE\.home\?netE\('home',NE\.home\)/, 'Profilda ham');
  assert.match(js, /Keyingi musobaqa hali e’lon qilinmagan/, 'Sud zali: e’lon qilinmagan holat');
  assert.match(js, /if\(SH\.length\)\{h\+='<div class="h2">Garderob/, 'bo‘sh garderob yashirilsin');
  assert.match(js, /if\(!lv&&!bo\)return ''/, 'sinov natijasida bo‘sh karta yo‘q');
  assert.doesNotMatch(js, /#\/abituriyent/, 'A+ davom etish ilova ichida');
  assert.match(js, /shop:\[0,'y9shop'\]/, 'kanal «Do‘kon» tugmasi do‘konni ochadi');
  assert.doesNotMatch(js, /doyse\.uz\/#\/live/, 'jonli o‘yin Mini App ichida');
  assert.match(fs.readFileSync(path.join(HERE, 'src/m6y.js'), 'utf8'), /const rerender=[^\n]*tab:1/, 'Yarat tanlovi Mashq tabida qoladi');
}
// 9. Mini App doim m6 (25.11: «Eski ko‘rinish» va ?eski=1 zaxirasi olib tashlandi)
assert.match(html, /window\.M6=true;/, 'M6 doim yoqiq');
// 10. Ikki rejim (25.11, TELEFON-BITTA-ILOVA): havola → bot → saqlangan tanlov → «fan»
{
  const ctx = vm.createContext({ URLSearchParams });
  vm.runInContext(fs.readFileSync(path.join(DIST, 'm6.js'), 'utf8'), ctx);
  const md = ctx.m6mode;
  assert.equal(md('?rejim=sert', { tg: 1 }), 'sert', '?rejim=sert — Doyse botda ham sertifikat');
  assert.equal(md('?rejim=fan', { tg: 1, ap: 1 }), 'fan', '?rejim=fan — A+ botda ham fanlar');
  assert.equal(md('?sp=sert', { tg: 1 }), 'sert', 'startapp=sert');
  assert.equal(md('?sp=aplus_x1', {}), 'sert', 'startapp=aplus_…');
  assert.equal(md('?sp=doyse', { tg: 1, ap: 1 }), 'fan', 'startapp=doyse');
  assert.equal(md('', { tg: 1, ap: 1 }), 'sert', 'A+ bot ochdi — Milliy sertifikat');
  assert.equal(md('', { tg: 1, ls: 'sert' }), 'fan', 'Doyse bot ochdi — Yuridik fanlar (saqlangan tanlovdan ustun)');
  assert.equal(md('', { ls: 'sert' }), 'sert', 'brauzer: oxirgi tanlov eslab qolinadi');
  assert.equal(md('', { ls: 'xyz' }), 'fan', 'noto‘g‘ri saqlangan qiymat — fan');
  assert.equal(md('?hub=daily&sp=hub_daily', { ls: 'sert' }), 'sert', 'hub havolasi rejimni o‘zgartirmaydi');
  assert.equal(ctx.m6route('?sp=sert'), null, 'startapp=sert — bo‘lim havolasi emas');
  const js = fs.readFileSync(path.join(HERE, 'src/m6.js'), 'utf8');
  assert.match(js, /\[sxBosh,\(\)=>duelCard\(\)\+sxMashq\(\),vChat,sxDars,vProfil\]/, 'sertifikat rejimida menyu o‘sha 5 bo‘lim, Profil umumiy');
  assert.doesNotMatch(js, /ligaCard|eloBlock|'bz\.(put|buy|off)'/, 'Duel/Liga takrorlari va Bozor UI olib tashlangan (29.11)');
  // telefon yo'naltirish (DOY-0022 2-qadam): #dyw=<token> → dy_web, URL tozalanadi; Profil'da «Kompyuter ko‘rinishi» faqat brauzerda
  {
    const src = html.match(/if\(!IN_TG\)\{const m=\/\(\?:\^#\|&\)dyw=[^\n]*/)[0];
    const run = hash => { let tok = '', rep = null; const ctx = vm.createContext({ IN_TG: false, location: { hash, pathname: '/', search: '?rejim=sert' }, webTok: v => { tok = v; }, history: { replaceState: (a, b, u) => { rep = u; } } }); vm.runInContext(src, ctx); return [tok, rep]; };
    assert.deepEqual(run('#dyw=' + 'a1'.repeat(16)), ['a1'.repeat(16), '/?rejim=sert'], '#dyw → dy_web, hash tozalanadi');
    assert.deepEqual(run('#dyw=QWERTY'), ['', null], 'noto‘g‘ri token — tegilmaydi');
  }
  assert.match(js, /tgw\(\)&&tgw\(\)\.web\?ln\('site'/, 'Kompyuter ko‘rinishi — faqat brauzerda');
  // 26.11 (egasi, v8): rejim sarlavhadagi «▾» tugmasi orqali pastdan oynada
  assert.match(js, /data-a="modesheet"/, 'sarlavhada rejim tugmasi');
  assert.match(js, /o\('sert','img\/l-aplus\.webp','Milliy sertifikat'/, 'rejim oynasida Milliy sertifikat');
}
// 12. Jonli seminar xonasi m6 da (25.11, docs/ESKI-YOPISH.md): dvigatel index.html da, ko‘rinish m6xona.js da; eski zaxira 25.11 da olib tashlandi
{
  const xj = fs.readFileSync(path.join(HERE, 'src/m6xona.js'), 'utf8'), js = fs.readFileSync(path.join(HERE, 'src/m6.js'), 'utf8'), src = fs.readFileSync(path.join(HERE, 'src/index.html'), 'utf8');
  assert.ok(src.indexOf('<script src="m6xona.js">') > src.indexOf('<script src="m6.js">'), 'm6xona.js m6.js dan keyin');
  assert.ok(fs.existsSync(path.join(DIST, 'm6xona.js')), 'dist/m6xona.js');
  // dvigatel chaqiradigan har bir ko‘rinish funksiyasi m6 da almashtirilgan (aks holda xt.js/v33.js yordamchisi yo‘q — ReferenceError)
  for (const f of ['renderCls', 'joinRoom', 'leaveRoom', 'clsMsg', 'nameForm', 'teamForm', 'introScreen', 'stageEndScreen', 'voteScreen', 'endScreen', 'xWaitHtml',
    'duelBanner', 'swBanner', 'duelWatch', 'stageIntro', 'lateRules', 'liveRender', 'lvSoya', 'lvHelp', 'lvxWm', 'docHTML', 'openDoc']) {
    assert.doesNotMatch(src, new RegExp('function ' + f + '\\('), 'index.html da eski ko‘rinish ' + f + ' qolmagan (m6xona.js da)');
    assert.match(xj, new RegExp('W\\.' + f + '='), 'm6xona.js ' + f + ' ni almashtiradi');
  }
  // m6 ekranlarida eski interfeys yordamchilari yo‘q
  assert.doesNotMatch(xj, /\b(xShield|xTeamCol|XL\.|xConfirm|xClsHero|v3ShareSheet|premSheet|openModal|confetti)\(/, 'm6xona.js: eski yordamchi chaqirilmaydi');
  assert.doesNotMatch(xj, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, 'm6xona.js: qattiq rang yo‘q');
  // server amallari dvigateldagidek: room (HTTP), join/st/ans/soya/exit (rpc), roomev, ses.help, tg.team
  for (const a of ["a:'join'", "a:'st'", "a:'ans'", "a:'roomev'", "a:'exit'"]) assert.ok(src.includes(a), 'dvigatel amali ' + a);
  for (const a of ["a:'room'", "a:'soya'", "a:'ses.help'", "a:'tg.team'"]) assert.ok(xj.includes(a), 'm6xona amali ' + a);
  assert.match(js, /if\(r\.k==='room'\)return \(\)=>W\.m6Room\(r\.id\)/, 'm6 route: ?room → m6Room (sahifa qayta ochilmaydi)');
  assert.doesNotMatch(js, /eski','1'/, 'm6.js endi eski=1 ga yubormaydi');
  assert.match(js, /function goRoom\(code\)\{W\.m6Room\(code\)\}/, 'Dars kodi/QR — m6 xonasi');
  assert.match(js, /if\(R\.querySelector\('#k-xn'\)\)return W\.m6RoomBack\(\)/, 'Telegram «Orqaga» — chiqishni so‘raydi');
  assert.match(js, /closeSheet\(\)\{R\.querySelectorAll\(':scope>\.dim'\)/, 'sheet yopilishi xona ichidagi elementlarga tegmaydi');
  assert.match(xj, /e\.classList\.remove\('dim'\);e\.classList\.add\('xm'\)/, 'qView .dim yorliqlari m6 sheet qatlamiga aylanmaydi');
}
// 11. A+ guruh to'lovi (25.11, 5-qadam): narx va summa mijozdan yuborilmaydi — faqat guruh/tarif kodi, ism, telefon, chek (A+ serverda hisoblaydi)
{
  const js = fs.readFileSync(path.join(HERE, 'src/m6.js'), 'utf8');
  const calls = [...js.matchAll(/apCall\('dars\.(join|payme)',([^)]*)\)/g)];
  assert.equal(calls.length, 2, 'dars.join va dars.payme — web.aplus ko‘prigi orqali, bittadan');
  assert.match(calls.find(c => c[1] === 'payme')[2], /^\{group:SXJ\.g,option:SXJ\.o\}$/, 'Payme: faqat guruh va tarif kodi');
  assert.match(js, /const o=\{group:SXJ\.g,option:SXJ\.o,data:SXJ\.img\}/, 'chek: guruh, tarif, rasm');
  assert.doesNotMatch(js.slice(js.indexOf('async function sxJPay'), js.indexOf('/* o‘yin: m6')), /price|amount|sum:/, 'pul miqdori mijozdan ketmaydi');
  assert.match(js, /d\.length>19e5/, 'chek ≤ 1,9 MB (Worker ruxsati 1,99 MB)');
}
console.log('✅ telegram: %d fayl, inline CSS tokenlarda, %d juft AA, m6: %d juft AA, kirill/havola/tarif/statik testlari', refs.length, PAIRS.length, M6P.length);
