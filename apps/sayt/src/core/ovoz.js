// S14 (12.12): doska ovozlari — kichik sintez (fayl yuklanmaydi). Ovozni o'chirish tugmasi holati eslanadi.
const K = 'dy_ovoz_yoq';
let ctx = null;
export const ovozYoqmi = () => localStorage.getItem(K) !== '1';
export const ovozAlmashtir = () => (ovozYoqmi() ? localStorage.setItem(K, '1') : localStorage.removeItem(K), ovozYoqmi());
function ton(f, t0, dav, tur = 'sine', bal = 0.12) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = tur;
  o.frequency.value = f;
  g.gain.setValueAtTime(bal, ctx.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dav);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + t0);
  o.stop(ctx.currentTime + t0 + dav);
}
const NAQSH = {
  savol: [[660, 0, 0.12], [880, 0.12, 0.18]],
  ochish: [[523, 0, 0.15], [659, 0.15, 0.15], [784, 0.3, 0.3]],
  tiq: [[1200, 0, 0.05, 'square', 0.04]],
  goliblar: [[523, 0, 0.2], [659, 0.2, 0.2], [784, 0.4, 0.2], [1047, 0.6, 0.6]],
  qoshildi: [[880, 0, 0.08]],
  // M11 (14.12): sahnaga mos ovozlar — yo'lak: motor, ustun: tanga/g'isht, suzish: suv pufagi, panjara: studiya qo'ng'irog'i
  's-yolak': [[110, 0, 0.25, 'sawtooth', 0.05], [150, 0.08, 0.25, 'sawtooth', 0.05], [220, 0.18, 0.2, 'sawtooth', 0.04]],
  's-ustun': [[1319, 0, 0.08, 'square', 0.04], [1760, 0.07, 0.14, 'square', 0.04]],
  's-suzish': [[300, 0, 0.12, 'sine', 0.1], [520, 0.06, 0.12, 'sine', 0.08], [780, 0.12, 0.1, 'sine', 0.06]],
  's-panjara': [[784, 0, 0.12, 'triangle', 0.08], [1175, 0.1, 0.22, 'triangle', 0.08]],
  // L10 (14.12): podium oldidan baraban (tez urishlar kuchayib boradi)
  baraban: Array.from({ length: 22 }, (_, i) => [90 + (i % 2) * 18, i * 0.11, 0.09, 'triangle', 0.05 + i * 0.006]),
};

/* L9 (14.12): fon musiqa — kichik sintez sikli (fayl yuklanmaydi). 'kutish' — sokin arpedjio, 'oyin' — tezroq ritm, '' — to'xtaydi.
   Ovoz o'chirilgan bo'lsa jim turadi; tugma qayta yoqsa keyingi taktdan davom etadi. */
const KUY = {
  kutish: { bpm: 96, nota: [262, 330, 392, 494, 440, 392, 330, 294], bass: [131, 131, 110, 110, 147, 147, 98, 98], bal: 0.035 },
  oyin: { bpm: 132, nota: [392, 0, 523, 392, 587, 0, 523, 466, 392, 0, 523, 392, 659, 587, 523, 0], bass: [98, 98, 131, 131, 117, 117, 87, 87], bal: 0.03 },
};
let kuyT = null;
let kuyNom = '';
export function musiqa(nom) {
  if (nom === kuyNom) return;
  clearInterval(kuyT);
  kuyT = null;
  kuyNom = nom;
  const k = KUY[nom];
  if (!k || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let i = 0;
  const qadam = 60 / k.bpm / 2;
  kuyT = setInterval(() => {
    if (!ovozYoqmi() || document.hidden) return void i++;
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') return void ctx.resume();
      const f = k.nota[i % k.nota.length];
      if (f) ton(f, 0, qadam * 0.9, 'triangle', k.bal);
      if (i % 2 === 0) ton(k.bass[(i / 2) % k.bass.length], 0, qadam * 1.8, 'sine', k.bal * 1.6);
    } catch {}
    i++;
  }, qadam * 1000);
}
export function chal(nom) {
  if (!ovozYoqmi()) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    for (const [f, t0, d, tur, bal] of NAQSH[nom] || []) ton(f, t0, d, tur, bal);
  } catch {}
}
