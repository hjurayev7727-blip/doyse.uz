// To'g'ri javob bitta o'ringa yopishib qolmasin (14.11: bankda ~55% «A»): node --import ./test/_cfstub.mjs test/javob.unit.mjs
import { oyinGet, topics } from '../src/sayt.mjs';
import { FAN_DEF } from '../src/fan.mjs';
let pass = 0;
const fails = [];
const ok = (c, m, x) => (c ? pass++ : fails.push(`${m} :: ${JSON.stringify(x)?.slice(0, 200)}`));

for (const fan of Object.keys(FAN_DEF)) {
  const pos = [0, 0, 0, 0];
  let n = 0;
  // 15.11: kichik banklarda (mavzuda 4 test) 3 marta = ~60 namuna — 40% chegarasi tasodifan oshardi; ≥ 400 namunagacha takrorlanadi (55% «A» xatosi baribir ushlanadi)
  for (let r = 0; r < 60 && (r < 3 || n < 400); r++)
    for (const T of topics(fan)) {
      if (!T.mc?.length) continue;
      {
        const g = oyinGet(`${fan}-${T.t}-quiz`);
        for (const it of g?.items || []) {
          const src = T.mc.find(q => q.q === it.q && [...q.o].sort().join() === [...it.o].sort().join());
          ok(it.c >= 0 && it.o[it.c] === src.o[fan === 'jh' ? 0 : src.c], `${fan}: to'g'ri javob matni saqlangan`, it);
          if (it.o.length === 4) {
            pos[it.c]++;
            n++;
          }
        }
      }
    }
  if (n >= 40) ok(Math.max(...pos) / n < 0.4, `${fan}: bitta o'rin 40% dan kam`, { pos, n });
}
console.log(`javob: ${pass} o'tdi, ${fails.length} yiqildi`);
if (fails.length) {
  console.log(fails.slice(0, 10).join('\n'));
  process.exit(1);
}
