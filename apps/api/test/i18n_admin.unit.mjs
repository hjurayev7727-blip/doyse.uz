// Bot matnlarini admin tahriri (serversiz): node --import ./test/_cfstub.mjs test/i18n_admin.unit.mjs
import { LANGS, botDefaults, botTextError, setBotTexts, t } from '../src/i18n.mjs';
let pass = 0;
const fails = [];
const ok = (c, m) => (c ? pass++ : fails.push(m));
const D = botDefaults();

// asl matnlarning hammasi tekshiruvdan o'tadi (aks holda «asl holiga» saqlab bo'lmasdi)
const bad = LANGS.flatMap(L =>
  Object.entries(D[L])
    .filter(([k, v]) => botTextError(L, k, v))
    .map(([k]) => `${L}.${k}: ${botTextError(L, k, D[L][k])}`),
);
ok(!bad.length, "asl matnlar validatsiyadan o'tadi: " + bad.slice(0, 5).join('; '));

// validatsiya
ok(botTextError('uz', 'done', '✅ {n} · {g} — tayyor') === null, "o'rinbosarlar joyi o'zgarsa ham bo'ladi");
ok(/o'rinbosar/.test(botTextError('uz', 'done', '✅ {n} — tayyor')), '{g} tushib qolsa — rad');
ok(/o'rinbosar/.test(botTextError('uz', 'done', '✅ {n} {g} {x}')), 'ortiqcha {x} — rad');
ok(/yopilmagan/.test(botTextError('uz', 'menu', '<b>Menyu')), 'yopilmagan teg — rad');
ok(/noto'g'ri/.test(botTextError('uz', 'menu', '<b><i>Menyu</b></i>')), "noto'g'ri tartib — rad");
ok(/ruxsat/.test(botTextError('uz', 'menu', '<script>x</script>')), 'begona teg — rad');
ok(/yolg'iz/.test(botTextError('uz', 'menu', '1 < 2')), "yolg'iz < — rad");
ok(botTextError('uz', 'menu', '<b>Menyu</b> <a href="https://doyse.uz">sayt</a>') === null, 'ruxsat etilgan teglar');
ok(
  botTextError('uz', 'yoq_kalit', 'x') === 'kalit' &&
    botTextError('uz', 'menu', '  ') === 'bosh' &&
    botTextError('uz', 'menu', 'x'.repeat(3501)) === 'uzun',
  "noma'lum kalit, bo'sh, uzun — rad",
);

// fallback va almashtirish
const asl = t('uz', 'menu');
setBotTexts({ uz: { menu: '📋 Yangi menyu' } });
ok(t('uz', 'menu') === '📋 Yangi menyu', 'tahrir qilingan matn ishlatiladi');
ok(t('ru', 'menu') === D.ru.menu, "boshqa til — o'z asl matni");
setBotTexts({ uz: { menu: '<b>buzuq', done: 'x {n}', yoq: 'z' }, ru: 'buzuq', en: null });
ok(
  t('uz', 'menu') === asl && t('uz', 'done', { n: 'A', g: '1' }) === D.uz.done.replace('{n}', 'A').replace('{g}', '1'),
  "buzuq qiymatlar — asl matn (kv qo'lda buzilgan bo'lsa ham)",
);
setBotTexts('json emas');
ok(t('uz', 'menu') === asl, 'kv obyekt emas — asl matn');
setBotTexts(null);
ok(t('uz', 'menu') === asl, "kv bo'sh — asl matn");
setBotTexts({ uz: { done: '✅ {n}! <b>{g}</b>' } });
ok(
  t('uz', 'done', { n: '<A>', g: '101' }) === '✅ &lt;A&gt;! <b>101</b>',
  'tahrirlangan matnda ham qiymatlar ekranlanadi',
);
setBotTexts(null);

// kesh: loadGroups bitta so'rovda groups + txt_bot; TTL ichida qayta so'rov yo'q
{
  const { Store } = await import('../src/store.mjs');
  const { loadGroups } = await import('../src/game.mjs');
  let n = 0;
  const kv = { groups: '["101"]', txt_bot: JSON.stringify({ uz: { menu: '📋 Kv menyu' } }) };
  const db = {
    prepare: q => ({
      bind: (...v) => ({
        all: async () => {
          n++;
          return { results: v.filter(k => kv[k]).map(k => ({ k, v: kv[k] })) };
        },
      }),
    }),
  };
  await loadGroups(new Store(db, {}, {}), true);
  ok(n === 1 && t('uz', 'menu') === '📋 Kv menyu', `bitta D1 so'rovi (${n}) va matn qo'llandi`);
  await loadGroups(new Store(db, {}, {}));
  await loadGroups(new Store(db, {}, {}));
  ok(n === 1, `TTL ichida yangi so'rov yo'q (${n})`);
  setBotTexts(null);
}
console.log(`i18n_admin.unit: ${pass} o'tdi, ${fails.length} yiqildi`);
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
