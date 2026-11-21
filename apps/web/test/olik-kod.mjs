// O'lik kod topuvchi (18.11, optimizatsiya): platforma.js bitta skript bo'lib yig'iladi (build_site.py tartibida),
// shuning uchun har V.<sahifa> va har global `function nom` ning faqat OXIRGI ta'rifi ishlaydi. Oldingi ta'rif o'lik, agar
// undan keyingi ta'rifgacha uni yuklanish paytida hech kim o'qimagan bo'lsa (masalan `var _old=V.x` o'rami — u tirik).
//   node apps/web/test/olik-kod.mjs            — ro'yxat
//   node apps/web/test/olik-kod.mjs --ochir    — o'lik ta'riflarni manba fayllardan o'chiradi
//   node apps/web/test/olik-kod.mjs --tekshir  — o'lik ta'rif bo'lsa 1 bilan chiqadi (darvoza uchun)
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { parse } from 'acorn';

const WEB = decodeURIComponent(new URL('..', import.meta.url).pathname),
  H = WEB + 'dizayn/platforma-v6/',
  Z = WEB + 'dizayn/';
const UI = WEB + '../../packages/ui/';
// Mini App ga alohida ham beriladigan fayllar — ularga tegilmaydi (build_site.py: oyin3core.js, doysecha.js, glass.js)
const TEGMA = /(^|\/)(oyin3core|oyin4art|oyin4g_[a-z]+|doysecha|glass)\.js$/;

function tartib() {
  // build_site.py dagi `js = [...]` qatoridan fayllar tartibi
  const py = readFileSync(H + 'build_site.py', 'utf8'),
    q = py.split('\n').find(l => l.startsWith('js = ['));
  const out = [Z + 'platforma-v4/v4.js']; // `js = [v4, ...` — v4 o'zgaruvchi, alohida o'qiladi
  for (const m of q.matchAll(
    /Z \/ '(platforma-v\d\/[\w-]+\.js)'|H \/ '([\w-]+\.js)'|H\.glob\('oyin4g_\*\.js'\)|f'mn\{i\}\.js'|packages\/ui' \/ '([\w-]+\.js)'/g,
  )) {
    if (m[1]) out.push(Z + m[1]);
    else if (m[2]) out.push(H + m[2]);
    else if (m[3]) out.push(UI + m[3]);
    else if (m[0].startsWith('H.glob'))
      readdirSync(H)
        .filter(f => /^oyin4g_.*\.js$/.test(f))
        .sort()
        .forEach(f => {
          out.push(H + f);
        });
    else if (m[0].startsWith("f'mn"))
      for (let i = 1; i < 5; i++) existsSync(H + `mn${i}.js`) && out.push(H + `mn${i}.js`);
  }
  if (!out[0]?.endsWith('platforma-v4/v4.js') || out.length < 60)
    throw new Error("build tartibi o'qilmadi: " + out.length);
  return [...new Set(out)];
}

// yuklanish paytida bajariladigan joy: funksiya ichi emas (lekin darhol chaqirilgan IIFE ichi — ha)
function walk(node, cb, lazy = false, parent = null) {
  if (!node || typeof node.type !== 'string') return;
  cb(node, lazy, parent);
  const fn = /Function/.test(node.type);
  const iife = fn && parent && parent.type === 'CallExpression' && parent.callee === node;
  for (const k in node) {
    if (k === 'type' || k === 'start' || k === 'end') continue;
    const v = node[k];
    const kl = lazy || (fn && !iife && k === 'body');
    if (Array.isArray(v))
      v.forEach(c => {
        walk(c, cb, kl, node);
      });
    else if (v && typeof v.type === 'string') walk(v, cb, kl, node);
  }
}
const vNom = n =>
  n?.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'V'
    ? !n.computed
      ? n.property.name
      : n.property.type === 'Literal'
        ? String(n.property.value)
        : '*'
    : null;

const fayllar = tartib(),
  voqealar = [],
  olikVar = [];
