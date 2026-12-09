// Studiya: yozilgan mavzu → bankdagi eng yaqin mavzular; kazus matni savollar bankidan
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const c = vm.createContext({});
vm.runInContext(readFileSync(new URL('../dizayn/platforma-v6/yaqin.js', import.meta.url), 'utf8'), c);
const L = [
  'Jinoyat qonunchiligining vazifalari va prinsiplari',
  'Zaruriy mudofaa va oxirgi zarurat',
  'Jinoyatda ishtirokchilik',
  'Mulk huquqi va boshqa ashyoviy huquqlar',
  'Oʻzbekiston Respublikasi Konstitutsiyasining ustunligi',
].map((title, k) => ({ k, title }));
const top = q => c.yaqin3(q, L)[0]?.k;
assert.equal(top('zaruriy mudofaa chegarasi'), 1);
assert.equal(top('mudofaani oʻyin bilan mustahkamlash'), 1);
assert.equal(top("o'zbekiston konstitutsiyasi"), 4);
assert.equal(top('ishtirokchilar javobgarligi'), 2);
const J = [
  'Tashqi siyosat. Mudofaa asoslari',
  'Qilmishning jinoiyligini istisno qiluvchi holatlar',
  'Tamom bo‘lmagan jinoyat',
].map((title, k) => ({ k, title }));
assert.equal(c.yaqin3('zaruriy mudofaa', J)[0].k, 1);
assert.equal(c.yaqin3('Suiqasd', J)[0].k, 2);
assert.equal(top('qwerty'), undefined);
assert.equal(c.yaqin3('', L).length, 0);
assert.ok(c.yaqin3('jinoyat huquqi', L).length <= 3);
const uzun =
  'Qorovul J. E. tunda omborda temir quvur bilan qurollangan shaxsning hujumiga uchradi va unga ikki marta zarba berdi. Qilmishni qanday baholaysiz?';
assert.equal(c.yqKazus([{ q: 'Qisqa savol?' }, { q: uzun }]), uzun);
assert.equal(c.yqKazus([{ q: 'Qisqa savol?' }]), '');
console.log('yaqin: 11 tekshiruv o‘tdi');
