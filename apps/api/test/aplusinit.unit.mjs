// 13.12: web.login.init — A+ bot Mini App imzosi A+ worker orqali (aplusInit): sir, javob shakli, xatolar.
import { aplusInit } from '../src/sayt3.mjs';
let o = 0,
  y = 0;
const t = (nom, sh) => (sh ? o++ : (y++, console.error('✗', nom)));
const chaqiruvlar = [];
const env = (javob, holat = 200) => ({
  APLUS_SSO_SECRET: 's'.repeat(40),
  APLUS: {
    fetch: async (url, init) => (
      chaqiruvlar.push({ url, init }), new Response(JSON.stringify(javob), { status: holat })
    ),
  },
});
const r1 = await aplusInit({ env: env({ ok: true, user: { id: 777, first_name: 'Ali' } }) }, 'hash=x&user=1');
t('foydalanuvchi qaytadi', r1?.user?.id === 777);
t(
  'sir sarlavhada',
  chaqiruvlar[0].init.headers['x-doyse-secret'] === 's'.repeat(40) && chaqiruvlar[0].url.endsWith('/api/ichki/init'),
);
t('initData tanada', JSON.parse(chaqiruvlar[0].init.body).init === 'hash=x&user=1');
t('ok:false -> null', (await aplusInit({ env: env({ ok: false }) }, 'a')) === null);
t('403 -> null', (await aplusInit({ env: env({ ok: false }, 403) }, 'a')) === null);
t('yomon id -> null', (await aplusInit({ env: env({ ok: true, user: { id: -1 } }) }, 'a')) === null);
t("sir yo'q -> chaqirilmaydi", (await aplusInit({ env: { APLUS: env({}).APLUS } }, 'a')) === null);
t("binding yo'q -> null", (await aplusInit({ env: {} }, 'a')) === null);
t('juda uzun -> null', (await aplusInit({ env: env({ ok: true, user: { id: 1 } }) }, 'x'.repeat(5000))) === null);
const xato = {
  APLUS_SSO_SECRET: 's'.repeat(40),
  APLUS: {
    fetch: async () => {
      throw new Error('tarmoq');
    },
  },
};
t('tarmoq xatosi -> null', (await aplusInit({ env: xato }, 'a')) === null);
console.log(`aplusinit.unit: ${o} o'tdi, ${y} yiqildi`);
if (y) process.exit(1);
