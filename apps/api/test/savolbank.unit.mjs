// S37 (12.12): savol bankini avtomatik tekshirish — har relizda. Yiqitadi: to'g'ri javob indeksi yo'q, bo'sh savol/variant,
// 2 tadan kam variant. Takror variantlar — ogohlantirish (soni chiqadi, yiqitmaydi; «Xato bor» tugmasi bilan yig'iladi).
import { topics } from '../src/sayt.mjs';
import { FAN_DEF } from '../src/fan.mjs';

let n = 0;
const xato = [];
let takror = 0;
for (const fan of Object.keys(FAN_DEF)) {
  for (const T of topics(fan)) {
    for (const q of T.mc || []) {
      n++;
      const o = q.o || [];
      const c = fan === 'jh' ? 0 : q.c;
      const joy = fan + '/' + T.t + ': ' + String(q.q || '').slice(0, 50);
      if (!String(q.q || '').trim()) xato.push('bo‘sh savol ' + joy);
      if (o.length < 2) xato.push('variant kam ' + joy);
      if (!(c >= 0 && c < o.length)) xato.push('to‘g‘ri javob yo‘q ' + joy);
      if (o.some(x => !String(x ?? '').trim())) xato.push('bo‘sh variant ' + joy);
      if (new Set(o.map(x => String(x).trim().toLowerCase())).size !== o.length) takror++;
    }
  }
}
if (n < 1000) xato.push('bank juda kichik: ' + n);
if (xato.length) {
  console.error(xato.slice(0, 20).join('\n'));
  console.error(`savolbank: ${xato.length} ta xato (${n} savol)`);
  process.exit(1);
}
console.log(`savolbank: ${n} savol tekshirildi, 0 xato, ${takror} ta takror variantli (ogohlantirish)`);
