// K1–K8, K16–K17 (12.12, Sultan: «orqaga tugmasi yo'q, har safar tabni bosib boshidan kelish kerak»):
// har ichki sahifada ota bo'lim aniqlanadi; «Orqaga» — ilova ichida oldingi sahifa bo'lsa unga, aks holda ota bo'limga.
import { bor, moslash } from './router.js';

/** Bo'lim boshlari: bu yerda orqaga strelka chiqmaydi. */
// 17.12 (Sultan karta 4/13): O'yinlar — ichki sahifa («‹ Bosh», tabsiz)
const ILDIZ = new Set(['/', '/sertifikat', '/fanlar', '/dars', '/chat', '/kurslar', '/studiya', '/kabinet', '/hammasi', '/ustoz', '/aplus']);
/** K4: bo'lim ichidagi yonma-yon tablar — bir daraja, strelka yo'q. */
// P6 (12.12): Sertifikat tablari (Kitoblar ham) va Hamyon tablari (Do'kon, Bozor, Auksion...) — yonma-yon, strelka yo'q.
// 17.12 (Sultan karta): Coin sahifalari — ichki sahifa (orqaga strelka, telefonda pastki tab yo'q)
const YONMA = /^\/(sertifikat\/(qonunlar|testlar|natija|kitoblar|darsliklar)|dars\/(notes|reyting|guruh))\/?$/;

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
  // P55: darslik testi — orqaga o'sha darslikka
  [/^\/dars\/urinish\//, (m, q) => (/^darslik-(\d+)-/.test(q.get('d') || '') ? '/sertifikat/darslik/' + /^darslik-(\d+)-/.exec(q.get('d'))[1] : '/dars')],
  [/^\/dars\//, () => '/dars'],
  [/^\/kurslar\/([^/]+)\/(dars|test)/, m => '/kurslar/' + m[1]],
  [/^\/studiya\/(dars|natija)\//, () => '/studiya?tab=mening'],
  [/^\/studiya\/(oyin|yarat)/, () => '/studiya'],
  [/^\/studiya\//, () => '/studiya'],
  [/^\/(oyin|duel|musobaqa|kartochka|kazus|u)(\/|$)/, () => '/oyinlar'],
  [/^\/(notes|dosye)(\/|$)/, () => '/fanlar'],
  [/^\/ustoz\/aplus\//, () => '/dars'], // S45 (12.12): guruh sahifasi Dars ichida
  [/^\/(ustoz\/|sinf\/)/, () => '/ustoz'],
  [/^\/chat\/.+/, () => '/chat'],
  [/^\/(kabinet|coin)\/.+/, m => '/' + m[1]],
];

export function ota(path, q = new URLSearchParams(location.search)) {
  // 17.12 (Sultan karta): Studio ichki bo'limlari (Ishlarim, Kutubxona, Yangi dars) — tepada bitta «‹ Studio»
  if (/^\/studiya\/?$/.test(path) && (q.get('tab') || q.get('tur'))) return '/studiya';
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

const NOM = { '/sertifikat/darslik/8': '8-sinf darsligi', '/sertifikat/darslik/9': '9-sinf darsligi', '/sertifikat/darslik/10': '10-sinf darsligi', '/sertifikat/darslik/11': '11-sinf darsligi', '/sertifikat/qonun': 'Qonun', '/sertifikat/oyin-tanla': "O'yin tanlash", '/': 'Bosh sahifa', '/sertifikat': 'Sertifikat', '/sertifikat/qonunlar': 'Qonunlar', '/fanlar': 'Fanlar', '/dars': 'Dars', '/chat': 'Chat', '/oyinlar': "O'yinlar", '/kurslar': 'Kurslar', '/studiya': 'Studio', '/studiya/darslar': 'Darslarim', '/kabinet': 'Profil', '/coin': 'Doyse coin', '/ustoz': 'Ustoz kabineti', '/duel': 'Duel', '/kod': 'Kod', '/qidiruv': 'Qidiruv', '/yordam': 'Yordam', '/tariflar': 'Tariflar', '/notes': 'Konspektlar', '/dosye': 'Dosye', '/kazus': 'Kazuslar', '/musobaqa': 'Musobaqa', '/kartochka': 'Kartochkalar', '/studiya/yarat': 'Yaratish', '/studiya/natija': 'Natijalar', '/kabinet/natijalar': 'Natijalar', '/kabinet/vazifalar': 'Vazifalar', '/sertifikat/giper': 'GIPER', '/coin/yuborish': 'Yuborish' };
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
// Q24 (12.12): yozuv hech qachon umumiy «Orqaga» emas — qaytiladigan sahifa nomi (topilmasa — bo'limi nomi)
export const otaNomi = p => {
  const y = p.split('?')[0];
  return NOM[y] || NOMLAR[p] || NOMLAR[y] || NOM['/' + (y.split('/')[1] || '')] || 'Bosh sahifa';
};

/** Ilova ichida nechta qadam yurilgan (history.state.dy) — 0 bo'lsa tashqi havoladan kirilgan. */
export const ichkiQadam = () => history.state?.dy || 0;

/** K2: oldingi ochilgan sahifaga; tashqi havola orqali kirilgan bo'lsa — ota bo'limga. */
export function orqagaQayt() {
  if (ichkiQadam() > 0) return history.back();
  const o = ota(location.pathname);
  bor(o || '/', { almashtir: true });
}

/** K8 + P52 (12.12): test yoki o'yin o'rtasida chiqishdan oldin so'rash — bitta oyna: «Davom etish» (asosiy, sariq), «Chiqish» (kulrang). */
export function chiqishSora(ok, { sarlavha = 'Testdan chiqasizmi?', matn = 'Shu urinish yakunlanmaydi.' } = {}) {
  document.querySelector('dialog.chiqish-oyna')?.remove();
  const d = document.createElement('dialog');
  d.className = 'chiqish-oyna imt-tasdiq';
  d.setAttribute('aria-label', sarlavha);
  const t = (cls, txt, f) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + cls;
    b.textContent = txt;
    b.onclick = f;
    return b;
  };
  const h2 = document.createElement('h2');
  h2.className = 'h3';
  h2.textContent = sarlavha;
  const p = document.createElement('p');
  p.textContent = matn;
  const amal = document.createElement('div');
  amal.className = 'imt-tasdiq__amal';
  amal.append(t('btn--kulrang', 'Chiqish', () => (d.close(), d.remove(), ok())), t('btn--sariq', 'Davom etish', () => (d.close(), d.remove())));
  d.append(h2, p, amal);
  d.addEventListener('cancel', () => d.remove());
  document.body.append(d);
  d.showModal();
  amal.lastChild.focus();
}
