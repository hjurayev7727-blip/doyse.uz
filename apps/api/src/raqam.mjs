// 15.12 (Sultan): savol va variantlarda so'z bilan yozilgan son raqamga o'tadi — «uch yil» → «3 yil» (lotin va kirill).
// Faqat ortidan o'lchov birligi kelsa; «birinchi», «bir necha», «bir xil» tegilmaydi. «...» ichidagi qonun iqtibosi ham o'zgarmaydi.
const A = "[‘’ʻʼ`']";
const BIR = [
  ['bir', 'бир'],
  ['ikki', 'икки'],
  ['uch', 'уч'],
  [`to${A}rt`, 'тўрт'],
  ['besh', 'беш'],
  ['olti', 'олти'],
  ['yetti', 'етти'],
  ['sakkiz', 'саккиз'],
  [`to${A}qqiz`, 'тўққиз'],
];
const ONLIK = [
  [`o${A}n`, 'ўн'],
  ['yigirma', 'йигирма'],
  [`o${A}ttiz`, 'ўттиз'],
  ['qirq', 'қирқ'],
  ['ellik', 'эллик'],
  ['oltmish', 'олтмиш'],
  ['yetmish', 'етмиш'],
  ['sakson', 'саксон'],
  [`to${A}qson`, 'тўқсон'],
];
const QIYMAT = [
  ...BIR.map((x, i) => [x, i + 1]),
  ...ONLIK.map((x, i) => [x, (i + 1) * 10]),
  [['yuz', 'юз'], 100],
  [['ming', 'минг'], 1000],
  [['million', 'миллион'], 1e6],
].map(([x, n]) => [new RegExp('^(?:' + x.join('|') + ')$', 'i'), n]);
const SOZ = '(?:' + [...BIR, ...ONLIK, ['yuz', 'юз'], ['ming', 'минг'], ['million', 'миллион']].flat().join('|') + ')';
const VAQT = 'yil|oy|kun|hafta|soat|daqiqa|soniya|sutka|йил|ой|кун|ҳафта|соат|дақиқа|сония|сутка';
const BIRLIK = `${VAQT}|marta|karra|baravar|barobar|foiz|yoshli|yosh|nafar|kishi|shaxs|modda|qism|band|so${A}m|марта|карра|баравар|баробар|фоиз|ёшли|ёш|нафар|киши|шахс|модда|қисм|банд|сўм`;
// birlikka qo'shiladigan qo'shimchalar: «yilgacha», «kunlik», «baravaridan» — «oyna», «taraf», «yoshlar» kabi boshqa so'zlar kirmaydi
const QOSH = '(?:lik|лик)?(?:i|si|и|си)?(?:ni|ning|ga|da|dan|gacha|dagi|ни|нинг|га|да|дан|гача|даги)?';
const SON = `${SOZ}(?:\\s+${SOZ})*`;
// oldida raqam («500 ming so‘m») yoki «har bir / hech bir» bo'lsa — tegilmaydi
const OLD =
  "(?<![\\p{L}\\p{N}‘’ʻʼ`'-])(?<!\\p{N}\\s)(?<!(?:necha|неча)\\s)(?<!(?:^|[^\\p{L}])(?:har|hech|yana|ҳар|ҳеч|яна)\\s(?=bir|бир))";
const OXIR = "(?![\\p{L}‘’ʻʼ`'])";
// «uch-besh yil», «ikki yoki uch yil», «uchdan besh yilgacha» — ikkala son ham o'tadi
const RE = new RegExp(
  `${OLD}(?:(${SON})(\\s*[-–—]\\s*|\\s+(?:yoki|ёки)\\s+|(?:dan|дан)\\s+))?(${SON})(\\s+)((?:${BIRLIK}|eng kam|bazaviy|BHM|энг кам|базавий|БҲМ|ta|та)${QOSH})${OXIR}`,
  'giu',
);
const TA = new RegExp(`${OLD}(${SON})(ta|та)(${QOSH})${OXIR}`, 'giu');
// 15.12: «bir martalik», «bir kunda», «ikki shaxs/kishi» — so'z bilan ravonroq o'qiladi
const SOZDA = { 1: /^(?:martalik|марталик|kunda$|кунда$)/i, 2: /^(?:shaxs|kishi|шахс|киши)/i };
const BIRGA = new RegExp(`^(?:${VAQT}|marta|foiz|baravar|марта|фоиз|баравар)${QOSH}$`, 'iu');

export function sonQiymat(s) {
  let jami = 0;
  let joriy = 0;
  let oldin = Infinity;
  for (const w of s.trim().split(/\s+/)) {
    const n = QIYMAT.find(([re]) => re.test(w))?.[1];
    if (!n) return null;
    if (n >= 1000) {
      jami += (joriy || 1) * n;
      joriy = 0;
      oldin = Infinity;
    } else if (n === 100) {
      if (joriy > 9) return null;
      joriy = (joriy || 1) * 100;
      oldin = 100;
    } else {
      if (n >= oldin || oldin < 10) return null; // «besh olti» — bitta son emas
      joriy += n;
      oldin = n >= 10 ? 10 : n;
    }
  }
  return jami + joriy;
}
// «besh million» — «5 million» bo'lib qoladi (nollar o'qilmaydi)
const yoz = n => (n >= 1e6 && n % 1e6 === 0 ? n / 1e6 + ' million' : yozSon(n));
const yozSon = n => String(n).replace(/\B(?=(\d{3})+$)/g, n >= 10000 ? ' ' : '');

const bolak = t =>
  t
    .replace(RE, (m, a, orta, b, bosh, birlik) => {
      const n = sonQiymat(b);
      const k = a ? sonQiymat(a) : 0;
      if (n == null || k == null || n === 1e6) return m;
      if (a && /^(?:dan|дан)/i.test(orta) && /^(?:qism|қисм)/i.test(birlik))
        return n < k ? n + '/' + k + bosh + birlik : m; // «uchdan ikki qismi» → «2/3 qismi»
      if (!a && n === 1 && (!BIRGA.test(birlik) || /^(?:kuni|куни)/i.test(birlik))) return m; // «bir kishi», «bir qismi», «bir kuni» — noaniq artikl, son emas
      if (!a && SOZDA[n]?.test(birlik)) return m;
      return (a ? yoz(k) + orta.replace(/^(dan|дан)/i, ' $1') : '') + yoz(n) + bosh + birlik;
    })
    .replace(TA, (m, b, ta, q) => {
      const n = sonQiymat(b);
      return n == null || n === 1 ? m : yoz(n) + ' ' + ta + q;
    });

/** Matndagi sonlarni raqamga o'tkazadi; «...» ichidagi iqtibos o'z holida qoladi. */
export const raqamla = t =>
  typeof t === 'string'
    ? t
        .split(/(«[^»]*»)/)
        .map((x, i) => (i % 2 ? x : bolak(x)))
        .join('')
    : t;
