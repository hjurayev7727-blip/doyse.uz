// 21.12 (Sultan: «bor o'yinimizni 3D qilsak — Labirint»): 3D Labirint, sharqona madrasa yo'laklari.
// Yo'lak oxirida eshiklar, har eshik — javob (rangli ramka, ustida harf va javob matni yozilgan lavha).
// To'g'ri eshik ochilib keyingi yo'lakka o'tiladi; xato eshik ortida g'isht devor, qora soya yaqinlashadi.
// 21.12 (Sultan: «savollar o'yin ichida, o'zi yursin»): qahramon — realistik talaba (yigit yoki qiz, Mixamo modeli),
// o'yinchi uni yo'lakda o'zi yurgizadi (joystik/WASD). Savol qahramon tepasida suzadi, javoblar — eshiklar ustidagi
// lavhalarda. Eshikka kirib borilsa — javob tanlanadi.
// Grafika qurilmaga qarab: kuchli qurilmada soya va silliqlash, kuchsizda yengil (FPS past bo'lsa o'zi pasayadi).
// Lazy chunk: faqat Labirint ochilganda yuklanadi (birinchi ochilish byudjetiga kirmaydi).
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AnimationMixer,
  Box3,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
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
  Points,
  PointsMaterial,
  Quaternion,
  Raycaster,
  MirroredRepeatWrapping,
  RepeatWrapping,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { h, mount } from '../core/dom.js';
import { savolOram, boshqaruv, oyinHud, sigdir, kanvasTex, matnChiz } from './yurish.js';
import { ovozlar } from './ovoz.js';
import './labirint3d.css';

// 21.12 (Sultan: «bahaybat, premium, cheksizdek»): yo'laklar uzun va baland, eshiklar katta
const L = 22; // yo'lak uzunligi
const W = 12; // yo'lak kengligi
const H = 10; // devor balandligi
const ESH_H = 4.9; // eshik balandligi
const OX_H = 7.4; // oxirgi devor yon devorlardan past — ortida osmon va keyingi ulkan yo'lak ko'rinadi
const TOX = -L + 12; // savol boshida qahramon turadigan joy (yo'lak boshidan)
const BL = 9; // 22.12 (Sultan: «erkin yuradi, chorrahada tanlaydi»): har javob — eshikdan keyingi tor tarmoq yo'lak
const FA = -12.2; // 22.12 (Sultan: zina, ko'prik, hovuz, bog'): xona o'rtasidagi to'siq boshi (nisbiy z)
const FB = -17.2; // to'siq oxiri
const TURLAR = ['hovuz', 'zina', 'bog', 'oddiy'];
const SEK = 45; // 21.12 Sultan: yurish uchun 45 soniya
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

export const TEX = {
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
  // 21.12: qasr ham kunduzi — qorong'i «robot» kayfiyat emas, yorqin va haqiqiy (Sultan)
  qasr: { nom: 'Qadimiy qasr', izoh: 'Tosh devorlar, mash’alalar, minoralar', fon: 'linear-gradient(160deg,#5aa6e0,#e7c48a 55%,#8a7a62)', osmon: ['#4f9fe0', '#a8d3f2', '#f3e2c0'], tuman: '#e6d9c2', hemi: ['#fff1dc', '#8a7458', 1.3], quyosh: ['#ffe6bf', 2.5] },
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

const QAHRAMON = { yigit: 'Talaba yigit', qiz: 'Talaba qiz' };
function yukla(kim) {
  const l = new GLTFLoader();
  // CSP: blob: fetch yo'q — teksturalar <img> orqali (qala3d.js bilan bir xil)
  l.register(parser => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return { name: 'dy_img_tekstura' };
  });
  return Promise.all([l.loadAsync('/rasm/oyin/l3/talaba-' + kim + '.glb'), l.loadAsync('/rasm/oyin/qala3d/harakat2.glb')]).then(([qah, harakat]) => ({ qah, harakat }));
}