const HAMMA = fayllar.map(f => readFileSync(f, 'utf8')).join('\n');
const ishlatilmagan = nom =>
  (HAMMA.match(new RegExp('(?<![\\w$.])' + nom.replace(/\$/g, '\\$') + '(?![\\w$])', 'g')) || []).length <= 1; // {t:'def'|'read'|'fn', nom, fayl, s, e, shart, qator}
for (const f of fayllar) {
  const src = readFileSync(f, 'utf8');
  let ast;
  try {
    ast = parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true });
  } catch (e) {
    throw new Error(f + ': ' + e.message);
  }
  const qator = p => src.slice(0, p).split('\n').length;
  const ota = new Map();
  walk(ast, (n, l, p) => ota.set(n, p));
  const shartsiz = n => {
    for (let p = ota.get(n); p; p = ota.get(p)) {
      if (/^(If|Conditional|Logical|Switch|Try|For|While|DoWhile)/.test(p.type)) return false;
      if (p.type === 'Program') return true;
    }
    return true;
  };
  const bayonot = n => {
    let p = n;
    while (ota.get(p) && !['Program', 'BlockStatement'].includes(ota.get(p).type)) p = ota.get(p);
    return p;
  };
  walk(ast, (n, lazy, p) => {
    if (n.type === 'AssignmentExpression' && vNom(n.left)) {
      const st = bayonot(n),
        toza = st.type === 'ExpressionStatement' && st.expression === n && ota.get(st)?.type === 'Program';
      if (!lazy)
        voqealar.push({
          t: 'def',
          nom: vNom(n.left),
          fayl: f,
          s: st.start,
          e: st.end,
          butun: toza,
          shart: shartsiz(n),
          qator: qator(n.start),
          op: n.operator,
        });
    } else if (
      n.type === 'MemberExpression' &&
      vNom(n) &&
      !(p?.type === 'AssignmentExpression' && p.left === n && p.operator === '=')
    ) {
      // `const _x = V.home` — _x hech qayerda ishlatilmasa, bu o'qish hisoblanmaydi va bayonotning o'zi ham o'lik
      const vd = p?.type === 'VariableDeclarator' && p.init === n && p.id.type === 'Identifier' ? p : null;
      if (vd && ishlatilmagan(vd.id.name)) {
        const st = ota.get(vd);
        if (st.declarations.length === 1 && ota.get(st)?.type === 'Program' && !TEGMA.test(f))
          olikVar.push({ nom: vd.id.name, fayl: f, s: st.start, e: st.end, qator: qator(st.start) });
        return;
      }
      if (lazy) return;
      let nomlar = [vNom(n)];
      if (nomlar[0] === '*' && n.property.type === 'Identifier')
        // for (const k of ['sinf','seminar']) { const f = V[k] … } — faqat shu nomlar o'qiladi
        for (let q = ota.get(n); q; q = ota.get(q))
          if (q.type === 'ForOfStatement' && q.left.declarations?.[0]?.id?.name === n.property.name) {
            if (q.right.type === 'ArrayExpression' && q.right.elements.every(e => e?.type === 'Literal'))
              nomlar = q.right.elements.map(e => String(e.value));
            break;
          }
      for (const nom of nomlar) voqealar.push({ t: 'read', nom, fayl: f, qator: qator(n.start) });
    } else if (
      n.type === 'Identifier' &&
      n.name === 'V' &&
      !lazy &&
      p &&
      p.type !== 'MemberExpression' &&
      !(p.type === 'VariableDeclarator' && p.id === n)
    ) {
      voqealar.push({ t: 'read', nom: '*', fayl: f, qator: qator(n.start) }); // V butunligicha uzatildi — hammasi tirik deb hisoblaymiz
    } else if (n.type === 'FunctionDeclaration' && p?.type === 'Program') {
      voqealar.push({ t: 'fn', nom: n.id.name, fayl: f, s: n.start, e: n.end, qator: qator(n.start) });
    }
  });
}

const olik = [],
  joriy = new Map(); // nom -> {def, oqildi}
