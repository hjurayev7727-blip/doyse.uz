// 18.10.2026 (8-poll): DHN guruhiga bugungi e'lon (pin) + 19:50 eslatma + 20:00 da 20 savollik quiz (1–3 mavzu, 30 s, TOP-10).
// Ishga tushirish: node scripts/dhn-ev-bugun.mjs — admin parolini yashirin so'raydi, avval sinov (go yo'q), keyin «ha» deb yozilsa yuboradi.
import readline from 'node:readline';
const API = 'https://doyse.uz/api';
const TEXT = [
  'Assalomu alaykum, hurmatli talabalar.',
  '',
  'Bugun, 18-oktabr, soat 20:00 da guruhimizda «Davlat va huquq nazariyasi» fanidan 20 savollik quiz bo‘lib o‘tadi.',
  '',
  'Mavzular:',
  '1. Davlat va huquq nazariyasiga kirish',
  '2. Davlat va huquqning kelib chiqishi',
  '3. Davlat tushunchasi, belgilari, mohiyati va tiplari',
  '',
  'Har bir savolga 30 soniya beriladi. Savollar X.T. Odilqoriyev (2018) va Sh.A. Saydullayev (2021) darsliklari asosida tuzilgan. Quiz yakunida eng ko‘p to‘g‘ri va eng tez javob bergan o‘n nafar talaba e’lon qilinadi.',
  '',
  'Mavzularni takrorlab, o‘z vaqtida qatnashing. Bilimini muntazam sinab boradigan talaba imtihonga ishonch bilan kiradi.',
  '',
  'Ertadan boshlab dushanbadan jumagacha har kuni ertalab mavzu e’lon qilinadi, soat 21:00 da esa 10 savollik quiz o‘tkaziladi.',
].join('\n');
const REMIND =
  'Hurmatli talabalar, 10 daqiqadan so‘ng — soat 20:00 da «Davlat va huquq nazariyasi» fanidan 20 savollik quiz boshlanadi. Tayyor bo‘ling.';
const EV = {
  a: 'dhn.ev.set',
  ts: ['d01', 'd02', 'd03'],
  n: 20,
  top: 10,
  at: '20:00',
  remind: '19:50',
  text: TEXT,
  remind_text: REMIND,
  pin: 1,
};

const call = async o =>
  (
    await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain', Origin: 'https://doyse.uz' },
      body: JSON.stringify(o),
    })
  ).json();
function ask(q, hidden) {
  return new Promise(res => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    if (hidden)
      rl._writeToOutput = s => {
        if (s.includes(q)) process.stdout.write(s);
      }; // parol ekranda ko'rinmaydi
    rl.question(q, a => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      res(a.trim());
    });
  });
}
const pw = await ask('Admin paroli: ', true);
const L = await call({ a: 'login', pw });
if (!L.tok) {
  console.log('Kirish xatosi:', L.err || L);
  process.exit(1);
}
const dry = await call({ ...EV, tok: L.tok });
console.log('Sinov:', JSON.stringify(dry));
if (!dry.ok) process.exit(1);
console.log('\n--- E’lon ---\n' + TEXT + '\n\n--- 19:50 eslatma ---\n' + REMIND + '\n');
if ((await ask('Guruhga yuborilsinmi? (ha/yo‘q): ')).toLowerCase() !== 'ha') {
  console.log('Yuborilmadi.');
  process.exit(0);
}
const r = await call({ ...EV, tok: L.tok, go: 1 });
console.log(
  r.ok
    ? `✅ Yuborildi: xabar ${r.mid}, pin: ${r.pin ? 'ha' : 'yo‘q' + (r.pinErr ? ' (' + r.pinErr + ')' : '')}, ${r.n} savol, eslatma ${r.remind}, quiz ${r.at}`
    : 'Xato: ' + JSON.stringify(r),
);
