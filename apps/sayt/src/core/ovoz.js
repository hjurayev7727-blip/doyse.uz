// S14 (12.12): doska ovozlari — kichik sintez (fayl yuklanmaydi). Ovozni o'chirish tugmasi holati eslanadi.
const K = 'dy_ovoz_yoq';
let ctx = null;
// N17 (14.12): yaratuvchi tanlovi — musiqa balandligi (0..1) va effektlar yoqilganmi (doska sozlamasidan)
export const SOZ = { bal: Number(globalThis.localStorage?.getItem('dy_ovoz_bal') ?? 1), fx: globalThis.localStorage?.getItem('dy_ovoz_fx') === '0' ? 0 : 1 };
export const ovozYoqmi = () => localStorage.getItem(K) !== '1';
export const ovozAlmashtir = () => (ovozYoqmi() ? localStorage.setItem(K, '1') : localStorage.removeItem(K), ovozYoqmi());
function ton(f, t0, dav, tur = 'sine', bal = 0.12) {
  bal *= SOZ.bal || 0.0001;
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
  // B19 (14.12): doska o'yinlari — g'ildirak shiqillashi, karta ochilishi, arqon, bomba tiqillashi va portlashi, rasm ochilishi, muhr
  shiq: [[1500, 0, 0.03, 'square', 0.03]],
  karta: [[440, 0, 0.06, 'triangle', 0.08], [880, 0.05, 0.12, 'triangle', 0.08]],
  arqon: [[160, 0, 0.18, 'sawtooth', 0.06], [120, 0.12, 0.2, 'sawtooth', 0.05]],
  tiktak: [[1000, 0, 0.04, 'square', 0.05], [700, 0.25, 0.04, 'square', 0.05]],
  portlash: Array.from({ length: 14 }, (_, i) => [60 + Math.random() * 90, i * 0.03, 0.25, 'sawtooth', 0.12 - i * 0.007]),
  ochil: [[523, 0, 0.1, 'sine', 0.08], [784, 0.08, 0.1, 'sine', 0.08], [1047, 0.16, 0.25, 'sine', 0.08]],
  muhr: [[90, 0, 0.3, 'sine', 0.2], [180, 0, 0.12, 'square', 0.05]],
  xato: [[220, 0, 0.18, 'square', 0.05], [165, 0.15, 0.28, 'square', 0.05]],
  baraban: Array.from({ length: 22 }, (_, i) => [90 + (i % 2) * 18, i * 0.11, 0.09, 'triangle', 0.05 + i * 0.006]),
};

/* L9 (14.12): fon musiqa — kichik sintez sikli (fayl yuklanmaydi). 'kutish' — sokin arpedjio, 'oyin' — tezroq ritm, '' — to'xtaydi.
   Ovoz o'chirilgan bo'lsa jim turadi; tugma qayta yoqsa keyingi taktdan davom etadi. */
const KUY = {
  kutish: { bpm: 96, nota: [262, 330, 392, 494, 440, 392, 330, 294], bass: [131, 131, 110, 110, 147, 147, 98, 98], bal: 0.035 },
  oyin: { bpm: 132, nota: [392, 0, 523, 392, 587, 0, 523, 466, 392, 0, 523, 392, 659, 587, 523, 0], bass: [98, 98, 131, 131, 117, 117, 87, 87], bal: 0.03 },
  // N17: yaratuvchi tanlaydigan qo'shimcha kuylar
  sud: { bpm: 72, nota: [220, 0, 262, 0, 247, 0, 196, 0], bass: [110, 110, 98, 98], bal: 0.04 },
  tezkor: { bpm: 168, nota: [523, 659, 784, 659, 523, 659, 880, 784], bass: [131, 165, 147, 196], bal: 0.026 },
  sirli: { bpm: 84, nota: [330, 0, 311, 0, 330, 392, 0, 349], bass: [82, 82, 78, 78], bal: 0.035 },
  bayram: { bpm: 120, nota: [523, 587, 659, 784, 659, 587, 523, 392], bass: [131, 196, 165, 196], bal: 0.03 },
  sokin: { bpm: 64, nota: [392, 0, 440, 0, 494, 0, 440, 0], bass: [196, 196, 220, 220], bal: 0.03 },
  // Y12 (15.12): Yangi yil kuyi — «Jingle Bells» (J. Pierpont, 1857, jamoat mulki), qo'ng'iroqcha tembri
  yangiyil: {
    bpm: 120,
    nota: [659, 0, 659, 0, 659, 0, 0, 0, 659, 0, 659, 0, 659, 0, 0, 0, 659, 0, 784, 0, 523, 0, 0, 587, 659, 0, 0, 0, 0, 0, 0, 0, 698, 0, 698, 0, 698, 0, 0, 698, 698, 0, 659, 0, 659, 0, 659, 659, 659, 0, 587, 0, 587, 0, 659, 0, 587, 0, 0, 0, 784, 0, 0, 0],
    bass: [131, 196, 131, 196, 131, 196, 131, 196, 131, 196, 131, 196, 131, 196, 131, 196, 175, 131, 175, 131, 131, 196, 131, 196, 98, 147, 98, 147, 98, 147, 98, 147],
    bal: 0.032,
    tembr: 'sine',
  },
};
export const KUYLAR = { yangiyil: 'Yangi yil', kutish: 'Kutish', oyin: 'O‘yin', sud: 'Sud zali', tezkor: 'Tezkor', sirli: 'Sirli', bayram: 'Bayram', sokin: 'Sokin', '': 'Musiqasiz' };
let kuyT = null;
let kuyNom = '';

