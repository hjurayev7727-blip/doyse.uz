// To'liq dars: 1 doska + N telefon. Natija: har bosqichda skrinshot, kutilgan ball bilan solishtirish.
import { writeFileSync, mkdirSync } from 'node:fs';
import * as V from './srv.mjs';
const { amal, session, mkS, oyna, brauzer, yop, xato, stat } = V;
const N = Number(process.env.N || 30),
  CHIQ = (process.env.CHIQ || process.cwd() + '/seminar-natija') + '/';
mkdirSync(CHIQ, { recursive: true });
const t00 = Date.now(),
  log = (...x) => console.log(((Date.now() - t00) / 1000).toFixed(0) + 's', ...x);
const ISM = [
  'Azizbek Karimov',
  'Dilnoza Rahimova',
  'Jasur Toshmatov',
  'Madina Yusupova',
  'Sardor Aliyev',
  'Nigora Saidova',
  'Bekzod Ergashev',
  'Shahzoda Abdurahmonova-Xolmirzayeva',
  'Otabek Nazarov',
  'Kamola Ismoilova',
  'Aziza Karimova',
  'Aziza Karimova',
  'Doston Qodirov',
  'Zilola Tursunova',
  'Ulug‘bek G‘ulomov',
  'Feruza Mirzayeva',
  'Islom Sobirov',
  'Malika Hasanova',
  'Javohir Rustamov',
  'Sevara Olimova',
  'Timur Kim',
  'Gulnora Umarova',
  'Akmal Raximov',
  'Lola Nurmatova',
  'Sherzod Boboyev',
  'Munisa Salimova',
  'Rustam Pulatov',
  'Nodira Xudoyberdiyeva',
  'Abbos Yoqubov',
  'Charos Mahmudova',
  'Kech Qolgan',
  'Yana Kech',
];
const T = (await session(mkS(), 900, 'Sultan Ustoz')).token;
const tal = [];
for (let i = 0; i < N; i++)
  tal.push({
    i,
    tg: 1000 + i,
    n: ISM[i % ISM.length],
    tok: (await session(mkS(), 1000 + i, ISM[i % ISM.length])).token,
  });
// haqiqiy javoblar jurnali — yakuniy natija shu bilan solishtiriladi
const HAQ = {};
globalThis.ANS = (tok, r) => {
  const h = (HAQ[tok] ||= { ok: 0, jami: 0, s: 0 });
  if (r.right != null) {
    h.jami++;
    h.ok += r.right;
    h.s += r.d || 0;
  }
};
const bot = ([tez, jim]) => {
  // telefondagi talaba: tasodifiy javob
  let oxir = '';
  window.__kz = 0;
  setInterval(() => {
    const b = [...document.querySelectorAll('.o-javoblar .o-jav:not(:disabled)')],
      q = document.querySelector('.o-savol__matn')?.textContent || '';
    const ov = [...document.querySelectorAll('.jl-ovoz button:not(:disabled)')];
    // seminarda bir nechta kazus va ovoz bosqichi bor: bosqich tugagach bayroqlar qaytadan ochiladi
    if (!document.querySelector('.jl-ovoz')) window.__kz = 0;
    if (!document.querySelector('.jl-maydon textarea')) window.__och = 0;
    if (ov.length && !window.__kz) {
      window.__kz = 1;
      setTimeout(
        () => {
          const o = [...document.querySelectorAll('.jl-ovoz button:not(:disabled)')];
          o[Math.random() < 0.6 ? 0 : 1]?.click();
        },
        500 + Math.random() * 2500,
      );
    }
    const ta = document.querySelector('.jl-maydon textarea');
    if (ta && !window.__och) {
      window.__och = 1;
      setTimeout(
        () => {
          const t = document.querySelector('.jl-maydon textarea');
          if (!t) return (window.__och = 0);
          t.value = [
            '66¹-modda: yarashgan va zararni qoplagan',
            'Muddat o‘tgan, 64-modda',
            'Yashiringan vaqt hisobga olinmaydi, shuning uchun 66¹-modda asosida ozod qilinadi, chunki aybiga iqror bo‘lgan va jabrlanuvchi bilan yarashgan.',
          ][Math.floor(Math.random() * 3)];
          [...document.querySelectorAll('.jl-maydon .o-katta')].at(-1)?.click();
        },
        1500 + Math.random() * 3000,
      );
    }
    if (!b.length) {
      oxir = '';
      return;
    }
    if (q + b.length === oxir) return;
    oxir = q + b.length;
    if (Math.random() < (window.__jim ?? jim)) return; // jim: ataylab javob bermaydigan talabalar ulushi
    setTimeout(
      () => {
        const c = [...document.querySelectorAll('.o-javoblar .o-jav:not(:disabled)')];
        c[Math.floor(Math.random() * c.length)]?.click();
      },
      tez * (0.4 + Math.random()),
    );
  }, 250);
};
// ko'rinishdagi nuqsonlar: gorizontal surilish, ekrandan chiqqan yoki kesilgan matn
const TEK = () => {
  const W = innerWidth,
    H = innerHeight,
    o = [];
  if (document.documentElement.scrollWidth > W + 1)
    o.push('gorizontal surilish ' + document.documentElement.scrollWidth);
  for (const e of document.querySelectorAll('button,h1,h2,p,strong,span,b,li,small')) {
    const r = e.getBoundingClientRect();
    if (
      !r.width ||
      !r.height ||
      r.width <= 1 || // ekran o'qigich uchun yashirilgan matn (yig'ilgan chap ro'yxat)
      e.closest('.ds-bezak,.ds-konfetti,.sayt-menyu') ||
      getComputedStyle(e).visibility === 'hidden'
    )
      continue;
    if (r.right > W + 2 || r.left < -2) {
      if (r.left < W && r.right > 0) o.push('chetda: ' + e.className + ' «' + e.textContent.slice(0, 40) + '»');
    } else if (
      e.children.length === 0 &&
      e.scrollWidth > e.clientWidth + 2 &&
      e.clientWidth &&
      getComputedStyle(e).overflow !== 'visible'
    )
      o.push('kesilgan: ' + (e.className || e.tagName) + ' «' + e.textContent.slice(0, 40) + '»');
  }
  return [...new Set(o)].slice(0, 8);
};
export { HAQ, tal, T, TEK, bot, log, N, CHIQ, t00 };
export const ochTelefon = async (b, x, o = {}) => {
  const p = await oyna(await brauzer(), { token: x.tok, nom: 't' + x.i, ip: '10.0.0.1', ...o });
  await p.addInitScript(bot, [x.i % 7 === 0 ? 150 : x.i % 5 === 0 ? 9000 : 2500, x.i % 11 === 3 ? 0.4 : 0.05]);
  x.p = p;
  return p;
};
