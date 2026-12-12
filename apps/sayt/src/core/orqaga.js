// K1–K8, K16–K17 (12.12, Sultan: «orqaga tugmasi yo'q, har safar tabni bosib boshidan kelish kerak»):
// har ichki sahifada ota bo'lim aniqlanadi; «Orqaga» — ilova ichida oldingi sahifa bo'lsa unga, aks holda ota bo'limga.
import { bor, moslash } from './router.js';

/** Bo'lim boshlari: bu yerda orqaga strelka chiqmaydi. */
const ILDIZ = new Set(['/', '/sertifikat', '/fanlar', '/dars', '/chat', '/oyinlar', '/kurslar', '/studiya', '/kabinet', '/coin', '/hammasi', '/ustoz', '/aplus']);
/** K4: bo'lim ichidagi yonma-yon tablar — bir daraja, strelka yo'q. */
const YONMA = /^\/(sertifikat\/(qonunlar|testlar|natija)|dars\/(notes|reyting|guruh))\/?$/;

/** Ota bo'limni topish: avval maxsus qoidalar, keyin manzildan bitta bo'g'inni olib tashlash. */
const idli = (yol, q) => yol + (q.get('id') ? '?id=' + encodeURIComponent(q.get('id')) : '');
const MAXSUS = [
  [/^\/sertifikat\/oyin-tanla\/?$/, (m, q) => idli('/sertifikat/qonun', q)],
  [/^\/sertifikat\/oyin\/?$/, (m, q) => idli('/sertifikat/oyin-tanla', q)],
  [/^\/fanlar\/([^/]+)\/mavzu\//, m => '/fanlar/' + m[1]],
  [/^\/fanlar\/[^/]+/, () => '/fanlar'],
  [/^\/sertifikat\/(qonun)\/?$/, () => '/sertifikat/qonunlar'],
  [/^\/sertifikat\//, () => '/sertifikat'],
  [/^\/kitob\//, () => '/sertifikat'],
  [/^\/dars\//, () => '/dars'],
  [/^\/kurslar\/([^/]+)\/(dars|test)/, m => '/kurslar/' + m[1]],
  [/^\/studiya\/(dars|natija)\//, () => '/studiya/darslar'],
  [/^\/studiya\/(oyin|yarat)/, () => '/studiya'],
  [/^\/studiya\//, () => '/studiya'],
  [/^\/(oyin|duel|musobaqa|kartochka|kazus|u)(\/|$)/, () => '/oyinlar'],
  [/^\/(notes|dosye)(\/|$)/, () => '/fanlar'],
  [/^\/(ustoz\/|sinf\/)/, () => '/ustoz'],
  [/^\/chat\/.+/, () => '/chat'],
  [/^\/(kabinet|coin)\/.+/, m => '/' + m[1]],
];

export function ota(path, q = new URLSearchParams(location.search)) {
  if (ILDIZ.has(path) || YONMA.test(path)) return null;
  for (const [re, f] of MAXSUS) {
    const m = re.exec(path);
    if (m) return f(m, q);
  }
  let p = path.replace(/\/+$/, '');
  while (p.includes('/')) {
    p = p.slice(0, p.lastIndexOf('/')) || '/';
    if (ILDIZ.has(p) || moslash(p)) return p;
    if (p === '/') return '/';
  }
  return '/';
}

const NOM = { '/sertifikat/qonun': 'Qonun', '/sertifikat/oyin-tanla': "O'yin tanlash", '/': 'Bosh sahifa', '/sertifikat': 'Sertifikat', '/sertifikat/qonunlar': 'Qonunlar', '/fanlar': 'Fanlar', '/dars': 'Dars', '/chat': 'Chat', '/oyinlar': "O'yinlar", '/kurslar': 'Kurslar', '/studiya': 'Studiya', '/studiya/darslar': 'Darslarim', '/kabinet': 'Kabinet', '/coin': 'Doyse coin', '/ustoz': 'Ustoz kabineti' };
/** Ko'rilgan sahifalar nomi (non yo'li va strelka yozuvi uchun): manzil → sarlavha. */
const NOMLAR = {};
export const nomEsla = (url, nom) => nom && (NOMLAR[url] = nom);

/** K6: kompyuterda non yo'li — ota zanjiri (Bosh › Fanlar › Jinoyat huquqi). */
export function zanjir(path) {
  const L = [];
  let o = ota(path);
  for (let i = 0; o && i < 6; i++) {
    L.unshift({ url: o, nom: NOM[o.split('?')[0]] || NOMLAR[o] });
    if (o === '/') break;
    const [pp, qq] = o.split('?');
    o = ota(pp, new URLSearchParams(qq || ''));
  }
  return L.filter(x => x.nom);
}

/** Strelka yonidagi yozuv: ota bo'lim nomi (fan sahifasi uchun — ochiq sahifa sarlavhasidan olinadi). */
export const otaNomi = p => NOM[p.split('?')[0]] || NOMLAR[p] || 'Orqaga';

/** Ilova ichida nechta qadam yurilgan (history.state.dy) — 0 bo'lsa tashqi havoladan kirilgan. */
export const ichkiQadam = () => history.state?.dy || 0;

/** K2: oldingi ochilgan sahifaga; tashqi havola orqali kirilgan bo'lsa — ota bo'limga. */
export function orqagaQayt() {
  if (ichkiQadam() > 0) return history.back();
  const o = ota(location.pathname);
  bor(o || '/', { almashtir: true });
}

/** K8: test yoki o'yin o'rtasida chiqishdan oldin so'rash (Telegram ichida — Telegram oynasi). */
export function chiqishSora(ok) {
  const WA = window.Telegram?.WebApp;
  const matn = 'Chiqasizmi? Shu urinish yakunlanmaydi.';
  if (WA?.showConfirm && WA.initData) return WA.showConfirm(matn, h => h && ok());
  if (window.confirm(matn)) ok();
}
