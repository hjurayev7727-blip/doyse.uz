// 16.12: odobsiz so'z filtri (ism, laqab, so'z buluti) — o'zbekcha lotin/kirill, ruscha, inglizcha, leet yozuvi.
// Hamma yozuv bitta lotin shakliga keltiriladi va SO'Z BOSHIDAN tekshiriladi: ichidan qidirish Sikandar, Себастьян kabi ismlarni ushlab qolardi.
// biome-ignore format: alifbo jadvali
const KIR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
  ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h', і: 'i',
};
const LEET = {
  0: 'o',
  3: 'e',
  4: 'a',
  5: 's',
  6: 'b',
  7: 't',
  8: 'b',
  9: 'q',
  '@': 'a',
  $: 's',
  '!': 'i',
  '|': 'i',
  '€': 'e',
};

// Ma'nosi bitta ildizlar — so'z ichida ham (na-, po- kabi old qo'shimchalar bilan)
const ICHIDA = /[qk]ot[ao][qkg]|g[ao]ndon|pizd|d[ao]lb[ao]y?[eo]b|onangni(si|ami|ski)/;
// Faqat so'z boshidan
const BOSH = [
  'jala[bp]', // «jalb» va «жалоба» emas
  'sik(ay|am(an)?|ish(am(an)?|di|gan)?|aman|il(di|gan)|tir(gin|ib|aman)?|di[mk]?|ti[mk]?|ib|vor[a-z]*|moq|gan)?$', // «Sikandar», «sikl» emas
  'aming(ni|ga)',
  '[ao]mji[qg]',
  'koting(ni|ga)',
  '[hx]arom(i|zoda)(lar)?$', // «harom» — huquqda ham uchraydigan so'z
  'fo[hx]isha(lar)?$', // «fohishaxona» — modda nomi
  'manjalaq',
  '[qk]anji[qg]',
  'a[hx]moq$',
  '(na|po|o|a|ni)?xu(y|i|yo|yu|ya|yna|ynya|ylo|yovi[a-z]*|yov[a-z]*|yev[a-z]*|yes[a-z]*|e[vsl][a-z]*|ylan)$',
  'hu[yi]$',
  'bl(ya|ia)(d|t|di|dina)?$',
  '(za|na|u|ot|po|pro|do|vi|raz|pere)?[yi]?(e|yo)b(a(t|l|n|sh)|uch|lan|lo$|net|nut)([^a-z]|[a-z]{0,6}$)',
  '(s[uy]|c[uy])[kc][aiu]$',
  'such(ka|ara)$',
  'pid[aoe]?r(as|$|[ai]$)',
  'm[uy]da[kc](i|a|lar)?$',
  'zalup',
  'shly?u[xh]',
  'g[ao]vno',
  'jop[aiu]$',
  'lo[xh]$',
  'chmo',
  'porn(o|uxa)?$',
  'seks[iy]?$',
  'sex[iy]?$',
  'f[uc][ck]+(er|ing|you)?$',
  'bitch',
  'shit$',
  'nig[ae]$',
];
const BOSHIDA = new RegExp('^(' + BOSH.join('|') + ')');

const lotin = (s, leet) => {
  let o = '';
  for (const c of s) o += KIR[c] ?? leet[c] ?? c;
  return o.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1'); // «xxxуууй» ham ushlansin
};
/** true — toza; false — odobsiz so'z bor. */
export function sozFiltr(matn) {
  const s = String(matn ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{Cf}\p{M}‘’ʻʼ'`´]/gu, '');
  const bolak = s.split(/\s+/).filter(Boolean);
  const soz = new Set();
  for (const b of bolak) {
    soz.add(b); // «qo_toq», «х.у.й» — belgilarsiz
    for (const x of b.split(/[^\p{L}\p{N}@$!|€]+/u)) if (x) soz.add(x);
  }
  // «s i k t i r» — bittalab yozilgan harflar ham bitta so'z
  for (const m of s.matchAll(/(?<![\p{L}\p{N}])[\p{L}\p{N}@$!](?:[\s._*-]+[\p{L}\p{N}@$!](?![\p{L}\p{N}])){2,}/gu))
    soz.add(m[0].replace(/[\s._*-]+/g, ''));
  for (const x of soz)
    for (const L of [LEET, { ...LEET, 1: 'i' }, { ...LEET, 1: 'l', 3: 'z', 4: 'ch' }]) {
      const l = lotin(x, L);
      if (l.length > 1 && (ICHIDA.test(l) || BOSHIDA.test(l))) return false;
    }
  return true;
}
