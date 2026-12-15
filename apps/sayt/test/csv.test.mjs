import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csvMatn } from '../src/core/csv.js';

test('CSV: BOM, ustun ajratkich, qo‘shtirnoq', () => {
  assert.equal(csvMatn([['Ism', 'Foiz'], ['O‘g‘iloy "Gul"', 95]]), '﻿"Ism";"Foiz"\r\n"O‘g‘iloy ""Gul""";"95"');
});
test('CSV: formula bo‘lib bajarilmaydi', () => {
  for (const x of ['=1+1', '+998', '-2', '@SUM(A1)', ' =1', '\t=1', '\r=1', '​=1']) assert.ok(csvMatn([[x]]).startsWith('﻿"\''), JSON.stringify(x));
  assert.equal(csvMatn([[-5, 'Ali-Vali']]), '﻿"-5";"Ali-Vali"');
});