export function labirint3d(X, n, opt) {
  X.el.className = 'o-sahna-ichi o-l3';
  X.el.style.removeProperty('--sahna-fon');
  const eski = localStorage.getItem('dy_l3_joy');
  let kim = localStorage.getItem('dy_l3_qah') === 'qiz' ? 'qiz' : 'yigit';
  const tanla = id => {
    localStorage.setItem('dy_l3_joy', id);
    localStorage.setItem('dy_l3_qah', kim);
    mount(X.el, h('div.o-l3-tanlov', h('div.imt-kutish__aylana'), h('h2', 'Labirint ochilmoqda…')));
    yukla(kim)
      .then(A => X.el.isConnected && oyna(X, n, opt, id, A))
      .catch(() => X.el.isConnected && oyna(X, n, opt, id, null));
  };
  const qahTugma = Object.entries(QAHRAMON).map(([k, nom]) =>
    h('button.o-l3-qah', { type: 'button', class: k === kim ? 'tanlangan' : '', 'aria-pressed': String(k === kim), onclick: e => {
      kim = k;
      for (const b of e.currentTarget.parentNode.children) (b.classList.toggle('tanlangan', b === e.currentTarget), b.setAttribute('aria-pressed', String(b === e.currentTarget)));
    } }, h('span.o-l3-qah__ik', k === 'qiz' ? '👩‍🎓' : '👨‍🎓'), nom),
  );
  mount(
    X.el,
    h(
      'div.o-l3-tanlov',
      h('h2', 'Qahramoningiz'),
      h('div.o-l3-tanlov__qah', qahTugma),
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

function oyna(X, n, _opt, joyId, A) {
  const J = JOYLAR[joyId] || JOYLAR.madrasa;
  const qs = X.take('q', n);
  const N = qs.length;
  const kuchli = kuchlimi();

  // ---------- DOM ----------
  const canvas = h('canvas.o-l3__kanvas');
  const xonaChip = h('span.o-l3__chip');
  const maslahat = h('p.o-l3__maslahat', 'To‘g‘ri javob eshigiga kirib boring. Xato eshik ortida — devor va qora soya');
  const flesh = h('i.o-l3__flesh');
  const qorongu = h('i.o-l3__qorongu');
  const sahna = h('div.o-l3__sahna', canvas, qorongu, maslahat, flesh);
  const vaqtChip = h('span.o-l3__chip.o-l3__vaqt');
  const yaqinHarf = h('b.o-l3__yaqin-harf');
  const yaqinMatn = h('span.o-l3__yaqin-matn');
  const yaqin = h('div.o-l3__yaqin', yaqinHarf, yaqinMatn);
  sahna.append(h('div.o-l3__chiplar', xonaChip, vaqtChip), yaqin);
  const ildiz = h('div.o-l3__ildiz', sahna);
  mount(X.el, ildiz);
  // 22.12 (Sultan karta: musiqa va jonli bezaklar): sokin dutor kuyi, eshik/soya/qadam ovozlari, 🔊 tugma
  const ovoz = ovozlar('labirint');
  const ovozTugma = h('button.o-l3__ovoz', { type: 'button', 'aria-label': 'Ovoz', onpointerdown: e => e.stopPropagation(), onclick: () => (ovozTugma.textContent = ovoz.almashtir() ? '🔊' : '🔇') }, ovoz.yoq ? '🔊' : '🔇');
  sahna.append(ovozTugma);
  ovoz.musiqa(true);

  // ---------- Renderer ----------
  const r = new WebGLRenderer({ canvas, antialias: kuchli, powerPreference: kuchli ? 'high-performance' : 'low-power' });
  let piksel = Math.min(devicePixelRatio || 1, kuchli ? 2 : 1.25);
  r.setPixelRatio(piksel);
  r.toneMapping = ACESFilmicToneMapping;
  r.toneMappingExposure = 1.18;
  r.outputColorSpace = SRGBColorSpace;
  r.shadowMap.enabled = kuchli;
  r.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  scene.background = TEX.osmonR(...J.osmon);
  scene.fog = new Fog(J.tuman, 40, 170);
  const kamera = new PerspectiveCamera(58, 1, 0.1, 400);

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
  // Gemini teksturalari (<img> orqali — CSP: blob/WASM yo'q)
  const rasmT = (nom, rx, ry) => {
    const t = new TextureLoader().load(`/rasm/oyin/l3/${nom}.webp`);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = kuchli ? 8 : 2;
    t.repeat.set(rx, ry);
    return t;
  };
  const bogmi = joyId === 'bog';
  const madrasami = joyId === 'madrasa';
  const koshinT = TEX.koshin();
  koshinT.repeat.set(1.2, 1.2);
  const gishtT = TEX.gisht();
  gishtT.repeat.set(0.7, 0.7);
  const M = {
    pol: new MeshStandardMaterial({ map: bogmi ? polT : rasmT('marmar', W / 3, (L + 1.4) / 3), roughness: bogmi ? 0.9 : 0.35 }),
    gilam: new MeshStandardMaterial({ map: gilamT, roughness: 1 }),
    yon: new MeshStandardMaterial({ map: rasmT(bogmi ? 'buta' : 'tosh', L / 4, H / 4), roughness: 0.95 }),
    oxir: new MeshStandardMaterial({ map: rasmT(bogmi ? 'buta' : 'tosh', 1 / 4, 1 / 4), roughness: 0.95 }),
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
    // ulkan yo'lak bezaklari: ustunlar, ravoqli tokchalar, hoshiya
    ustun: new MeshStandardMaterial({ map: rasmT(madrasami ? 'koshin' : 'tosh', 0.35, H / 2.5), roughness: madrasami ? 0.45 : 0.9 }),
    tokcha: new MeshStandardMaterial({ map: rasmT(madrasami ? 'koshin' : 'tosh', 1 / 1.8, 1 / 1.8), roughness: madrasami ? 0.4 : 0.9, color: madrasami ? '#ffffff' : '#cdbba0' }),
    hoshiya: new MeshStandardMaterial({ color: madrasami ? '#e8c36a' : '#b89a6e', roughness: 0.4, metalness: madrasami ? 0.45 : 0.1 }),
  };
  // 22.12: tanga, kalit, yashirin xona, hovuz
  M.zina = new MeshStandardMaterial({ map: bogmi ? TEX.yogoch() : rasmT('marmar', 6, 0.4), roughness: 0.45 });
  M.tarmoq = new MeshStandardMaterial({ map: rasmT(bogmi ? 'buta' : madrasami ? 'koshin' : 'tosh', BL / 3, OX_H / 3), roughness: madrasami ? 0.45 : 0.95 });
  M.oltin = new MeshStandardMaterial({ color: '#ffc800', roughness: 0.25, metalness: 0.8, emissive: new Color('#a86b00'), emissiveIntensity: 0.55 });
  M.suv = new MeshStandardMaterial({ color: '#2b8fb8', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.86, emissive: new Color('#0b3c55'), emissiveIntensity: 0.5 });
  M.nur = new MeshBasicMaterial({ color: '#ffe49a', transparent: true, opacity: 0.22, blending: AdditiveBlending, depthWrite: false, fog: false });
  M.xazina = new MeshBasicMaterial({ color: '#ffcf6b', fog: false });
  M.sandiq = new MeshStandardMaterial({ map: TEX.yogoch(), color: '#9a5b2c', roughness: 0.7 });
  const ramkaM = RANG.map(c => new MeshStandardMaterial({ color: c, map: koshinT, roughness: 0.5, emissive: new Color(c), emissiveIntensity: 0 }));
  const lavhaTex = (k, matn, nisbat) =>
    kanvasTex(Math.round(300 * nisbat), 300, (g, w, hh) => {
      g.fillStyle = '#fbf3df';
      g.fillRect(0, 0, w, hh);
      g.lineWidth = 14;
      g.strokeStyle = RANG[k % 4];
      g.strokeRect(7, 7, w - 14, hh - 14);
      g.beginPath();
      g.arc(w / 2, 58, 36, 0, Math.PI * 2);
      g.fillStyle = RANG[k % 4];
      g.fill();
      g.fillStyle = '#fff';
      g.font = '900 44px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(HARF[k], w / 2, 61);
      const t = sigdir(g, matn, w - 44, hh - 120, { max: 40, min: 16, qalin: 800 });
      matnChiz(g, t, w / 2, 100 + (hh - 112) / 2, '#1d1d1f', null);
    });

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
  // 21.12: bahaybat va cheksiz — uzoqdagi gumbaz/minoralar 1,7 barobar katta va uzoqroqda
  [
    [9, -30, -62],
    [6, 22, -70],
    [12, 46, -55],
    [7, -55, -40],
    [5, 60, -30],
    [8, -12, -85],
    [10, 80, -95],
    [9, -85, -100],
  ].forEach(([rr, x, z]) => katta(rr * 1.7, x * 1.5, z * 1.5));
  [
    [30, -18, -66],
    [26, 34, -60],
    [22, -44, -52],
    [34, 8, -80],
    [28, -70, -90],
    [30, 62, -110],
  ].forEach(([hh, x, z]) => ingichka(hh * 1.7, x * 1.5, z * 1.5));
  // Gemini panoramasi (tog'lar, osmon) — kamera bilan yuradigan ulkan silindr
  {
    const t = new TextureLoader().load('/rasm/oyin/qala3d/fon.webp');
    t.colorSpace = SRGBColorSpace;
    t.wrapS = MirroredRepeatWrapping;
    t.repeat.set(4, 1);
    const fon = new Mesh(new CylinderGeometry(300, 300, 363, 64, 1, true), new MeshBasicMaterial({ map: t, side: DoubleSide, fog: false, toneMapped: false, color: bogmi ? '#f4fff0' : '#ffffff' }));
    fon.position.y = 30;
    uzoq.add(fon);
  }
  scene.add(uzoq);

  // ---------- 22.12: jonli bezaklar — kaptarlar galasi va havoda yaltiroq zarrachalar ----------
  const kaptarlar = [];
  {
    const tanaG = new SphereGeometry(0.16, 10, 8);
    tanaG.scale(1, 0.85, 1.9);
    const boshG = new SphereGeometry(0.1, 8, 6);
    const qanotG = new PlaneGeometry(0.42, 0.2);
    qanotG.translate(0.21, 0, 0);
    const rangi = bogmi ? ['#f4f4f0', '#d9d4cc', '#b8b2aa'] : ['#c9ccd3', '#e9e9ec', '#8f949e'];
    const KS = kuchli ? 11 : 6;
    for (let k = 0; k < KS; k++) {
      const m = new MeshStandardMaterial({ color: rangi[k % 3], roughness: 0.8, side: DoubleSide });
      const g = new Group();
      const t = new Mesh(tanaG, m);
      const b = new Mesh(boshG, m);
      b.position.set(0, 0.08, -0.3);
      const q1 = new Mesh(qanotG, m);
      const q2 = new Mesh(qanotG, m);
      q2.scale.x = -1;
      g.add(t, b, q1, q2);
      g.scale.setScalar(1.5);
      scene.add(g);
      kaptarlar.push({ g, q1, q2, a: (k / KS) * Math.PI * 2, r: 7 + Math.random() * 5, y: 7.5 + Math.random() * 3.5, v: 0.32 + Math.random() * 0.12, f: Math.random() * 6 });
    }
  }
  const zarraSoni = kuchli ? 160 : 60;
  const zarraPoz = new Float32Array(zarraSoni * 3);
  for (let k = 0; k < zarraSoni; k++) zarraPoz.set([(Math.random() - 0.5) * 14, 0.3 + Math.random() * 6, (Math.random() - 0.5) * 16], k * 3);
  const zarraGeo = new BufferGeometry();
  zarraGeo.setAttribute('position', new Float32BufferAttribute(zarraPoz, 3));
  const zarralar = new Points(
    zarraGeo,
    new PointsMaterial({
      size: bogmi ? 0.11 : 0.07,
      map: kanvas(64, 64, (g, w) => {
        const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, w);
      }),
      color: bogmi ? '#ffc6dc' : '#ffe6a3',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  scene.add(zarralar);
  const kaptarMarkaz = new Vector3();
  let qanotT = 4;

  // ---------- Yo'lak bo'lagi (xona) ----------
  const segmentlar = [];
  let segSon = 0;
  const tangaGeo = new CylinderGeometry(0.26, 0.26, 0.06, 20);
  tangaGeo.rotateX(Math.PI / 2);
  function segment(O, javoblar) {
    const soni = javoblar.length;
    const idx = segSon++;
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
      d.castShadow = false;
      d.rotation.y = s * -Math.PI / 2;
      d.position.set((s * W) / 2, H / 2, -L / 2 + 0.3);
      // bahaybat ravoqli devor: har 5,5 m da ustun, oralig'ida baland o'tkir ravoq tokcha, tepada karniz
      if (joyId !== 'bog') {
        for (let z = -0.2; z > -L - 0.1; z -= 5.5) {
          const u = qosh(new BoxGeometry(0.7, H, 0.7), M.ustun);
          u.position.set(s * (W / 2 - 0.3), H / 2, z);
          u.castShadow = kuchli;
          const b = qosh(new BoxGeometry(0.9, 0.5, 0.9), M.ustun);
          b.position.set(s * (W / 2 - 0.3), 0.25, z);
        }
        for (let z = -2.95; z > -L + 1; z -= 5.5) {
          const tk = qosh(new ShapeGeometry(ravoqYol(new Shape(), 0, 3.6, 7.2), 16), M.tokcha);
          tk.rotation.y = s * -Math.PI / 2;
          tk.position.set(s * (W / 2 - 0.02), 0.9, z);
          const rm = new Shape();
          ravoqYol(rm, 0, 4.1, 7.6);
          rm.holes.push(ravoqYol(new Path(), 0, 3.6, 7.2, true));
          const ram = qosh(new ExtrudeGeometry(rm, { depth: 0.22, bevelEnabled: false, curveSegments: 16 }), M.hoshiya);
          ram.rotation.y = s * -Math.PI / 2;
          ram.position.set(s * (W / 2 - 0.22), 0.7, z);
        }
        const kr = qosh(new BoxGeometry(0.9, 0.55, L + 0.6), M.ustun);
        kr.position.set(s * (W / 2 - 0.25), H - 0.27, -L / 2 + 0.3);
      }
      for (const z of [-3, -8.5, -14, -19.5]) {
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
    devor.lineTo(W / 2, OX_H);
    devor.lineTo(-W / 2, OX_H);
    devor.lineTo(-W / 2, 0);
    for (const x of dx) devor.holes.push(ravoqYol(new Path(), x, ew, ESH_H, true));
    const oxir = qosh(new ShapeGeometry(devor, 24), M.oxir);
    oxir.position.z = -L;
    const kz = qosh(new BoxGeometry(W + 0.4, 0.5, 0.8), M.ustun);
    kz.position.set(0, OX_H + 0.25, -L);
    // peshtoq ustidagi ko'k gumbaz (devor ortida, yon tomonda)
    const tomon = segmentlar.length % 2 ? 1 : -1;
    if (joyId === 'qasr') (qalaMinora(15, tomon * 13, -L * 0.55, g), qalaMinora(12, -tomon * 11, -L * 0.3, g));
    else if (joyId === 'bog') (daraxt(14, tomon * 12, -L * 0.55, g), daraxt(11, -tomon * 10.5, -L * 0.3, g));
    else (gumbaz(5.5, tomon * 14, -L * 0.55, g), minora(21, -tomon * 10, -L * 0.3, g));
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
      // 21.12: eshik ustidagi lavha — harf va javob matni (o'yin ichida)
      const lw = sp * 0.96;
      const b = new Mesh(new PlaneGeometry(lw, 1.3), new MeshBasicMaterial({ map: lavhaTex(k, javoblar[k], lw / 1.3), toneMapped: false }));
      b.position.set(x, ESH_H + 0.32 + 0.78, -L + 0.03);
      b.userData.k = k;
      g.add(rm, tub, b);
      rm.userData.k = k;
      return { x, chap, ong, ramka: rm, tub, k, ochiq: 0, ochQ: 0, mat: ramkaM[k % 4] };
    });
    // 22.12 (Sultan: chorraha, xato — boshi berk ko'cha): har eshik ortida tor tarmoq yo'lak; oxirida qorong'i parda —
    // qayerga olib borishi oldindan ko'rinmaydi. To'g'risi keyingi xonaga ochiladi, xatosi — g'isht devor, boshi berk.
    const tarmoqDevor = new BoxGeometry(sp - ew, OX_H, BL);
    for (let k = 0; k <= soni; k++) {
      const x = k === 0 ? dx[0] - sp / 2 : dx[k - 1] + sp / 2;
      const d = qosh(tarmoqDevor, M.tarmoq);
      d.position.set(x, OX_H / 2, -L - 0.62 - BL / 2);
      d.castShadow = kuchli;
    }
    for (const x of dx) {
      const pl = qosh(new PlaneGeometry(ew + 0.1, BL), M.pol);
      pl.rotation.x = -Math.PI / 2;
      pl.position.set(x, 0.005, -L - 0.62 - BL / 2);
    }
    for (const e of eshiklar) {
      e.tub.position.z = -L - 0.62 - BL + 0.05;
      e.ochQ = 1; // eshiklar ochiq — o'yinchi tarmoqqa kirib boradi
    }
    // ---- 22.12: xona o'rtasida to'siq — hovuz+ko'prik, zina, bog' yoki oddiy ----
    const tur = TURLAR[idx % 4];
    const uzun = FA - FB;
    // nisbiy balandlik (zina, ko'prik ustida)
    const bal = (x, z) => {
      if (z > FA || z < FB) return 0;
      if (tur === 'zina') {
        const u = FA - z;
        if (u < 1.5) return Math.ceil(u / 0.5) * 0.3;
        if (u > uzun - 1.5) return Math.ceil((uzun - u) / 0.5) * 0.3;
        return 0.9;
      }
      if (tur === 'hovuz' && Math.abs(x) < 1.1) return Math.sin((Math.PI * (FA - z)) / uzun) * 0.55;
      return 0;
    };
    // yurib bo'lmaydigan joy (nisbiy)
    const blok = (x, z) => {
      if (tur === 'hovuz') return z < FA + 0.25 && z > FB - 0.25 && Math.abs(x) > 0.9;
      if (tur === 'bog') return z < FA + 0.3 && z > FB - 0.3 && Math.abs(x) > 1.15 && Math.abs(x) < 4.65;
      return false;
    };
    if (tur === 'hovuz') {
      const suv = qosh(new PlaneGeometry(W - 0.3, uzun), M.suv, false);
      suv.rotation.x = -Math.PI / 2;
      suv.position.set(0, 0.04, (FA + FB) / 2);
      for (const [w, d, x, z] of [
        [W - 0.3, 0.35, 0, FA],
        [W - 0.3, 0.35, 0, FB],
      ]) {
        const k = qosh(new BoxGeometry(w, 0.3, d), M.ustun);
        k.position.set(x, 0.15, z);
      }
      // kamarli ko'prik: 10 bo'lak taxta + ikki yonida panjara
      for (let b = 0; b < 10; b++) {
        const z0 = FA - (uzun * (b + 0.5)) / 10;
        const y = Math.sin((Math.PI * (b + 0.5)) / 10) * 0.55;
        const t = qosh(new BoxGeometry(2.1, 0.14, uzun / 10 + 0.04), M.yogoch);
        t.position.set(0, y + 0.02, z0);
        t.rotation.x = Math.cos((Math.PI * (b + 0.5)) / 10) * 0.33;
        t.castShadow = kuchli;
        for (const sx of [-1, 1]) {
          const p = qosh(new BoxGeometry(0.08, 0.9, 0.08), M.yogoch);
          p.position.set(sx * 1.02, y + 0.47, z0);
        }
      }
      for (const sx of [-1, 1]) {
        const r = qosh(new BoxGeometry(0.1, 0.1, uzun + 0.2), M.hoshiya);
        r.position.set(sx * 1.02, 1.12, (FA + FB) / 2);
      }
    } else if (tur === 'zina') {
      for (let k = 1; k <= 3; k++) {
        for (const yon of [0, 1]) {
          const st = qosh(new BoxGeometry(W - 0.2, k * 0.3, 0.5), M.zina);
          st.position.set(0, (k * 0.3) / 2, yon ? FB + (k - 0.5) * 0.5 : FA - (k - 0.5) * 0.5);
          st.castShadow = kuchli;
        }
      }
      const sup = qosh(new BoxGeometry(W - 0.2, 0.9, uzun - 3), M.pol);
      sup.position.set(0, 0.45, (FA + FB) / 2);
      // supa ustida ikki tuvak
      for (const sx of [-1, 1]) {
        const t = qosh(new CylinderGeometry(0.42, 0.32, 0.55, 10), M.tuvak);
        t.position.set(sx * 4.6, 1.17, (FA + FB) / 2);
        const sv = qosh(new ConeGeometry(0.5, 2.2, 7), M.sarv);
        sv.position.set(sx * 4.6, 2.5, (FA + FB) / 2);
      }
    } else if (tur === 'bog') {
      for (const sx of [-1, 1]) {
        const k = qosh(new BoxGeometry(3.5, 0.4, uzun + 0.6), M.tuvak);
        k.position.set(sx * 2.9, 0.2, (FA + FB) / 2);
        const yer = qosh(new BoxGeometry(3.2, 0.06, uzun + 0.3), M.barg);
        yer.position.set(sx * 2.9, 0.42, (FA + FB) / 2);
        for (let b = 0; b < 5; b++) {
          const z0 = FA - 0.5 - b * ((uzun - 1) / 4);
          const bt = qosh(new SphereGeometry(0.55 + (b % 2) * 0.15, 9, 7), M.barg);
          bt.position.set(sx * (2.9 + ((b % 3) - 1) * 0.8), 0.85, z0);
          bt.castShadow = kuchli;
          for (let f = 0; f < 4; f++) {
            const gl = qosh(new SphereGeometry(0.09, 6, 5), M.gul);
            const a = f * 1.6 + b;
            gl.position.set(bt.position.x + Math.cos(a) * 0.5, 1.05 + Math.sin(f * 2.1) * 0.15, z0 + Math.sin(a) * 0.5);
          }
        }
      }
    }
    // ---- tangalar ----
    const tangalar = [];
    for (let k = 0; tangalar.length < 6 && k < 40; k++) {
      const x = [-4.6, -2.4, 0, 2.4, 4.6][(k * 3 + idx) % 5];
      const z = -10.6 - ((k * 1.7 + idx * 0.9) % 10);
      if (blok(x, z) || tangalar.some(t => Math.hypot(t.x - x, t.z - z) < 1.6)) continue;
      const m = qosh(tangaGeo, M.oltin, false);
      m.position.set(x, bal(x, z) + 0.85, z);
      m.castShadow = kuchli;
      tangalar.push({ m, x, z, ol: false, t: 0 });
    }
    // ---- kalit (juft xonalarda) va yashirin xona (toq xonalarda) ----
    const tomonK = idx % 4 < 2 ? 1 : -1;
    let kalit = null;
    let xazina = null;
    if (idx % 2 === 0) {
      const kg = new Group();
      const halqa = new Mesh(new TorusGeometry(0.17, 0.05, 8, 18), M.oltin);
      halqa.position.y = 0.26;
      const dasta = new Mesh(new BoxGeometry(0.08, 0.5, 0.06), M.oltin);
      const tish = new Mesh(new BoxGeometry(0.16, 0.08, 0.06), M.oltin);
      tish.position.set(0.08, -0.2, 0);
      const nur = new Mesh(new CylinderGeometry(0.5, 0.5, 6, 16, 1, true), M.nur);
      nur.position.y = 2.2;
      kg.add(halqa, dasta, tish, nur);
      kg.position.set(tomonK * 4.6, 1.1, -19.6);
      g.add(kg);
      kalit = { m: kg, x: tomonK * 4.6, z: -19.6, ol: false };
    } else {
      const zx = -8.45;
      const xx = tomonK * (W / 2 - 0.12);
      const nurD = qosh(new PlaneGeometry(3.1, 3.6), M.xazina, false);
      nurD.rotation.y = -tomonK * (Math.PI / 2);
      nurD.position.set(tomonK * (W / 2 - 0.04), 1.8, zx);
      const tabaqa = [];
      for (const sz of [-1, 1]) {
        const ilg = new Group();
        ilg.position.set(xx, 0, zx + sz * 1.5);
        const t = new Mesh(new BoxGeometry(0.12, 3.6, 1.5), M.oltin);
        t.position.set(0, 1.8, -sz * 0.75);
        t.castShadow = kuchli;
        ilg.add(t);
        g.add(ilg);
        tabaqa.push({ ilg, sz });
      }
      const qulf = qosh(new BoxGeometry(0.2, 0.32, 0.32), M.tutqich, false);
      qulf.position.set(xx - tomonK * 0.1, 1.6, zx);
      const sandiq = new Group();
      const qt = new Mesh(new BoxGeometry(1, 0.6, 0.7), M.sandiq);
      qt.position.y = 0.3;
      const qq = new Mesh(new BoxGeometry(1.04, 0.2, 0.74), M.oltin);
      qq.position.y = 0.7;
      sandiq.add(qt, qq);
      sandiq.position.set(tomonK * (W / 2 - 0.5), 0, zx);
      sandiq.visible = false;
      g.add(sandiq);
      xazina = { x: tomonK * (W / 2 - 1.2), z: zx, tabaqa, qulf, sandiq, tomon: tomonK, ochiq: 0, ochildi: false, ogoh: 0 };
    }
    scene.add(g);
    const s = { g, O: O.clone(), eshiklar, dx, ew, tur, bal, blok, tangalar, kalit, xazina };
    segmentlar.push(s);
    return s;
  }

  // ---------- Qahramon: realistik talaba (yigit yoki qiz) ----------
  // 21.12: Mixamo modeli; animatsiya — Qal'adagi harakat2.glb (Idle, Walk). Faqat aylanishlar olinadi
  // (boshqa skelet o'lchami — joy siljishlari qo'llanmaydi).
  const qah = new Group();
  let qahMix = null;
  let qahIdle = null;
  let qahYur = null;
  if (A) {
    const o = skClone(A.qah.scene);
    o.updateMatrixWorld(true);
    const bal = new Box3().setFromObject(o).getSize(new Vector3()).y || 1;
    o.scale.multiplyScalar(1.78 / bal);
    o.rotation.y = Math.PI; // model +z ga qaraydi, qahramon esa -z (eshiklar) tomonga
    o.traverse(m => {
      if (m.isMesh) {
        m.castShadow = kuchli;
        m.frustumCulled = false;
      }
    });
    qah.add(o);
    qahMix = new AnimationMixer(o);
    // Hips (ildiz) aylanishi skeletlar orasida farq qiladi (armatura burilishi) — tinch holat farqi bilan tuzatiladi
    const suyak = (sc, nom) => {
      let t = null;
      sc.traverse(m => !t && m.name === nom && (t = m));
      return t;
    };
    const hS = suyak(A.harakat.scene, 'mixamorigHips');
    const hT = suyak(o, 'mixamorigHips');
    const tuz = hS && hT ? hT.quaternion.clone().multiply(hS.quaternion.clone().invert()) : null;
    const _q = new Quaternion();
    const klip = Object.fromEntries(
      A.harakat.animations.map(c => {
        const k = c.clone();
        k.tracks = k.tracks.filter(t => t.name.endsWith('.quaternion')).map(t => {
          if (!tuz || t.name !== 'mixamorigHips.quaternion') return t;
          const tt = t.clone();
          for (let j = 0; j < tt.values.length; j += 4) {
            _q.fromArray(tt.values, j).premultiply(tuz);
            _q.toArray(tt.values, j);
          }
          return tt;
        });
        return [c.name, k];
      }),
    );
    qahIdle = qahMix.clipAction(klip.Idle);
    qahYur = qahMix.clipAction(klip.Walk);
    qahIdle.play();
    qahYur.play();
    qahYur.setEffectiveWeight(0);
  } else {
    // modellar yuklanmasa — oddiy shakl
    const m = new Mesh(new CapsuleGeometry(0.3, 1.1, 6, 12), new MeshStandardMaterial({ color: '#FFC800', roughness: 0.7 }));
    m.position.y = 0.85;
    m.castShadow = kuchli;
    qah.add(m);
  }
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
  let qadamT = 0;
  let silkinish = 0;
  let xato = 0;
  let soyaUzoq = 9;
  let soyaHujum = 0;
  let joriy = null;
  let tanlov = -1;
  let tanlashMumkin = false;
  
  const kamPoz = new Vector3(0, 3.1, 6);
  const _kp = new Vector3();
  const _kq = new Vector3();
  const kamQara = new Vector3(0, 1.6, -4);

  // ---------- Boshqaruv: qahramonni o'yinchi yurgizadi ----------
  const bosh = boshqaruv(sahna, { nishon: 'eshigiga' });
  const ray = new Raycaster();
  const ekranN = new Vector2();
  let kamYaw = 0;
  let kamEgish = 0;
  let nishon = -1; // bosilgan eshik — qahramon o'zi yurib boradi
  let qoldi = SEK;
  let chizildi = -1;
  let javobFn = null;
  const tanla = j => {
    if (!tanlashMumkin) return;
    tanlashMumkin = false;
    nishon = -1;
    savolSprite.visible = false;
    vaqtChip.hidden = true;
    yaqin.classList.remove('bor');
    hud.yashir();
    const q = qs[i];
    const g = j === q.c;
    X.hit(g, q);
    javobFn?.(j, g);
  };
  bosh.raqam(k => tanlashMumkin && joriy?.eshiklar[k] && (nishon = k));
  // 22.12: to'liq ekran, A−/A+, savol tepada, pastda 4 katta javob (bosilsa qahramon o'sha eshikka yuradi)
  const hud = oyinHud(ildiz, sahna, {
    rang: RANG,
    tanla: k => tanlashMumkin && joriy?.eshiklar[k] && (nishon = k),
    rejimFn: r => (savolSprite.visible = tanlashMumkin && r === 'qahramon'),
  });
  bosh.bosildi((x, y) => {
    if (!tanlashMumkin || !joriy) return;
    const b = sahna.getBoundingClientRect();
    ekranN.set((x / b.width) * 2 - 1, -(y / b.height) * 2 + 1);
    ray.setFromCamera(ekranN, kamera);
    const hit = ray.intersectObjects(joriy.g.children, true).find(t => t.object.userData.k !== undefined);
    if (hit) nishon = hit.object.userData.k;
  });

  // ----- qahramon tepasidagi savol -----
  const savolMat = new SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const savolSprite = new Sprite(savolMat);
  savolSprite.renderOrder = 10;
  savolSprite.visible = false;
  scene.add(savolSprite);
  let savolTex = null;
  const savolChiz = (q, qol) => {
    savolTex?.dispose();
    savolTex = kanvasTex(1024, 470, (g, w, hh) => savolOram(g, w, hh, q, qol, SEK));
    savolMat.map = savolTex;
    savolMat.needsUpdate = true;
  };
  canvas.style.touchAction = 'none';
  sahna.style.touchAction = 'none';

  /** O'yinchi boshqaruvi: kameraga nisbatan yurish, yo'lak chegarasi, eshikka kirish — tanlov. */
  // 22.12: hovuz/bog' oldida — o'rtadagi ko'prik yoki yo'lakdan o'tish nuqtasi (dunyo koordinatasi)
  function aylanma(sg, px, pz) {
    if (sg.tur !== 'hovuz' && sg.tur !== 'bog') return null;
    const x = px - sg.O.x;
    const z = pz - sg.O.z;
    if (z < FB - 0.35) return null;
    if (z < FA + 0.35 && Math.abs(x) > 0.9) return { x: px, z: sg.O.z + FB - 0.6 };
    if (z > FA + 0.35 && Math.abs(x) > 0.25) return { x: sg.O.x, z: sg.O.z + FA + 0.6 };
    return { x: sg.O.x, z: sg.O.z + FB - 0.6 };
  }
  // 22.12 (Sultan: burchakda kichik xarita): joriy xona tepadan — yo'lak, to'siq, 4 eshik (harf), tangalar, kalit, qahramon
  let qahY = 0;
  const xarita = h('canvas.o-l3__xarita', { width: 132, height: 176, 'aria-hidden': 'true' });
  sahna.append(xarita);
  const xg = xarita.getContext('2d');
  function xaritaChiz() {
    const sg = joriy;
    const w = xarita.width;
    const hh = xarita.height;
    const ZB = L + 0.62 + BL;
    const k = Math.min((w - 12) / W, (hh - 10) / (ZB + 1));
    const ox = w / 2;
    const oy = 6 + k * 1;
    const X_ = x => ox + x * k;
    const Y_ = z => oy - z * k;
    xg.clearRect(0, 0, w, hh);
    xg.fillStyle = 'rgba(15, 23, 42, 0.62)';
    xg.fillRect(0, 0, w, hh);
    // tarmoqlar va eshiklar
    sg.dx.forEach((x, n) => {
      const e = sg.eshiklar[n];
      xg.fillStyle = e.boshiBerk ? 'rgba(120, 120, 120, 0.7)' : 'rgba(251, 243, 223, 0.55)';
      xg.fillRect(X_(x - sg.ew / 2), Y_(-L), sg.ew * k, BL * k + 0.62 * k);
      if (e.boshiBerk) {
        xg.fillStyle = '#b5532f';
        xg.fillRect(X_(x - sg.ew / 2), Y_(-ZB) - 3, sg.ew * k, 4);
      }
      xg.fillStyle = RANG[n % 4];
      xg.beginPath();
      xg.arc(X_(x), Y_(-L - 0.4), 7, 0, Math.PI * 2);
      xg.fill();
      xg.fillStyle = '#fff';
      xg.font = 'bold 10px system-ui, sans-serif';
      xg.textAlign = 'center';
      xg.textBaseline = 'middle';
      xg.fillText(HARF[n], X_(x), Y_(-L - 0.4) + 0.5);
    });
    // asosiy yo'lak
    xg.fillStyle = 'rgba(251, 243, 223, 0.55)';
    xg.fillRect(X_(-W / 2), Y_(0.6), W * k, (L + 0.6) * k);
    if (sg.tur === 'hovuz') {
      xg.fillStyle = '#2b8fb8';
      xg.fillRect(X_(-W / 2 + 0.15), Y_(FA), (W - 0.3) * k, (FA - FB) * k);
      xg.fillStyle = '#a0703c';
      xg.fillRect(X_(-1.05), Y_(FA), 2.1 * k, (FA - FB) * k);
    } else if (sg.tur === 'bog') {
      xg.fillStyle = '#3e7d34';
      for (const sx of [-1, 1]) xg.fillRect(X_(sx > 0 ? 1.15 : -4.65), Y_(FA), 3.5 * k, (FA - FB) * k);
    } else if (sg.tur === 'zina') {
      xg.fillStyle = 'rgba(180, 160, 130, 0.9)';
      for (let z = FA; z > FB; z -= 0.5) xg.fillRect(X_(-W / 2 + 0.1), Y_(z), (W - 0.2) * k, 1);
    }
    // tangalar, kalit, yashirin xona
    xg.fillStyle = '#ffc800';
    for (const t of sg.tangalar) {
      if (t.ol) continue;
      xg.beginPath();
      xg.arc(X_(t.x), Y_(t.z), 2.4, 0, Math.PI * 2);
      xg.fill();
    }
    if (sg.kalit && !sg.kalit.ol) {
      xg.font = '11px system-ui, sans-serif';
      xg.fillText('🗝️', X_(sg.kalit.x), Y_(sg.kalit.z));
    }
    if (sg.xazina && !sg.xazina.ochildi) {
      xg.fillStyle = '#ffc800';
      xg.fillRect(X_(sg.xazina.tomon * (W / 2) - (sg.xazina.tomon > 0 ? 3 : 0) / k), Y_(sg.xazina.z + 1.5), 3, 3 * k);
    }
    // qahramon — yo'nalish uchburchagi
    const hx = X_(poz.x - sg.O.x);
    const hz = Y_(poz.z - sg.O.z);
    const a = qah.rotation.y;
    xg.save();
    xg.translate(hx, hz);
    xg.rotate(-a);
    xg.fillStyle = '#fff';
    xg.strokeStyle = '#0f172a';
    xg.lineWidth = 1.5;
    xg.beginPath();
    xg.moveTo(0, -6);
    xg.lineTo(4.5, 4.5);
    xg.lineTo(-4.5, 4.5);
    xg.closePath();
    xg.fill();
    xg.stroke();
    xg.restore();
  }
  // tangalar, kalit, yashirin xona
  let tangaSon = 0;
  let kalitSon = 0;
  const hisobChip = h('span.o-l3__chip.o-l3__hisob');
  const hisobYoz = () => (hisobChip.textContent = '🪙 ' + tangaSon + (kalitSon ? '  🗝️ ' + kalitSon : ''));
  hisobYoz();
  sahna.querySelector('.o-l3__chiplar').append(hisobChip);
  let ogohT = 0;
  const ogoh = matn => {
    maslahat.textContent = matn;
    maslahat.classList.remove('yoq');
    ogohT = 2.2;
  };
  // 22.12: yashirin xonadagi bonus savol — vaqt to'xtaydi, xato javob jon olmaydi
  let bonusOchiq = false;
  function bonusSavol(natijaFn) {
    const q = X.take('q', 1)[0];
    if (!q?.o?.length) return natijaFn(false);
    bonusOchiq = true;
    let tugadi = false;
    const oyna = h('div.o-l3__bonus', { onpointerdown: e => e.stopPropagation() });
    const tugmalar = q.o.map((o, k) =>
      h(
        'button.o-l3__bonus-j',
        {
          type: 'button',
          style: { '--r': RANG[k % 4] },
          onclick: () => {
            if (tugadi) return;
            tugadi = true;
            const g = k === q.c;
            tugmalar[q.c]?.classList.add('togri');
            if (!g) tugmalar[k].classList.add('xato');
            ovoz.e(g ? 'togri' : 'xato');
            X.later(() => {
              oyna.remove();
              bonusOchiq = false;
              natijaFn(g);
            }, 1300);
          },
        },
        h('b', HARF[k]),
        h('span', o),
      ),
    );
    mount(oyna, h('div.o-l3__bonus-k', h('p.o-l3__bonus-t', '🎁 Bonus savol · xato bo‘lsa jon ketmaydi'), h('p.o-l3__bonus-s', q.q), h('div.o-l3__bonus-js', tugmalar)));
    sahna.append(oyna);
  }
  function yigish() {
    const s = joriy;
    const lx = poz.x - s.O.x;
    const lz = poz.z - s.O.z;
    for (const t of s.tangalar)
      if (!t.ol && Math.hypot(t.x - lx, t.z - lz) < 0.85) {
        t.ol = true;
        tangaSon++;
        X.bonus?.(10);
        ovoz.e('tanga');
        hisobYoz();
        hisobChip.classList.remove('urildi');
        void hisobChip.offsetWidth;
        hisobChip.classList.add('urildi');
      }
    const k = s.kalit;
    if (k && !k.ol && Math.hypot(k.x - lx, k.z - lz) < 1) {
      k.ol = true;
      k.m.visible = false;
      kalitSon++;
      ovoz.e('kalit');
      hisobYoz();
      portla(new Vector3(poz.x, 1.4, poz.z), 14);
      ogoh('🗝️ Kalit topildi! Keyingi xonada yashirin eshikni oching');
    }
    const x = s.xazina;
    if (x && !x.ochildi && Math.hypot(x.x - lx, x.z - lz) < 2) {
      if (kalitSon > 0) {
        kalitSon--;
        x.ochildi = true;
        x.qulf.visible = false;
        x.sandiq.visible = true;
        hisobYoz();
        ovoz.e('eshik');
        // kartadagidek: yashirin xonada bonus savol — to'g'ri bo'lsa sandiqdan +10 tanga (+100 ball)
        X.later(() => bonusSavol(ok => {
          if (!ok) return ogoh('Sandiq bo‘sh chiqdi — keyingi kalitda omad!');
          tangaSon += 10;
          X.bonus?.(100);
          hisobYoz();
          ovoz.e('kalit');
          portla(new Vector3(s.O.x + x.tomon * (W / 2 - 0.8), 1.2, s.O.z + x.z), 30);
          ogoh('✨ Bonus savolga to‘g‘ri javob: +10 tanga!');
        }), 700);
      } else if (x.ogoh <= 0) {
        x.ogoh = 6;
        ogoh('🔒 Yashirin xona — oldingi xonadagi kalit kerak');
      }
    }
  }

  function qolda(dt) {
    if (bonusOchiq) return 0;
    qoldi -= dt;
    const sek = Math.ceil(Math.max(0, qoldi));
    if (sek !== chizildi) {
      chizildi = sek;
      vaqtChip.textContent = '⏳ ' + sek;
      vaqtChip.classList.toggle('kam', sek <= 10);
      if (hud.rejim() === 'qahramon') savolChiz(qs[i], qoldi);
      hud.vaqt(qoldi, SEK);
    }
    if (qoldi <= 0) return (tanla(-1), 0);
    kamYaw = Math.max(-1.2, Math.min(1.2, kamYaw + bosh.burilish(dt)));
    kamEgish = Math.max(-0.4, Math.min(0.8, kamEgish + bosh.egilish()));
    const { yon, old } = bosh.holat;
    let mx = -Math.sin(kamYaw) * old + Math.cos(kamYaw) * yon;
    let mz = -Math.cos(kamYaw) * old - Math.sin(kamYaw) * yon;
    const O = joriy.O;
    const tubZ = O.z - L + 0.75; // eshiklar chizig'i
    const oxZ = O.z - L - 0.62 - BL + 0.9; // tarmoq oxiri — shu yerga yetsa tanlov
    // qaysi tarmoq yaqin (x bo'yicha)
    let eng = -1;
    let engD = 1e9;
    joriy.dx.forEach((x, k) => {
      const d = Math.abs(O.x + x - poz.x);
      if (d < engD) (engD = d), (eng = k);
    });
    if (Math.abs(yon) + Math.abs(old) > 0.05) nishon = -1;
    else if (nishon >= 0) {
      // bosilgan javob: avval eshik og'ziga, keyin tarmoq oxirigacha
      const bx = O.x + joriy.dx[nishon];
      const ichida = poz.z < tubZ + 0.2 && Math.abs(bx - poz.x) < 0.3;
      let tx = bx;
      let tz = ichida ? oxZ - 0.5 : tubZ + 0.6;
      // hovuz/bog' bo'lsa — o'rtadagi ko'prik/yo'lakdan aylanib o'tadi
      const wp = aylanma(joriy, poz.x, poz.z);
      if (wp && !ichida) ((tx = wp.x), (tz = wp.z));
      const dx = tx - poz.x;
      const dz = tz - poz.z;
      const d = Math.hypot(dx, dz) || 1;
      if (!wp && !ichida && d < 0.25) ((poz.x = bx), (poz.z = tubZ + 0.1));
      (mx = dx / d), (mz = dz / d);
    }
    const kuch = Math.min(1, Math.hypot(mx, mz));
    const ichkari = poz.z < tubZ; // tarmoq ichida
    if (kuch > 0.05) {
      const v = 3.8 * kuch;
      const ox = poz.x;
      const oz = poz.z;
      poz.x += (mx / Math.hypot(mx, mz)) * v * dt;
      poz.z += (mz / Math.hypot(mx, mz)) * v * dt;
      // to'siq (hovuz, gulzor): sirpanib o'tadi
      if (joriy.blok(poz.x - O.x, poz.z - O.z)) {
        if (!joriy.blok(ox - O.x, poz.z - O.z)) poz.x = ox;
        else if (!joriy.blok(poz.x - O.x, oz - O.z)) poz.z = oz;
        else ((poz.x = ox), (poz.z = oz));
      }
      let farq = Math.atan2(-mx, -mz) - qah.rotation.y;
      farq = Math.atan2(Math.sin(farq), Math.cos(farq));
      qah.rotation.y += farq * Math.min(1, dt * 10);
    }
    poz.z = Math.min(O.z + 0.4, poz.z);
    if (poz.z < tubZ) {
      // eshik og'zi yoki tarmoq ichi: faqat eshik kengligida yuriladi
      const bx = O.x + joriy.dx[eng];
      const yarim = joriy.ew / 2 - 0.4;
      if (!ichkari && Math.abs(bx - poz.x) > yarim) poz.z = tubZ;
      else poz.x = Math.max(bx - yarim, Math.min(bx + yarim, poz.x));
      if (poz.z <= oxZ) {
        poz.z = oxZ;
        tanla(eng);
        return kuch;
      }
    } else poz.x = Math.max(O.x - W / 2 + 0.45, Math.min(O.x + W / 2 - 0.45, poz.x));
    tanlov = poz.z < tubZ + 4 ? eng : -1;
    yigish();
    if (tanlov >= 0) {
      if (yaqinHarf.textContent !== HARF[tanlov] || !yaqin.classList.contains('bor')) {
        yaqinHarf.textContent = HARF[tanlov];
        yaqin.classList.add('bor');
        hud.yaqin(tanlov);
      }
    } else if (yaqin.classList.contains('bor')) (yaqin.classList.remove('bor'), hud.yaqin(-1));
    return kuch;
  }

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
    ovoz.yop();
    bosh.yop();
    hud.yop();
    savolTex?.dispose();
    scene.traverse(o => o.geometry?.dispose());
    for (const m of Object.values(M)) (m.map?.dispose(), m.dispose());
    r.dispose();
  };
  const sikl = now => {
    if (!canvas.isConnected || !hud.joyda()) return tozala();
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
    // qahramon harakati: skript (eshikdan o'tish) yoki o'yinchi
    let tezlik = 0;
    if (maqsad) {
      const dx = maqsad.x - poz.x;
      const dz = maqsad.z - poz.z;
      const d = Math.hypot(dx, dz);
      const qadam = maqsad.v * dt;
      tezlik = Math.min(1, maqsad.v / 5);
      if (d <= qadam) {
        poz.x = maqsad.x;
        poz.z = maqsad.z;
        const res = maqsad.res;
        maqsad = null;
        res();
      } else {
        poz.x += (dx / d) * qadam;
        poz.z += (dz / d) * qadam;
        let farq = Math.atan2(-dx, -dz) - qah.rotation.y;
        farq = Math.atan2(Math.sin(farq), Math.cos(farq));
        qah.rotation.y += farq * Math.min(1, dt * 10);
      }
    } else if (tanlashMumkin && joriy) tezlik = qolda(dt);
    yugurish += (tezlik - yugurish) * Math.min(1, dt * 8);
    // qadam tovushi
    qadamT -= dt * yugurish;
    if (qadamT <= 0 && yugurish > 0.25) ((qadamT = 0.34), ovoz.e('qadam'));
    if (qahMix) {
      qahYur.setEffectiveWeight(Math.min(1, yugurish * 1.4));
      qahIdle.setEffectiveWeight(1 - Math.min(1, yugurish * 1.4));
      qahYur.timeScale = 0.9 + yugurish * 0.9;
      qahMix.update(dt);
    }
    const hy = joriy ? joriy.bal(poz.x - joriy.O.x, poz.z - joriy.O.z) : 0;
    qahY += (hy - qahY) * Math.min(1, dt * 12);
    qah.position.set(poz.x, qahY, poz.z);
    // 22.12: tangalar aylanadi, olingani yuqoriga uchib yo'qoladi; kalit suzadi; yashirin xona eshigi ochiladi
    for (const sg of segmentlar) {
      for (const t of sg.tangalar) {
        if (!t.m.visible) continue;
        t.m.rotation.y = vaqt * 3 + t.x;
        if (t.ol) {
          t.t += dt;
          t.m.position.y += dt * 5;
          t.m.scale.setScalar(Math.max(0.01, 1 - t.t * 2));
          if (t.t > 0.5) t.m.visible = false;
        }
      }
      if (sg.kalit && !sg.kalit.ol) {
        sg.kalit.m.rotation.y = vaqt * 2;
        sg.kalit.m.position.y = 1.1 + Math.sin(vaqt * 2.4) * 0.12;
      }
      const xz = sg.xazina;
      if (xz) {
        xz.ogoh -= dt;
        xz.ochiq += ((xz.ochildi ? 1 : 0) - xz.ochiq) * Math.min(1, dt * 2.5);
        for (const tb of xz.tabaqa) tb.ilg.position.z = xz.z + tb.sz * (1.5 + xz.ochiq * 1.45); // tabaqalar ikki yonga suriladi
        xz.sandiq.position.x = xz.tomon * (W / 2 - 0.5 - xz.ochiq * 0.9);
      }
    }
    if (ogohT > 0 && (ogohT -= dt) <= 0) maslahat.classList.add('yoq');
    if (joriy) xaritaChiz();
    // savol qahramon tepasida suzadi
    if (savolSprite.visible) {
      const tor = kamera.aspect < 1.1;
      const sw = tor ? 2.7 : 3.3;
      savolSprite.scale.set(sw, sw * (470 / 1024), 1);
      savolSprite.position.set(poz.x, qahY + 1.95 + (sw * 470) / 1024 / 2 + Math.sin(vaqt * 2) * 0.04, poz.z);
      savolMat.opacity += ((yugurish > 0.1 ? 0.95 : 1) - savolMat.opacity) * Math.min(1, dt * 5);
    }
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
    // 21.12: 3-shaxs, orqadan yaqin; o'yinchi kamerani burishi mumkin
    const kd = (kamera.aspect < 1.1 ? 4.6 : 4.2) - kamEgish * 0.8;
    kamPoz.lerp(_kp.set(poz.x + Math.sin(kamYaw) * kd, 2.55 + qahY + kamEgish * 1.6, poz.z + Math.cos(kamYaw) * kd), Math.min(1, dt * 6));
    kamQara.lerp(_kq.set(poz.x - Math.sin(kamYaw) * 4, 1.55 + qahY, poz.z - Math.cos(kamYaw) * 4), Math.min(1, dt * 7));
    kamera.position.set(kamPoz.x + (Math.random() - 0.5) * sk, kamPoz.y + (Math.random() - 0.5) * sk, kamPoz.z);
    kamera.lookAt(kamQara);
    quyosh.position.set(poz.x + 9, 16, poz.z + 7);
    quyosh.target.position.set(poz.x, 0, poz.z - 4);
    uzoq.position.set(kamera.position.x, 0, kamera.position.z);
    // kaptarlar qahramon tepasida aylanadi, ba'zan pastroq sho'ng'iydi; zarrachalar sekin suzadi
    kaptarMarkaz.lerp(poz, Math.min(1, dt * 0.6));
    for (const k of kaptarlar) {
      k.a += dt * k.v;
      const y = k.y + Math.sin(vaqt * 0.5 + k.f) * 1.6;
      const x = kaptarMarkaz.x + Math.cos(k.a) * k.r;
      const z = kaptarMarkaz.z - 6 + Math.sin(k.a) * k.r * 0.7;
      k.g.lookAt(x - Math.sin(k.a) * k.r, y, z + Math.cos(k.a) * k.r * 0.7);
      k.g.position.set(x, y, z);
      const qa = Math.sin(vaqt * 14 + k.f) * 0.9;
      k.q1.rotation.z = qa;
      k.q2.rotation.z = -qa;
    }
    qanotT -= dt;
    if (qanotT <= 0) ((qanotT = 7 + Math.random() * 6), ovoz.e('qanot'));
    zarralar.position.set(poz.x, 0, poz.z - 4);
    zarralar.rotation.y = vaqt * 0.03;
    for (let k = 1; k < zarraSoni * 3; k += 3) {
      zarraPoz[k] += dt * 0.12;
      if (zarraPoz[k] > 6.5) zarraPoz[k] = 0.3;
    }
    zarraGeo.attributes.position.needsUpdate = true;
    r.render(scene, kamera);
  };
  requestAnimationFrame(sikl);

  // ---------- O'yin oqimi ----------
  let i = 0;
  let ok = 0;
  joriy = segment(new Vector3(0, 0, 0), qs[0].o);
  const flash = sinf => {
    flesh.className = 'o-l3__flesh';
    void flesh.offsetWidth;
    flesh.className = 'o-l3__flesh ' + sinf;
  };

  async function xona() {
    const q = qs[i];
    xonaChip.textContent = 'Xona ' + (i + 1) + ' / ' + N;
    tanlov = -1;
    kamYaw = 0;
    await yur(joriy.O.x, joriy.O.z + TOX, 5);
    qoldi = SEK;
    chizildi = -1;
    javobFn = tanlandi;
    savolChiz(q, SEK);
    hud.savol(q);
    hud.vaqt(SEK, SEK);
    savolSprite.visible = hud.rejim() === 'qahramon';
    vaqtChip.hidden = false;
    tanlashMumkin = true;
    maslahat.classList.add('yoq');
  }

  async function otish(e) {
    // to'g'ri eshik: keyingi xona ortida quriladi, eshik ochiladi, qahramon o'tadi
    const s = joriy;
    e.tub.visible = false;
    const keyingi = i + 1 < N ? segment(new Vector3(s.O.x + e.x, 0, s.O.z - L - 0.62 - BL), qs[i + 1].o) : null;
    e.ochQ = 1;
    e.yonsin = true;
    portla(new Vector3(s.O.x + e.x, 2.4, poz.z - 1.5));
    await kut(350);
    if (poz.z > s.O.z - L) await yur(s.O.x + e.x, s.O.z - L + 1, 6);
    await yur(s.O.x + e.x, s.O.z - L - 0.62 - BL - 1.2, 7);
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
      ovoz.e('togri');
      X.later(() => ovoz.e('eshik'), 250);
      await otish(s.eshiklar[j]);
    } else {
      xato++;
      soyaHujum = 1;
      ovoz.e('xato');
      X.later(() => ovoz.e('soya'), 300);
      qorongu.style.opacity = String(Math.min(1, xato / 2.2));
      if (j >= 0) {
        const e = s.eshiklar[j];
        // boshi berk ko'cha: parda ortidan g'isht devor chiqadi, qahramon urilib orqaga qaytadi
        const gd = new Mesh(new BoxGeometry(s.ew + 0.2, OX_H, 0.6), M.gisht);
        gd.position.set(e.x, OX_H / 2, -L - 0.62 - BL - 0.1);
        s.g.add(gd);
        e.tub.visible = false;
        e.boshiBerk = true;
        await kut(380);
        flash('xato');
        silkinish = 1;
        await kut(500);
        await yur(s.O.x + e.x, s.O.z - L + 3, 8);
      } else {
        flash('xato');
        silkinish = 1;
        // vaqt tugadi: tarmoq ichida bo'lsa — chiqadi, to'siq oldida bo'lsa — ko'prikdan aylanib o'tadi
        if (poz.z < s.O.z - L) await yur(poz.x, s.O.z - L + 1.5, 8);
        for (let w = aylanma(s, poz.x, poz.z); w; w = aylanma(s, poz.x, poz.z)) await yur(w.x, w.z, 7);
      }
      await kut(350);
      const c = s.eshiklar[qs[i].c];
      if (!c) return keyin();
      c.yonsin = true;
      await yur(s.O.x + c.x, s.O.z - L + 2.6, 6);
      await otish(c);
    }
    keyin();
  }

  function keyin() {
    i++;
    if (i >= N) {
      portla(new Vector3(poz.x, 2, poz.z - 2), 40);
      ovoz.e('olqish');
      return X.later(() => X.fin(ok / N, N), 700);
    }
    xona();
  }

  // DEV sinov ilgagi
  if (import.meta.env.DEV)
    globalThis.__l3 = {
      poz,
      get joriy() {
        return joriy;
      },
      get son() {
        return [tangaSon, kalitSon];
      },
      get c() {
        return qs[i]?.c;
      },
      get tayyor() {
        return tanlashMumkin && !maqsad;
      },
      get bonus() {
        return bonusOchiq;
      },
    };
  xona();
}
