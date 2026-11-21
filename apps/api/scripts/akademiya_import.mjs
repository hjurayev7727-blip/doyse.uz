// Akademiya kontentini kv ga yuklash uchun SQL yasaydi va kurs rasmlarini site/akademiya/<kod>/ ga ko'chiradi.
//   node scripts/akademiya_import.mjs "<AKADEMIYA papka>" > $TMPDIR/ak.sql
//   npx wrangler d1 execute doyse --local --file $TMPDIR/ak.sql     (prod: --remote, faqat tasdiqdan keyin)
// Manba: akademiya-kurslar.json (katalog), _modullar/<kod>.json (reja), <kod>/m<N>.json (to'liq dars matni, bo'lsa).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = process.argv[2];
if (!dir) {
  console.error('papka kerak');
  process.exit(1);
}
const site = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site', 'akademiya');
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const rows = [];
const put = (k, v) =>
  rows.push(
    `INSERT INTO kv (k, v) VALUES ('${k}', '${JSON.stringify(v).replace(/'/g, "''")}') ON CONFLICT(k) DO UPDATE SET v = excluded.v;`,
  );

const lessonKeys = ['id', 'nom', 'daqiqa', 'tarif'];
const list = [];
for (const c of J(path.join(dir, 'akademiya-kurslar.json')).kurslar) {
  const full = path.join(dir, c.kod);
  const mFiles = fs.existsSync(full)
    ? fs
        .readdirSync(full)
        .filter(f => /^m\d+\.json$/.test(f))
        .sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10))
    : [];
  const plan = fs.existsSync(path.join(dir, '_modullar', c.kod + '.json'))
    ? J(path.join(dir, '_modullar', c.kod + '.json')).modullar
    : c.modullar || [];
  let modullar,
    yakuniy = null;
  if (mFiles.length) {
    modullar = mFiles.map(f => {
      const m = J(path.join(full, f));
      for (const d of m.darslar) {
        // 13.11: 1-moduldan keyingi dars rasmi statik papkaga chiqmaydi — dars bilan (ruxsatliga) beriladi
        const f = d.rasm?.fayl && path.join(full, 'rasm', d.rasm.fayl);
        const rasm = m.tartib > 1 && f && fs.existsSync(f) ? { ...d.rasm, svg: fs.readFileSync(f, 'utf8') } : d.rasm;
        put(`ak_l_${c.kod}_${d.id}`, { ...d, rasm, modul: m.tartib, tarif: m.tarif });
      }
      if (m.yakuniy_test) yakuniy = m.yakuniy_test;
      return {
        tartib: m.tartib,
        nom: m.nom,
        tarif: m.tarif,
        maqsad: m.maqsad,
        topshiriq: m.topshiriq,
        materiallar: m.materiallar,
        darslar: m.darslar.map(d => Object.fromEntries(lessonKeys.filter(k => d[k] != null).map(k => [k, d[k]]))),
      };
    });
    const src = path.join(full, 'rasm');
    if (fs.existsSync(src)) {
      fs.mkdirSync(path.join(site, c.kod), { recursive: true });
      const free = new Set(modullar.filter(m => m.tartib === 1).flatMap(m => m.darslar.map(d => d.id + '.svg')));
      for (const f of fs.readdirSync(src).filter(f => f.endsWith('.svg'))) {
        if (free.has(f)) fs.copyFileSync(path.join(src, f), path.join(site, c.kod, f));
        else fs.rmSync(path.join(site, c.kod, f), { force: true });
      }
    }
  } else {
    modullar = plan.map(m => ({ tartib: m.tartib, nom: m.nom, tarif: m.tarif, reja: m.darslar })); // to'liq matn hali yo'q — faqat dastur
  }
  const meta = {
    kod: c.kod,
    nom: c.nom_uz,
    nom_ru: c.nom_ru,
    nom_en: c.nom_en,
    yonalish: c.yonalish,
    turi: c.turi,
    davomiylik: c.davomiylik,
    tayyor: mFiles.length ? 1 : 0,
  };
  put(`ak_c_${c.kod}`, { ...meta, kapston: c.kapston || null, modullar, yakuniy_test: yakuniy });
  list.push({
    ...meta,
    modul: modullar.length,
    dars: mFiles.length ? modullar.reduce((n, m) => n + m.darslar.length, 0) : 0,
  });
}
put('ak_list', list);
process.stdout.write(rows.join('\n') + '\n');
console.error(
  `kv: ${rows.length} qator, katalog: ${list.length} kurs, to'liq: ${
    list
      .filter(x => x.tayyor)
      .map(x => x.kod)
      .join(', ') || '—'
  }`,
);
