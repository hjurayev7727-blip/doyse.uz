// 21.12 (Sultan karta: «ovoz va musiqa, o'chirish tugmasi bilan»): 3D o'yinlar uchun ovoz — fayl yuklanmaydi,
// hammasi WebAudio'da sintez qilinadi (doira, nog'ora, surnay ohangi; kamon, qilich, darvoza, ot dupuri).
// Holat localStorage 'dy_ovoz' ('0' — o'chiq). Brauzer ovozni faqat foydalanuvchi bosganidan keyin yoqadi.

const KALIT = 'dy_ovoz';
export const ovozYoqmi = () => localStorage.getItem(KALIT) !== '0';

export function ovozlar() {
  let ctx = null;
  let bosh = null; // umumiy balandlik
  let musiqaG = null;
  let musiqaT = null;
  let burdonlar = [];
  let shovqin = null;
  let yoq = ovozYoqmi();
  let musiqaKerak = false;

  const tayyorla = () => {
    if (ctx) return ctx.state === 'running';
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    bosh = ctx.createGain();
    bosh.gain.value = yoq ? 0.9 : 0;
    const k = ctx.createDynamicsCompressor();
    bosh.connect(k).connect(ctx.destination);
    musiqaG = ctx.createGain();
    musiqaG.gain.value = 0.32;
    musiqaG.connect(bosh);
    const n = ctx.sampleRate;
    shovqin = ctx.createBuffer(1, n, n);
    const d = shovqin.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return ctx.state === 'running';
  };
  const uygot = () => {
    tayyorla();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (musiqaKerak && !musiqaT && ctx) musiqaBoshla();
  };
  addEventListener('pointerdown', uygot, { capture: true });
  addEventListener('keydown', uygot, { capture: true });

  const t0 = () => ctx.currentTime + 0.01;
  const tayyormi = () => ctx && ctx.state === 'running' && yoq;

  // --- asboblar ---
  function shov({ vaqt = t0(), dav = 0.2, f = 1000, q = 1, tur = 'bandpass', bal = 0.5, f2, ota = bosh }) {
    const s = ctx.createBufferSource();
    s.buffer = shovqin;
    s.loop = true;
    const fl = ctx.createBiquadFilter();
    fl.type = tur;
    fl.frequency.setValueAtTime(f, vaqt);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, vaqt + dav);
    fl.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, vaqt);
    g.gain.exponentialRampToValueAtTime(bal, vaqt + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, vaqt + dav);
    s.connect(fl).connect(g).connect(ota);
    s.start(vaqt, Math.random() * 0.5);
    s.stop(vaqt + dav + 0.05);
  }
  function ton({ vaqt = t0(), dav = 0.3, f = 220, f2, tur = 'sine', bal = 0.4, hujum = 0.005, ota = bosh, vibrato = 0 }) {
    const o = ctx.createOscillator();
    o.type = tur;
    o.frequency.setValueAtTime(f, vaqt);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, vaqt + dav);
    if (vibrato) {
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      l.frequency.value = 5.5;
      lg.gain.value = vibrato;
      l.connect(lg).connect(o.frequency);
      l.start(vaqt);
      l.stop(vaqt + dav + 0.05);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, vaqt);
    g.gain.exponentialRampToValueAtTime(bal, vaqt + hujum);
    g.gain.exponentialRampToValueAtTime(0.0001, vaqt + dav);
    o.connect(g).connect(ota);
    o.start(vaqt);
    o.stop(vaqt + dav + 0.05);
  }

  // --- musiqa: doira + nog'ora + burdon + surnay ohangi (D hijoz lad) ---
  const LAD = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33]; // D Eb F# G A Bb C D
  const OHANG = [4, 3, 2, 1, 2, 3, 4, -1, 4, 5, 4, 3, 2, 1, 0, -1, 0, 1, 2, 3, 4, 3, 2, 1, 2, 1, 0, -1, 0, -1, 0, -1];
  function musiqaBoshla() {
    if (!ctx || musiqaT) return;
    const qadam = 60 / 104 / 2; // sakkizlik
    let k = 0;
    let keyingi = ctx.currentTime + 0.1;
    burdonlar = [146.83, 220].map(f => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      const fl = ctx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = 420;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      o.connect(fl).connect(g).connect(musiqaG);
      o.start();
      return o;
    });
    const jadval = () => {
      while (keyingi < ctx.currentTime + 0.25) {
        const b = k % 16;
        // doira: dum (past) — 0, 6, 8; tak (baland) — 3, 4, 11, 12, 14
        if (b === 0 || b === 6 || b === 8) ton({ vaqt: keyingi, f: 95, f2: 55, dav: 0.28, bal: 0.5, ota: musiqaG });
        if ([3, 4, 11, 12, 14].includes(b)) shov({ vaqt: keyingi, dav: 0.07, f: 2600, q: 1.2, bal: 0.22, ota: musiqaG });
        if (b % 2 === 1) shov({ vaqt: keyingi, dav: 0.03, f: 7000, tur: 'highpass', bal: 0.05, ota: musiqaG });
        const nota = OHANG[Math.floor(k / 2) % OHANG.length];
        if (k % 2 === 0 && nota >= 0) ton({ vaqt: keyingi, f: LAD[nota], dav: qadam * 1.9, tur: 'square', bal: 0.045, hujum: 0.03, ota: musiqaG, vibrato: 4 });
        keyingi += qadam;
        k++;
      }
    };
    musiqaT = setInterval(jadval, 90);
    jadval();
  }
  function musiqaTo() {
    if (!musiqaT) return;
    clearInterval(musiqaT);
    burdonlar.forEach(o => o.stop());
    burdonlar = [];
    musiqaT = null;
  }

  const E = {
    kamon: () => shov({ dav: 0.35, f: 900, f2: 3800, q: 2, bal: 0.25 }),
    zarba: () => (ton({ f: 140, f2: 45, dav: 0.35, bal: 0.6 }), shov({ dav: 0.18, f: 600, tur: 'lowpass', bal: 0.4 })),
    qilich: () => [2350, 3170, 4420].forEach((f, i) => ton({ f, dav: 0.4 - i * 0.08, bal: 0.12, tur: 'triangle' })),
    darvoza: () => (ton({ f: 70, f2: 30, dav: 0.9, bal: 0.9 }), shov({ dav: 0.6, f: 300, tur: 'lowpass', bal: 0.6 }), shov({ dav: 0.25, f: 1500, q: 3, bal: 0.2 })),
    tosh: () => (shov({ dav: 0.5, f: 500, f2: 120, q: 1, bal: 0.35 }), ton({ f: 90, f2: 40, dav: 0.5, bal: 0.4 })),
    dupur: (n = 6) => {
      const t = t0();
      for (let i = 0; i < n; i++) for (const d of [0, 0.09, 0.2]) ton({ vaqt: t + i * 0.36 + d, f: 120, f2: 60, dav: 0.09, bal: 0.28 });
    },
    olqish: () => {
      const t = t0();
      for (let i = 0; i < 40; i++) shov({ vaqt: t + Math.random() * 1.6, dav: 0.05, f: 1500 + Math.random() * 2500, q: 2, bal: 0.12 });
      [587.33, 739.99, 880].forEach((f, i) => ton({ vaqt: t + i * 0.12, f, dav: 0.5, tur: 'triangle', bal: 0.15 }));
    },
    togri: () => [523.25, 783.99].forEach((f, i) => ton({ vaqt: t0() + i * 0.09, f, dav: 0.35, tur: 'triangle', bal: 0.22 })),
    xato: () => ton({ f: 180, f2: 120, dav: 0.4, tur: 'sawtooth', bal: 0.12 }),
    karnay: () => [293.66, 293.66, 440].forEach((f, i) => ton({ vaqt: t0() + i * 0.28, f, dav: i === 2 ? 0.9 : 0.24, tur: 'sawtooth', bal: 0.09, vibrato: 3 })),
  };

  return {
    /** effekt: ovoz.e('kamon') */
    e(nom, ...x) {
      if (!tayyormi()) return;
      try {
        E[nom]?.(...x);
      } catch {}
    },
    musiqa(on) {
      musiqaKerak = on;
      if (!ctx) return;
      if (on) musiqaBoshla();
      else musiqaTo();
    },
    get yoq() {
      return yoq;
    },
    almashtir() {
      yoq = !yoq;
      localStorage.setItem(KALIT, yoq ? '1' : '0');
      uygot();
      if (bosh) bosh.gain.setTargetAtTime(yoq ? 0.9 : 0, ctx.currentTime, 0.05);
      return yoq;
    },
    yop() {
      removeEventListener('pointerdown', uygot, { capture: true });
      removeEventListener('keydown', uygot, { capture: true });
      musiqaTo();
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}
