// Kunlik mukofot zanjiri (13.11): node --import ./test/_cfstub.mjs test/kb.unit.mjs
import assert from 'node:assert/strict';
import { kbStep, KB } from '../src/kb.mjs';
const D = '2026-11-13', Y = '2026-11-12';
assert.deepEqual(kbStep(null, D, Y), { n: 1, got: 0 });                       // birinchi marta
assert.deepEqual(kbStep({ kbd: Y, kbn: 3 }, D, Y), { n: 4, got: 0 });         // kecha olgan — davomi
assert.deepEqual(kbStep({ kbd: '2026-11-10', kbn: 5 }, D, Y), { n: 1, got: 0 });   // uzilgan — 1-kundan
assert.deepEqual(kbStep({ kbd: Y, kbn: 7 }, D, Y), { n: 1, got: 0 });         // 7-kundan keyin — yangi zanjir
assert.deepEqual(kbStep({ kbd: D, kbn: 2 }, D, Y), { n: 2, got: 1 });         // bugun olingan
assert.equal(KB.length, 7); assert.equal(KB[6], 7);
console.log('kb.unit: 6/6 OK');
