// 21.12 (Sultan: «bor o'yinimizni 3D qilsak — Labirint»): 3D Labirint, sharqona madrasa yo'laklari.
// Qahramon yo'lak oxiridagi eshiklarga yuguradi, har eshik — javob (rangi tugma rangi bilan bir xil, ustida harf).
// To'g'ri eshik ochilib keyingi yo'lakka o'tiladi; xato eshik ortida g'isht devor, qora soya yaqinlashadi.
// Boshqaruv: javob tugmalari, eshikni bosish, ← → / surish bilan tanlash, Enter / yuqoriga surish bilan kirish.
// Grafika qurilmaga qarab: kuchli qurilmada soya va silliqlash, kuchsizda yengil (FPS past bo'lsa o'zi pasayadi).
// Lazy chunk: faqat Labirint ochilganda yuklanadi (birinchi ochilish byudjetiga kirmaydi).
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RepeatWrapping,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { h, mount } from '../core/dom.js';
import './labirint3d.css';

const L = 14; // yo'lak uzunligi
const W = 11; // yo'lak kengligi
const H = 5.5; // devor balandligi
const ESH_H = 3.5; // eshik balandligi
const TOX = -L + 3.2; // savol paytida qahramon turadigan joy (yo'lak boshidan)
const RANG = ['#e21b3c', '#1368ce', '#d89e00', '#26890c'];
const HARF = 'ABCDEFGH';

/** Kuchli qurilmami: sensorli ekran + kam yadro/xotira — yengil rejim. */
function kuchlimi() {
  const sensor = matchMedia('(pointer: coarse)').matches;
  const yadro = navigator.hardwareConcurrency || 4;
  const xotira = navigator.deviceMemory || 4;
  if (!sensor) return yadro >= 4;
  return yadro >= 8 && xotira >= 6;
}

function kanvas(w, hh, chiz) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hh;
  chiz(c.getContext('2d'), w, hh);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** 8 qirrali yulduz (girih naqshi). */
function yulduz(g, x, y, r, rang) {
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const rr = i % 2 ? r * 0.58 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fillStyle = rang;
  g.fill();
}

const TEX = {
  pol: () =>
    kanvas(256, 256, (g, w) => {
      g.fillStyle = '#c4865a';
      g.fillRect(0, 0, w, w);
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const t = 0.9 + ((x * 7 + y * 13) % 5) * 0.03;
          g.fillStyle = `rgb(${Math.round(200 * t)},${Math.round(140 * t)},${Math.round(96 * t)})`;
          g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
        }
      for (let y = 0; y <= 4; y += 2) for (let x = 0; x <= 4; x += 2) (yulduz(g, x * 64, y * 64, 22, '#f3ead8'), yulduz(g, x * 64, y * 64, 13, '#1f6fa8'));
    }),
  gilam: () =>
    kanvas(128, 256, (g, w, hh) => {
      g.fillStyle = '#8f1d22';
      g.fillRect(0, 0, w, hh);
      g.fillStyle = '#e8c36a';
      g.fillRect(0, 0, 10, hh);
      g.fillRect(w - 10, 0, 10, hh);
      g.fillStyle = '#1c2f5e';
      g.fillRect(12, 0, 6, hh);
      g.fillRect(w - 18, 0, 6, hh);
      for (let y = 0; y < hh; y += 64) {
        g.fillStyle = '#e8c36a';
        g.beginPath();
        g.moveTo(w / 2, y + 6);
        g.lineTo(w - 30, y + 32);
        g.lineTo(w / 2, y + 58);
        g.lineTo(30, y + 32);
        g.fill();
        g.fillStyle = '#1c2f5e';
        g.beginPath();
        g.moveTo(w / 2, y + 16);
        g.lineTo(w - 42, y + 32);
        g.lineTo(w / 2, y + 48);
        g.lineTo(42, y + 32);
        g.fill();
        yulduz(g, w / 2, y + 32, 8, '#f3ead8');
      }
    }),
  /** Devor: g'isht, yuqorida ko'k koshin belbog', yon devorda ravoq (tokcha). 4 × 5.5 birlik. */
  devor: tokcha =>
    kanvas(256, 352, (g, w, hh) => {
      g.fillStyle = '#d7b47c';
      g.fillRect(0, 0, w, hh);
      for (let y = 70, r = 0; y < hh; y += 16, r++)
        for (let x = r % 2 ? -16 : 0; x < w; x += 32) {
          const t = 0.92 + (((x + y * 3) / 16) % 4) * 0.025;
          g.fillStyle = `rgb(${Math.round(222 * t)},${Math.round(186 * t)},${Math.round(130 * t)})`;
          g.fillRect(x + 1, y + 1, 30, 14);
        }
      g.fillStyle = '#b48a52';
      g.fillRect(0, 0, w, 14);
      g.fillStyle = '#16467e';
      g.fillRect(0, 14, w, 56);
      for (let x = 16; x < w; x += 32) (yulduz(g, x, 42, 17, '#3fb0d9'), yulduz(g, x, 42, 9, '#f6f0e2'));
      g.fillStyle = '#e8c36a';
      g.fillRect(0, 66, w, 4);
      if (!tokcha) return;
      const x0 = w / 2;
      const ravoq = (k, rang) => {
        const ww = 120 - k * 2;
        const top = 108 + k;
        const sp = top + ww * 0.55;
        g.beginPath();
        g.moveTo(x0 - ww / 2, hh - 20);
        g.lineTo(x0 - ww / 2, sp);
        g.quadraticCurveTo(x0 - ww / 2, top + 6, x0, top);
        g.quadraticCurveTo(x0 + ww / 2, top + 6, x0 + ww / 2, sp);
        g.lineTo(x0 + ww / 2, hh - 20);
        g.closePath();
        g.fillStyle = rang;
        g.fill();
      };
      ravoq(-12, '#1f6fa8');
      ravoq(-6, '#3fb0d9');
      ravoq(0, '#253656');
      const gr = g.createLinearGradient(0, 110, 0, hh);
      gr.addColorStop(0, 'rgba(255,255,255,0.08)');
      gr.addColorStop(1, 'rgba(0,0,0,0.25)');
      g.fillStyle = gr;
      g.fillRect(x0 - 60, 110, 120, hh - 130);
    }),
  koshin: () =>
    kanvas(128, 128, (g, w) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, w);
      for (let y = 0; y <= w; y += 64) for (let x = 0; x <= w; x += 64) (yulduz(g, x, y, 26, '#d9d9d9'), yulduz(g, x, y, 14, '#ffffff'));
      yulduz(g, 64, 64, 20, '#c9c9c9');
    }),
  yogoch: () =>
    kanvas(128, 256, (g, w, hh) => {
      g.fillStyle = '#7a4a26';
      g.fillRect(0, 0, w, hh);
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = `rgba(40,20,8,${0.08 + (i % 3) * 0.05})`;
        g.beginPath();
        g.moveTo((i * 37) % w, 0);
        g.lineTo(((i * 37) % w) + 6, hh);
        g.stroke();
      }
      g.strokeStyle = '#4b2a12';
      g.lineWidth = 6;
      for (let y = 20; y < hh - 20; y += 56) g.strokeRect(16, y, w - 32, 44);
      g.fillStyle = '#e8c36a';
      for (let y = 42; y < hh; y += 56) (g.beginPath(), g.arc(w / 2, y, 5, 0, 7), g.fill());
    }),
  gisht: () =>
    kanvas(128, 128, (g, w) => {
      g.fillStyle = '#3a2a20';
      g.fillRect(0, 0, w, w);
      for (let y = 0, r = 0; y < w; y += 16, r++)
        for (let x = r % 2 ? -16 : 0; x < w; x += 32) {
          g.fillStyle = (x + y) % 48 ? '#8a5a3c' : '#7a4c32';
          g.fillRect(x + 2, y + 2, 28, 12);
        }
    }),
  osmon: () =>
    kanvas(4, 256, (g, w, hh) => {
      const gr = g.createLinearGradient(0, 0, 0, hh);
      gr.addColorStop(0, '#5fb2ea');
      gr.addColorStop(0.55, '#a9d6f2');
      gr.addColorStop(1, '#f6e3b8');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, hh);
    }),
  belgi: (harf, rang) =>
    kanvas(128, 128, g => {
      g.fillStyle = '#f6f0e2';
      g.beginPath();
      g.arc(64, 64, 62, 0, 7);
      g.fill();
      g.fillStyle = rang;
      g.beginPath();
      g.arc(64, 64, 52, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.font = '800 72px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(harf, 64, 68);
    }),
};

