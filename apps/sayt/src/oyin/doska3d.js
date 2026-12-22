// 22.12 (Sultan): «doska va telefonda ikki xil bo'lsin. Doskada kim qayerda ekanligi va kim marraga yaqin qolgani
// ko'rinib tursin». Doska (o'z tezligida rejimi): 3D yo'lak — START dan MARRA gacha, har o'quvchi o'z yo'lagida,
// joyi = yechgan savollar ulushi (poygaQator v). Peshqadam — oltin toj va nur, chap tepada «Marraga eng yaqin» TOP-3.
// Mavzular: maze (Labirint — marmar yo'lak, koshin devor, peshtoq marra), tower (Qal'a — dala, qal'a darvozasi marra).
// CSP: faqat TextureLoader (<img>), WASM/blob yo'q.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RepeatWrapping,
  RingGeometry,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  Vector2,
  WebGLRenderer,
} from 'three';
import { h } from '../core/dom.js';
import { avatarRang } from '../pages/doska-sahna.js';
import './doska3d.css';

const L = 44; // START → MARRA masofasi (m)
const X0 = -L / 2;
const X1 = L / 2;
const QADAM = 2.1; // yo'laklar orasi
const OILA = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MEDAL = ['#FFC800', '#d9dee6', '#e0a26a'];

function kanvas(w, hh, chiz) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hh;
  chiz(c.getContext('2d'), w, hh);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function pill(g, x, y, w, hh, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + hh, r);
  g.arcTo(x + w, y + hh, x, y + hh, r);
  g.arcTo(x, y + hh, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** O'quvchi nomi yorlig'i: o'rin raqami + ism + ball (ekranda doim bir xil o'lchamda). */
function yorliqChiz(c, { orin, n, d }) {
  const g = c.getContext('2d');
  const w = c.width;
  const hh = c.height;
  g.clearRect(0, 0, w, hh);
  const medal = orin <= 3 ? MEDAL[orin - 1] : null;
  g.font = `800 40px ${OILA}`;
  const ism = n.length > 16 ? n.slice(0, 15) + '…' : n;
  const bal = d ? '✓' : '';
  g.font = `700 34px ${OILA}`;
  const bw = bal ? g.measureText(bal).width + 26 : 0;
  g.font = `800 40px ${OILA}`;
  const iw = g.measureText(ism).width;
  const umumiy = Math.min(w - 8, 74 + iw + 20 + bw);
  const x0 = w - umumiy - 4; // o'ngga tekislangan: yorliq qahramon ortidan ergashadi
  pill(g, x0, 6, umumiy, hh - 12, (hh - 12) / 2);
  g.fillStyle = d ? 'rgba(22,101,52,0.94)' : 'rgba(15,23,42,0.88)';
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = medal || 'rgba(255,255,255,0.35)';
  g.stroke();
  // o'rin doirasi
  g.beginPath();
  g.arc(x0 + 38, hh / 2, 26, 0, Math.PI * 2);
  g.fillStyle = medal || '#334155';
  g.fill();
  g.fillStyle = medal ? '#0F172A' : '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `900 30px ${OILA}`;
  g.fillText(String(orin), x0 + 38, hh / 2 + 1);
  g.textAlign = 'left';
  g.font = `800 40px ${OILA}`;
  g.fillStyle = '#fff';
  g.fillText(ism, x0 + 74, hh / 2 + 1);
  if (bal) {
    g.font = `700 34px ${OILA}`;
    g.fillStyle = d ? '#bbf7d0' : '#FFC800';
    g.fillText(bal, x0 + 74 + iw + 18, hh / 2 + 2);
  }
}

