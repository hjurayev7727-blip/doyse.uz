// 16-poll (15): yuklama testi — N ta virtual foydalanuvchi sahifa + ommaviy API ni bir vaqtda so'raydi.
// Faqat lokal yoki staging: doyse.uz ga qarshi ishlamaydi (prod limitlari va xarajati).
// Ishga tushirish: node test/yuklama.mjs [baseUrl=http://localhost:8861] [foydalanuvchi=200] [soniya=20]
const [base = 'http://localhost:8861', users = '200', secs = '20'] = process.argv.slice(2);
if (/doyse\.uz/.test(base)) {
  console.error('Prodga qarshi yuklama testi taqiqlangan. Lokal yoki staging manzil bering.');
  process.exit(1);
}
const N = Number(users),
  END = Date.now() + Number(secs) * 1000;
const PATHS = ['/', '/api?action=stats', '/api?action=oyinlar', '/api?action=jonli'];
const lat = [],
  codes = {};
let fail = 0;
async function vu() {
  while (Date.now() < END) {
    const p = PATHS[Math.floor(Math.random() * PATHS.length)],
      t = performance.now();
    try {
      const r = await fetch(base + p);
      await r.arrayBuffer();
      codes[r.status] = (codes[r.status] || 0) + 1;
    } catch {
      fail++;
    }
    lat.push(performance.now() - t);
  }
}
const t0 = Date.now();
await Promise.all(Array.from({ length: N }, vu));
lat.sort((a, b) => a - b);
const q = x => Math.round(lat[Math.min(lat.length - 1, Math.floor(lat.length * x))] || 0);
console.log(
  `${N} foydalanuvchi, ${Math.round((Date.now() - t0) / 1000)} s: ${lat.length} so'rov (${Math.round(lat.length / ((Date.now() - t0) / 1000))}/s)`,
);
console.log(`kechikish p50 ${q(0.5)} ms · p95 ${q(0.95)} ms · p99 ${q(0.99)} ms · tarmoq xatosi ${fail}`);
console.log('javob kodlari:', codes);
