// Playwright o'rami (18.11): testlar tugagach ham worker'lar yopilmay, jarayon cheksiz osilib qolardi (sababi aniqlanmadi).
// Har testning OXIRGI holatini (✓ / ✘, qayta urinish bilan) kuzatadi; hammasi yakunlansa va 15 s ichida chiqmasa — to'xtatadi.
// Chiqish kodi: hamma test oxirgi urinishda o'tgan bo'lsa 0, aks holda 1. Yiqilganlar ro'yxati oxirida chiqadi.
import { spawn } from 'node:child_process';

const dir = decodeURIComponent(new URL('.', import.meta.url).pathname);
const p = spawn('npx', ['playwright', 'test', '-c', dir + 'playwright.config.mjs', ...process.argv.slice(2)], {
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true,
}); // o'z jarayon guruhi: to'xtatganda server.mjs va worker'lar ham ketadi
let jami = 0,
  buf = '',
  tugadi = null,
  oxirgi = Date.now();
// qo'riqchi: 4 daqiqa yangi natija yo'q (Chrome o'lgan, worker kutib qolgan) — aniq xato bilan to'xtaymiz, 25 daqiqa osilmaymiz
const qor = setInterval(() => {
  if (jami && Date.now() - oxirgi > 240_000) {
    console.log(`(4 daqiqa yangi natija yo'q — brauzer o'lgan bo'lishi mumkin; to'xtatildi)`);
    clearInterval(qor);
    yakun(true);
  }
}, 10_000);
const holat = new Map(); // test nomi -> oxirgi holat
const qator = s => {
  process.stdout.write(s + '\n');
  const n = s.match(/Running (\d+) tests? using/);
  if (n) jami = +n[1];
  const m = s.match(/^\s*([✓✘])\s+\d+ .*› (\S+)/);
  if (!m) return;
  holat.set(m[2], m[1]);
  oxirgi = Date.now();
  if (jami && holat.size >= jami && !tugadi) tugadi = setTimeout(() => yakun(true), 15_000);
};
const oqi = d => {
  buf += d;
  const L = buf.split('\n');
  buf = L.pop();
  L.forEach(qator);
};
p.stdout.on('data', oqi);
p.stderr.on('data', oqi);
function yakun(osildi) {
  const bad = [...holat].filter(([, h]) => h === '✘').map(([n]) => n);
  if (osildi) {
    console.log(`(Playwright tugagach osilib qoldi — to'xtatildi; ${holat.size}/${jami} test yakunlangan)`);
    try {
      process.kill(-p.pid, 'SIGKILL');
    } catch {
      p.kill('SIGKILL');
    }
  }
  const ok = jami > 0 && holat.size >= jami && !bad.length;
  console.log(
    ok
      ? `✅ vizual: ${holat.size} ta sahifa — farq yo'q`
      : `❌ vizual: ${bad.length} ta farq (${holat.size}/${jami} yakunlangan)\n` + bad.join('\n'),
  );
  process.exit(ok ? 0 : 1);
}
p.on('exit', () => {
  clearTimeout(tugadi);
  try {
    process.kill(-p.pid, 'SIGKILL');
  } catch {
    /* guruh allaqachon yo'q */
  }
  yakun(false);
});
