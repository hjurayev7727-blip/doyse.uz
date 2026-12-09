import assert from 'node:assert/strict';
await import('../src/index.mjs'); // aylanma importlar asosiy fayldan boshlansa to'g'ri tartiblanadi
const { bazaJavob } = await import('../src/sayt4.mjs');

assert.equal(bazaJavob('Zaruriy mudofaa chegarasi qayerda tugaydi?').m, 'JK 37-modda');
assert.equal(bazaJavob('JK 97-modda nima deydi').m, 'JK 97-modda');
assert.equal(bazaJavob('Mehnat kodeksi 97-modda'), null); // boshqa kodeks moddasi o'rniga JK matni chiqmasin
assert.equal(bazaJavob('Bugun ob-havo qanday'), null);
assert.equal(bazaJavob('Merosni qabul qilish muddati qancha'), null); // chala mos bank savoli javob bo'lmaydi
console.log('bazajavob ok');
