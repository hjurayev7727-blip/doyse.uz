// node quiz/baza/build.mjs → data/baza.json + src/baza_key.mjs
// 17.12 (Sultan: «bazani to'ldirgandan keyin o'yinlarga ula»): agentlar yozgan va tekshirgan yangi savol bazasi (format v1.3,
// manba/<fan>-<mavzu>.json) sayt formatiga o'giriladi. Worker hajmi (3 MiB) uchun fayl R2 da turadi (src/baza.mjs, FO kabi).
// BAZA[fan][t] = { mc: [{q,o,c:0,e,s}] (to'g'ri javob o[0] da — jh yo'llari shunga tayanadi), tn: [{q,o,c,e,s}],
//                  k: [{f,b,s}] (kartochkalar), qs: [jonli savollar, barcha turlar], kz: [kazuslar], sd: [sudya] }
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const D = fileURLToPath(new URL('./', import.meta.url));
const OUT = fileURLToPath(new URL('../../data/baza.json', import.meta.url));
const KEY = fileURLToPath(new URL('../../src/baza_key.mjs', import.meta.url));
// bazadagi fan_kodi → saytdagi fan kodi (src/fan.mjs FAN_DEF)
const FAN = { jh1: 'jh', jh: 'jh', dhn1: 'dhn', dhn: 'dhn', fh1: 'fh', fh: 'fh', kh: 'kh', mah1: 'mah', mah: 'mah' };
const TF = ['To‘g‘ri', 'Noto‘g‘ri'];
const cyr = s => /[Ѐ-ӿ]/.test(JSON.stringify(s));
const xato = [];

const BAZA = {};
const files = fs
  .readdirSync(D + 'manba')
  .filter(x => x.endsWith('.json'))
  .sort();
for (const n of files) {
  const d = JSON.parse(fs.readFileSync(D + 'manba/' + n, 'utf8'));
  const fan = FAN[d.fan_kodi],
    t = d.mavzu_id;
  if (!fan) {
    xato.push(n + ': fan_kodi noma’lum ' + d.fan_kodi);
    continue;
  }
  if (!/^[a-z]\d\d$/.test(t)) continue; // saytda yo'q mavzu (masalan kq1) — o'tkazib yuboriladi
  if (cyr(d)) xato.push(n + ': kirill harfi bor');
  const T = { name: d.mavzu, mc: [], tn: [], k: [], qs: [], kz: [], sd: [] };
  for (const x of d.savollar || []) {
    const s = x.asos || '';
    if (x.tur === 'test') {
      const ok = x.o?.length >= 2 && x.c >= 0 && x.c < x.o.length && new Set(x.o).size === x.o.length;
      if (!ok) {
        xato.push(n + ': ' + x.id + ' test shakli');
        continue;
      }
      T.mc.push({ q: x.q, o: [x.o[x.c], ...x.o.filter((_, i) => i !== x.c)], c: 0, e: x.e || '', s, id: x.id });
      T.qs.push({ tur: 'test', q: x.q, o: x.o, c: x.c, e: x.e || '', d: x.daraja });
    } else if (x.tur === 'tf') {
      T.tn.push({ q: x.q, o: TF, c: x.c ? 1 : 0, e: x.e || '', s, id: x.id });
      T.qs.push({ tur: 'tf', q: x.q, c: x.c ? 1 : 0, e: x.e || '', d: x.daraja });
    } else if (x.tur === 'yoz') T.qs.push({ tur: 'yoz', q: x.q, w: x.w, e: x.e || '', d: x.daraja });
    else if (x.tur === 'sl')
      T.qs.push({ tur: 'sl', q: x.q, mn: x.mn, mx: x.mx, v: x.v, tol: x.tol || 0, e: x.e || '', d: x.daraja });
    else if (x.tur === 'tr') T.qs.push({ tur: 'tr', q: x.q, o: x.o, e: x.e || '', d: x.daraja });
  }
  for (const c of d.kartochkalar || []) T.k.push({ f: c.atama, b: c.tarif, s: c.asos || '' });
  for (const m of d.moslash || []) for (const [f, b] of m.juftlar || []) T.k.push({ f, b, s: m.asos || '' });
  for (const k of d.kazuslar || [])
    T.kz.push({
      id: k.id,
      d: k.daraja,
      m: k.metod,
      txt: k.fabula,
      sv: k.savollar || [],
      irac: k.irac || {},
      dx: k.dastlabki_xulosa || '',
      bal: k.baholash || [],
      s: k.asos || '',
    });
  for (const s of d.sudya || [])
    T.sd.push({ id: s.id, txt: s.vaziyat, o: s.variantlar, c: s.c, e: s.izoh || '', s: s.asos || '' });
  const F = BAZA[fan] || (BAZA[fan] = {});
  if (F[t]) {
    // bir mavzuga 2 fayl — qo'shiladi
    for (const k of ['mc', 'tn', 'k', 'qs', 'kz', 'sd']) F[t][k].push(...T[k]);
  } else F[t] = T;
}
if (xato.length) {
  console.error(xato.join('\n'));
  process.exit(1);
}
const body = JSON.stringify(BAZA);
fs.writeFileSync(OUT, body);
const h = crypto.createHash('sha256').update(body).digest('hex').slice(0, 10);
fs.writeFileSync(
  KEY,
  `// Avtomatik: node quiz/baza/build.mjs — R2 dagi yangi savol bazasi fayli nomi (data/baza.json mazmuni xeshi)\nexport const BAZA_KEY = 'baza.${h}.json';\n`,
);
const sum = k =>
  Object.values(BAZA)
    .flatMap(F => Object.values(F))
    .reduce((a, T) => a + T[k].length, 0);
console.log(
  `baza: ${Object.values(BAZA).reduce((a, F) => a + Object.keys(F).length, 0)} mavzu, test ${sum('mc')}, tf ${sum('tn')}, jonli ${sum('qs')}, kartochka ${sum('k')}, kazus ${sum('kz')}, sudya ${sum('sd')}; ${(body.length / 1024).toFixed(0)} KiB`,
);