/** Yerga yotqizilgan katta matn (START, 50%, MARRA). */
function yerMatn(matn, w, hh, rang = 'rgba(255,255,255,0.85)', olcham = 120) {
  const t = kanvas(512, 160, (g, cw, ch) => {
    g.font = `900 ${olcham}px ${OILA}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillText(matn, cw / 2 + 4, ch / 2 + 6);
    g.fillStyle = rang;
    g.fillText(matn, cw / 2, ch / 2);
  });
  const m = new Mesh(new PlaneGeometry(w, hh), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

export function doska3d(host, mavzu, o = {}) {
  const qala = mavzu === 'tower';
  const yukla = (url, rx = 1, ry = 1) => {
    const t = new TextureLoader().load(url);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
  };

  // ---------- Renderer, sahna, kamera ----------
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = qala ? 1.08 : 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'd3-kanvas';

  const top3 = h('ol.d3-top');
  const ust = h('div.d3-ust', h('div.d3-top-sar', '🏁 Marraga eng yaqin'), top3);
  const qatlam = h('div.d3', canvas, ust);
  host.classList.add('ds-3d-on');
  host.append(qatlam);

  const scene = new Scene();
  const osmon = qala ? ['#3b4a86', '#c4708a', '#f5a35f', '#ffd9a0'] : ['#5aa9e6', '#8cc8f0', '#cfe8f7', '#f4efe2'];
  scene.background = kanvas(4, 256, (g, w, hh) => {
    const gr = g.createLinearGradient(0, 0, 0, hh);
    osmon.forEach((c, i) => gr.addColorStop(i / (osmon.length - 1), c));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, hh);
  });
  scene.fog = new Fog(qala ? '#e8ae7c' : '#dfeaf2', 70, 190);
  const kamera = new PerspectiveCamera(36, 16 / 9, 0.5, 600);

  scene.add(new HemisphereLight(qala ? '#ffe0c0' : '#f2f7ff', qala ? '#7a5a3e' : '#b49a78', qala ? 1.25 : 1.35));
  const quyosh = new DirectionalLight(qala ? '#ffc98a' : '#fff3df', qala ? 3 : 2.8);
  quyosh.position.set(-18, 34, 22);
  quyosh.castShadow = true;
  quyosh.shadow.mapSize.set(2048, 2048);
  Object.assign(quyosh.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 120 });
  quyosh.shadow.bias = -0.0004;
  scene.add(quyosh);

  // ---------- Atrof (o'quvchilar soniga qarab kengayadi) ----------
  const dunyo = new Group();
  scene.add(dunyo);
  let kenglik = 0; // yo'laklar umumiy kengligi
  const qurish = son => {
    const W = Math.max(9, son * QADAM + 2.4);
    if (Math.abs(W - kenglik) < 0.01) return;
    kenglik = W;
    for (const c of [...dunyo.children]) {
      dunyo.remove(c);
      c.traverse?.(m => (m.geometry?.dispose(), m.material?.dispose?.()));
    }
    const qosh = (geo, mat, x, y, z, soya = true) => {
      const m = new Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = soya;
      m.receiveShadow = true;
      dunyo.add(m);
      return m;
    };
    const zOrqa = -W / 2 - 0.6;
    const zOld = W / 2 + 0.6;

    // uzoq fon — tog'lar panoramasi
    {
      const t = new TextureLoader().load('/rasm/oyin/qala3d/fon.webp');
      t.colorSpace = SRGBColorSpace;
      t.wrapS = MirroredRepeatWrapping;
      t.repeat.set(2, 1);
      const fon = new Mesh(new CylinderGeometry(260, 260, 200, 48, 1, true, Math.PI * 0.55, Math.PI * 0.9), new MeshBasicMaterial({ map: t, side: DoubleSide, fog: false, toneMapped: false, color: qala ? '#ffc58f' : '#ffffff' }));
      fon.position.set(0, 40, 0);
      dunyo.add(fon);
    }

    if (qala) {
      // dala
      const yer = qosh(new PlaneGeometry(420, 260), new MeshStandardMaterial({ map: yukla('/rasm/oyin/qala3d/yer2.webp', 40, 26), color: '#f2d9a8', roughness: 1 }), 0, 0, 0, false);
      yer.rotation.x = -Math.PI / 2;
      // yo'laklar: biroz och tusli tuproq yo'l
      const yol = qosh(new PlaneGeometry(L + 6, W), new MeshStandardMaterial({ map: yukla('/rasm/oyin/qala3d/yer2.webp', 8, 2), color: '#f3d8a4', roughness: 1 }), 0, 0.02, 0, false);
      yol.rotation.x = -Math.PI / 2;
      // Qal'a (marra) — devor, burjlar, koshin peshtoq
      const devorM = new MeshStandardMaterial({ map: yukla('/rasm/oyin/qala3d/devor.webp', 6, 1), color: '#f0d6a8', roughness: 0.95 });
      const koshinM = new MeshStandardMaterial({ map: yukla('/rasm/oyin/l3/koshin.webp', 1, 3), roughness: 0.55 });
      const xD = X1 + 4.6;
      qosh(new BoxGeometry(2.4, 7, W + 26), devorM, xD, 3.5, 0);
      for (const z of [zOrqa - 4, zOld + 4, -W / 2 - 13, W / 2 + 13]) {
        qosh(new CylinderGeometry(2.4, 2.8, 10, 24), devorM, xD, 5, z);
        qosh(new CylinderGeometry(2.7, 2.7, 0.9, 24), koshinM, xD, 9.4, z);
      }
      qosh(new BoxGeometry(3, 11, 7.5), koshinM, xD - 0.2, 5.5, 0);
      const darvoza = qosh(new BoxGeometry(0.3, 6, 4.2), new MeshStandardMaterial({ color: '#6b4423', roughness: 0.8 }), xD - 1.8, 3, 0);
      darvoza.material.emissive = new Color('#3a1d08');
      for (const z of [-1.8, 1.8]) qosh(new CylinderGeometry(0.42, 0.42, 14, 14), koshinM, xD - 1.4, 7, z * 2.3);
      // bayroqlar
      for (const z of [zOrqa - 4, zOld + 4]) {
        qosh(new CylinderGeometry(0.06, 0.06, 4, 6), new MeshStandardMaterial({ color: '#3b2a1a' }), xD, 11.8, z, false);
        const b = qosh(new PlaneGeometry(2, 1.2), new MeshStandardMaterial({ color: '#1a8a5a', side: DoubleSide }), xD, 13, z + 1, false);
        b.rotation.y = Math.PI / 2;
      }
      // daraxtlar (terak) — dala chetida
      const barg = new MeshStandardMaterial({ color: '#4f7a2e', roughness: 0.9 });
      const tana = new MeshStandardMaterial({ color: '#6b4a2e' });
      for (let i = 0; i < 9; i++) {
        const x = X0 + i * 6 + (i % 2) * 2;
        const z = zOrqa - 6 - (i % 3) * 2.5;
        qosh(new CylinderGeometry(0.15, 0.2, 2, 6), tana, x, 1, z);
        qosh(new ConeGeometry(0.9, 5, 8), barg, x, 4.4, z);
      }
    } else {
      // Labirint: marmar yo'lak, koshin devor, ustunlar
      const marmar = new MeshStandardMaterial({ map: yukla('/rasm/oyin/l3/marmar.webp', 14, Math.max(3, W / 3.2)), roughness: 0.35, metalness: 0.05 });
      const pol = qosh(new PlaneGeometry(L + 16, W + 2), marmar, 2, 0, 0, false);
      pol.rotation.x = -Math.PI / 2;
      const tosh = new MeshStandardMaterial({ map: yukla('/rasm/oyin/l3/tosh.webp', 30, 4), color: '#e9dcc4', roughness: 0.9 });
      const tash = qosh(new PlaneGeometry(260, 160), tosh, 0, -0.02, 0, false);
      tash.rotation.x = -Math.PI / 2;
      const koshinM = new MeshStandardMaterial({ map: yukla('/rasm/oyin/l3/koshin.webp', 14, 2), roughness: 0.5 });
      const toshM = new MeshStandardMaterial({ map: yukla('/rasm/oyin/l3/tosh.webp', 12, 2), color: '#f1e4cc', roughness: 0.85 });
      // orqa devor (baland, koshin), old tomonda past chegara (ko'rinishni to'smaydi)
      qosh(new BoxGeometry(L + 16, 6.5, 1), koshinM, 2, 3.25, zOrqa - 0.5);
      qosh(new BoxGeometry(L + 16.6, 0.7, 1.6), toshM, 2, 6.8, zOrqa - 0.5);
      qosh(new BoxGeometry(L + 16, 0.6, 0.8), toshM, 2, 0.3, zOld + 0.4);
      const ustunM = new MeshStandardMaterial({ color: '#f4ead8', roughness: 0.6 });
      for (let x = X0 - 6; x <= X1 + 8; x += 5.5) {
        qosh(new CylinderGeometry(0.45, 0.55, 7.4, 16), ustunM, x, 3.7, zOrqa + 0.3);
        qosh(new BoxGeometry(1.3, 0.4, 1.3), toshM, x, 7.5, zOrqa + 0.3);
        qosh(new CylinderGeometry(0.28, 0.32, 1.4, 12), ustunM, x, 0.7, zOld + 0.4);
        qosh(new SphereGeometry(0.34, 12, 8), new MeshStandardMaterial({ color: '#c99a2e', metalness: 0.6, roughness: 0.3 }), x, 1.55, zOld + 0.4, false);
      }
      // buta/gul — yo'lak chetida
      const buta = new MeshStandardMaterial({ map: yukla('/rasm/oyin/l3/buta.webp', 1, 1), color: '#8fc26a', roughness: 0.9 });
      for (let x = X0 - 3; x <= X1 + 6; x += 5.5) qosh(new SphereGeometry(0.75, 14, 10), buta, x + 2.7, 0.6, zOld + 1.6);
      // marra peshtoqi (koshin ravoq)
      const xP = X1 + 3.2;
      const balandlik = 9.5;
      for (const z of [-W / 2 - 1.2, W / 2 + 1.2]) {
        qosh(new BoxGeometry(2.2, balandlik, 2.2), koshinM, xP, balandlik / 2, z);
        qosh(new CylinderGeometry(0.5, 0.5, 2.4, 12), new MeshStandardMaterial({ color: '#1f8fa3', roughness: 0.4 }), xP, balandlik + 1.2, z);
        qosh(new SphereGeometry(0.75, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new MeshStandardMaterial({ color: '#1fb5c9', metalness: 0.2, roughness: 0.3 }), xP, balandlik + 2.4, z);
      }
      qosh(new BoxGeometry(2.4, 2.2, W + 4.6), koshinM, xP, balandlik - 1.1, 0);
      qosh(new BoxGeometry(2.8, 0.5, W + 5.4), toshM, xP, balandlik + 0.2, 0);
    }

    // START va marra chiziqlari, oraliq belgilar
    const shashka = kanvas(64, 512, (g, w, hh) => {
      for (let y = 0; y < hh / 32; y++)
        for (let x = 0; x < 2; x++) {
          g.fillStyle = (x + y) % 2 ? '#111' : '#fff';
          g.fillRect(x * 32, y * 32, 32, 32);
        }
    });
    shashka.wrapT = RepeatWrapping;
    shashka.repeat.set(1, W / 8);
    const marraChiz = qosh(new PlaneGeometry(1.2, W), new MeshBasicMaterial({ map: shashka }), X1, 0.04, 0, false);
    marraChiz.rotation.x = -Math.PI / 2;
    const startChiz = qosh(new PlaneGeometry(0.35, W), new MeshBasicMaterial({ color: '#ffffff' }), X0, 0.04, 0, false);
    startChiz.rotation.x = -Math.PI / 2;
    const st = yerMatn('START', 5.2, 1.6);
    st.rotation.z = Math.PI / 2;
    st.position.set(X0 - 1.6, 0.05, 0);
    dunyo.add(st);
    for (const f of [0.25, 0.5, 0.75]) {
      const x = X0 + f * L;
      const c = qosh(new PlaneGeometry(0.12, W), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 }), x, 0.035, 0, false);
      c.rotation.x = -Math.PI / 2;
      const m = yerMatn(f * 100 + '%', 3.2, 1, 'rgba(255,255,255,0.8)');
      m.position.set(x, 0.05, W / 2 + 1.4);
      dunyo.add(m);
    }
    // MARRA lavhasi (har doim kameraga qaraydi)
    const lav = new Sprite(
      new SpriteMaterial({
        map: kanvas(512, 160, (g, w, hh) => {
          pill(g, 8, 8, w - 16, hh - 16, 40);
          g.fillStyle = '#0F172A';
          g.fill();
          g.lineWidth = 8;
          g.strokeStyle = '#FFC800';
          g.stroke();
          g.font = `900 92px ${OILA}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillStyle = '#FFC800';
          g.fillText('🏁 MARRA', w / 2, hh / 2 + 4);
        }),
        toneMapped: false,
      }),
    );
    lav.scale.set(7.5, 2.35, 1);
    lav.position.set(X1 + (qala ? 3.6 : 3.2), qala ? 14.5 : 13.4, 0);
    dunyo.add(lav);
    joyla();
  };

  // ---------- O'quvchilar ----------
  const tanaGeo = new CapsuleGeometry(0.34, 0.72, 6, 14);
  const boshGeo = new SphereGeometry(0.3, 18, 14);
  const sochGeo = new SphereGeometry(0.315, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.1);
  const dubGeo = new ConeGeometry(0.34, 0.5, 14);
  const halqaGeo = new RingGeometry(0.5, 0.72, 32);
  const terM = new MeshStandardMaterial({ color: '#f1c7a0', roughness: 0.7 });
  const sochM = new MeshStandardMaterial({ color: '#2b1d14', roughness: 0.8 });
  const dubM = new MeshStandardMaterial({ color: '#9aa4b2', metalness: 0.7, roughness: 0.35 });
  const tojM = new MeshStandardMaterial({ color: '#FFC800', metalness: 0.85, roughness: 0.25, emissive: '#7a5600' });
  const toj = new Group();
  {
    const halqa = new Mesh(new CylinderGeometry(0.3, 0.3, 0.16, 20, 1, true), tojM);
    toj.add(halqa);
    for (let i = 0; i < 5; i++) {
      const u = new Mesh(new ConeGeometry(0.07, 0.2, 6), tojM);
      const a = (i / 5) * Math.PI * 2;
      u.position.set(Math.cos(a) * 0.29, 0.17, Math.sin(a) * 0.29);
      toj.add(u);
    }
    toj.visible = false;
    scene.add(toj);
  }
  const nur = new Mesh(new CylinderGeometry(0.55, 0.95, 12, 24, 1, true), new MeshBasicMaterial({ color: '#ffb800', transparent: true, opacity: 0.1, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }));
  nur.visible = false;
  scene.add(nur);

  const odamlar = new Map(); // n → {g, tana, halqa, yorliq, j, x, ...}
  const urilish = [];
  function odamYarat(n, j) {
    const rang = avatarRang(n);
    const g = new Group();
    const kiyim = new MeshStandardMaterial({ color: rang, roughness: 0.55 });
    const tana = new Mesh(tanaGeo, kiyim);
    tana.position.y = 0.72;
    tana.castShadow = true;
    const bosh = new Mesh(boshGeo, terM);
    bosh.position.y = 1.62;
    bosh.castShadow = true;
    const ust = qala ? new Mesh(dubGeo, dubM) : new Mesh(sochGeo, sochM);
    ust.position.y = qala ? 1.9 : 1.66;
    g.add(tana, bosh, ust);
    const halqaM = new MeshBasicMaterial({ color: rang, transparent: true, opacity: 0.9, side: DoubleSide });
    const halqa = new Mesh(halqaGeo, halqaM);
    halqa.rotation.x = -Math.PI / 2;
    halqa.position.y = 0.05;
    g.add(halqa);
    g.scale.setScalar(1.55);
    const yc = document.createElement('canvas');
    yc.width = 512;
    yc.height = 84;
    const yt = new CanvasTexture(yc);
    yt.colorSpace = SRGBColorSpace;
    const yorliq = new Sprite(new SpriteMaterial({ map: yt, depthTest: false, toneMapped: false }));
    yorliq.renderOrder = 10;
    yorliq.center.set(1, 0.5);
    scene.add(g, yorliq);
    tana.userData.n = n;
    bosh.userData.n = n;
    urilish.push(tana, bosh);
    const z = zYolak(j);
    const t = { n, g, tana, bosh, kiyim, halqaM, rang, yorliq, yc, yt, j, x: X0, z, tx: X0, vy: 0, y: 0, qizil: 0, yashil: 0, kalit: '', faza: Math.random() * 6 };
    g.position.set(X0, 0, z);
    return t;
  }
  let yolakSon = 1;
  const zYolak = j => (j - (yolakSon - 1) / 2) * QADAM;

  // «+1» pufakchalari
  const pufaklar = [];
  const pufakTex = {};
  const pufakT = (matn, rang) =>
    (pufakTex[matn] ||= kanvas(256, 128, g => {
      g.font = `900 84px ${OILA}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 10;
      g.strokeStyle = 'rgba(0,0,0,0.45)';
      g.strokeText(matn, 128, 66);
      g.fillStyle = rang;
      g.fillText(matn, 128, 66);
    }));
  function pufak(t, matn, rang) {
    const s = new Sprite(new SpriteMaterial({ map: pufakT(matn, rang), transparent: true, depthTest: false, toneMapped: false }));
    s.scale.set(1.8, 0.9, 1);
    s.position.set(t.x, 3.4, t.z);
    s.renderOrder = 11;
    scene.add(s);
    pufaklar.push({ s, umr: 0 });
  }

  // ---------- Ma'lumot keldi ----------
  let birinchi = true;
  function yangila(pl) {
    const ruyxat = pl.slice(0, 40);
    const kor = new Set(ruyxat.map(x => x.n));
    for (const [n, t] of odamlar)
      if (!kor.has(n)) {
        scene.remove(t.g, t.yorliq);
        t.yt.dispose();
        urilish.splice(urilish.indexOf(t.tana), 2);
        odamlar.delete(n);
      }
    for (const x of ruyxat) {
      if (odamlar.has(x.n)) continue;
      const band = new Set([...odamlar.values()].map(u => u.j));
      let j = 0;
      while (band.has(j)) j++;
      odamlar.set(x.n, odamYarat(x.n, j));
    }
    const son = Math.max(1, ...[...odamlar.values()].map(t => t.j + 1));
    if (son !== yolakSon || !kenglik) {
      yolakSon = son;
      qurish(son);
      for (const t of odamlar.values()) t.z = zYolak(t.j);
    }
    // marraga yaqinlik tartibi: tugatganlar, keyin ulush, keyin ball
    const tart = [...ruyxat].sort((a, b) => (b.d ? 1 : 0) - (a.d ? 1 : 0) || (b.v || 0) - (a.v || 0) || (b.s || 0) - (a.s || 0));
    let yangiTogri = false;
    tart.forEach((x, i) => {
      const t = odamlar.get(x.n);
      const v = Math.max(0, Math.min(1, x.v || 0));
      t.tx = x.d ? X1 + 1.6 : X0 + v * L;
      t.d = !!x.d;
      t.orin = i + 1;
      if (!birinchi) {
        if (x.t != null && t.to != null && x.t > t.to) {
          t.vy = 4.2;
          t.yashil = 1;
          pufak(t, '+' + (x.t - t.to), '#4ade80');
          yangiTogri = true;
        }
        if (x.x != null && t.xo != null && x.x > t.xo) {
          t.qizil = 1;
          pufak(t, '✗', '#f87171');
        }
      }
      t.to = x.t;
      t.xo = x.x;
      const kalit = `${t.orin}|${x.n}|${t.d}`;
      if (kalit !== t.kalit) {
        t.kalit = kalit;
        yorliqChiz(t.yc, { orin: t.orin, n: x.n, d: t.d });
        t.yt.needsUpdate = true;
      }
    });
    if (yangiTogri) o.ovoz?.(qala ? 'tower' : 'maze');
    birinchi = false;
    // peshqadam
    peshqadam = tart[0] && (tart[0].v > 0 || tart[0].d) ? odamlar.get(tart[0].n) : null;
    // TOP-3 (marraga eng yaqin)
    top3.replaceChildren(
      ...tart.slice(0, 3).map((x, i) =>
        h(
          'li.d3-top__q',
          { style: { '--m': MEDAL[i], '--av': avatarRang(x.n) } },
          h('b.d3-top__o', String(i + 1)),
          h('span.d3-top__n', x.n),
          h('span.d3-top__chiziq', h('i', { style: { width: Math.round((x.d ? 1 : x.v || 0) * 100) + '%' } })),
          h('small', x.d ? '✓' : Math.round((x.v || 0) * 100) + '%'),
        ),
      ),
    );
  }
  let peshqadam = null;

  // ---------- Kamera joylashuvi (o'lcham va yo'laklar soniga qarab) ----------
  function joyla() {
    const w = qatlam.clientWidth || 800;
    const hh = qatlam.clientHeight || 450;
    renderer.setSize(w, hh, false);
    kamera.aspect = w / hh;
    // butun yo'lak (START..MARRA) kadrga sig'sin: tor ekranda uzoqroq
    // tepadan qiyshiq (≈56°): har yo'lak ekranda alohida qator — ismlar ustma-ust tushmaydi
    const vy = Math.tan((kamera.fov * Math.PI) / 360);
    const hx = vy * kamera.aspect;
    const d = Math.max((L + 14) / 2 / hx, (kenglik + 7) / 2 / vy / 0.9);
    const a = (50 * Math.PI) / 180;
    const cx = qala ? 4.2 : 2.5;
    kamera.position.set(cx, Math.sin(a) * d, Math.cos(a) * d + 1.5);
    kamera.lookAt(cx, 0, 1.5);
    kamera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(() => joyla());
  ro.observe(qatlam);

  // ---------- Bosilsa — o'quvchi paneli ----------
  const ray = new Raycaster();
  const _p = new Vector2();
  canvas.addEventListener('click', e => {
    if (!o.tanla) return;
    const r = canvas.getBoundingClientRect();
    _p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(_p, kamera);
    const t = ray.intersectObjects(urilish, false)[0];
    if (t) o.tanla(t.object.userData.n);
  });

  // ---------- Kadr ----------
  let oldingi = performance.now();
  let vaqt = 0;
  let ulandi = false;
  let tirik = true;
  function kadr(hozir) {
    if (!tirik) return;
    if (qatlam.isConnected) ulandi = true;
    else if (ulandi) return tozala();
    const dt = Math.min(0.05, (hozir - oldingi) / 1000);
    oldingi = hozir;
    vaqt += dt;
    const yS = 1.8; // yorliq balandligi (m) — o'z yo'lagida, qahramon ortida
    for (const t of odamlar.values()) {
      const farq = t.tx - t.x;
      const yur = Math.abs(farq) > 0.05;
      t.x += farq * Math.min(1, dt * 2.2);
      t.z += (zYolak(t.j) - t.z) * Math.min(1, dt * 3);
      t.vy -= 12 * dt;
      t.y = Math.max(0, t.y + t.vy * dt);
      if (t.y === 0) t.vy = Math.max(0, t.vy);
      const sakrash = yur ? Math.abs(Math.sin(vaqt * 11 + t.faza)) * 0.16 : t.d ? Math.abs(Math.sin(vaqt * 5 + t.faza)) * 0.35 : Math.sin(vaqt * 2 + t.faza) * 0.02;
      t.g.position.set(t.x, t.y + sakrash, t.z);
      t.g.rotation.z = yur ? -0.12 : 0;
      t.g.rotation.y = t.d ? Math.sin(vaqt * 3 + t.faza) * 0.5 : 0;
      t.qizil = Math.max(0, t.qizil - dt * 1.4);
      t.yashil = Math.max(0, t.yashil - dt * 1.4);
      t.kiyim.emissive.setRGB(t.qizil * 0.9, t.yashil * 0.6, 0);
      if (t.qizil > 0) t.g.position.z += Math.sin(vaqt * 60) * 0.06 * t.qizil;
      t.yorliq.position.set(t.x - 0.85, 1.3, t.z);
      t.yorliq.scale.set(yS * 6.1, yS, 1);
    }
    if (peshqadam) {
      toj.visible = nur.visible = true;
      toj.position.set(peshqadam.g.position.x, peshqadam.g.position.y + 2.42, peshqadam.z);
      toj.rotation.y += dt * 1.5;
      nur.position.set(peshqadam.x, 6, peshqadam.z);
      nur.material.opacity = 0.08 + Math.sin(vaqt * 3) * 0.03;
    } else toj.visible = nur.visible = false;
    for (let i = pufaklar.length - 1; i >= 0; i--) {
      const p = pufaklar[i];
      p.umr += dt;
      p.s.position.y += dt * 1.4;
      p.s.material.opacity = Math.max(0, 1 - p.umr / 1.3);
      if (p.umr > 1.3) {
        scene.remove(p.s);
        p.s.material.dispose();
        pufaklar.splice(i, 1);
      }
    }
    renderer.render(scene, kamera);
    requestAnimationFrame(kadr);
  }
  function tozala() {
    tirik = false;
    ro.disconnect();
    scene.traverse(m => {
      m.geometry?.dispose();
      const mt = m.material;
      if (mt) (mt.map?.dispose(), mt.dispose());
    });
    renderer.dispose();
    renderer.forceContextLoss?.();
  }
  qurish(1);
  requestAnimationFrame(kadr);
  return { yangila };
}
