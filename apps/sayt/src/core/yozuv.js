// Lotin / Kirill (12.12 G14–G15): butun sayt matni avtomatik kirillga o'giriladi (menyu, tugma, savol, konspekt).
// Manba matnlar lotinda qoladi; ko'rsatishda DOM matn tugunlari o'giriladi va yangi qo'shilganlar MutationObserver bilan kuzatiladi.
const KALIT = 'dy_yozuv';
export const yozuv = () => (localStorage.getItem(KALIT) === 'kiril' ? 'kiril' : 'lotin');
export function yozuvQoy(v) {
  localStorage.setItem(KALIT, v === 'kiril' ? 'kiril' : 'lotin');
  location.reload();
}

const APO = "['‘’ʻʼ`]";
const QOIDA = [
  [new RegExp('O' + APO, 'g'), 'Ў'],
  [new RegExp('o' + APO, 'g'), 'ў'],
  [new RegExp('G' + APO, 'g'), 'Ғ'],
  [new RegExp('g' + APO, 'g'), 'ғ'],
  [/SH/g, 'Ш'], [/Sh/g, 'Ш'], [/sh/g, 'ш'],
  [/CH/g, 'Ч'], [/Ch/g, 'Ч'], [/ch/g, 'ч'],
  [/YO/g, 'Ё'], [/Yo/g, 'Ё'], [/yo/g, 'ё'],
  [/YU/g, 'Ю'], [/Yu/g, 'Ю'], [/yu/g, 'ю'],
  [/YA/g, 'Я'], [/Ya/g, 'Я'], [/ya/g, 'я'],
  [/(^|[^\p{L}])E/gu, '$1Э'], [/(^|[^\p{L}])e/gu, '$1э'],
  [new RegExp('(\\p{L})' + APO, 'gu'), '$1ъ'],
];
const LUGAT = { coin: 'коин', shop: 'шоп', online: 'онлайн', reyting: 'рейтинг', konspekt: 'конспект' };
const HARF = { a: 'а', b: 'б', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', c: 'с', w: 'в' };

/** Bitta satrni o'giradi. Havola, e-pochta, kod (raqam+lotin aralash) — tegilmaydi. */
export function kirill(s) {
  if (!s || !/[A-Za-z]/.test(s)) return s;
  return s.replace(/(https?:\/\/\S+|\S+@\S+|\b[A-Z0-9]{4,}\b|\b(?:Doyse|Telegram|Payme|Click|Premium|VIP|PDF|AI|QR|Google|Stars)\b)|([^\s]+)/g, (m, tegma, soz) => {
    if (tegma) return tegma;
    const lug = LUGAT[soz.toLowerCase().replace(/[^a-z]/g, '')];
    if (lug) return soz.replace(/[A-Za-z]+/, w => (w[0] === w[0].toUpperCase() ? lug[0].toUpperCase() + lug.slice(1) : lug));
    let t = soz;
    for (const [r, v] of QOIDA) t = t.replace(r, v);
    return t.replace(/[A-Za-z]/g, c => {
      const k = HARF[c.toLowerCase()];
      return k ? (c === c.toLowerCase() ? k : k.toUpperCase()) : c;
    });
  });
}

const TEGMA = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT']);
const asl = new WeakMap(); // tugun -> o'girilgan qiymat (qayta o'girmaslik uchun)
const ATR = ['placeholder', 'aria-label', 'title', 'alt'];

function tugun(n) {
  if (n.nodeType === 3) {
    const p = n.parentNode;
    if (!p || TEGMA.has(p.nodeName) || p.closest?.('[data-lotin],[contenteditable]')) return;
    if (asl.get(n) === n.data) return;
    const k = kirill(n.data);
    asl.set(n, k);
    if (k !== n.data) n.data = k;
    return;
  }
  if (n.nodeType !== 1 || TEGMA.has(n.nodeName) || n.matches('[data-lotin]')) return;
  for (const a of ATR) if (n.hasAttribute(a)) n.setAttribute(a, kirill(n.getAttribute(a)));
  if (n.nodeName === 'INPUT' && /^(button|submit)$/.test(n.type)) n.value = kirill(n.value);
  for (const c of n.childNodes) tugun(c);
}

export function yozuvBoshla() {
  if (yozuv() !== 'kiril') return;
  document.documentElement.lang = 'uz-Cyrl';
  const t = () => {
    const k = kirill(document.title);
    if (k !== document.title) document.title = k;
  };
  tugun(document.body);
  t();
  new MutationObserver(L => {
    for (const m of L) {
      if (m.type === 'characterData') tugun(m.target);
      else if (m.type === 'attributes') ATR.includes(m.attributeName) && m.target.getAttribute(m.attributeName) !== kirill(m.target.getAttribute(m.attributeName)) && tugun(m.target);
      else m.addedNodes.forEach(tugun);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
  new MutationObserver(t).observe(document.querySelector('title') || document.head, { childList: true, subtree: true, characterData: true });
}