/** Qasr: kulrang tosh bloklar, tepada tishli devor, yon devorda tuynuk va bayroq. */
TEX.devorQasr = tokcha =>
  kanvas(256, 352, (g, w, hh) => {
    g.fillStyle = '#5d5a60';
    g.fillRect(0, 0, w, hh);
    for (let y = 40, r = 0; y < hh; y += 32, r++)
      for (let x = r % 2 ? -32 : 0; x < w; x += 64) {
        const t = 0.85 + (((x * 3 + y * 7) / 32) % 5) * 0.05;
        g.fillStyle = `rgb(${Math.round(128 * t)},${Math.round(124 * t)},${Math.round(130 * t)})`;
        g.fillRect(x + 2, y + 2, 60, 28);
      }
    g.fillStyle = '#3c3a40';
    g.fillRect(0, 0, w, 40);
    g.fillStyle = '#8a8690';
    for (let x = 0; x < w; x += 64) g.fillRect(x + 4, 0, 36, 28);
    if (!tokcha) return;
    g.fillStyle = '#7a1f2b';
    g.fillRect(w / 2 - 40, 70, 80, 170);
    g.beginPath();
    g.moveTo(w / 2 - 40, 240);
    g.lineTo(w / 2, 270);
    g.lineTo(w / 2 + 40, 240);
    g.fill();
    g.fillStyle = '#e8c36a';
    g.fillRect(w / 2 - 40, 70, 80, 8);
    yulduz(g, w / 2, 150, 26, '#e8c36a');
    yulduz(g, w / 2, 150, 14, '#7a1f2b');
  });
