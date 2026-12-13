// S53: vazifa eslatmasi — bosqich (1 kun / 2 soat), tunda jim, xabar matni
import { bosqich, tunmi, matn } from '../src/eslatma.mjs';
const H = 3600e3;
let f = 0;
const ok = (c, m) => (c ? console.log('✅', m) : (f++, console.log('❌', m)));
const t = Date.UTC(2026, 11, 13, 7, 0); // 12:00 Toshkent
ok(bosqich(t + 30 * H, t) === null, '30 soat qoldi — hali eslatma yo‘q');
ok(bosqich(t + 23 * H, t) === 'd1', '23 soat — 1 kunlik eslatma');
ok(bosqich(t + 90 * 60e3, t) === 'h2', '1,5 soat — 2 soatlik eslatma');
ok(bosqich(t - 1, t) === null, 'muddat o‘tgan — eslatma yo‘q');
ok(!tunmi(t), 'kunduzi (12:00) yuboriladi');
ok(tunmi(Date.UTC(2026, 11, 13, 18, 0)), '23:00 Toshkent — jim');
ok(tunmi(Date.UTC(2026, 11, 13, 1, 0)), '06:00 Toshkent — jim');
ok(!tunmi(Date.UTC(2026, 11, 13, 3, 0)), '08:00 Toshkent — yuboriladi');
const m = matn({ title: 'Jinoyat <huquqi>', by: 'Ustoz A', nq: 10 }, 'h2');
ok(
  m.includes('2 soat') && m.includes('&lt;huquqi&gt;') && m.includes('10 ta savol'),
  'matn: 2 soat, HTML xavfsiz, savollar soni',
);
if (f) process.exit(1);
