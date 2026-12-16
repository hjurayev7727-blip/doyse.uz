// 16.12: lex.uz moddasini o'qish — AI savollari aynan shu matndan tuziladi (sayt4.mjs «aiSavol»).
// Foydalanuvchi bergan manzil hech qachon to'g'ridan-to'g'ri ochilmaydi: undan faqat hujjat raqami olinadi (SSRF himoyasi).
const HOST = ['lex.uz', 'www.lex.uz'];
const MAX = 9e6, // eng katta kodeks sahifasi ~4 MB
  MATN = 12000;
// Nomi bilan tanlanadigan hujjatlar (lotin tahriri). FK ikki qism: 386-moddadan boshlab ikkinchisi.
export const QONUN = {
  konst: ['Konstitutsiya', '-6445145'],
  jk: ['JK', '-111453'],
  jpk: ['JPK', '-111460'],
  fk: ['FK', '-111189'],
  mk: ['MK', '-6257288'],
  ok: ['OK', '-104720'],
  mjtk: ['MJtK', '-97664'],
  msiyk: ['MSIYK', '-3527353'],
  saylov: ['Saylov kodeksi', '-4386848'],
};
const FK2 = '-180552';

/** lex.uz havolasi → hujjat raqami; boshqa host, port, login yoki yo'l — null. */
export function lexId(v) {
  let u;
  try {
    const s = String(v || '').trim();
    u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
  } catch {
    return null;
  }
  if (!HOST.includes(u.hostname) || u.port || u.username || u.password) return null;
  return /^\/(?:(?:uz|ru|en)\/)?(?:docs|acts)\/(-?\d{1,9})\/?$/.exec(u.pathname)?.[1] || null;
}
/** «97», «22¹», «22-1», «97-modda» → [97, 22^1]; noto'g'ri — ''. */
export function moddaRaqam(v) {
  const s = String(v || '')
    .replace(/[⁰¹²³⁴-⁹]+/g, m => '^' + [...m].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''))
    .replace(/\s|-?\s*(modda|модда).*$/gi, '');
  const m = /^(\d{1,4})(?:[-^](\d{1,2}))?$/.exec(s);
  return m ? m[1] + (m[2] ? '^' + m[2] : '') : '';
}
const BELGI = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  laquo: '«',
  raquo: '»',
  ndash: '–',
  mdash: '—',
};
const kod = n => (n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ' ');
const matnga = s =>
  s
    .replace(/<sup>\s*(\d+)\s*<\/sup>/gi, '^$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, n) => kod(parseInt(n, 16)))
    .replace(/&#(\d{1,7});/g, (_, n) => kod(Number(n)))
    .replace(/&([a-z]+);/gi, (_, n) => BELGI[n.toLowerCase()] ?? ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Hujjat sahifasidan bitta modda: { nom, matn } yoki null. Sahifa skriptlari, izohlar va menyular olinmaydi. */
export function moddaOl(html, raqam) {
  const bolak = html.split(/(?=<div class="[A-Z_0-9]+ lx_)/).slice(1),
    tana = x => matnga(/<div name="-?\d+"[^>]*>([\s\S]*)$/.exec(x)?.[1] || ''),
    turi = x => /^<div class="([A-Z_0-9]+)/.exec(x)[1];
  const i = bolak.findIndex(x => {
    if (turi(x) !== 'CLAUSE_DEFAULT') return false;
    const m = /^(?:Статья\s+)?(\d+)\s*(?:\^(\d+))?/i.exec(tana(x));
    return !!m && m[1] + (m[2] ? '^' + m[2] : '') === raqam;
  });
  if (i < 0) return null;
  const L = [tana(bolak[i])];
  for (const x of bolak.slice(i + 1)) {
    const t = turi(x);
    if (t === 'CLAUSE_DEFAULT' || t.startsWith('TEXT_HEADER')) break;
    if (t === 'ACT_TEXT' || t.startsWith('TABLE')) L.push(tana(x));
  }
  const matn = L.filter(Boolean).join('\n').slice(0, MATN);
  return { nom: matnga(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] || '').slice(0, 160), matn };
}
async function sahifa(id) {
  let url = 'https://lex.uz/docs/' + id;
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, {
      redirect: 'manual', // yo'naltirish ham faqat lex.uz hujjatiga
      signal: AbortSignal.timeout(20000),
      headers: { Accept: 'text/html' },
      cf: { cacheTtl: 86400, cacheEverything: true },
    });
    if (r.status >= 300 && r.status < 400) {
      const n = new URL(r.headers.get('Location') || '', url);
      if (!lexId(n.href)) return null;
      url = 'https://lex.uz' + n.pathname;
      continue;
    }
    if (!r.ok || !r.body) return null;
    const d = new TextDecoder(),
      o = r.body.getReader();
    let s = '',
      hajm = 0;
    for (let x = await o.read(); !x.done; x = await o.read()) {
      hajm += x.value.byteLength;
      if (hajm > MAX) return (await o.cancel(), null);
      s += d.decode(x.value, { stream: true });
    }
    return s;
  }
  return null;
}
/** { havola } yoki { qonun } + { modda } → { matn, manba: 'FK 985-modda', url } yoki { err: 'havola' | 'modda' | 'lex' }. */
export async function lexModda(b) {
  const raqam = moddaRaqam(b.modda),
    q = Object.hasOwn(QONUN, b.qonun) ? QONUN[b.qonun] : null,
    id = q ? (b.qonun === 'fk' && parseInt(raqam, 10) > 385 ? FK2 : q[1]) : lexId(b.havola);
  if (!id) return { err: 'havola' };
  if (!raqam) return { err: 'modda' };
  let html = null;
  try {
    html = await sahifa(id);
  } catch {
    // tarmoq yoki vaqt tugashi — pastda 'lex'
  }
  if (!html) return { err: 'lex' };
  const m = moddaOl(html, raqam);
  if (!m || m.matn.length < 40) return { err: 'modda' };
  const nom = q?.[0] || Object.values(QONUN).find(x => x[1] === id)?.[0] || (id === FK2 ? 'FK' : m.nom);
  const quyruq = ' ' + raqam.replace(/\^(\d+)/, (_, n) => [...n].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')) + '-modda';
  return { matn: m.matn, manba: nom.slice(0, 60 - quyruq.length).trim() + quyruq, url: 'https://lex.uz/docs/' + id };
}