for (const v of voqealar) {
  if (v.t === 'read') {
    if (v.nom === '*')
      joriy.forEach(x => {
        x.oqildi = true;
      });
    else if (joriy.has(v.nom)) joriy.get(v.nom).oqildi = true;
    continue;
  }
  if (v.t === 'fn') continue;
  if (v.nom === '*') continue; // dinamik V[k]= — nomi noma'lum, hech narsani o'ldirmaydi
  const old = joriy.get(v.nom);
  if (old && !old.oqildi && v.shart && v.op === '=' && old.def.butun && old.def.shart && !TEGMA.test(old.def.fayl))
    olik.push({ ...old.def, kim: v });
  if (v.shart) joriy.set(v.nom, { def: v, oqildi: false });
}
// global funksiya takrori: oxirgisi g'olib (bitta skript, hoisting) — oldingilari o'lik
const fnOxir = new Map();
voqealar
  .filter(v => v.t === 'fn')
  .forEach(v => {
    fnOxir.set(v.nom, v);
  });
for (const v of voqealar.filter(v => v.t === 'fn'))
  if (fnOxir.get(v.nom) !== v && !TEGMA.test(v.fayl)) olik.push({ ...v, kim: fnOxir.get(v.nom) });

for (const v of olikVar) olik.push({ ...v, t: 'var', kim: v });
const rel = f => f.replace(WEB, 'apps/web/');
let jami = 0;
for (const o of olik) {
  jami += o.e - o.s;
  console.log(
    `${o.t === 'fn' ? 'function ' + o.nom : o.t === 'var' ? 'const ' + o.nom : 'V.' + o.nom}\t${rel(o.fayl)}:${o.qator}\t${o.e - o.s} B\t← bosgan: ${rel(o.kim.fayl)}:${o.kim.qator}`,
  );
}
console.log(`\n${olik.length} ta o'lik ta'rif, ${(jami / 1024).toFixed(1)} KB manba`);

// Yamoq o'lchovi: har V.<nom> necha marta yozilgan (o'ramlar bilan). Chegara faqat kamayadi: apps/web/test/qatlam-chegara.json
const yozuv = {};
voqealar
  .filter(v => v.t === 'def' && v.nom !== '*')
  .forEach(v => {
    yozuv[v.nom] = (yozuv[v.nom] || 0) + 1;
  });
const qatlam = Object.values(yozuv).reduce((a, b) => a + b - 1, 0); // birinchi ta'rifdan keyingi har yozuv — bitta yamoq
const CHEG = WEB + 'test/qatlam-chegara.json';
console.log(
  `yamoqlar (V.* qayta yozish): ${qatlam}; eng ko'p: ${Object.entries(yozuv)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k, n]) => k + '×' + n)
    .join(', ')}`,
);
const arg = process.argv[2];
if (arg === '--chegara') {
  writeFileSync(CHEG, JSON.stringify({ qatlam, sana: new Date().toISOString().slice(0, 10) }) + '\n');
  console.log('chegara yozildi:', qatlam);
}
if (arg === '--tekshir') {
  const c = existsSync(CHEG) ? JSON.parse(readFileSync(CHEG, 'utf8')).qatlam : Infinity;
  if (qatlam > c)
    console.log(`❌ yamoqlar ${qatlam} > chegara ${c}: yangi qatlam o'rniga mavjud V.* ta'rifini tahrirlang`);
  else if (qatlam < c)
    console.log(`(yamoqlar kamaydi: ${c} → ${qatlam}; chegarani tushiring: node apps/web/test/olik-kod.mjs --chegara)`);
  process.exit(olik.length || qatlam > c ? 1 : 0);
}
if (arg === '--ochir') {
  const fbo = new Map();
  olik.forEach(o => {
    (fbo.get(o.fayl) || fbo.set(o.fayl, []).get(o.fayl)).push(o);
  });
  for (const [f, L] of fbo) {
    let src = readFileSync(f, 'utf8');
    for (const o of L.sort((a, b) => b.s - a.s))
      src = src.slice(0, o.s) + src.slice(o.e).replace(/^;?[ \t]*(\/\/[^\n]*)?/, ''); // ortidan qolgan `;` va qator izohi ham
    writeFileSync(f, src);
  }
  console.log("o'chirildi:", fbo.size, 'fayldan');
}
