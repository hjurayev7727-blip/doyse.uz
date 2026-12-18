// 17.12: «Siz sudyasiz» va «Qaror daraxti» — doska + telefonlar haqiqiy brauzerda (haqiqiy Worker, xotiradagi baza).
//   cd apps/api && N=6 CHIQ=/tmp/vosita node --import ./test/_cfstub.mjs ../sayt/test/seminar/vosita.mjs
import { tal, T, TEK, log, N, CHIQ, ochTelefon } from './dars.mjs';
import { oyna, brauzer, yop } from './srv.mjs';
const NOM = process.env.VOSITA || 'Siz sudyasiz';
const SET = process.env.SET || 'dhn-d13&tpl=dhn13';
const d = await oyna(await brauzer(), { w: 1280, h: 720, token: T, mobil: false, nom: 'doska', ip: '10.0.0.1' });
d.on('dialog', x => x.accept());
const nuq = new Set();
let n = 0;
const surat = async nom => {
  const k = String(++n).padStart(2, '0') + '-' + nom;
  await d.screenshot({ path: CHIQ + k + '.png' }).catch(() => {});
  for (const [q, x] of [['tel360', tal[2]], ['tel390', tal[1]]]) if (x?.p) await x.p.screenshot({ path: CHIQ + k + '-' + q + '.png' }).catch(() => {});
  for (const [w, p] of [['doska', d], ['tel360', tal[2]?.p], ['tel390', tal[1]?.p]]) if (p) for (const z of await p.evaluate(TEK).catch(() => [])) nuq.add(w + ' ' + z);
};
const faol = () => d.evaluate(() => document.querySelector('.ef-rel--faol b')?.textContent || '');
await d.och('/studiya/dars/yangi?set=' + SET, 3000);
await d.waitForURL(/dars\/(?!yangi)[a-z0-9]{8}$/, { timeout: 20000 });
await d.waitForTimeout(1200);
await d.locator('button:visible,a:visible').filter({ hasText: /^(Doskada boshlash|Boshlash)$/ }).first().click();
await d.waitForSelector('.ef-yoq__qr svg', { timeout: 20000 });
const kod = (await d.evaluate(() => document.querySelector('.ef-kod b')?.textContent || '')).replace(/\D/g, '');
log('PIN', kod);
await Promise.all(tal.slice(0, N).map(async (x, i) => { const p = await ochTelefon(0, x, i === 2 ? { w: 360, h: 740 } : {}); await p.och('/jonli/' + kod, 300); }));
await d.waitForTimeout(1500);
await surat('yoqlama');
for (let i = 0; i < 60 && !(await faol()).includes(NOM); i++) {
  await d.locator('button:visible').filter({ hasText: /^Keyingi (slayd|bo‘lim|bosqich)/ }).first().click({ timeout: 4000 }).catch(() => {});
  await d.waitForTimeout(700);
}
log('bosqich:', await faol());
await d.waitForTimeout(3500);
await surat('boshlandi');
// telefonlar ovoz beradi (har biri o'zi: birinchi ko'ringan variantga)
for (const x of tal.slice(0, N)) await x.p.evaluate(() => { const b = [...document.querySelectorAll('.jl-ovoz button:not(:disabled), .o-javoblar .o-jav:not(:disabled), .jl-daraxt button:not(:disabled)')]; b[Math.floor(Math.random() * b.length)]?.click(); }).catch(() => {});
await d.waitForTimeout(2500);
await surat('ovozdan-keyin');
for (let i = 0; i < 4; i++) {
  await d.locator('button:visible').filter({ hasText: /^(Natijani ko‘rsat|Yakunlash|Hukm|Keyingi|Davom)/ }).first().click({ timeout: 2500 }).catch(() => {});
  await d.waitForTimeout(1500);
  await surat('qadam' + i);
}
console.log('NUQSONLAR:', [...nuq]);
await yop();
process.exit(0);