/** Bog': yashil buta devor. */
TEX.devorBog = () =>
  kanvas(256, 352, (g, w, hh) => {
    g.fillStyle = '#2d5e2a';
    g.fillRect(0, 0, w, hh);
    const rang = ['#3f7a33', '#356c2e', '#4b8a3a', '#2a5526', '#5a9a44'];
    let t = 7;
    const rnd = () => ((t = (t * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rang[i % 5];
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * hh, 4 + rnd() * 7, 3 + rnd() * 4, rnd() * 3, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = i % 2 ? '#f4f0f6' : '#f28cb3';
      g.beginPath();
      g.arc(rnd() * w, 80 + rnd() * (hh - 90), 3, 0, 7);
      g.fill();
    }
  });
TEX.polQasr = () =>
  kanvas(256, 256, (g, w) => {
    g.fillStyle = '#4a4850';
    g.fillRect(0, 0, w, w);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const t = 0.85 + ((x * 5 + y * 11) % 5) * 0.05;
        g.fillStyle = `rgb(${Math.round(120 * t)},${Math.round(116 * t)},${Math.round(122 * t)})`;
        g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
      }
  });
TEX.polBog = () =>
  kanvas(256, 256, (g, w) => {
    g.fillStyle = '#6fa64a';
    g.fillRect(0, 0, w, w);
    let t = 3;
    const rnd = () => ((t = (t * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = i % 3 ? '#5f9640' : '#86bb5c';
      g.fillRect(rnd() * w, rnd() * w, 2, 5);
    }
  });
TEX.yolBog = () =>
  kanvas(128, 256, (g, w, hh) => {
    g.fillStyle = '#6fa64a';
    g.fillRect(0, 0, w, hh);
    for (let y = 8; y < hh; y += 64) {
      g.fillStyle = '#d8ccb0';
      g.beginPath();
      g.ellipse(w / 2, y + 24, 50, 24, 0, 0, 7);
      g.fill();
      g.strokeStyle = '#b5a888';
      g.lineWidth = 3;
      g.stroke();
    }
  });
TEX.gilamQasr = () =>
  kanvas(128, 256, (g, w, hh) => {
    g.fillStyle = '#5a1018';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#e8c36a';
    g.fillRect(6, 0, 8, hh);
    g.fillRect(w - 14, 0, 8, hh);
    for (let y = 32; y < hh; y += 64) yulduz(g, w / 2, y, 16, '#e8c36a');
  });
TEX.osmonR = (a, b, c) =>
  kanvas(4, 256, (g, w, hh) => {
    const gr = g.createLinearGradient(0, 0, 0, hh);
    gr.addColorStop(0, a);
    gr.addColorStop(0.55, b);
    gr.addColorStop(1, c);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, hh);
  });

/** O'yin boshida tanlanadigan 3 ta joy (21.12, Sultan: «2–3 tadan bittasini tanlash mumkin bo'lsin»). */
export const JOYLAR = {
  madrasa: { nom: 'Sharqona madrasa', izoh: 'Ko‘k koshin, ravoqlar, gumbazlar', fon: 'linear-gradient(160deg,#5fb2ea,#d7b47c 60%,#16467e)', osmon: ['#5fb2ea', '#a9d6f2', '#f6e3b8'], tuman: '#efdcb2', hemi: ['#fff4de', '#9a7250', 1.25], quyosh: ['#ffe0ad', 2.4] },
  qasr: { nom: 'Qadimiy qasr', izoh: 'Tosh devorlar, mash’alalar, minoralar', fon: 'linear-gradient(160deg,#2b2d5c,#e98b5a 55%,#5d5a60)', osmon: ['#23264f', '#7a5a8a', '#f0a070'], tuman: '#6e5f75', hemi: ['#ffd9b8', '#3a3040', 1.0], quyosh: ['#ffb27a', 2.0] },
  bog: { nom: 'Yashil bog‘', izoh: 'Buta labirinti, gullar, daraxtlar', fon: 'linear-gradient(160deg,#4fa8e8,#6fa64a 55%,#2d5e2a)', osmon: ['#3f9ee6', '#9ed2f5', '#e6f5ff'], tuman: '#d6ebf5', hemi: ['#ffffff', '#5a7a3a', 1.35], quyosh: ['#fff3d6', 2.5] },
};

/** O'tkir ravoq (sharqona arka) konturi. */
function ravoqYol(P, cx, w, hh, teskari) {
  const sp = hh - w * 0.62;
  const k = sp + (hh - sp) * 0.85;
  if (!teskari) {
    P.moveTo(cx - w / 2, 0);
    P.lineTo(cx - w / 2, sp);
    P.quadraticCurveTo(cx - w / 2, k, cx, hh);
    P.quadraticCurveTo(cx + w / 2, k, cx + w / 2, sp);
    P.lineTo(cx + w / 2, 0);
    P.lineTo(cx - w / 2, 0);
  } else {
    P.moveTo(cx - w / 2, 0);
    P.lineTo(cx + w / 2, 0);
    P.lineTo(cx + w / 2, sp);
    P.quadraticCurveTo(cx + w / 2, k, cx, hh);
    P.quadraticCurveTo(cx - w / 2, k, cx - w / 2, sp);
    P.lineTo(cx - w / 2, 0);
  }
  return P;
}

export function labirint3d(X, n, opt) {
  X.el.className = 'o-sahna-ichi o-l3';
  X.el.style.removeProperty('--sahna-fon');
  const eski = localStorage.getItem('dy_l3_joy');
  const tanla = id => {
    localStorage.setItem('dy_l3_joy', id);
    oyna(X, n, opt, id);
  };
  mount(
    X.el,
    h(
      'div.o-l3-tanlov',
      h('h2', 'Labirint joyini tanlang'),
      h(
        'div.o-l3-tanlov__royxat',
        Object.entries(JOYLAR).map(([id, j]) =>
          h('button.o-l3-joy', { type: 'button', class: id === eski ? 'oldingi' : '', style: { '--joy-fon': `url(/rasm/oyin/l3/${id}.webp) center/cover, ${j.fon}` }, onclick: () => tanla(id) }, h('span.o-l3-joy__rasm'), h('strong', j.nom), h('span', j.izoh)),
        ),
      ),
    ),
  );
}

function oyna(X, n, { savol }, joyId) {
  const J = JOYLAR[joyId] || JOYLAR.madrasa;
  const qs = X.take('q', n);
  const N = qs.length;
  const kuchli = kuchlimi();
  const sensor = matchMedia('(pointer: coarse)').matches;

  // ---------- DOM ----------
  const canvas = h('canvas.o-l3__kanvas');
  const xonaChip = h('span.o-l3__chip');
  const maslahat = h('p.o-l3__maslahat', sensor ? 'Eshikni bosing yoki chapga-o‘ngga surib tanlang' : '← → bilan tanlang, Enter — kirish. Yoki eshikni bosing');
  const flesh = h('i.o-l3__flesh');
  const qorongu = h('i.o-l3__qorongu');
  const sahna = h('div.o-l3__sahna', canvas, qorongu, xonaChip, maslahat, flesh);
  const savolJoy = h('div.o-l3__savol');
  mount(X.el, sahna, savolJoy);

  // ---------- Renderer ----------
  const r = new WebGLRenderer({ canvas, antialias: kuchli, powerPreference: kuchli ? 'high-performance' : 'low-power' });
  let piksel = Math.min(devicePixelRatio || 1, kuchli ? 2 : 1.25);
  r.setPixelRatio(piksel);
  r.toneMapping = ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.outputColorSpace = SRGBColorSpace;
  r.shadowMap.enabled = kuchli;
  r.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  scene.background = TEX.osmonR(...J.osmon);
  scene.fog = new Fog(J.tuman, 26, 85);
  const kamera = new PerspectiveCamera(58, 1, 0.1, 200);

  const hemi = new HemisphereLight(...J.hemi);
  scene.add(hemi);
  const quyosh = new DirectionalLight(...J.quyosh);
  quyosh.castShadow = kuchli;
  quyosh.shadow.mapSize.set(1024, 1024);
  Object.assign(quyosh.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
  quyosh.shadow.bias = -0.0008;
  scene.add(quyosh, quyosh.target);

  // ---------- Umumiy materiallar ----------
  const polT = joyId === 'qasr' ? TEX.polQasr() : joyId === 'bog' ? TEX.polBog() : TEX.pol();
  polT.repeat.set(W / 2, (L + 1.4) / 2);
  const gilamT = joyId === 'qasr' ? TEX.gilamQasr() : joyId === 'bog' ? TEX.yolBog() : TEX.gilam();
  gilamT.repeat.set(1, (L + 1.4) / 3);
  const devorT = t => (joyId === 'qasr' ? TEX.devorQasr(t) : joyId === 'bog' ? TEX.devorBog() : TEX.devor(t));
  const yonT = devorT(true);
  yonT.repeat.set(L / 4, 1);
  const oxirT = devorT(false);
  oxirT.repeat.set(1 / 4, 1 / H);
  const koshinT = TEX.koshin();
  koshinT.repeat.set(1.2, 1.2);
  const gishtT = TEX.gisht();
  gishtT.repeat.set(0.7, 0.7);
  const M = {
    pol: new MeshStandardMaterial({ map: polT, roughness: 0.9 }),
    gilam: new MeshStandardMaterial({ map: gilamT, roughness: 1 }),
    yon: new MeshStandardMaterial({ map: yonT, roughness: 0.95 }),
    oxir: new MeshStandardMaterial({ map: oxirT, roughness: 0.95 }),
    yogoch: new MeshStandardMaterial({ map: TEX.yogoch(), roughness: 0.75, side: DoubleSide }),
    gisht: new MeshStandardMaterial({ map: gishtT, roughness: 1 }),
    qorongi: new MeshBasicMaterial({ color: '#1a1410' }),
    sarv: new MeshStandardMaterial({ color: '#2f5d34', roughness: 1, flatShading: true }),
    tuvak: new MeshStandardMaterial({ color: '#b8643a', roughness: 0.9 }),
    gumbaz: new MeshStandardMaterial({ color: '#2a9bc9', roughness: 0.45, metalness: 0.1 }),
    baraban: new MeshStandardMaterial({ color: '#d9b57d', roughness: 0.95 }),
    minora: new MeshStandardMaterial({ map: joyId === 'qasr' ? TEX.devorQasr(false) : TEX.devor(false), roughness: 0.95 }),
    tom: new MeshStandardMaterial({ color: joyId === 'qasr' ? '#7a1f2b' : '#2a9bc9', roughness: 0.6, flatShading: true }),
    olov: new MeshBasicMaterial({ color: '#ffb02e', fog: false }),
    tutqich: new MeshStandardMaterial({ color: '#3a2a1c', roughness: 0.8 }),
    tana: new MeshStandardMaterial({ color: '#6b4a2e', roughness: 1 }),
    barg: new MeshStandardMaterial({ color: '#3e7d34', roughness: 1, flatShading: true }),
    gul: new MeshStandardMaterial({ color: '#f28cb3', roughness: 0.8 }),
    toj: new MeshStandardMaterial({ color: '#e8c36a', roughness: 0.4, metalness: 0.4 }),
  };
  const ramkaM = RANG.map(c => new MeshStandardMaterial({ color: c, map: koshinT, roughness: 0.5, emissive: new Color(c), emissiveIntensity: 0 }));
  const belgiM = {};
  const belgi = k => (belgiM[k] ||= new MeshBasicMaterial({ map: TEX.belgi(HARF[k], RANG[k % 4]), transparent: true }));

  // ---------- Uzoqdagi shahar (gumbazlar, minoralar) — kamera bilan birga yuradi ----------
  const uzoq = new Group();
  const gumbaz = (r0, x, z, g = uzoq) => {
    const gr = new Group();
    const b = new Mesh(new CylinderGeometry(r0 * 0.92, r0 * 0.92, r0 * 0.7, 20), M.baraban);
    b.position.y = r0 * 0.35;
    const d = new Mesh(new SphereGeometry(r0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.gumbaz);
    d.position.y = r0 * 0.7;
    d.scale.y = 1.25;
    const t = new Mesh(new ConeGeometry(r0 * 0.08, r0 * 0.5, 8), M.toj);
    t.position.y = r0 * 0.7 + r0 * 1.25 + r0 * 0.2;
    gr.add(b, d, t);
    gr.position.set(x, 0, z);
    g.add(gr);
    return gr;
  };
  const minora = (hh, x, z, g = uzoq) => {
    const gr = new Group();
    const m = new Mesh(new CylinderGeometry(hh * 0.045, hh * 0.07, hh, 14), M.minora);
    m.position.y = hh / 2;
    const p = new Mesh(new CylinderGeometry(hh * 0.075, hh * 0.06, hh * 0.06, 14), M.gumbaz);
    p.position.y = hh * 0.9;
    const t = new Mesh(new ConeGeometry(hh * 0.05, hh * 0.12, 10), M.gumbaz);
    t.position.y = hh + hh * 0.05;
    gr.add(m, p, t);
    gr.position.set(x, 0, z);
    g.add(gr);
    return gr;
  };
  const qalaMinora = (hh, x, z, g = uzoq) => {
    const gr = new Group();
    const m = new Mesh(new CylinderGeometry(hh * 0.16, hh * 0.18, hh, 12), M.minora);
    m.position.y = hh / 2;
    const t = new Mesh(new ConeGeometry(hh * 0.22, hh * 0.4, 12), M.tom);
    t.position.y = hh + hh * 0.2;
    gr.add(m, t);
    gr.position.set(x, 0, z);
    g.add(gr);
    return gr;
  };
  const daraxt = (hh, x, z, g = uzoq) => {
    const gr = new Group();
    const t = new Mesh(new CylinderGeometry(hh * 0.05, hh * 0.07, hh * 0.5, 8), M.tana);
    t.position.y = hh * 0.25;
    gr.add(t);
    for (const [dy, rr] of [
      [0.55, 0.32],
      [0.78, 0.25],
    ]) {
      const b = new Mesh(new SphereGeometry(hh * rr, 9, 7), M.barg);
      b.position.y = hh * dy;
      b.castShadow = kuchli;
      gr.add(b);
    }
    gr.position.set(x, 0, z);
    g.add(gr);
    return gr;
  };
  // joyga qarab uzoqdagi manzara
  const katta = joyId === 'qasr' ? (rr, x, z) => qalaMinora(rr * 2.2, x, z) : joyId === 'bog' ? (rr, x, z) => daraxt(rr * 2, x, z) : gumbaz;
  const ingichka = joyId === 'qasr' ? (hh, x, z) => qalaMinora(hh * 0.8, x, z) : joyId === 'bog' ? (hh, x, z) => daraxt(hh * 0.6, x, z) : minora;
  [
    [9, -30, -62],
    [6, 22, -70],
    [12, 46, -55],
    [7, -55, -40],
    [5, 60, -30],
    [8, -12, -85],
  ].forEach(([rr, x, z]) => katta(rr, x, z));
  [
    [30, -18, -66],
    [26, 34, -60],
    [22, -44, -52],
    [34, 8, -80],
  ].forEach(([hh, x, z]) => ingichka(hh, x, z));
  scene.add(uzoq);

  // ---------- Yo'lak bo'lagi (xona) ----------
  const segmentlar = [];
  function segment(O, soni) {
    const g = new Group();
    g.position.copy(O);
    const qosh = (geo, mat, soya = true) => {
      const m = new Mesh(geo, mat);
      m.receiveShadow = soya && kuchli;
      g.add(m);
      return m;
    };
    const pol = qosh(new PlaneGeometry(W, L + 1.4), M.pol);
    pol.rotation.x = -Math.PI / 2;
    pol.position.z = -(L + 1.4) / 2 + 0.7;
    const gilam = qosh(new PlaneGeometry(2.2, L + 1.4), M.gilam);
    gilam.rotation.x = -Math.PI / 2;
    gilam.position.set(0, 0.01, pol.position.z);
    for (const s of [-1, 1]) {
      const d = qosh(new PlaneGeometry(L + 0.6, H), M.yon);
      d.rotation.y = s * -Math.PI / 2;
      d.position.set((s * W) / 2, H / 2, -L / 2 + 0.3);
      for (const z of [-3.5, -9]) {
        const x = s * (W / 2 - 0.9);
        if (joyId === 'qasr') {
          // devordagi mash'ala
          const tq = new Mesh(new CylinderGeometry(0.06, 0.04, 0.6, 6), M.tutqich);
          tq.position.set(s * (W / 2 - 0.15), 2.7, z);
          tq.rotation.z = s * 0.5;
          const ol = new Mesh(new ConeGeometry(0.13, 0.38, 7), M.olov);
          ol.position.set(s * (W / 2 - 0.3), 3.15, z);
          ol.userData.olov = 1;
          g.add(tq, ol);
        } else if (joyId === 'bog') {
          // gulli buta
          const b = new Mesh(new SphereGeometry(0.7, 9, 7), M.barg);
          b.position.set(x, 0.55, z);
          b.scale.y = 0.8;
          b.castShadow = kuchli;
          g.add(b);
          for (let f = 0; f < 6; f++) {
            const gl = new Mesh(new SphereGeometry(0.09, 6, 5), M.gul);
            const a = f * 1.05;
            gl.position.set(x + Math.cos(a) * 0.55, 0.6 + Math.sin(f * 2.1) * 0.25, z + Math.sin(a) * 0.55);
            g.add(gl);
          }
        } else {
          // sarv daraxti tuvakda
          const t = new Mesh(new CylinderGeometry(0.42, 0.32, 0.55, 10), M.tuvak);
          t.position.set(x, 0.27, z);
          const sv = new Mesh(new ConeGeometry(0.55, 2.6, 7), M.sarv);
          sv.position.set(x, 1.85, z);
          sv.castShadow = t.castShadow = kuchli;
          g.add(t, sv);
        }
      }
    }
    // oxirgi devor — eshik teshiklari bilan
    const sp = Math.min(2.6, (W - 1.4) / soni);
    const ew = sp * 0.74;
    const dx = Array.from({ length: soni }, (_, k) => (k - (soni - 1) / 2) * sp);
    const devor = new Shape();
    devor.moveTo(-W / 2, 0);
    devor.lineTo(W / 2, 0);
    devor.lineTo(W / 2, H);
    devor.lineTo(-W / 2, H);
    devor.lineTo(-W / 2, 0);
    for (const x of dx) devor.holes.push(ravoqYol(new Path(), x, ew, ESH_H, true));
    const oxir = qosh(new ShapeGeometry(devor, 24), M.oxir);
    oxir.position.z = -L;
    // peshtoq ustidagi ko'k gumbaz (devor ortida, yon tomonda)
    const tomon = segmentlar.length % 2 ? 1 : -1;
    if (joyId === 'qasr') (qalaMinora(10, tomon * 12, -L * 0.55, g), qalaMinora(8, -tomon * 10, -L * 0.3, g));
    else if (joyId === 'bog') (daraxt(9, tomon * 11, -L * 0.55, g), daraxt(7, -tomon * 9.5, -L * 0.3, g));
    else (gumbaz(3.6, tomon * 13.5, -L * 0.55, g), minora(13, -tomon * 9.5, -L * 0.3, g));
    const eshiklar = dx.map((x, k) => {
      const ramka = new Shape();
      ravoqYol(ramka, x, ew + 0.5, ESH_H + 0.32);
      ramka.holes.push(ravoqYol(new Path(), x, ew, ESH_H, true));
      const rm = new Mesh(new ExtrudeGeometry(ramka, { depth: 0.75, bevelEnabled: false, curveSegments: 16 }), ramkaM[k % 4]);
      rm.position.z = -L - 0.62;
      rm.castShadow = kuchli;
      // ichki qorong'i (eshik ortidagi tunnel tubi) — to'g'ri eshikda olib tashlanadi
      const tub = new Mesh(new ShapeGeometry(ravoqYol(new Shape(), 0, ew, ESH_H), 12), M.qorongi);
      tub.position.set(x, 0, -L - 0.6);
      const tabaqa = s => {
        const sh = new Shape();
        const hw = ew / 2;
        const spr = ESH_H - ew * 0.62;
        const kk = spr + (ESH_H - spr) * 0.85;
        sh.moveTo(0, 0);
        sh.lineTo(hw - 0.01, 0);
        sh.lineTo(hw - 0.01, ESH_H - 0.02);
        sh.quadraticCurveTo(0, kk, 0, spr);
        sh.lineTo(0, 0);
        const m = new Mesh(new ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false, curveSegments: 10 }), M.yogoch);
        const pv = new Group();
        pv.add(m);
        pv.position.set(x - (s * ew) / 2, 0, -L - 0.25);
        pv.scale.x = s;
        m.userData.k = k;
        g.add(pv);
        return pv;
      };
      const chap = tabaqa(1);
      const ong = tabaqa(-1);
      const b = new Mesh(new PlaneGeometry(0.78, 0.78), belgi(k));
      b.position.set(x, ESH_H + 0.78, -L + 0.02);
      g.add(rm, tub, b);
      rm.userData.k = k;
      return { x, chap, ong, ramka: rm, tub, k, ochiq: 0, ochQ: 0, mat: ramkaM[k % 4] };
    });
    scene.add(g);
    const s = { g, O: O.clone(), eshiklar, dx, ew };
    segmentlar.push(s);
    return s;
  }

  // ---------- Qahramon (talaba: sariq kofta, to'q ko'k shim, ryukzak) ----------
  const tana = (geo, rang) => {
    const m = new Mesh(geo, new MeshStandardMaterial({ color: rang, roughness: 0.7 }));
    m.castShadow = kuchli;
    return m;
  };
  const qah = new Group();
  const gav = tana(new CapsuleGeometry(0.3, 0.5, 6, 12), '#FFC800');
  gav.position.y = 1.15;
  const bosh = tana(new SphereGeometry(0.26, 18, 14), '#e8b98a');
  bosh.position.y = 1.72;
  const soch = tana(new SphereGeometry(0.275, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#2b1d14');
  soch.position.y = 1.74;
  soch.rotation.x = 0.25;
  const ryuk = tana(new BoxGeometry(0.46, 0.52, 0.22), '#0F172A');
  ryuk.position.set(0, 1.2, 0.3);
  const oyoq = s => {
    const p = new Group();
    p.position.set(s * 0.14, 0.78, 0);
    const o = tana(new CapsuleGeometry(0.11, 0.42, 4, 8), '#0F172A');
    o.position.y = -0.36;
    const t = tana(new BoxGeometry(0.2, 0.12, 0.32), '#f5f5f5');
    t.position.set(0, -0.72, -0.06);
    p.add(o, t);
    qah.add(p);
    return p;
  };
  const qol = s => {
    const p = new Group();
    p.position.set(s * 0.38, 1.42, 0);
    const o = tana(new CapsuleGeometry(0.085, 0.42, 4, 8), '#FFC800');
    o.position.y = -0.3;
    const k = tana(new SphereGeometry(0.09, 10, 8), '#e8b98a');
    k.position.y = -0.6;
    p.add(o, k);
    qah.add(p);
    return p;
  };
  qah.add(gav, bosh, soch, ryuk);
  const oyoqlar = [oyoq(-1), oyoq(1)];
  const qollar = [qol(-1), qol(1)];
  scene.add(qah);

  // ---------- Qora soya (quvg'inchi) ----------
  const soya = new Group();
  soya.scale.setScalar(0.8);
  const soyaM = new MeshBasicMaterial({ color: '#0d0716', transparent: true, opacity: 0.8, depthWrite: false, fog: false });
  const bulut = [];
  for (let i = 0; i < 14; i++) {
    const m = new Mesh(new SphereGeometry(0.45 + (i % 3) * 0.18, 12, 10), soyaM);
    m.userData = { a: i * 0.7, r: 0.2 + (i % 4) * 0.12, y: 0.9 + (i % 5) * 0.28 };
    soya.add(m);
    bulut.push(m);
  }
  const kozM = new MeshBasicMaterial({ color: '#ffd23a' });
  const kozlar = [-0.22, 0.22].map(x => {
    const k = new Mesh(new SphereGeometry(0.08, 8, 6), kozM);
    k.position.set(x, 1.75, -0.62);
    k.scale.y = 0.55;
    soya.add(k);
    return k;
  });
  const dog = new Mesh(new CircleGeometry(1.3, 24), new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false }));
  dog.rotation.x = -Math.PI / 2;
  dog.position.y = 0.02;
  soya.add(dog);
  scene.add(soya);

  // ---------- Uchqunlar (to'g'ri javob) ----------
  const uchqun = [];
  const uchqunM = ['#FFC800', '#3fb0d9', '#ffffff', '#26890c'].map(c => new MeshBasicMaterial({ color: c }));
  const uchqunG = new BoxGeometry(0.09, 0.09, 0.09);
  const portla = (p, son = 26) => {
    for (let i = 0; i < son; i++) {
      const m = new Mesh(uchqunG, uchqunM[i % 4]);
      m.position.copy(p);
      m.userData.v = new Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 3);
      m.userData.t = 1.2;
      scene.add(m);
      uchqun.push(m);
    }
  };

  // ---------- Harakat ----------
  const poz = new Vector3(0, 0, 0);
  let maqsad = null; // {x, z, v, res}
  const yur = (x, z, v = 7) => new Promise(res => (maqsad = { x, z, v, res }));
  const kut = ms => new Promise(res => X.later(res, ms));
  let yugurish = 0;
  let silkinish = 0;
  let xato = 0;
  let soyaUzoq = 9;
  let soyaHujum = 0;
  let joriy = null;
  let tanlov = -1;
  let tanlashMumkin = false;
  let savolNode = null;

  const kamPoz = new Vector3(0, 3.1, 6);
  const kamQara = new Vector3(0, 1.6, -4);

  // ---------- Kirish: klaviatura, surish, bosish ----------
  const belgila = k => {
    if (!tanlashMumkin || !joriy) return;
    tanlov = Math.max(0, Math.min(joriy.eshiklar.length - 1, k));
    savolNode?.tugmalar.forEach((b, j) => b.classList.toggle('o-jav--tanlangan', j === tanlov));
    yur(joriy.O.x + joriy.dx[tanlov], joriy.O.z + TOX, 5);
  };
  const kir = k => tanlashMumkin && savolNode && k >= 0 && savolNode.tanla(k);
  const tugma = e => {
    if (!canvas.isConnected) return removeEventListener('keydown', tugma);
    if (!tanlashMumkin || !joriy) return;
    if (e.key === 'ArrowLeft') (belgila(tanlov < 0 ? Math.floor((joriy.eshiklar.length - 1) / 2) : tanlov - 1), e.preventDefault());
    else if (e.key === 'ArrowRight') (belgila(tanlov < 0 ? Math.ceil((joriy.eshiklar.length - 1) / 2) : tanlov + 1), e.preventDefault());
    else if ((e.key === 'Enter' || e.key === 'ArrowUp' || e.key === ' ') && tanlov >= 0) (kir(tanlov), e.preventDefault());
    else if (/^[1-8]$/.test(e.key)) kir(+e.key - 1);
  };
  addEventListener('keydown', tugma);
  const ray = new Raycaster();
  let bos = null;
  canvas.addEventListener('pointerdown', e => (bos = { x: e.clientX, y: e.clientY, t: performance.now() }));
  canvas.addEventListener('pointerup', e => {
    if (!bos || !joriy) return;
    const dxp = e.clientX - bos.x;
    const dyp = e.clientY - bos.y;
    bos = null;
    if (Math.abs(dxp) > 30 && Math.abs(dxp) > Math.abs(dyp)) {
      const bosh0 = tanlov < 0 ? (dxp < 0 ? Math.floor((joriy.eshiklar.length - 1) / 2) + 1 : Math.ceil((joriy.eshiklar.length - 1) / 2) - 1) : tanlov;
      return belgila(bosh0 + (dxp < 0 ? -1 : 1));
    }
    if (dyp < -40 && tanlov >= 0) return kir(tanlov);
    // bosish: qaysi eshikka tegdi
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), kamera);
    const hit = ray.intersectObjects(joriy.g.children, true).find(x => x.object.userData.k !== undefined);
    if (hit) kir(hit.object.userData.k);
  });
  canvas.style.touchAction = 'none';

  // ---------- Kadr sikli ----------
  const ol = new ResizeObserver(() => {
    const { width, height } = sahna.getBoundingClientRect();
    if (!width || !height) return;
    r.setSize(width, height, false);
    kamera.aspect = width / height;
    kamera.fov = width / height < 1.1 ? 64 : 56;
    kamera.updateProjectionMatrix();
  });
  ol.observe(sahna);
  let oldingi = performance.now();
  let vaqt = 0;
  let kadrlar = 0;
  let sekinKadr = 0;
  const tozala = () => {
    ol.disconnect();
    removeEventListener('keydown', tugma);
    scene.traverse(o => o.geometry?.dispose());
    for (const m of Object.values(M)) (m.map?.dispose(), m.dispose());
    r.dispose();
  };
  const sikl = now => {
    if (!canvas.isConnected) return tozala();
    requestAnimationFrame(sikl);
    const dt = Math.min(0.05, (now - oldingi) / 1000);
    oldingi = now;
    vaqt += dt;
    // kuchsiz qurilma: 2 soniyadan keyin kadr sekin bo'lsa — piksel va soya pasayadi
    if (kadrlar < 240) {
      kadrlar++;
      if (dt > 0.034) sekinKadr++;
      if (kadrlar === 120 && sekinKadr > 50 && piksel > 0.8) {
        piksel = Math.max(0.75, piksel * 0.66);
        r.setPixelRatio(piksel);
        r.shadowMap.enabled = false;
        ol.disconnect();
        ol.observe(sahna);
      }
    }
    // qahramon harakati
    if (maqsad) {
      const dx = maqsad.x - poz.x;
      const dz = maqsad.z - poz.z;
      const d = Math.hypot(dx, dz);
      const qadam = maqsad.v * dt;
      if (d <= qadam) {
        poz.x = maqsad.x;
        poz.z = maqsad.z;
        const res = maqsad.res;
        maqsad = null;
        res();
      } else {
        poz.x += (dx / d) * qadam;
        poz.z += (dz / d) * qadam;
        qah.rotation.y += (Math.atan2(-dx, -dz) * 0.6 - qah.rotation.y) * Math.min(1, dt * 10);
      }
    } else qah.rotation.y *= 1 - Math.min(1, dt * 6);
    yugurish += ((maqsad ? 1 : 0) - yugurish) * Math.min(1, dt * 8);
    const f = vaqt * 13;
    oyoqlar[0].rotation.x = Math.sin(f) * 0.9 * yugurish;
    oyoqlar[1].rotation.x = -Math.sin(f) * 0.9 * yugurish;
    qollar[0].rotation.x = -Math.sin(f) * 0.8 * yugurish;
    qollar[1].rotation.x = Math.sin(f) * 0.8 * yugurish;
    qah.position.set(poz.x, Math.abs(Math.sin(f)) * 0.12 * yugurish + Math.sin(vaqt * 2) * 0.015, poz.z);
    // soya: orqada, xato ko'payganda yaqinlashadi
    // 0 xato — soya kamera ortida (ko'rinmaydi), har xatoda yaqinlashib ekran pastidan chiqadi
    const kerak = [9.5, 5.4, 3.7, 2.2][Math.min(3, xato)] - soyaHujum * 1.6;
    soyaUzoq += (kerak - soyaUzoq) * Math.min(1, dt * 2.5);
    soya.position.set(poz.x + 1.1 + Math.sin(vaqt * 0.9) * 0.5, Math.sin(vaqt * 2.3) * 0.1, poz.z + soyaUzoq);
    bulut.forEach((m, i) => {
      const u = m.userData;
      m.position.set(Math.cos(vaqt * 1.7 + u.a) * u.r * 2, u.y + Math.sin(vaqt * 2.1 + i) * 0.15, Math.sin(vaqt * 1.3 + u.a) * u.r);
      const s = 1 + Math.sin(vaqt * 3 + i) * 0.12;
      m.scale.setScalar(s);
    });
    kozlar.forEach(k => (k.scale.y = Math.sin(vaqt * 0.8) > 0.96 ? 0.1 : 0.55));
    soyaHujum *= 1 - Math.min(1, dt * 1.6);
    // mash'alalar lipillaydi
    if (joyId === 'qasr') for (const s of segmentlar) for (const c of s.g.children) if (c.userData.olov) c.scale.set(1, 0.85 + Math.sin(vaqt * 17 + c.position.z * 3) * 0.18, 1);
    // eshiklar
    for (const s of segmentlar)
      for (const e of s.eshiklar) {
        e.ochiq += (e.ochQ - e.ochiq) * Math.min(1, dt * 4);
        e.chap.rotation.y = e.ochiq * 1.6;
        e.ong.rotation.y = -e.ochiq * 1.6;
        const tanlangan = s === joriy && tanlashMumkin && e.k === tanlov;
        e.mat.emissiveIntensity = tanlangan ? 0.35 + Math.sin(vaqt * 6) * 0.15 : e.yonsin ? 0.5 + Math.sin(vaqt * 8) * 0.25 : 0;
      }
    // uchqunlar
    for (let i = uchqun.length - 1; i >= 0; i--) {
      const m = uchqun[i];
      m.userData.t -= dt;
      m.userData.v.y -= 9 * dt;
      m.position.addScaledVector(m.userData.v, dt);
      m.rotation.x += dt * 8;
      if (m.userData.t <= 0) (scene.remove(m), uchqun.splice(i, 1));
    }
    // kamera — qahramon ortidan
    silkinish *= 1 - Math.min(1, dt * 5);
    const sk = silkinish * 0.25;
    kamPoz.lerp(new Vector3(poz.x * 0.75, 3.4, poz.z + 7.2), Math.min(1, dt * 4));
    kamQara.lerp(new Vector3(poz.x * 0.9, 1.5, poz.z - 5), Math.min(1, dt * 5));
    kamera.position.set(kamPoz.x + (Math.random() - 0.5) * sk, kamPoz.y + (Math.random() - 0.5) * sk, kamPoz.z);
    kamera.lookAt(kamQara);
    quyosh.position.set(poz.x + 9, 16, poz.z + 7);
    quyosh.target.position.set(poz.x, 0, poz.z - 4);
    uzoq.position.set(kamera.position.x, 0, kamera.position.z);
    r.render(scene, kamera);
  };
  requestAnimationFrame(sikl);

  // ---------- O'yin oqimi ----------
  let i = 0;
  let ok = 0;
  joriy = segment(new Vector3(0, 0, 0), qs[0].o.length);
  const flash = sinf => {
    flesh.className = 'o-l3__flesh';
    void flesh.offsetWidth;
    flesh.className = 'o-l3__flesh ' + sinf;
  };

  async function xona() {
    const q = qs[i];
    xonaChip.textContent = 'Xona ' + (i + 1) + ' / ' + N;
    tanlov = -1;
    savolNode = savol(X, q, { sek: 30, pick: (j, g) => tanlandi(j, g) });
    mount(savolJoy, savolNode);
    tanlashMumkin = true;
    await yur(joriy.O.x, joriy.O.z + TOX, 7);
    if (i === 0) X.later(() => maslahat.classList.add('yoq'), 4500);
  }

  async function otish(e) {
    // to'g'ri eshik: keyingi xona ortida quriladi, eshik ochiladi, qahramon o'tadi
    const s = joriy;
    e.tub.visible = false;
    const keyingi = i + 1 < N ? segment(new Vector3(s.O.x + e.x, 0, s.O.z - L - 0.62), qs[i + 1].o.length) : null;
    e.ochQ = 1;
    e.yonsin = true;
    portla(new Vector3(s.O.x + e.x, 2.4, s.O.z - L + 0.6));
    await kut(350);
    await yur(s.O.x + e.x, s.O.z - L + 1, 6);
    await yur(s.O.x + e.x, s.O.z - L - 1.2, 7);
    e.yonsin = false;
    if (keyingi) {
      joriy = keyingi;
      X.later(() => {
        // eski xona kamera ortida qoldi — olib tashlanadi
        const idx = segmentlar.indexOf(s);
        if (idx >= 0) segmentlar.splice(idx, 1);
        scene.remove(s.g);
        s.g.traverse(o => o.geometry?.dispose());
      }, 1600);
    }
  }

  async function tanlandi(j, g) {
    tanlashMumkin = false;
    const s = joriy;
    if (maqsad) await new Promise(res => X.later(res, 50));
    if (g) {
      ok++;
      flash('ok');
      await otish(s.eshiklar[j]);
    } else {
      xato++;
      soyaHujum = 1;
      qorongu.style.opacity = String(Math.min(1, xato / 2.2));
      if (j >= 0) {
        const e = s.eshiklar[j];
        await yur(s.O.x + e.x, s.O.z + TOX, 6);
        await yur(s.O.x + e.x, s.O.z - L + 1.1, 6);
        // xato eshik ortida g'isht devor
        const gd = new Mesh(new ShapeGeometry(ravoqYol(new Shape(), 0, s.ew, ESH_H), 12), M.gisht);
        gd.position.set(e.x, 0, -L - 0.5);
        s.g.add(gd);
        e.tub.visible = false;
        e.ochQ = 1;
        await kut(380);
        flash('xato');
        silkinish = 1;
        await yur(s.O.x + e.x, s.O.z + TOX + 0.8, 9);
        e.ochQ = 0;
      } else {
        flash('xato');
        silkinish = 1;
      }
      await kut(350);
      const c = s.eshiklar[qs[i].c];
      if (!c) return keyin();
      c.yonsin = true;
      await yur(s.O.x + c.x, s.O.z + TOX, 6);
      await otish(c);
    }
    keyin();
  }

  function keyin() {
    i++;
    if (i >= N) {
      portla(new Vector3(poz.x, 2, poz.z - 2), 40);
      return X.later(() => X.fin(ok / N, N), 700);
    }
    xona();
  }

  xona();
}
