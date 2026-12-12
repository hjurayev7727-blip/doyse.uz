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
};
export function chal(nom) {
  if (!ovozYoqmi()) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    for (const [f, t0, d, tur, bal] of NAQSH[nom] || []) ton(f, t0, d, tur, bal);
  } catch {}
}
