// Savol banklarida so'z bilan yozilgan sonlarni raqamga o'tkazish (15.12). node scripts/raqamla.mjs [--yoz] [--hisobot fayl]
// Standart — quruq yurish: hech narsa yozilmaydi, farqlar chiqadi. Fayl formati saqlanadi (faqat satrlar almashadi).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { raqamla } from '../src/raqam.mjs';

const ILDIZ = fileURLToPath(new URL('..', import.meta.url));
const ichi = d =>
  readdirSync(d, { withFileTypes: true }).flatMap(x => (x.isDirectory() ? ichi(join(d, x.name)) : [join(d, x.name)]));
export const fayllar = () => [
  ...readdirSync(join(ILDIZ, 'src'))
    .filter(f => /(_data|^data|^data_\w+)\.mjs$/.test(f))
    .map(f => join(ILDIZ, 'src', f)),
  join(ILDIZ, 'data/fanoyin.json'),
  ...ichi(join(ILDIZ, 'quiz')).filter(f => f.endsWith('.json')),
];

/** Matndagi barcha { … } va [ … ] larni o'qiydi; satrlar o'rni (boshi, oxiri) saqlanadi. */
function oqi(s) {
  const T =
    /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}[\]:,]|[^\s{}[\]:,"'`]+/g;
  const ildiz = [];
  const st = [{ tur: '[', el: ildiz, key: null }];
  let m;
  let oldin = null;
  while ((m = T.exec(s))) {
    const x = m[0];
    const u = st[st.length - 1];
    if (x.startsWith('//') || x.startsWith('/*')) continue;
    if (x === '{' || x === '[') {
      const n = { tur: x, el: x === '[' ? [] : {}, key: null };
      qosh(u, n);
      st.push(n);
    } else if (x === '}' || x === ']') {
      if (st.length > 1) st.pop();
    } else if (x === ':') {
      if (u.tur === '{') u.key = oldin?.replace(/^["']|["']$/g, '');
    } else if (x === ',') u.key = null;
    else if (u.tur === '[' || u.key != null) qosh(u, { tur: 's', matn: x, i: m.index });
    oldin = x;
  }
  return ildiz;
}
function qosh(u, n) {
  if (u.tur === '[') u.el.push(n);
  else if (u.key != null) u.el[u.key] ??= n;
}
const satr = n => n?.tur === 's' && n.matn[0] === '"';

/** Savol obyektlari: matn (q/t/stem) va variantlar (o/options). Izoh va qonun matni kirmaydi. */
function savollar(n, f) {
  if (n.tur === 's') return;
  if (n.tur === '{') {
    const e = n.el;
    const o = e.o || e.options;
    const bor = o?.tur === '[' && o.el.length > 1 && o.el.every(satr);
    const matn = [e.q, e.stem, e.savol, e.t].find(satr);
    if (matn && (bor || e.c || e.k)) f([matn, ...(bor ? o.el : [])]);
  }
  for (const x of Object.values(n.el)) savollar(x, f);
}

export function tekshir(matn) {
  const L = [];
  for (const n of oqi(matn))
    savollar(n, S => {
      const Y = S.map(x => {
        const eski = JSON.parse(x.matn);
        return { i: x.i, uz: x.matn.length, eski, yangi: raqamla(eski) };
      });
      const v = Y.slice(1);
      // variantlar bir xil bo'lib qolsa — savol butunlay qoldiriladi
      if (new Set(v.map(x => x.eski)).size === v.length && new Set(v.map(x => x.yangi)).size < v.length) return;
      L.push(...Y.filter(x => x.yangi !== x.eski));
    });
  return [...new Map(L.map(x => [x.i, x])).values()].sort((a, b) => a.i - b.i);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const yozilsin = process.argv.includes('--yoz');
  const his = [];
  let jami = 0;
  for (const f of fayllar()) {
    const s = readFileSync(f, 'utf8');
    const L = tekshir(s);
    if (!L.length) continue;
    jami += L.length;
    his.push(`\n=== ${relative(ILDIZ, f)} — ${L.length} ta`, ...L.map(x => `- ${x.eski}\n+ ${x.yangi}`));
    if (yozilsin) {
      let y = '';
      let p = 0;
      for (const x of L) {
        y += s.slice(p, x.i) + JSON.stringify(x.yangi);
        p = x.i + x.uz;
      }
      writeFileSync(f, y + s.slice(p));
    }
  }
  const r = process.argv.indexOf('--hisobot');
  if (r > 0) writeFileSync(process.argv[r + 1], `Jami ${jami} ta matn o'zgaradi\n` + his.join('\n') + '\n');
  console.log(`${yozilsin ? 'Yozildi' : 'Quruq yurish'}: ${jami} ta matn`);
}