/* 15.12 (Sultan: «youtubedan o'zim yuklab tashlayman»): admin yuklagan qo'shiqlar — KUYLAR ro'yxatiga «u-<kalit>» bo'lib qo'shiladi
   va doskada oddiy <audio> bilan aylanib chalinadi (ovoz tugmasi, balandlik va fon holati hisobga olinadi). */
const QOSHIQ = {}; // 'u-ab12…' → 'ab12….mp3'
let audio = null;
let audioT = null;
const YTQ = {}; // 16.12: 'y-<YouTube id>' → id (ustozning o'z ro'yxatidan)
export async function qoshiqlarYukla(majburiy) {
  try {
    const { apiGet, api } = await import('./api.js');
    const { S } = await import('./sessiya.js');
    const [r, o] = await Promise.all([apiGet('musiqa', {}, { ttl: majburiy ? 0 : 300_000 }), S.token ? api('web.musiqa.oz', { token: S.token }).catch(() => ({})) : {}]);
    for (const k of Object.keys(KUYLAR)) if (k.startsWith('u-') || k.startsWith('y-')) delete KUYLAR[k];
    const eski = { ...KUYLAR };
    for (const k of Object.keys(KUYLAR)) delete KUYLAR[k];
    // 16.12 (karta 15): avval ustozning o'z qo'shiqlari, keyin umumiy ro'yxat
    for (const x of [...(o.l || []), ...(r.l || [])]) {
      if (x.y) {
        YTQ['y-' + x.y] = x.y;
        KUYLAR['y-' + x.y] = '▶ ' + x.n;
        continue;
      }
      const id = 'u-' + x.k.split('.')[0];
      QOSHIQ[id] = x.k;
      KUYLAR[id] = '♪ ' + x.n;
    }
    Object.assign(KUYLAR, eski);
    return r.l || [];
  } catch {
    return [];
  }
}
/* 16.12 (karta 17): YouTube havola — ko'rinmas pleer (youtube-nocookie), aylanib chaladi; ovoz o'chsa yoki sahifa yashirinsa to'xtaydi */
let yt = null;
let ytT = null;
function ytTuxtat() {
  clearInterval(ytT);
  ytT = null;
  yt?.remove();
  yt = null;
}
function ytChal(id) {
  const och = () => {
    if (yt) return;
    yt = document.createElement('iframe');
    yt.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&loop=1&playlist=' + id + '&controls=0&rel=0';
    yt.allow = 'autoplay';
    yt.title = 'Musiqa';
    yt.setAttribute('aria-hidden', 'true');
    yt.tabIndex = -1;
    yt.style.cssText = 'position:fixed;width:2px;height:2px;left:-9px;bottom:0;opacity:0;pointer-events:none;border:0';
    document.body.append(yt);
  };
  const moslash = () => {
    const jim = !ovozYoqmi() || document.hidden || !(SOZ.bal > 0);
    if (jim) {
      yt?.remove();
      yt = null;
    } else och();
  };
  moslash();
  ytT = setInterval(moslash, 1000);
}
function audioTuxtat() {
  clearInterval(audioT);
  audioT = null;
  audio?.pause();
  audio = null;
}
export function musiqa(nom) {
  if (nom === kuyNom) return;
  clearInterval(kuyT);
  kuyT = null;
  audioTuxtat();
  ytTuxtat();
  kuyNom = nom;
  if (nom && YTQ[nom]) return ytChal(YTQ[nom]);
  if (nom && QOSHIQ[nom]) {
    audio = new Audio('/api/mus/' + QOSHIQ[nom]);
    audio.loop = true;
    const moslash = () => {
      audio.volume = Math.max(0, Math.min(1, 0.6 * (SOZ.bal ?? 1)));
      const jim = !ovozYoqmi() || document.hidden;
      if (jim && !audio.paused) audio.pause();
      else if (!jim && audio.paused) audio.play().catch(() => {}); // brauzer birinchi bosishgacha ruxsat bermasa — keyingi tekshiruvda
    };
    moslash();
    audioT = setInterval(moslash, 700);
    return;
  }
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
      if (f) {
        ton(f, 0, qadam * 0.9, k.tembr || 'triangle', k.bal);
        if (k.tembr) ton(f * 2, 0, qadam * 0.5, 'triangle', k.bal * 0.35); // qo'ng'iroqcha yaltirashi
      }
      if (i % 2 === 0) ton(k.bass[(i / 2) % k.bass.length], 0, qadam * 1.8, 'sine', k.bal * 1.6);
    } catch {}
    i++;
  }, qadam * 1000);
}
export function chal(nom) {
  if (!ovozYoqmi() || !SOZ.fx) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    for (const [f, t0, d, tur, bal] of NAQSH[nom] || []) ton(f, t0, d, tur, bal);
  } catch {}
}
