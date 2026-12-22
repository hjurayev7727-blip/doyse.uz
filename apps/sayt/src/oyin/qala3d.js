// 21.12 (Sultan: «Qal'a himoyasini realistik 3D qilib ber, ot va askarlar bo'lsin»): 3D Qal'a himoyasi.
// Xiva uslubidagi paxsa qal'a, firuza koshinli darvoza. Kamera qal'a ortidan, tepadan qiyshiq — dalaga qaraydi.
// Har savol — dushman to'lqini (piyoda, otliq, taran, fil, manjanik). To'g'ri javob — oltin, darvoza ochilib
// otliqlarimiz jangga chiqadi, kamonchi va manjaniklar o'q uzadi. Xato — dushman darvozaga zarba beradi (3 jon).
// Oltinga himoyachi qo'yiladi: kamonchi, nayzador, manjanik.
// Modellar: realistik Mixamo jangchilari (sarboz — firuza kiyimli, yov — qora sovutli), ot — three.js namunasi (Horse.glb).
// Fon, devor, yer, o't, barg, qalqon va adras teksturalari — Gemini. Ovoz — ovoz.js (WebAudio sintez).
// Lazy chunk: faqat Qal'a himoyasi ochilganda yuklanadi.
// Modellar meshopt'siz (faqat KHR_mesh_quantization): sayt CSP'si WebAssembly'ga ruxsat bermaydi.
import {
  ACESFilmicToneMapping,
  AnimationMixer,
  Box3,
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  FogExp2,
  Group,
  InstancedMesh,
  Matrix4,
  Euler,
  Color,
  HemisphereLight,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  MirroredRepeatWrapping,
  Raycaster,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  RepeatWrapping,
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { h, mount } from '../core/dom.js';
import { ovozlar } from './ovoz.js';
import { savolOram, boshqaruv, oyinHud, JAVOB_RANG, HARF, sigdir, kanvasTex, matnChiz, matoIzi } from './yurish.js';
import './qala3d.css';

const YOL = '/rasm/oyin/qala3d/';
const ODAM = 0.85; // KayKit odami ~2.4 birlik → ~2 m (o'yinda biroz kattaroq — uzoqdan ko'rinsin)
const OT = 0.013; // Horse.glb ~180 birlik → ~2.4 m
const NARX = { kamonchi: 2, nayzador: 3, manjanik: 5 };
const JOY = {
  kamonchi: [-5, 5, -8.5, 8.5, -12, 12, -3.4, 3.4].map(x => [x, 5.05, 1.5]),
  nayzador: [-2.4, 2.4, -4.6, 4.6].map(x => [x, 0, -2.6]),
  manjanik: [-7, 7, -12].map(x => [x, 0, 9.5]), // 21.12: hovli oldi — javob bayroqlari uchun bo'sh
};
const KUCH = { taran: 4, fil: 3, otliq: 2, manjanik: 1, piyoda: 0 };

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

/** Xiva majolikasi: firuza, ko'k, oq — 8 qirrali yulduz va romblar. */
const koshinTex = () =>
  kanvas(256, 256, (g, w) => {
    g.fillStyle = '#1c3a66';
    g.fillRect(0, 0, w, w);
    const yul = (x, y, r, rang) => {
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const rr = i % 2 ? r * 0.58 : r;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.closePath();
      g.fillStyle = rang;
      g.fill();
    };
    for (let y = 0; y <= 2; y++)
      for (let x = 0; x <= 2; x++) {
        yul(x * 128, y * 128, 50, '#2f8682');
        yul(x * 128, y * 128, 30, '#e3d4b2');
        yul(x * 128, y * 128, 14, '#1c3a66');
      }
    g.fillStyle = '#e3d4b2';
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const cx = x * 128 + 64;
        const cy = y * 128 + 64;
        g.beginPath();
        g.moveTo(cx, cy - 26);
        g.lineTo(cx + 26, cy);
        g.lineTo(cx, cy + 26);
        g.lineTo(cx - 26, cy);
        g.fill();
        g.fillStyle = '#b4842c';
        g.fillRect(cx - 6, cy - 6, 12, 12);
        g.fillStyle = '#e3d4b2';
      }
  });

/** Kalta minor yo'llari: firuza, ko'k, oq belbog'lar. */
const minorTex = () =>
  kanvas(64, 256, (g, w, hh) => {
    const r = ['#2f8682', '#e3d4b2', '#1c3a66', '#c4a172', '#2f8682', '#1c3a66', '#e3d4b2', '#c4a172'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = r[i];
      g.fillRect(0, (i * hh) / 8, w, hh / 8);
    }
    g.fillStyle = 'rgba(0,0,0,.12)';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, hh);
  });

/** Darvoza tabaqasi: yog'och taxtalar, temir mixlar; shikast darajasiga qarab yoriqlar. */
const eshikTex = yoriq =>
  kanvas(128, 256, (g, w, hh) => {
    g.fillStyle = '#5a3a1e';
    g.fillRect(0, 0, w, hh);
    for (let x = 0; x < w; x += 21) {
      g.fillStyle = x % 42 ? '#6e4824' : '#7a5029';
      g.fillRect(x + 1, 0, 19, hh);
      g.fillStyle = 'rgba(0,0,0,.18)';
      for (let y = 10; y < hh; y += 37) g.fillRect(x + 4, y, 12, 1);
    }
    g.fillStyle = '#2b2b2b';
    for (const y of [36, 128, 220]) {
      g.fillRect(0, y - 6, w, 12);
      g.fillStyle = '#9a9a9a';
      for (let x = 8; x < w; x += 20) (g.beginPath(), g.arc(x, y, 3, 0, 7), g.fill());
      g.fillStyle = '#2b2b2b';
    }
    if (yoriq) {
      g.strokeStyle = 'rgba(15,8,2,.95)';
      g.lineWidth = 3;
      const yur = (x, y, n) => {
        g.beginPath();
        g.moveTo(x, y);
        for (let i = 0; i < n; i++) g.lineTo((x += (Math.random() - 0.5) * 30), (y += 14 + Math.random() * 12));
        g.stroke();
      };
      for (let i = 0; i < yoriq * 3; i++) yur(20 + Math.random() * 90, Math.random() * 120, 6 + yoriq * 2);
      if (yoriq > 1) {
        g.fillStyle = 'rgba(10,5,0,.85)';
        g.beginPath();
        g.ellipse(64, 150, 26, 34, 0.3, 0, 7);
        g.fill();
      }
    }
  });

const yolTex = () =>
  kanvas(128, 128, (g, w) => {
    g.fillStyle = '#b89668';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(90,64,36,.18)' : 'rgba(240,220,180,.2)';
      g.fillRect(Math.random() * w, Math.random() * w, 2, 2);
    }
    g.fillStyle = 'rgba(90,64,36,.22)';
    g.fillRect(28, 0, 8, w);
    g.fillRect(92, 0, 8, w);
  });

const bayroqTex = (asos, belgi) =>
  kanvas(128, 64, (g, w, hh) => {
    g.fillStyle = asos;
    g.fillRect(0, 0, w, hh);
    g.fillStyle = belgi;
    g.beginPath();
    g.arc(w / 2 - 6, hh / 2, 16, 0, 7);
    g.fill();
    g.fillStyle = asos;
    g.beginPath();
    g.arc(w / 2, hh / 2 - 2, 14, 0, 7);
    g.fill();
  });

/** 22.12: devor tishi — tepasi yumaloq to'g'ri burchakli paxsa bo'lak (Xiva devorlaridagidek), markazi kapsula bilan bir joyda. */
function tishlaGeo() {
  const s = new Shape();
  s.moveTo(-0.32, -0.3);
  s.lineTo(0.32, -0.3);
  s.lineTo(0.32, 0.32);
  s.quadraticCurveTo(0.3, 0.52, 0, 0.54);
  s.quadraticCurveTo(-0.3, 0.52, -0.32, 0.32);
  s.lineTo(-0.32, -0.3);
  const g = new ExtrudeGeometry(s, { depth: 0.56, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -0.28);
  return g;
}

/** UV'ni geometriya o'lchamiga moslab cho'zish (teksturaning takrorlanishi). */
function uvOlcham(geo, sx, sy) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  return geo;
}

function yukla() {
  const l = new GLTFLoader();
  // GLB ichidagi teksturalar blob: orqali olinadi. Sayt CSP'sida connect-src'da blob: yo'q (fetch to'siladi),
  // img-src'da esa bor — shuning uchun ImageBitmapLoader (fetch) o'rniga TextureLoader (<img>) ishlatiladi.
  l.register(parser => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return { name: 'dy_img_tekstura' };
  });
  const ol = f => l.loadAsync(YOL + f + '.glb');
  return Promise.all(['sarboz', 'yov', 'ot', 'harakat2'].map(ol)).then(([sarboz, yov, ot, harakat]) => ({ sarboz, yov, ot, harakat }));
}

export function qala3d(X, n, opt) {
  X.el.className = 'o-sahna-ichi o-q3';
  X.el.style.removeProperty('--sahna-fon');
  const holat = h('p', 'Qal’a qurilmoqda…');
  mount(X.el, h('div.o-q3-kirish', { style: { '--q3-muqova': `url(${YOL}muqova.webp)` } }, h('div.o-q3-kirish__ichi', h('div.imt-kutish__aylana'), h('h2', 'Qal’a himoyasi'), holat)));
  const tex = new TextureLoader();
  const rasm = f =>
    new Promise(res =>
      tex.load(
        YOL + f,
        t => res(t),
        undefined,
        () => res(null),
      ),
    );
  const RN = ['fon', 'devor', 'yer2', 'qalqon-biz', 'qalqon-yov', 'adras', 'mato-yov', 'barg', 'ot-utlar', 'paxsa', 'paxsa-n'];
  return Promise.all([yukla(), ...RN.map(f => rasm(f + '.webp'))]).then(([A, ...t]) => {
    if (!X.el.isConnected) return;
    const [fon, devor, yer, qalqonBiz, qalqonYov, adras, matoYov, barg, utlar, paxsa, paxsaN] = t;
    for (const x of [qalqonBiz, qalqonYov, adras, matoYov, barg, utlar, paxsa]) if (x) x.colorSpace = SRGBColorSpace;
    jang(X, n, opt, A, { fon, devor, yer, qalqonBiz, qalqonYov, adras, matoYov, barg, utlar, paxsa, paxsaN });
  });
}

/**
 * 22.12 (Sultan: doskadagi 3D «hali juda oddiy»): doska uchun aynan shu o'yin dunyosi — qal'a, dala, osmon, otliqlar.
 * O'yin oqimi ishlamaydi: dunyo va modellar qurilgach boshla(ctx) chaqiriladi (doska3d.js poygani o'zi boshqaradi).
 */
export function qalaDoska(boshla) {
  const tex = new TextureLoader();
  const rasm = f => new Promise(res => tex.load(YOL + f, res, undefined, () => res(null)));
  const RN = ['fon', 'devor', 'yer2', 'qalqon-biz', 'qalqon-yov', 'adras', 'mato-yov', 'barg', 'ot-utlar', 'paxsa', 'paxsa-n'];
  return Promise.all([yukla(), ...RN.map(f => rasm(f + '.webp'))]).then(([A, ...t]) => {
    const [fon, devor, yer, qalqonBiz, qalqonYov, adras, matoYov, barg, utlar, paxsa, paxsaN] = t;
    for (const x of [qalqonBiz, qalqonYov, adras, matoYov, barg, utlar, paxsa]) if (x) x.colorSpace = SRGBColorSpace;
    return jang({ el: document.createElement('div'), take: () => [] }, 0, { doska: boshla }, A, { fon, devor, yer, qalqonBiz, qalqonYov, adras, matoYov, barg, utlar, paxsa, paxsaN });
  });
}

function jang(X, n, _opt, A, R) {
  const DOSKA = _opt?.doska;
  const qs = DOSKA ? [] : X.take('q', n);
  const N = qs.length;
  const kuchli = kuchlimi();

  // ---------- DOM ----------
  const canvas = h('canvas.o-q3__kanvas');
  const tolqinChip = h('span.o-q3__chip');
  const oltinChip = h('span.o-q3__chip.o-q3__oltin');
  const maslahat = h('p.o-q3__maslahat', 'To‘g‘ri javob bayrog‘i ostiga boring — qo‘mondon otga minib jangga chiqadi. Oltinga himoyachi qo‘ying');
  const flesh = h('i.o-q3__flesh');
  const sahna = h('div.o-q3__sahna', canvas, h('div.o-q3__chiplar', tolqinChip, oltinChip), maslahat, flesh);
  const qurTugma = {};
  const qurish = h(
    'div.o-q3__qurish',
    [
      ['kamonchi', 'Kamonchi', '🏹'],
      ['nayzador', 'Nayzador', '🛡️'],
      ['manjanik', 'Manjanik', '🪨'],
    ].map(([k, nom, ik]) => (qurTugma[k] = h('button.o-q3__qur', { type: 'button', onclick: () => sotibOl(k) }, h('span.o-q3__qur-ik', ik), h('strong', nom), h('span.o-q3__narx', '🪙 ' + NARX[k])))),
  );
  const ovoz = DOSKA ? { e() {}, musiqa() {}, yoq: false, almashtir: () => false, yop() {} } : ovozlar();
  const ovozTugma = h('button.o-q3__ovoz', { type: 'button', 'aria-label': 'Ovoz', onclick: () => (ovozTugma.textContent = ovoz.almashtir() ? '🔊' : '🔇') }, ovoz.yoq ? '🔊' : '🔇');
  sahna.append(ovozTugma);
  ovoz.musiqa(true);
  const ildiz = h('div.o-q3__ildiz', sahna, qurish);
  mount(X.el, ildiz);

  // ---------- Renderer ----------
  const r = new WebGLRenderer({ canvas, antialias: kuchli, powerPreference: kuchli ? 'high-performance' : 'low-power' });
  let piksel = Math.min(devicePixelRatio || 1, kuchli ? 2 : 1.25);
  r.setPixelRatio(piksel);
  r.toneMapping = ACESFilmicToneMapping;
  r.toneMappingExposure = kuchli ? 0.98 : 1.08;
  r.outputColorSpace = SRGBColorSpace;
  r.shadowMap.enabled = kuchli;
  r.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  scene.background = kanvas(4, 256, (g, w, hh) => {
    const gr = g.createLinearGradient(0, 0, 0, hh);
    // 22.12 (Sultan: «muqovadagi qasrdek vau»): muqovadagidek oltin shom osmoni
    gr.addColorStop(0, '#34407a');
    gr.addColorStop(0.42, '#b9667a');
    gr.addColorStop(0.72, '#f39a58');
    gr.addColorStop(1, '#ffd79a');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, hh);
  });
  // 22.12 (Sultan: «o'yin shunaqa real bo'lsin»): chang-to'zonli iliq havo — uzoq qismlar xiralashadi (Flow kadridagidek)
  scene.fog = new FogExp2('#d8ab80', 0.0072);
  const kamera = new PerspectiveCamera(50, 1, 0.5, 400);

  scene.add(new HemisphereLight('#ffdcb8', '#6a4c34', 0.85));
  const quyosh = new DirectionalLight('#ffc485', 3.8);
  quyosh.position.set(40, 15, -28); // past shom quyoshi — devorlar oltin rangda yonadi
  quyosh.target.position.set(0, 0, -6);
  quyosh.castShadow = kuchli;
  quyosh.shadow.mapSize.set(2048, 2048);
  Object.assign(quyosh.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 110 });
  quyosh.shadow.bias = -0.0006;
  scene.add(quyosh, quyosh.target);

  // 21.12 (Sultan: «GTA 6 dek»): kompyuterda — metall sovutlarda aks (muhit xaritasi) va yorug' joylarda yengil nur (bloom).
  // Telefonda (kuchsiz) — o'chiq, tez ishlashi uchun.
  let kompozer = null;
  if (kuchli) {
    const pm = new PMREMGenerator(r);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.22;
    pm.dispose();
    kompozer = new EffectComposer(r);
    kompozer.renderTarget1.samples = kompozer.renderTarget2.samples = 4; // MSAA — qirralar silliq
    kompozer.addPass(new RenderPass(scene, kamera));
    kompozer.addPass(new UnrealBloomPass(new Vector2(512, 512), 0.22, 0.5, 0.93));
    kompozer.addPass(new OutputPass());
  }
  const soyali = (m, ol = true) => {
    m.castShadow = kuchli && ol;
    m.receiveShadow = kuchli;
    return m;
  };
  const tex = (t, rx = 1, ry = 1) => {
    if (!t) return null;
    t = t.clone();
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = r.capabilities.getMaxAnisotropy ? Math.min(8, r.capabilities.getMaxAnisotropy()) : 4;
    t.needsUpdate = true;
    return t;
  };

  // ---------- Materiallar ----------
  const koshin = koshinTex();
  koshin.repeat.set(2.6, 2.6); // 22.12: mayda naqsh — haqiqiy majolika kabi
  const M = {
    yer: new MeshStandardMaterial(R.yer ? { map: tex(R.yer, 48, 48), color: '#e6c48a', roughness: 1 } : { color: '#b9a374', roughness: 1 }),
    barg: new MeshStandardMaterial(R.barg ? { map: R.barg, alphaTest: 0.45, side: DoubleSide, roughness: 0.8 } : { color: '#5f8a35', side: DoubleSide }),
    utlar: new MeshStandardMaterial(R.utlar ? { map: R.utlar, alphaTest: 0.4, side: DoubleSide, roughness: 1 } : { color: '#9a9a5a', side: DoubleSide }),
    yol: new MeshStandardMaterial({ map: yolTex(), roughness: 1 }),
    // 22.12: g'isht o'rniga Xivadagidek silliq paxsa suvoq (somonli loy) — bo'rtma xarita bilan
    devor: new MeshStandardMaterial(R.paxsa ? { map: tex(R.paxsa), normalMap: tex(R.paxsaN), roughness: 0.97 } : R.devor ? { map: tex(R.devor, 1, 1), roughness: 0.95 } : { color: '#d2b07a', roughness: 0.95 }),
    paxsa: new MeshStandardMaterial(R.paxsa ? { map: tex(R.paxsa, 0.25, 0.25), roughness: 1 } : { color: '#cfa978', roughness: 1 }),
    koshin: new MeshStandardMaterial({ map: koshin, roughness: 0.45 }),
    minor: new MeshStandardMaterial({ map: minorTex(), roughness: 0.5 }),
    gumbaz: new MeshStandardMaterial({ color: '#2fa7a0', roughness: 0.35 }),
    eshik: new MeshStandardMaterial({ map: eshikTex(0), roughness: 0.8 }),
    yogoch: new MeshStandardMaterial({ color: '#8a5f34', roughness: 0.85 }),
    qoraYogoch: new MeshStandardMaterial({ color: '#4a3020', roughness: 0.9 }),
    temir: new MeshStandardMaterial({ color: '#555b63', metalness: 0.7, roughness: 0.4 }),
    tosh: new MeshStandardMaterial({ color: '#8d8478', roughness: 1 }),
    terak: new MeshStandardMaterial({ color: '#4f7a33', roughness: 0.9 }),
    tut: new MeshStandardMaterial({ color: '#6c8f3a', roughness: 0.9 }),
    tana: new MeshStandardMaterial({ color: '#6b4a2b', roughness: 1 }),
    fil: new MeshStandardMaterial({ color: '#80808a', roughness: 0.95 }),
    fil2: new MeshStandardMaterial({ color: '#efe6d2', roughness: 0.5 }),
    qizil: new MeshStandardMaterial({ color: '#9c1f24', roughness: 0.7, side: DoubleSide }),
    oltin: new MeshStandardMaterial({ color: '#d8a524', metalness: 0.6, roughness: 0.35 }),
    teri: new MeshStandardMaterial({ color: '#7b5a3a', roughness: 1, side: DoubleSide }),
    chodir: new MeshStandardMaterial({ color: '#e9dfc8', roughness: 1 }),
    bizBayroq: new MeshStandardMaterial({ map: bayroqTex('#1a8f86', '#f4f1e6'), side: DoubleSide, roughness: 0.8 }),
    yovBayroq: new MeshStandardMaterial({ map: bayroqTex('#7d1418', '#1b1b1b'), side: DoubleSide, roughness: 0.8 }),
    oq: new MeshBasicMaterial({ color: '#ffffff' }),
    adras: new MeshStandardMaterial(R.adras ? { map: R.adras, roughness: 0.8 } : { color: '#1f4f9a', roughness: 0.8 }),
    matoYov: new MeshStandardMaterial(R.matoYov ? { map: R.matoYov, roughness: 0.9 } : { color: '#6e1418', roughness: 0.9 }),
    qalqonBiz: new MeshStandardMaterial(R.qalqonBiz ? { map: R.qalqonBiz, roughness: 0.55, metalness: 0.25 } : { color: '#1a8f86', roughness: 0.5, metalness: 0.3 }),
    qalqonYov: new MeshStandardMaterial(R.qalqonYov ? { map: R.qalqonYov, roughness: 0.5, metalness: 0.2 } : { color: '#2a1a18', roughness: 0.5, metalness: 0.4 }),
  };
  const G = {
    quti: new BoxGeometry(1, 1, 1),
    shar: new SphereGeometry(1, 12, 8),
    silindr: new CylinderGeometry(1, 1, 1, 12),
    tishla: tishlaGeo(),
  };
  const mesh = (geo, mat, x = 0, y = 0, z = 0, ota) => {
    const m = soyali(new Mesh(geo, mat));
    m.position.set(x, y, z);
    ota?.add(m);
    return m;
  };
  const quti = (w, hh, d, mat, x, y, z, ota) => {
    const m = mesh(G.quti, mat, x, y, z, ota);
    m.scale.set(w, hh, d);
    return m;
  };

  // ---------- Yer, yo'l, fon ----------
  const yer = new Mesh(new PlaneGeometry(420, 420), M.yer);
  yer.rotation.x = -Math.PI / 2;
  yer.receiveShadow = kuchli;
  scene.add(yer);
  const yol = new Mesh(new PlaneGeometry(5, 120), M.yol);
  M.yol.map.repeat.set(1, 24);
  yol.rotation.x = -Math.PI / 2;
  yol.position.set(0, 0.02, -60);
  yol.receiveShadow = kuchli;
  scene.add(yol);
  if (R.fon) {
    // Gemini panoramasi: dasht va tog'lar — uzoqdagi yarim silindrda
    const t = tex(R.fon);
    // 21.12: butun aylana (oldin yarmi — o'ng tomonda bo'sh ko'k osmon qolardi); rasm ko'zgu bilan takrorlanadi, chok ko'rinmaydi
    const fon = new Mesh(new CylinderGeometry(190, 190, 230, 64, 1, true), new MeshBasicMaterial({ map: t, side: DoubleSide, fog: false, toneMapped: false, color: '#ffc58f' }));
    t.wrapS = MirroredRepeatWrapping;
    t.wrapT = 1001;
    t.repeat.set(4, 1);
    fon.position.set(0, 19, -10);
    scene.add(fon);
  }

  // ---------- Qal'a ----------
  const qala = new Group();
  scene.add(qala);
  const DH = 5; // devor balandligi
  const devorBolak = (x0, x1) => {
    const w = x1 - x0;
    const geo = new BoxGeometry(w, DH, 3.2, 1, 1, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0 && p.getZ(i) < 0) p.setZ(i, p.getZ(i) + 0.45);
    geo.computeVertexNormals();
    uvOlcham(geo, w / 4, DH / 4);
    const m = mesh(geo, M.devor, (x0 + x1) / 2, DH / 2, 1.6, qala);
    // tishli shoxlar (yumaloq — Xiva uslubi)
    for (let x = x0 + 0.45; x < x1 - 0.3; x += 0.9) mesh(G.tishla, M.paxsa, x, DH + 0.36, 0.7, qala);
    return m;
  };
  devorBolak(-17, -4.9);
  devorBolak(4.9, 17);
  // yon devorlar (qal'a ichiga)
  for (const s of [-1, 1]) {
    const geo = uvOlcham(new BoxGeometry(2.6, DH, 18), 18 / 4, DH / 4);
    mesh(geo, M.devor, s * 17.4, DH / 2, 10, qala);
  }
  // 22.12 (Sultan: «muqovadagi qasrdek vau»): baland yumaloq burjlar — ravoqli derazalar qatori, koshin belbog'
  const derazaGeo = new BoxGeometry(0.2, 1.05, 0.5);
  const derazaM = new MeshStandardMaterial({ color: '#2a1a10', roughness: 1 });
  const burj = (x, z, rr, hh, deraza = true) => {
    const geo = uvOlcham(new CylinderGeometry(rr * 0.82, rr, hh, 28), (rr * 6) / 4, hh / 4);
    mesh(geo, M.devor, x, hh / 2, z, qala);
    mesh(uvOlcham(new CylinderGeometry(rr * 0.86, rr * 0.86, 0.7, 28), rr * 2, 0.3), M.koshin, x, hh - 0.75, z, qala);
    mesh(new CylinderGeometry(rr * 0.92, rr * 0.86, 0.35, 28), M.paxsa, x, hh - 0.2, z, qala);
    if (deraza) {
      const n = Math.max(6, Math.round(rr * 3.2));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const d = mesh(derazaGeo, derazaM, x + Math.cos(a) * rr * 0.83, hh * 0.68, z + Math.sin(a) * rr * 0.83, qala);
        d.rotation.y = -a;
        d.castShadow = false;
      }
    }
    const n = Math.round(rr * 6.5);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      mesh(G.tishla, M.paxsa, x + Math.cos(a) * rr * 0.8, hh + 0.36, z + Math.sin(a) * rr * 0.8, qala).rotation.y = Math.PI / 2 - a;
    }
  };
  // 22.12: derazasiz — Xiva burjlari yaxlit paxsa (reeldagidek)
  burj(-17, 1.4, 3.3, 9.6, false);
  burj(17, 1.4, 3.3, 9.6, false);
  burj(-11.8, 0.6, 2.1, 7.6, false);
  burj(11.8, 0.6, 2.1, 7.6, false);
  burj(-6.4, 0.5, 2.3, 9, false);
  burj(6.4, 0.5, 2.3, 9, false);
  // darvoza yonida ikki ingichka firuza koshin minora (muqovadagidek), tepasida tishli shox va gumbazcha
  for (const sx of [-1, 1]) {
    const x = sx * 3.15;
    mesh(uvOlcham(new CylinderGeometry(0.95, 1.05, 11.6, 24), 2, 10), M.koshin, x, 5.8, 0.2, qala);
    mesh(new CylinderGeometry(1.22, 1.0, 0.6, 24), M.paxsa, x, 11.9, 0.2, qala);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      mesh(G.tishla, M.koshin, x + Math.cos(a) * 1.05, 12.5, 0.2 + Math.sin(a) * 1.05, qala).rotation.y = Math.PI / 2 - a;
    }
    const g = mesh(new SphereGeometry(0.75, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.gumbaz, x, 12.2, 0.2, qala);
    g.scale.y = 1.4;
  }
  {
    const s = new Shape();
    s.moveTo(-2.4, 0);
    s.lineTo(2.4, 0);
    s.lineTo(2.4, 10);
    s.lineTo(-2.4, 10);
    s.lineTo(-2.4, 0);
    const yo = new Shape();
    yo.moveTo(-1.5, 0);
    yo.lineTo(1.5, 0);
    yo.lineTo(1.5, 4.9);
    yo.quadraticCurveTo(1.45, 6.6, 0, 7.4);
    yo.quadraticCurveTo(-1.45, 6.6, -1.5, 4.9);
    yo.lineTo(-1.5, 0);
    s.holes.push(yo);
    const geo = new ExtrudeGeometry(s, { depth: 3.4, bevelEnabled: false, curveSegments: 10 });
    uvOlcham(geo, 0.35, 0.35);
    // 22.12 (reeldagidek): peshtoq o'zi paxsa, koshin faqat ravoq atrofidagi panelda va pastki ikki lavhada
    mesh(geo, M.devor, 0, 0, -0.3, qala);
    const pn = new Shape();
    pn.moveTo(-1.95, 4.4);
    pn.lineTo(-1.5, 4.4);
    pn.lineTo(-1.5, 4.9);
    pn.quadraticCurveTo(-1.45, 6.6, 0, 7.4);
    pn.quadraticCurveTo(1.45, 6.6, 1.5, 4.9);
    pn.lineTo(1.5, 4.4);
    pn.lineTo(1.95, 4.4);
    pn.lineTo(1.95, 9.4);
    pn.lineTo(-1.95, 9.4);
    pn.lineTo(-1.95, 4.4);
    const panel = mesh(uvOlcham(new ExtrudeGeometry(pn, { depth: 0.05, bevelEnabled: false, curveSegments: 10 }), 0.35, 0.35), M.koshin, 0, 0, -0.35, qala);
    panel.castShadow = false;
    for (const sx of [-1, 1]) quti(0.62, 1.1, 0.05, M.koshin, sx * 1.95, 1.0, -0.33, qala).castShadow = false;
    for (let x = -2.1; x <= 2.15; x += 0.85) mesh(G.tishla, M.paxsa, x, 10.35, -0.1, qala);
    // eshik ustidagi panjara (ravoq ichi)
    const pj = quti(3, 2.6, 0.2, M.koshin, 0, 6.1, 0.15, qala);
    pj.castShadow = false;
  }
  // darvoza tabaqalari (ichkariga ochiladi)
  const tabaqa = s => {
    const o = new Group();
    o.position.set(s * 1.5, 0, 0.1);
    const t = quti(1.5, 4.9, 0.22, M.eshik, -s * 0.75, 2.45, 0, o);
    t.castShadow = false;
    qala.add(o);
    return o;
  };
  const darvoza = { chap: tabaqa(-1), ong: tabaqa(1), och: 0, ochQ: 0, silk: 0 };
  // qal'a ichi: Kalta minor, gumbazli bino, Islom Xo'ja minorasi, bayroqlar
  mesh(uvOlcham(new CylinderGeometry(2.4, 2.9, 7, 28), 2, 1), M.minor, -13.2, 3.5, 17, qala); // 21.12: hovli o'rtasidan chetga — qo'mondon kamerasini to'smasin
  quti(6.4, 5.5, 6.4, M.devor, 11.5, 2.75, 9, qala);
  mesh(new CylinderGeometry(2.9, 2.9, 1.6, 28), M.koshin, 11.5, 6.3, 9, qala);
  const gum = mesh(new SphereGeometry(3.1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.gumbaz, 11.5, 7.1, 9, qala);
  gum.scale.y = 1.3;
  // Islom Xo'ja minorasi — muqovadagidek baland, yo'l-yo'l
  mesh(uvOlcham(new CylinderGeometry(0.95, 1.7, 25, 24), 1, 6), M.minor, 15, 12.5, 15, qala);
  mesh(new CylinderGeometry(1.45, 1.0, 1.6, 24), M.koshin, 15, 25.6, 15, qala);
  mesh(new ConeGeometry(1.1, 1.5, 24), M.gumbaz, 15, 27.2, 15, qala);
  const bayroqlar = [];
  for (const [x, y, z] of [
    [-17, 9.9, 1.4],
    [17, 9.9, 1.4],
    [-6.4, 9.3, 0.5],
    [6.4, 9.3, 0.5],
  ]) {
    const o = new Group();
    o.position.set(x, y, z);
    mesh(new CylinderGeometry(0.06, 0.06, 3.2, 6), M.qoraYogoch, 0, 1.6, 0, o);
    const b = mesh(new PlaneGeometry(1.6, 0.8, 8, 1), M.bizBayroq, 0.8, 2.7, 0, o);
    b.castShadow = false;
    bayroqlar.push(b);
    qala.add(o);
  }
  // atrof: teraklar, tut daraxtlari, toshlar
  // 21.12: daraxtlar — tana va shoxlar + Gemini barg to'dalari (kesishgan kartalar, bitta InstancedMesh)
  const bargJoy = [];
  const daraxt = (x, z, terak) => {
    const o = new Group();
    const bal = terak ? 9 + Math.random() * 2.5 : 4.2 + Math.random();
    const tana = mesh(new CylinderGeometry(terak ? 0.12 : 0.2, terak ? 0.3 : 0.38, terak ? bal * 0.8 : 2.4, 8), M.tana, 0, terak ? bal * 0.4 : 1.2, 0, o);
    tana.rotation.z = (Math.random() - 0.5) * 0.08;
    o.position.set(x, 0, z);
    o.rotation.y = Math.random() * 6;
    scene.add(o);
    const n = terak ? 34 : 30;
    for (let k = 0; k < n; k++) {
      const u = Math.random();
      const a = Math.random() * Math.PI * 2;
      let px, py, pz, ol;
      if (terak) {
        // terak: ingichka baland ustun
        py = 2.2 + u * (bal - 2);
        const rr = 0.9 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.08)) * (0.5 + Math.random() * 0.6);
        px = Math.cos(a) * rr;
        pz = Math.sin(a) * rr;
        ol = 1.3 + Math.random() * 0.6;
      } else {
        // tut: keng yumaloq toj
        const rr = Math.cbrt(Math.random());
        const t = Math.acos(2 * Math.random() - 1);
        px = Math.sin(t) * Math.cos(a) * 2.3 * rr;
        pz = Math.sin(t) * Math.sin(a) * 2.3 * rr;
        py = 3.3 + Math.cos(t) * 1.6 * rr;
        ol = 1.6 + Math.random() * 0.9;
      }
      bargJoy.push([x + px, py, z + pz, ol, Math.random() * Math.PI, (Math.random() - 0.5) * 0.6]);
    }
  };
  for (let k = 0; k < 7; k++) (daraxt(-24 - (k % 2) * 3, 8 - k * 9, true), daraxt(24 + (k % 2) * 3, 6 - k * 9.5, true));
  for (const [x, z] of [
    [-30, -48],
    [33, -40],
    [-38, -20],
    [40, -64],
    [-21, 14],
    [22, 15],
  ])
    daraxt(x, z, false);
  {
    // barglar: har karta ikki kesishgan tekislik
    const kartaGeo = new PlaneGeometry(1, 1);
    const bm = new InstancedMesh(kartaGeo, M.barg, bargJoy.length * 2);
    const mt = new Matrix4();
    const qq = new Quaternion();
    const eu = new Euler();
    const rang = new Color();
    let k = 0;
    for (const [x, y, z, ol, ry, rx] of bargJoy)
      for (const d of [0, Math.PI / 2]) {
        qq.setFromEuler(eu.set(rx, ry + d, (Math.random() - 0.5) * 0.5));
        mt.compose(new Vector3(x, y, z), qq, new Vector3(ol, ol, ol));
        bm.setMatrixAt(k, mt);
        bm.setColorAt(k++, rang.setHSL(0.24 + Math.random() * 0.05, 0.35 + Math.random() * 0.2, 0.42 + Math.random() * 0.18));
      }
    bm.castShadow = kuchli;
    bm.receiveShadow = kuchli;
    scene.add(bm);
    // dasht o'tlari: kompyuterda ko'p, telefonda kam
    const son = kuchli ? 1400 : 600;
    const om = new InstancedMesh(kartaGeo, M.utlar, son * 2);
    k = 0;
    for (let i = 0; i < son; i++) {
      let x = (Math.random() - 0.5) * 110;
      const z = 6 - Math.random() * 95;
      if (Math.abs(x) < 3.5) x += Math.sign(x || 1) * 4; // yo'lda o't yo'q
      if (z > -4 && Math.abs(x) < 26) continue; // qal'a ichi
      const ol = 0.55 + Math.random() * 0.7;
      for (const d of [0, Math.PI / 2]) {
        qq.setFromEuler(eu.set(0, Math.random() * Math.PI + d, 0));
        mt.compose(new Vector3(x, ol * 0.45, z), qq, new Vector3(ol * 1.2, ol, ol));
        om.setMatrixAt(k, mt);
        om.setColorAt(k++, rang.setHSL(0.13 + Math.random() * 0.06, 0.3, 0.55 + Math.random() * 0.2));
      }
    }
    om.count = k;
    om.receiveShadow = kuchli;
    scene.add(om);
  }
  for (let k = 0; k < 14; k++) {
    const t = mesh(G.shar, M.tosh, (Math.random() - 0.5) * 70, 0.1, -10 - Math.random() * 60);
    if (Math.abs(t.position.x) < 4) t.position.x += 8;
    t.scale.set(0.4 + Math.random() * 0.8, 0.25 + Math.random() * 0.4, 0.4 + Math.random() * 0.7);
    scene.add(t);
  }
  // dushman qarorgohi: uzoqda chodirlar va bayroq
  for (const [x, z] of [
    [-14, -78],
    [-5, -84],
    [8, -80],
    [17, -86],
  ]) {
    const o = new Group();
    // o'tov: oq kigiz, gumbazsimon tom, eshik oldida mato
    mesh(new CylinderGeometry(2.3, 2.35, 1.7, 28), M.chodir, 0, 0.85, 0, o);
    mesh(new SphereGeometry(2.36, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.34), M.chodir, 0, 0.62, 0, o).scale.y = 1.25;
    mesh(new CylinderGeometry(2.37, 2.37, 0.22, 28, 1, true), M.matoYov, 0, 1.45, 0, o);
    mesh(new BoxGeometry(0.9, 1.3, 0.08), M.matoYov, 0, 0.65, 2.32, o);
    mesh(new CylinderGeometry(0.35, 0.35, 0.18, 12), M.qoraYogoch, 0, 3.05, 0, o);
    o.rotation.y = Math.random() * 0.6 - 0.3 + Math.PI;
    o.position.set(x, 0, z);
    scene.add(o);
  }
  {
    const o = new Group();
    mesh(new CylinderGeometry(0.08, 0.08, 5, 6), M.qoraYogoch, 0, 2.5, 0, o);
    bayroqlar.push(mesh(new PlaneGeometry(2.2, 1.1, 8, 1), M.yovBayroq, 1.1, 4.3, 0, o));
    o.position.set(2, 0, -76);
    scene.add(o);
  }

  // ---------- Modellar ----------
  const birliklar = new Set();
  // 21.12 (Sultan: «real qahramonlar»): realistik odamlar — Mixamo skeletli modellar (sarboz: firuza kiyimli jangchi,
  // yov: qora sovutli dushman). Animatsiya bitta faylda (Idle, Walk); o'tirish, kamon otish, qilich urish, olqish va
  // yiqilish — suyaklarni yo'nalishga burib (protsedural poza) animatsiya ustidan qo'yiladi.
  const MODEL = { knight: 'sarboz', rogue: 'sarboz', barbarian: 'yov' };
  const asosKlip = Object.fromEntries(
    A.harakat.animations.map(c => {
      const k = c.clone();
      k.tracks = k.tracks.filter(t => !t.name.endsWith('.scale') && !(t.name.endsWith('.position') && !t.name.startsWith('mixamorigHips')));
      return [c.name, k];
    }),
  );
  const BALAND = 1.95; // o'yinda odam bo'yi (birlik)
  const olcham = {};
  for (const k of ['sarboz', 'yov']) {
    A[k].scene.updateMatrixWorld(true);
    olcham[k] = BALAND / new Box3().setFromObject(A[k].scene).getSize(new Vector3()).y;
  }
  const _v1 = new Vector3(), _v2 = new Vector3(), _q1 = new Quaternion(), _q2 = new Quaternion(), _q3 = new Quaternion();
  // suyakni (bola suyagigacha) model fazosidagi yo'nalishga buradi; w — og'irlik (0..1)
  const yonalt = (o, bone, bola, dir, w) => {
    if (!bone || !bola || w <= 0) return;
    bone.getWorldPosition(_v1);
    bola.getWorldPosition(_v2);
    const hozir = _v2.sub(_v1).normalize();
    o.getWorldQuaternion(_q1);
    const kerak = _v1.copy(dir).normalize().applyQuaternion(_q1);
    _q2.setFromUnitVectors(hozir, kerak); // dunyo fazosidagi burilish
    bone.getWorldQuaternion(_q3);
    _q3.premultiply(_q2); // yangi dunyo burilishi
    bone.parent.getWorldQuaternion(_q1).invert();
    _q3.premultiply(_q1); // mahalliy
    bone.quaternion.slerp(_q3, w);
    bone.updateMatrixWorld(true);
  };
  const D = (x, y, z) => new Vector3(x, y, z);
  // pozalar: [suyak, bola, yo'nalish(t)] — model fazosi: +z oldinga, +x chapga (odamning chapi)
  const POZA = {
    otir: t => [
      ['LeftUpLeg', 'LeftLeg', D(0.38, -0.25, 1)],
      ['RightUpLeg', 'RightLeg', D(-0.38, -0.25, 1)],
      ['LeftLeg', 'LeftFoot', D(0.15, -1, -0.15)],
      ['RightLeg', 'RightFoot', D(-0.15, -1, -0.15)],
    ],
    otish: t => [
      ['LeftArm', 'LeftForeArm', D(0.05, 0.12, 1)],
      ['LeftForeArm', 'LeftHand', D(0, 0.12, 1)],
      ['RightArm', 'RightForeArm', D(-0.15, 0.1, 1)],
      ['RightForeArm', 'RightHand', D(0.6, 0.05, Math.min(1, t * 3) > 0.9 && t < 0.9 ? -0.5 : 0.3)],
    ],
    chop: t => {
      const f = (Math.sin(t * 9) + 1) / 2; // 0 — tepada, 1 — pastda
      return [
        ['RightArm', 'RightForeArm', D(-0.25, 0.9 - 1.4 * f, 0.5 + 0.6 * f)],
        ['RightForeArm', 'RightHand', D(-0.1, 1 - 1.8 * f, 0.4 + 0.7 * f)],
        ['LeftArm', 'LeftForeArm', D(0.35, -0.2, 0.9)],
        ['LeftForeArm', 'LeftHand', D(-0.4, 0.3, 0.8)],
      ];
    },
    olqish: t => {
      const f = Math.sin(t * 8) * 0.25;
      return [
        ['LeftArm', 'LeftForeArm', D(0.45 + f, 1, 0.15)],
        ['LeftForeArm', 'LeftHand', D(0.3 + f, 1, 0.1)],
        ['RightArm', 'RightForeArm', D(-0.45 - f, 1, 0.15)],
        ['RightForeArm', 'RightHand', D(-0.3 - f, 1, 0.1)],
      ];
    },
  };
  const NOM = {
    Idle: ['Idle'],
    Walking_A: ['Walk'],
    Running_A: ['Walk', 1.75],
    Sit_Chair_Idle: ['Idle', 1, 'otir'],
    '2H_Ranged_Shoot': ['Idle', 1, 'otish'],
    '1H_Melee_Attack_Chop': ['Idle', 1, 'chop'],
    Cheer: ['Idle', 1, 'olqish'],
    Death_A: ['Idle', 0, 'olim'],
  };
  function odam(tur) {
    const kim = MODEL[tur];
    const o = skClone(A[kim].scene);
    const ich = new Group(); // yiqilish uchun ichki guruh
    ich.add(o);
    o.scale.setScalar(olcham[kim]);
    const s = {};
    o.traverse(m => {
      if (m.isMesh) {
        m.castShadow = kuchli;
        m.frustumCulled = false;
      }
      if (m.isBone) s[m.name.replace('mixamorig', '')] = m;
    });
    // qurol: kamonchiga kamon, qolganlarga qilich; sarbozga qalqon
    const qol = (bone, obj) => {
      if (!bone) return;
      o.updateMatrixWorld(true);
      bone.add(obj);
      obj.scale.divideScalar(bone.getWorldScale(_v1).x);
    };
    if (tur === 'rogue') {
      const kamon = new Group();
      const egri = new TubeGeometry(new CatmullRomCurve3([D(0, -0.62, 0), D(0, -0.3, 0.14), D(0, 0, 0.05), D(0, 0.3, 0.14), D(0, 0.62, 0)]), 16, 0.022, 6);
      kamon.add(new Mesh(egri, M.qoraYogoch));
      const ip = new Mesh(new CylinderGeometry(0.004, 0.004, 1.24, 3), M.oq);
      ip.position.z = -0.02;
      kamon.add(ip);
      kamon.rotation.set(0, 0, 0.2);
      qol(s.LeftHand, kamon);
    } else {
      const qilich = new Group();
      const tig = new Mesh(new BoxGeometry(0.05, 0.85, 0.012), M.temir);
      tig.position.y = 0.55;
      tig.rotation.z = 0.08;
      qilich.add(tig, new Mesh(new BoxGeometry(0.22, 0.04, 0.05), M.oltin));
      qilich.children[1].position.y = 0.1;
      qilich.rotation.set(Math.PI / 2, 0, 0);
      qilich.position.set(0, 0.08, 0.02);
      qol(s.RightHand, qilich);
      if (tur === 'knight' || tur === 'barbarian') {
        const qm = tur === 'knight' ? M.qalqonBiz : M.qalqonYov;
        const qalqon = new Mesh(new CylinderGeometry(0.36, 0.36, 0.05, 28), [M.temir, qm, qm]);
        qalqon.rotation.set(0, 0, Math.PI / 2);
        qalqon.position.set(0.12, 0.05, 0);
        qol(s.LeftForeArm, qalqon);
      }
    }
    const mix = new AnimationMixer(o);
    let joriy = null;
    let poza = null;
    let pozaT = 0;
    let pozaW = 0;
    let olim = 0;
    const ijro = (nom, { bir = false, tez = 1, ot = 0.25 } = {}) => {
      const [klipNom, tz = 1, pz = null] = NOM[nom] || [nom];
      if (pz === 'olim') {
        olim = 0.001;
        if (joriy) joriy.timeScale = 0.3;
        return joriy || mix.clipAction(asosKlip.Idle);
      }
      if (pz !== poza) {
        poza = pz;
        pozaT = 0;
        if (!pz) pozaW = Math.min(pozaW, 1);
      }
      if (pz && bir) pozaT = 0;
      const a = mix.clipAction(asosKlip[klipNom]);
      a.timeScale = tez * tz;
      if (joriy === a) return a;
      a.reset().play();
      if (joriy) a.crossFadeFrom(joriy, ot, false);
      joriy = a;
      return a;
    };
    let oxirgi = null;
    const yangila = dt => {
      mix.update(dt);
      pozaT += dt;
      const maqsad = poza ? 1 : 0;
      pozaW += Math.sign(maqsad - pozaW) * Math.min(Math.abs(maqsad - pozaW), dt * 6);
      const pz = poza || oxirgi;
      if (poza) oxirgi = poza;
      if (pz && pozaW > 0.001) {
        o.updateMatrixWorld(true);
        for (const [b, bola, dir] of POZA[pz](pozaT)) yonalt(o, s[b], s[bola], dir, pozaW);
      }
      if (olim) {
        olim = Math.min(1, olim + dt * 1.8);
        const e = 1 - Math.pow(1 - olim, 3);
        ich.rotation.x = -e * 1.45;
        ich.position.y = e * 0.18;
      }
    };
    return { o: ich, mix: { update: yangila }, ijro, s };
  }
  /** Odamni Idle pozasida qotirib, skeletsiz geometriyalarga aylantiradi (olomon uchun InstancedMesh). */
  function pishir(tur) {
    const u = odam(tur);
    u.ijro('Idle');
    u.mix.update(0.35);
    u.o.updateMatrixWorld(true);
    const ildizTeskari = new Matrix4().copy(u.o.matrixWorld).invert();
    const qismlar = [];
    const p = new Vector3();
    u.o.traverse(m => {
      if (!m.isMesh) return;
      const g = m.geometry.clone();
      g.deleteAttribute('skinIndex');
      g.deleteAttribute('skinWeight');
      const mw = new Matrix4().multiplyMatrices(ildizTeskari, m.matrixWorld);
      if (m.isSkinnedMesh) {
        const pos = g.attributes.position;
        const yangi = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          m.getVertexPosition(i, p).applyMatrix4(mw);
          yangi[i * 3] = p.x;
          yangi[i * 3 + 1] = p.y;
          yangi[i * 3 + 2] = p.z;
        }
        g.setAttribute('position', new BufferAttribute(yangi, 3));
        g.computeVertexNormals();
      } else g.applyMatrix4(mw);
      qismlar.push({ geo: g, mat: m.material });
    });
    return qismlar;
  }
  // ot: Horse.glb tekis (low-poly) yuzli — uchlarini birlashtirib silliq normallar hisoblanadi.
  // 22.12 (Sultan: «real bo'lsin»): asl qizil rang o'rniga yorqinlik niqobi (gavda 1, yol/dum/tuyoq qoramtir, tumshuq ochroq)
  // va har otga haqiqiy tus: to'riq, qora, jiyron, kulrang, bo'z.
  const OT_TUS = ['#4a2817', '#2a1d16', '#1a1410', '#6a3418', '#7d7872', '#a8916e', '#4a2817'].map(
    c => new MeshStandardMaterial({ vertexColors: true, color: c, roughness: 0.55, metalness: 0.02 }),
  );
  A.ot.scene.traverse(m => {
    if (!m.isMesh || m.userData.silliq) return;
    m.userData.silliq = true;
    try {
      const g = mergeVertices(m.geometry, 1e-3);
      const c = g.attributes.color;
      if (c) {
        const niqob = new Float32Array(c.count * 3);
        for (let i = 0; i < c.count; i++) {
          const l = (c.getX(i) + c.getY(i) + c.getZ(i)) / (97 / 255 + 27 / 255 + 10 / 255);
          const v = Math.min(1.3, Math.max(0.18, l));
          niqob[i * 3] = niqob[i * 3 + 1] = niqob[i * 3 + 2] = v;
        }
        g.setAttribute('color', new BufferAttribute(niqob, 3));
      }
      g.computeVertexNormals();
      m.geometry = g;
    } catch {}
    m.material = OT_TUS[0];
  });
  function ot(egar = M.adras) {
    const o = skClone(A.ot.scene);
    o.scale.setScalar(OT);
    const tus = OT_TUS[(Math.random() * OT_TUS.length) | 0];
    o.traverse(m => {
      if (m.isMesh) {
        m.material = tus;
        m.castShadow = kuchli;
        m.frustumCulled = false;
      }
    });
    const g = new Group();
    g.add(o);
    // egar ustidagi gilam (Gemini mato)
    const gilam = mesh(new BoxGeometry(0.95, 0.04, 1.05), egar, 0, 1.62, -0.15, g);
    gilam.rotation.x = 0.05;
    const mix = new AnimationMixer(o);
    const a = mix.clipAction(A.ot.animations[0]);
    a.play();
    a.time = Math.random();
    return { o: g, mix, a };
  }
  /** Chavandoz: ot + o'tirgan odam. */
  function chavandoz(tur) {
    const g = new Group();
    const t = ot(tur === 'knight' ? M.adras : M.matoYov);
    g.add(t.o);
    const c = odam(tur);
    c.o.position.set(0, 0.72, -0.2);
    c.ijro('Sit_Chair_Idle');
    g.add(c.o);
    return { g, mixlar: [t.mix, c.mix], ot: t, odam: c };
  }
  if (DOSKA) return DOSKA({ scene, kamera, r, kompozer, canvas, chavandoz, odam, kuchli, bayroqlar, darvoza, M });

  // ---------- Fil ----------
  function fil() {
    const g = new Group();
    const tana = new Group();
    g.add(tana);
    mesh(G.shar, M.fil, 0, 2.5, 0, tana).scale.set(1.45, 1.35, 2.1);
    const bosh = mesh(G.shar, M.fil, 0, 3.1, 2.1, tana);
    bosh.scale.set(0.95, 1, 0.95);
    const xartum = new CatmullRomCurve3([new Vector3(0, 2.9, 2.85), new Vector3(0, 2.2, 3.3), new Vector3(0, 1.1, 3.35), new Vector3(0, 0.55, 3.1)]);
    mesh(new TubeGeometry(xartum, 12, 0.24, 8), M.fil, 0, 0, 0, tana);
    for (const s of [-1, 1]) {
      const q = mesh(new CircleGeometry(1, 16), M.fil, s * 0.95, 3.2, 1.7, tana);
      q.material = M.fil.clone();
      q.material.side = DoubleSide;
      q.scale.set(0.9, 1.1, 1);
      q.rotation.y = s * 1.1;
      const tish = mesh(new ConeGeometry(0.1, 1.1, 8), M.fil2, s * 0.35, 2.45, 2.85, tana);
      tish.rotation.x = 2.2;
    }
    const oyoqlar = [];
    for (const [x, z] of [
      [-0.8, 1.1],
      [0.8, 1.1],
      [-0.8, -1.1],
      [0.8, -1.1],
    ]) {
      const p = new Group();
      p.position.set(x, 2.2, z);
      mesh(G.silindr, M.fil, 0, -1.1, 0, p).scale.set(0.42, 2.2, 0.42);
      tana.add(p);
      oyoqlar.push(p);
    }
    // kajava (hovdaj) va yopinchiq
    quti(2.5, 0.08, 2.6, M.qizil, 0, 3.78, -0.1, tana);
    quti(2.6, 0.12, 0.12, M.oltin, 0, 3.8, 1.2, tana);
    quti(1.5, 0.7, 1.6, M.yogoch, 0, 4.2, -0.3, tana);
    mesh(new ConeGeometry(1.1, 0.9, 4), M.qizil, 0, 5.6, -0.3, tana).rotation.y = Math.PI / 4;
    for (const [x, z] of [
      [-0.65, 0.4],
      [0.65, 0.4],
      [-0.65, -1],
      [0.65, -1],
    ])
      mesh(G.silindr, M.qoraYogoch, x, 4.85, z - 0.0, tana).scale.set(0.05, 0.9, 0.05);
    const c = odam('barbarian');
    c.o.position.set(0, 3.65, -0.4);
    c.ijro('Sit_Chair_Idle');
    tana.add(c.o);
    return { g, tana, oyoqlar, mixlar: [c.mix], odam: c };
  }

  // ---------- Taran ----------
  function taran() {
    const g = new Group();
    for (const [x, z] of [
      [-1, 1.2],
      [1, 1.2],
      [-1, -1.2],
      [1, -1.2],
    ]) {
      const w = mesh(new CylinderGeometry(0.45, 0.45, 0.25, 14), M.qoraYogoch, x * 1.05, 0.45, z, g);
      w.rotation.z = Math.PI / 2;
    }
    quti(2, 0.25, 3.4, M.yogoch, 0, 0.75, 0, g);
    const tom = mesh(new CylinderGeometry(1.35, 1.35, 3.6, 3, 1, false), M.teri, 0, 1.75, 0, g);
    tom.rotation.x = Math.PI / 2;
    tom.rotation.y = Math.PI;
    tom.scale.set(1, 1, 0.8);
    const xoda = new Group();
    g.add(xoda);
    const log = mesh(G.silindr, M.tana, 0, 1.25, 0.6, xoda);
    log.rotation.x = Math.PI / 2;
    log.scale.set(0.3, 4, 0.3);
    mesh(new ConeGeometry(0.42, 0.6, 10), M.temir, 0, 1.25, 2.9, xoda).rotation.x = Math.PI / 2;
    const itaruvchi = [];
    for (const s of [-1, 1]) {
      const c = odam('barbarian');
      c.o.position.set(s * 1.45, 0, -1.4);
      c.ijro('Walking_A');
      g.add(c.o);
      itaruvchi.push(c);
    }
    return { g, xoda, itaruvchi, mixlar: itaruvchi.map(c => c.mix) };
  }

  // ---------- Manjanik ----------
  function manjanikQur(yov) {
    const g = new Group();
    const mat = yov ? M.qoraYogoch : M.yogoch;
    for (const s of [-1, 1]) {
      quti(0.25, 0.25, 3.6, mat, s * 0.9, 0.25, 0, g);
      const u = quti(0.2, 2.8, 0.2, mat, s * 0.9, 1.6, 0, g);
      u.rotation.x = 0;
    }
    quti(2, 0.2, 0.2, mat, 0, 0.25, 1.6, g);
    quti(2, 0.2, 0.2, mat, 0, 0.25, -1.6, g);
    const oq = mesh(G.silindr, M.temir, 0, 2.9, 0, g);
    oq.rotation.z = Math.PI / 2;
    oq.scale.set(0.09, 2, 0.09);
    const yelka = new Group();
    yelka.position.set(0, 2.9, 0);
    g.add(yelka);
    quti(0.2, 0.2, 4.6, mat, 0, 0, -0.9, yelka);
    quti(0.8, 0.8, 0.8, M.tosh, 0, -0.45, 1.3, yelka);
    const tosh = mesh(G.shar, M.tosh, 0, 0.2, -3.2, yelka);
    tosh.scale.setScalar(0.32);
    yelka.rotation.x = -0.55;
    if (yov) {
      const b = new Group();
      mesh(new CylinderGeometry(0.04, 0.04, 2.2, 6), M.qoraYogoch, 0, 1.1, 0, b);
      bayroqlar.push(mesh(new PlaneGeometry(1, 0.5, 6, 1), M.yovBayroq, 0.5, 1.9, 0, b));
      b.position.set(0.9, 0.4, -1.6);
      g.add(b);
    }
    return { g, yelka, tosh, otdi: 0 };
  }

  // ---------- Himoyachilar ----------
  const himoya = { kamonchi: [], nayzador: [], manjanik: [] };
  const zarrachalar = [];
  const snaryadlar = [];
  function qoy(tur, jim) {
    const j = JOY[tur][himoya[tur].length];
    if (!j) return;
    let b;
    if (tur === 'manjanik') {
      const m = manjanikQur(false);
      m.g.position.set(...j);
      m.g.rotation.y = Math.PI;
      scene.add(m.g);
      b = { tur, ...m, mixlar: [] };
    } else {
      const c = odam(tur === 'kamonchi' ? 'rogue' : 'knight');
      c.o.position.set(...j);
      c.o.rotation.y = Math.PI;
      c.ijro('Idle').time = Math.random() * 2;
      scene.add(c.o);
      b = { tur, g: c.o, odam: c, mixlar: [c.mix] };
    }
    himoya[tur].push(b);
    if (!jim) chang(new Vector3(j[0], j[1] + 0.6, j[2]), 16, '#ffe08a', 4);
    yangilaQurish();
  }
  let oltin = 0;
  function yangilaQurish() {
    oltinChip.textContent = '🪙 ' + oltin;
    for (const [k, b] of Object.entries(qurTugma)) b.disabled = oltin < NARX[k] || himoya[k].length >= JOY[k].length;
  }
  function sotibOl(k) {
    if (oltin < NARX[k] || himoya[k].length >= JOY[k].length) return;
    oltin -= NARX[k];
    qoy(k);
  }
  qoy('kamonchi', true);
  qoy('kamonchi', true);
  yangilaQurish();

  // otliqlarimiz: qal'a ichida kutadi, to'g'ri javobda darvozadan chiqadi
  const bizOtliq = [-0.7, 0.7].map(x => {
    const c = chavandoz('knight');
    c.g.position.set(x, 0, 5);
    c.g.rotation.y = Math.PI;
    c.g.visible = false;
    scene.add(c.g);
    c.uy = new Vector3(x, 0, 5);
    return c;
  });

  // ---------- Dushmanlar ----------
  const yovlar = [];
  function yov(tur, x, z) {
    let b;
    if (tur === 'piyoda') {
      const c = odam('barbarian');
      c.ijro('Walking_A', { tez: 1.1 }).time = Math.random();
      b = { g: c.o, odam: c, mixlar: [c.mix], tezlik: 2.3, hp: 1 };
    } else if (tur === 'otliq') {
      const c = chavandoz('barbarian');
      b = { g: c.g, odam: c.odam, ot: c.ot, mixlar: c.mixlar, tezlik: 4.2, hp: 1 };
    } else if (tur === 'taran') {
      const t = taran();
      b = { ...t, tezlik: 1.4, hp: 2 };
    } else if (tur === 'fil') {
      const f = fil();
      b = { ...f, tezlik: 1.6, hp: 3 };
    } else {
      const m = manjanikQur(true);
      b = { ...m, mixlar: [], tezlik: 1.2, hp: 2 };
    }
    Object.assign(b, { tur, tirik: true, yur: null, olim: 0 });
    b.g.position.set(x, 0, z - 30);
    scene.add(b.g);
    b.yur = { x, z, v: b.tezlik };
    yovlar.push(b);
    return b;
  }
  function tolqin(i) {
    const turlar = [];
    const p = kuchli ? 3 + (i > 3 ? 1 : 0) : 2;
    for (let k = 0; k < p; k++) turlar.push('piyoda');
    turlar.push('otliq');
    if (kuchli && i >= 2) turlar.push('otliq');
    if (i % 3 === 2) turlar.push('taran');
    if ((N >= 5 && i === Math.floor(N / 2)) || i === N - 1) turlar.push('fil');
    if (i === N - 1 || (N >= 6 && i === N - 3)) turlar.push('manjanik');
    let pi = 0;
    let oi = 0;
    for (const t of turlar) {
      if (t === 'piyoda') yov(t, (pi - (p - 1) / 2) * 2.6 + (Math.random() - 0.5), -11 - Math.random() * 1.5), pi++;
      else if (t === 'otliq') yov(t, (oi++ % 2 ? 1 : -1) * (7 + Math.random() * 2), -14 - Math.random() * 2);
      else if (t === 'taran') yov(t, 0, -10);
      else if (t === 'fil') yov(t, -6 + Math.random() * 3, -17);
      else yov(t, 7, -22);
    }
  }
  const tiriklar = () => yovlar.filter(b => b.tirik);

  // 22.12 (muqovadagidek «vau»): qal'a oldidagi chap dalada (jang kamerasida o'ng yuqorida) aylanib chopayotgan katta otliq qo'shin —
  // faqat manzara (jangga aralashmaydi, nishon emas). Telefonda kamroq.
  const toda = [];
  const TODA = kuchli ? 22 : 8;
  for (let k = 0; k < TODA; k++) {
    const c = chavandoz('barbarian');
    c.ot.a.timeScale = 1.35 + Math.random() * 0.25;
    c.ot.a.time = Math.random();
    scene.add(c.g);
    toda.push({ c, f: (k / TODA) * Math.PI * 2 + Math.random() * 0.25, rx: 6 + Math.random() * 3, rz: 4 + Math.random() * 3, v: 0.16 + Math.random() * 0.04, chang: Math.random() });
  }
  const todaYangila = dt => {
    for (const t of toda) {
      t.f += t.v * dt;
      const x = -13 + Math.cos(t.f) * t.rx;
      const z = -19 + Math.sin(t.f) * t.rz;
      t.c.g.position.set(x, 0, z);
      t.c.g.rotation.y = Math.atan2(-Math.sin(t.f) * t.rx, Math.cos(t.f) * t.rz);
      t.c.mixlar.forEach(m => m.update(dt));
      if ((t.chang -= dt) < 0) {
        t.chang = (kuchli ? 0.25 : 0.6) + Math.random() * 0.2;
        tozon(x, z);
      }
    }
    for (const b of bulut) {
      if (b.t <= 0) continue;
      b.t -= dt;
      const u = 1 - b.t / b.umr;
      b.s.scale.setScalar(1.2 + u * 4.5);
      b.s.position.y += dt * 0.5;
      b.s.material.opacity = Math.sin(Math.min(1, u * 1.2) * Math.PI) * 0.55;
      b.s.visible = b.t > 0;
    }
  };
  // tuyoq changi: yumshoq dumaloq bulutchalar (qayta ishlatiladigan Sprite'lar)
  const changTex = kanvas(64, 64, (g, w, hh) => {
    const r0 = g.createRadialGradient(w / 2, hh / 2, 0, w / 2, hh / 2, w / 2);
    r0.addColorStop(0, 'rgba(236,206,160,0.9)');
    r0.addColorStop(1, 'rgba(236,206,160,0)');
    g.fillStyle = r0;
    g.fillRect(0, 0, w, hh);
  });
  const bulut = Array.from({ length: kuchli ? 70 : 24 }, () => {
    const s = new Sprite(new SpriteMaterial({ map: changTex, transparent: true, depthWrite: false, opacity: 0, color: '#f3d9b0' }));
    s.visible = false;
    scene.add(s);
    return { s, t: 0, umr: 1 };
  });
  let bulutI = 0;
  const tozon = (x, z) => {
    const b = bulut[bulutI++ % bulut.length];
    b.umr = b.t = 1.6 + Math.random() * 0.8;
    b.s.position.set(x + (Math.random() - 0.5), 0.6, z + (Math.random() - 0.5));
    b.s.visible = true;
  };

  // 22.12 (Sultan: «video kerakmas, o'yin shunaqa real bo'lsin»): Flow kadridagidek dalada ikki tomonda saf tortgan
  // katta qo'shin — bitta InstancedMesh (gavda+bosh+dubulg'a) va nayzalar; har askarga o'z rangi. Telefonda kamroq.
  {
    const gavda = new CylinderGeometry(0.15, 0.3, 1.1, 7); // to'n — pastga kengayadi
    gavda.translate(0, 0.55, 0);
    const yelka = new SphereGeometry(0.24, 7, 4);
    yelka.scale(1, 0.45, 0.7);
    yelka.translate(0, 1.1, 0);
    const bosh = new SphereGeometry(0.13, 7, 5);
    bosh.translate(0, 1.32, 0);
    const dub = new ConeGeometry(0.16, 0.3, 7);
    dub.translate(0, 1.5, 0);
    const qalqon = new CylinderGeometry(0.3, 0.3, 0.05, 10);
    qalqon.rotateX(Math.PI / 2);
    qalqon.translate(-0.12, 0.85, 0.3);
    const askarGeo = mergeGeometries([gavda, yelka, bosh, dub, qalqon].map(g => g.toNonIndexed()));
    const nayzaGeo = new CylinderGeometry(0.018, 0.018, 2.6, 3);
    nayzaGeo.translate(0.26, 1.3, 0);
    const SON = kuchli ? 420 : 160;
    const askarlar = new InstancedMesh(askarGeo, new MeshStandardMaterial({ roughness: 0.85 }), SON);
    const nayzalar = new InstancedMesh(nayzaGeo, M.qoraYogoch, SON);
    // uzoq siluetlar ham o'z qo'shini rangida: sarbozlar — firuza va oq, yov — qora sovut
    const rangBiz = ['#2f6f6a', '#3d817b', '#d9cdb4', '#2a5a57', '#5a4a38'].map(c => new Color(c));
    const rangYov = ['#2a2a2e', '#3a3a40', '#1e1e22', '#4a3a30', '#5a2a22'].map(c => new Color(c));
    const m4 = new Matrix4();
    const q = new Quaternion();
    const v = new Vector3();
    const sc = new Vector3();
    const yUq = new Vector3(0, 1, 0);
    // 22.12 (Sultan: askarlar ham real bo'lsin): yo'lga yaqin qatorlarda haqiqiy 3D askarlar (chapda sarbozlar, o'ngda yov) —
    // har tur bir marta Idle pozasida «pishiriladi» (skelet hisobi CPU'da), keyin InstancedMesh bilan ko'paytiriladi.
    // Uzoqroq qatorlar chang ichida — oddiy siluetlar. Telefonda faqat birinchi qator.
    const YAQIN = kuchli ? 3 : 1;
    const real = { knight: [], barbarian: [] };
    for (let k = 0; k < SON; k++) {
      // ikki to'p: chapda va o'ngda, yo'lni ochiq qoldirib; zich qatorlar + biroz tartibsizlik
      const s = k % 2 ? 1 : -1;
      const j = k >> 1;
      const qator = j % 19;
      const ustun = Math.floor(j / 19);
      const x = s * (12 + qator * 0.95 + (Math.random() - 0.5) * 0.5);
      const z = -3 - ustun * 1.05 + (Math.random() - 0.5) * 0.5;
      v.set(x, 0, z);
      q.setFromAxisAngle(yUq, -s * 0.9 + (Math.random() - 0.5) * 0.5); // yo'lga (o'rtaga) qarab turadi
      const b = 0.92 + Math.random() * 0.16;
      sc.set(b, b, b);
      m4.compose(v, q, sc);
      if (qator < YAQIN) {
        real[s < 0 ? 'knight' : 'barbarian'].push(m4.clone());
        if (Math.random() < 0.5) nayzalar.setMatrixAt(k, m4);
        else nayzalar.setMatrixAt(k, m4.makeScale(0, 0, 0));
        askarlar.setMatrixAt(k, m4.makeScale(0, 0, 0));
        askarlar.setColorAt(k, rangYov[0]);
        continue;
      }
      askarlar.setMatrixAt(k, m4);
      const rl = s < 0 ? rangBiz : rangYov;
      askarlar.setColorAt(k, rl[(Math.random() * rl.length) | 0]);
      if (Math.random() < 0.55) nayzalar.setMatrixAt(k, m4);
      else nayzalar.setMatrixAt(k, m4.makeScale(0, 0, 0));
    }
    askarlar.castShadow = kuchli;
    askarlar.receiveShadow = kuchli;
    scene.add(askarlar, nayzalar);
    for (const [tur, ml] of Object.entries(real)) {
      if (!ml.length) continue;
      for (const { geo, mat } of pishir(tur)) {
        const im = new InstancedMesh(geo, mat, ml.length);
        ml.forEach((m, k) => im.setMatrixAt(k, m));
        im.castShadow = kuchli;
        im.receiveShadow = kuchli;
        scene.add(im);
      }
    }
  }
  // havodagi chang pardasi: yerga yaqin katta, xira, sekin suzuvchi bulutlar (reeldagi to'zon)
  const parda = Array.from({ length: kuchli ? 26 : 12 }, () => {
    const s = new Sprite(new SpriteMaterial({ map: changTex, transparent: true, depthWrite: false, opacity: 0.16 + Math.random() * 0.12, color: '#e6c296' }));
    s.position.set((Math.random() - 0.5) * 60, 1.2 + Math.random() * 1.6, -8 - Math.random() * 40);
    s.scale.set(10 + Math.random() * 10, 3.5 + Math.random() * 2.5, 1);
    s.userData.v = 0.4 + Math.random() * 0.5;
    scene.add(s);
    return s;
  });
  const pardaYangila = dt => {
    for (const s of parda) {
      s.position.x += s.userData.v * dt;
      if (s.position.x > 34) s.position.x = -34;
    }
  };

  // ---------- Effektlar ----------
  const zGeo = new BoxGeometry(0.16, 0.16, 0.16);
  const tutun = new MeshBasicMaterial({ color: '#555', transparent: true, opacity: 0.6 });
  function chang(p, soni, rang, kuch = 3) {
    const mat = new MeshBasicMaterial({ color: rang, transparent: true });
    for (let k = 0; k < soni; k++) {
      const m = new Mesh(zGeo, mat);
      m.position.copy(p);
      m.userData = { v: new Vector3((Math.random() - 0.5) * kuch, Math.random() * kuch, (Math.random() - 0.5) * kuch), t: 0.8 + Math.random() * 0.6, g: rang === '#bfae90' ? 1 : 6 };
      scene.add(m);
      zarrachalar.push(m);
    }
  }
  function mushak(p) {
    const ranglar = ['#ffd43b', '#ff6b6b', '#4dabf7', '#69db7c', '#f783ac', '#ffffff'];
    const mat = new MeshBasicMaterial({ color: ranglar[Math.floor(Math.random() * ranglar.length)], transparent: true });
    for (let k = 0; k < (kuchli ? 46 : 24); k++) {
      const m = new Mesh(zGeo, mat);
      m.position.copy(p);
      const v = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(7 + Math.random() * 3);
      m.userData = { v, t: 1.2 + Math.random() * 0.5, g: 2.5 };
      scene.add(m);
      zarrachalar.push(m);
    }
  }
  const oqGeo = new CylinderGeometry(0.03, 0.03, 1.1, 4);
  oqGeo.rotateX(Math.PI / 2);
  const toshGeo = new SphereGeometry(0.38, 8, 6);
  /** Snaryad: kamon o'qi yoki tosh — yoy bo'ylab uchadi. */
  function ot_(tur, dan, ga, T, tegdi) {
    const m = new Mesh(tur === 'oq' ? oqGeo : toshGeo, tur === 'oq' ? M.qoraYogoch : M.tosh);
    m.castShadow = kuchli && tur !== 'oq';
    m.position.copy(dan);
    scene.add(m);
    const tepa = tur === 'oq' ? 2 + dan.distanceTo(ga) * 0.08 : 6 + dan.distanceTo(ga) * 0.18;
    snaryadlar.push({ m, dan: dan.clone(), ga: ga.clone(), t: 0, T, tepa, tegdi, tur });
  }
  const nishon = b => new Vector3(b.g.position.x, b.tur === 'fil' ? 2.5 : b.tur === 'piyoda' ? 1.2 : 1.6, b.g.position.z);

  // ---------- Jang harakatlari ----------
  function urildi(b, kuch = 1) {
    if (!b.tirik) return;
    b.hp -= kuch;
    chang(nishon(b), 6, '#ffb347', 3);
    ovoz.e(Math.random() < 0.5 ? 'qilich' : 'zarba');
    if (b.hp > 0) return;
    b.tirik = false;
    b.yur = null;
    b.olim = 0;
    if (b.odam) b.odam.ijro('Death_A', { bir: true, ot: 0.15 });
    if (b.itaruvchi) for (const c of b.itaruvchi) c.ijro('Death_A', { bir: true, ot: 0.15 });
    if (b.ot) b.ot.a.timeScale = 0;
    chang(new Vector3(b.g.position.x, 0.4, b.g.position.z), 10, '#bfae90', 2.5);
  }
  function kamonchilarOtsin() {
    const t = tiriklar();
    if (!t.length) return;
    for (const k of himoya.kamonchi) {
      const nish = t[Math.floor(Math.random() * t.length)];
      k.odam.ijro('2H_Ranged_Shoot', { bir: true, ot: 0.1 }).reset();
      k.g.rotation.y = Math.atan2(nish.g.position.x - k.g.position.x, nish.g.position.z - k.g.position.z);
      const dan = k.g.position.clone().add(new Vector3(0, 1.4, -0.4));
      keyinroq(250, () => (ovoz.e('kamon'), ot_('oq', dan, nishon(nish), 0.75, () => urildi(nish))));
      keyinroq(1100, () => k.odam.ijro('Idle', { ot: 0.3 }));
    }
  }
  function manjaniklarOtsin() {
    const t = tiriklar();
    if (!t.length) return;
    const katta = t.filter(b => b.tur !== 'piyoda' && b.tur !== 'otliq');
    for (const m of himoya.manjanik) {
      if (vaqt - m.otdi < 1.8) continue;
      m.otdi = vaqt;
      const nish = (katta.length ? katta : t)[Math.floor(Math.random() * (katta.length || t.length))];
      m.tosh.visible = false;
      m.otish = 1;
      ovoz.e('tosh');
      ot_('tosh', m.g.position.clone().add(new Vector3(0, 5.5, -1)), nishon(nish), 1.4, () => (urildi(nish, 2), chang(nishon(nish), 14, '#8d8478', 5)));
    }
  }
  // vaqt kadr bo'yicha hisoblanadi — sekin telefonda ham harakat va kutish bir-biridan ortda qolmaydi
  const kutishlar = [];
  const keyinroq = (ms, fn) => kutishlar.push({ t: vaqt + ms / 1000, fn });
  const kut = ms => new Promise(res => keyinroq(ms, res));
  let silkinish = 0;
  let zarbalar = 0;
  /** Xato javob: eng kuchli dushman darvozaga zarba beradi. */
  async function zarba() {
    const t = tiriklar().sort((a, b) => KUCH[b.tur] - KUCH[a.tur]);
    const b = t[0];
    zarbalar++;
    for (const nz of himoya.nayzador) nz.odam.ijro('1H_Melee_Attack_Chop', { tez: 1.2 });
    const yovManjanik = t.find(y => y.tur === 'manjanik');
    if (yovManjanik) {
      yovManjanik.otish = 1;
      yovManjanik.tosh.visible = false;
      ot_('tosh', yovManjanik.g.position.clone().add(new Vector3(0, 5.5, 1)), new Vector3(6 - Math.random() * 12, 5.4, 0.6), 1.3, () => ((silkinish = 0.8), chang(new Vector3(0, 5.4, 0.6), 16, '#cfa978', 5)));
    }
    if (b && b.tur !== 'manjanik') {
      const uzun = b.tur === 'taran' ? 3.3 : b.tur === 'fil' ? 3.6 : 1.2;
      const x0 = b.g.position.x;
      b.yur = { x: 0, z: -0.35 - uzun, v: Math.max(9, b.g.position.distanceTo(new Vector3(0, 0, -uzun)) / 0.75) };
      if (b.odam && b.tur === 'piyoda') b.odam.ijro('Running_A');
      await kut(Math.min(800, 80 + Math.abs(x0) * 40 + 600));
    } else await kut(500);
    if (b?.xoda) b.xoda.position.z = 0.7;
    if (b?.odam && b.tur === 'piyoda') b.odam.ijro('1H_Melee_Attack_Chop', { bir: true });
    silkinish = 1.4;
    darvoza.silk = 1;
    ovoz.e('darvoza');
    chang(new Vector3(0, 2.5, -0.6), 26, '#bfae90', 6);
    chang(new Vector3(0, 2.5, -0.6), 10, '#ffb347', 4);
    M.eshik.map.dispose();
    M.eshik.map = eshikTex(Math.min(2, zarbalar));
    M.eshik.needsUpdate = true;
    await kut(450);
    for (const nz of himoya.nayzador) nz.odam.ijro('Idle');
  }
  /** To'lqin tugaguncha himoyachilar urishadi. ochiq = otliqlar chiqadimi. */
  async function urush(ochiq) {
    if (ochiq) {
      darvoza.ochQ = 1;
      ovoz.e('karnay');
      keyinroq(500, () => ovoz.e('dupur', 7));
      bizOtliq.forEach((c, k) =>
        keyinroq(300 + k * 350, () => {
          c.g.visible = true;
          c.g.position.copy(c.uy);
          c.vazifa = 'chiq';
          c.ot.a.timeScale = 1.4;
        }),
      );
    }
    let t = 0;
    while (tiriklar().length && t < 7200) {
      kamonchilarOtsin();
      manjaniklarOtsin();
      await kut(650);
      t += 650;
    }
    for (const b of tiriklar()) urildi(b, 9);
    await kut(600);
    if (ochiq) {
      for (const c of bizOtliq) c.vazifa = 'qayt';
      await kut(2600);
      darvoza.ochQ = 0;
    }
  }

  // ---------- Qo'mondon (o'yinchi) ----------
  // 21.12 (Sultan: «savollar o'yin ichida chiqsin, o'zi yursin — GTA 6, PUBG Mobile dek»): o'yinchi qo'mondonni
  // qal'a hovlisida yurgizadi. Savol — qo'mondon tepasida suzib turadi, javoblar — devor oldidagi 4 bayroqda.
  // Bayroq ostiga kirib bir oz tursa — javob tanlanadi. To'g'ri javobda qo'mondon otga minib otliqlar bilan jangga chiqadi.
  const SEK = 45; // Sultan: yurish uchun 30 + 15 soniya
  const plash = c => {
    // qo'mondon belgisi: yelkadagi adras plash
    const geo = new PlaneGeometry(0.66, 1.08, 1, 6);
    geo.translate(0, -0.54, 0);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, -Math.pow(Math.max(0, -p.getY(k)), 1.4) * 0.16);
    geo.computeVertexNormals();
    const m = new Mesh(geo, M.adrasIkki);
    m.castShadow = kuchli;
    c.o.updateMatrixWorld(true);
    m.position.set(0, 1.58, -0.17);
    c.o.add(m);
    c.o.updateMatrixWorld(true);
    (c.s.Spine2 || c.s.Spine1 || c.s.Spine)?.attach(m);
    return m;
  };
  M.adrasIkki = new MeshStandardMaterial(R.adras ? { map: R.adras, roughness: 0.8, side: DoubleSide } : { color: '#1f4f9a', roughness: 0.8, side: DoubleSide });
  const qom = odam('knight');
  plash(qom);
  qom.o.scale.setScalar(1.06);
  const qomP = qom.o.position;
  const QOM_UY = new Vector3(0, 0, 10.5);
  qomP.copy(QOM_UY);
  qom.o.rotation.y = Math.PI;
  qom.ijro('Idle');
  scene.add(qom.o);
  // qo'mondon oti: to'g'ri javobda otliqlar bilan chiqadi
  const qomOt = chavandoz('knight');
  plash(qomOt.odam);
  qomOt.g.position.set(0, 0, 6.6);
  qomOt.g.rotation.y = Math.PI;
  qomOt.g.visible = false;
  qomOt.uy = new Vector3(0, 0, 6.6);
  scene.add(qomOt.g);
  bizOtliq.push(qomOt);

  // hovli chegaralari va to'siqlar (minor, bino, minora, manjaniklar)
  const TOSIQ = [
    [-13.2, 17, 3.3],
    [15, 15, 1.7],
  ];
  const yurOl = (p, rr = 0.45) => {
    p.x = Math.max(-15.3, Math.min(15.3, p.x));
    p.z = Math.max(3.75, Math.min(18.6, p.z));
    for (const [x, z, t] of [...TOSIQ, ...himoya.manjanik.map(m => [m.g.position.x, m.g.position.z, 1.6])]) {
      const dx = p.x - x;
      const dz = p.z - z;
      const d = Math.hypot(dx, dz);
      if (d < t + rr && d > 1e-4) (p.x = x + (dx / d) * (t + rr)), (p.z = z + (dz / d) * (t + rr));
    }
    // gumbazli bino (12, 8), 5×5
    const bx = Math.max(9.5, Math.min(14.5, p.x));
    const bz = Math.max(5.5, Math.min(10.5, p.z));
    const dx = p.x - bx;
    const dz = p.z - bz;
    const d = Math.hypot(dx, dz);
    if (d < rr) {
      if (d > 1e-4) (p.x = bx + (dx / d) * rr), (p.z = bz + (dz / d) * rr);
      else p.z = 10.5 + rr;
    }
  };

  // ----- javob bayroqlari -----
  const bayroqTexJavob = (j, matn) =>
    kanvasTex(512, 704, (g, w, hh) => {
      const rang = JAVOB_RANG[j % 4];
      g.fillStyle = rang;
      g.fillRect(0, 0, w, hh);
      // yuqori va pastki koshin hoshiya
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.fillRect(0, 26, w, 6);
      g.fillRect(0, hh - 64, w, 6);
      for (let x = 16; x < w; x += 44) {
        g.beginPath();
        g.moveTo(x, hh - 50);
        g.lineTo(x + 14, hh - 22);
        g.lineTo(x + 28, hh - 50);
        g.fill();
      }
      // harf doirasi
      g.beginPath();
      g.arc(w / 2, 112, 62, 0, Math.PI * 2);
      g.fillStyle = '#fff';
      g.fill();
      g.fillStyle = rang;
      g.font = '900 78px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(HARF[j], w / 2, 116);
      const s = sigdir(g, matn, w - 64, hh - 300, { max: 58, min: 22, qalin: 800 });
      matnChiz(g, s, w / 2, 196 + (hh - 270) / 2);
      matoIzi(g, w, hh, 0.06);
    });
  const JAVOB_X = n => (n <= 4 ? [-9, -3, 3, 9].slice((4 - n) >> 1, ((4 - n) >> 1) + n) : Array.from({ length: n }, (_, k) => -11 + (22 * k) / (n - 1)));
  const BAYROQ_Z = 4.35;
  const javobBayroq = Array.from({ length: 4 }, (_, j) => {
    const o = new Group();
    mesh(new CylinderGeometry(0.08, 0.1, 7.3, 8), M.qoraYogoch, 0, 3.65, 0, o);
    mesh(new SphereGeometry(0.18, 12, 8), M.oltin, 0, 7.4, 0, o);
    quti(3.25, 0.1, 0.1, M.qoraYogoch, 0, 6.75, 0.08, o);
    mesh(new CylinderGeometry(0.55, 0.7, 0.35, 16), M.tosh, 0, 0.17, 0, o);
    const mat = new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide });
    const geo = new PlaneGeometry(3.05, 4.2, 10, 6);
    geo.translate(0, -2.1, 0);
    const mato = mesh(geo, mat, 0, 6.7, 0.14, o);
    mato.castShadow = false;
    mato.userData.j = j;
    // yerdagi halqa: yaqinlashganda yonadi, tanlash davomida to'ladi
    const halqaMat = new MeshBasicMaterial({ color: JAVOB_RANG[j], transparent: true, opacity: 0.35, depthWrite: false });
    const halqa = new Mesh(new RingGeometry(0.85, 1.1, 40), halqaMat);
    halqa.rotation.x = -Math.PI / 2;
    halqa.position.set(0, 0.04, 1.05);
    o.add(halqa);
    const tolMat = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false });
    const tol = new Mesh(new RingGeometry(0.62, 0.84, 40, 1, 0, 0.001), tolMat);
    tol.rotation.x = -Math.PI / 2;
    tol.position.set(0, 0.05, 1.05);
    o.add(tol);
    o.position.set([-9, -3, 3, 9][j], 0, BAYROQ_Z);
    scene.add(o);
    return { o, mato, mat, halqa, tol, j };
  });
  // hilpirash uchun asl koordinatalar
  for (const b of javobBayroq) b.asl = Float32Array.from(b.mato.geometry.attributes.position.array);

  // ----- qo'mondon tepasidagi savol -----
  const savolMat = new SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const savolSprite = new Sprite(savolMat);
  savolSprite.renderOrder = 10;
  savolSprite.visible = false;
  scene.add(savolSprite);
  let savolTex = null;
  const savolChiz = (q, qoldi) => {
    savolTex?.dispose();
    savolTex = kanvasTex(1024, 470, (g, w, hh) => savolOram(g, w, hh, q, qoldi, SEK));
    savolMat.map = savolTex;
    savolMat.needsUpdate = true;
  };

  // ----- yaqinlashganda pastda katta matn -----
  const yaqinHarf = h('b.o-q3__yaqin-harf');
  const yaqinMatn = h('span.o-q3__yaqin-matn');
  const yaqin = h('div.o-q3__yaqin', yaqinHarf, yaqinMatn);
  const vaqtChip = h('span.o-q3__chip.o-q3__vaqt');
  sahna.querySelector('.o-q3__chiplar').append(vaqtChip);
  sahna.append(yaqin);
  const bosh = boshqaruv(sahna);
  // 22.12: to'liq ekran, A−/A+, savol tepada, pastda 4 katta javob (bosilsa qo'mondon o'sha bayroqqa yuradi)
  const hud = oyinHud(ildiz, sahna, {
    tanla: j => Q.faol && javobBayroq[j]?.o.visible && (Q.nishon = j),
    rejimFn: r => (savolSprite.visible = Q.faol && r === 'qahramon'),
  });
  const nur = new Raycaster();
  const ekranNuqta = new Vector2();

  const Q = { faol: false, q: null, qoldi: 0, chizildi: -1, nishon: null, tanlov: -1, ushlash: 0, javobFn: null };
  let kamYaw = 0;
  let kamEgish = 0;
  let kamRejim = 'jang';
  const kamPos = new Vector3(19, 13.5, -26);
  const kamQara = new Vector3(-3, 4.5, -7);
  const _k1 = new Vector3();
  const _k2 = new Vector3();

  function savolKorsat(q, javobFn) {
    Object.assign(Q, { faol: true, q, qoldi: SEK, chizildi: -1, nishon: null, tanlov: -1, ushlash: 0, javobFn });
    const xs = JAVOB_X(Math.min(4, q.o.length));
    javobBayroq.forEach((b, j) => {
      const bor = j < q.o.length && j < 4;
      b.o.visible = bor;
      if (!bor) return;
      b.o.position.x = xs[j];
      b.mat.map?.dispose();
      b.mat.map = bayroqTexJavob(j, q.o[j]);
      b.mat.color.set('#ffffff');
      b.mat.emissive?.set('#000000');
      b.mat.needsUpdate = true;
      b.halqa.material.opacity = 0.35;
    });
    qomP.copy(QOM_UY);
    qom.o.rotation.y = Math.PI;
    kamYaw = 0;
    kamEgish = 0;
    kamRejim = 'qomondon';
    savolChiz(q, SEK);
    hud.savol(q);
    hud.vaqt(SEK, SEK);
    savolSprite.visible = hud.rejim() === 'qahramon';
    vaqtChip.hidden = false;
    maslahat.classList.add('yoq');
  }
  function tanla(j) {
    if (!Q.faol) return;
    Q.faol = false;
    const q = Q.q;
    const g = j === q.c;
    savolSprite.visible = false;
    vaqtChip.hidden = true;
    yaqin.classList.remove('bor');
    hud.yashir();
    javobBayroq.forEach(b => {
      b.tol.geometry.dispose();
      b.tol.geometry = new RingGeometry(0.62, 0.84, 40, 1, 0, 0.001);
      if (b.j === q.c) {
        b.mat.emissive.set('#3a2a00');
        b.halqa.material.opacity = 0.9;
      } else if (b.j === j) {
        b.mat.color.set('#777');
        b.halqa.material.opacity = 0.1;
      } else {
        b.mat.color.set('#aaa');
        b.halqa.material.opacity = 0.1;
      }
    });
    qom.ijro(g ? 'Cheer' : 'Idle', { bir: true });
    X.hit(g, q);
    const tez = Q.qoldi / SEK;
    const fn = Q.javobFn;
    keyinroq(g ? 900 : 600, () => ((kamRejim = 'jang'), fn(g, tez)));
  }
  bosh.raqam(j => Q.faol && javobBayroq[j]?.o.visible && (Q.nishon = j));
  bosh.bosildi((x, y) => {
    if (!Q.faol) return;
    const b = sahna.getBoundingClientRect();
    ekranNuqta.set((x / b.width) * 2 - 1, -(y / b.height) * 2 + 1);
    nur.setFromCamera(ekranNuqta, kamera);
    const hit = nur.intersectObjects(javobBayroq.filter(t => t.o.visible).map(t => t.o), true)[0];
    if (!hit) return;
    let o = hit.object;
    while (o && !javobBayroq.some(t => t.o === o)) o = o.parent;
    const t = javobBayroq.find(t => t.o === o);
    if (t) Q.nishon = t.j;
  });

  const _m = new Vector3();
  let yurAnim = 'Idle';
  function qomYangila(dt) {
    qom.mix.update(dt);
    // qo'mondon oti chiqqanda piyoda qo'mondon yashirinadi
    qom.o.visible = !qomOt.g.visible;
    // bayroqlar hilpiraydi
    for (const b of javobBayroq) {
      if (!b.o.visible) continue;
      const p = b.mato.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = b.asl[k * 3];
        const y = b.asl[k * 3 + 1];
        p.setZ(k, Math.sin(x * 1.6 + y * 0.9 - vaqt * 3 + b.j) * 0.07 * (-y / 4.2) + Math.sin(vaqt * 1.3 + b.j) * 0.05 * (-y / 4.2));
      }
      p.needsUpdate = true;
    }
    if (!Q.faol) {
      if (yurAnim !== 'Idle' && kamRejim !== 'qomondon') (qom.ijro('Idle'), (yurAnim = 'Idle'));
      return;
    }
    // vaqt
    Q.qoldi -= dt;
    const sek = Math.ceil(Math.max(0, Q.qoldi));
    if (sek !== Q.chizildi) {
      Q.chizildi = sek;
      vaqtChip.textContent = '⏳ ' + sek;
      vaqtChip.classList.toggle('kam', sek <= 10);
      if (hud.rejim() === 'qahramon') savolChiz(Q.q, Q.qoldi);
      hud.vaqt(Q.qoldi, SEK);
    }
    if (Q.qoldi <= 0) return tanla(-1);
    // kamera burilishi
    kamYaw += bosh.burilish(dt);
    kamEgish = Math.max(-0.5, Math.min(0.9, kamEgish + bosh.egilish()));
    // harakat: joystik/klaviatura kameraga nisbatan; bo'lmasa — bosilgan bayroq tomon o'zi boradi
    const { yon, old } = bosh.holat;
    const fx = -Math.sin(kamYaw);
    const fz = -Math.cos(kamYaw);
    let mx = fx * old + Math.cos(kamYaw) * yon;
    let mz = fz * old - Math.sin(kamYaw) * yon;
    if (Math.abs(yon) + Math.abs(old) > 0.05) Q.nishon = null;
    else if (Q.nishon !== null) {
      const t = javobBayroq[Q.nishon].o.position;
      const dx = t.x - qomP.x;
      const dz = t.z + 1.05 - qomP.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) (mx = dx / d), (mz = dz / d);
    }
    const kuch = Math.min(1, Math.hypot(mx, mz));
    if (kuch > 0.05) {
      const v = 4.6 * kuch;
      qomP.x += (mx / Math.hypot(mx, mz)) * v * dt;
      qomP.z += (mz / Math.hypot(mx, mz)) * v * dt;
      yurOl(qomP);
      let farq = Math.atan2(mx, mz) - qom.o.rotation.y;
      farq = Math.atan2(Math.sin(farq), Math.cos(farq));
      qom.o.rotation.y += farq * Math.min(1, dt * 10);
      const kerak = kuch > 0.55 ? 'Running_A' : 'Walking_A';
      if (yurAnim !== kerak) (qom.ijro(kerak), (yurAnim = kerak));
    } else if (yurAnim !== 'Idle') (qom.ijro('Idle'), (yurAnim = 'Idle'));
    // bayroq yonida: pastda katta matn, ichida tursa — tanlov to'ladi
    let eng = null;
    let engD = 1e9;
    for (const b of javobBayroq) {
      if (!b.o.visible) continue;
      const d = Math.hypot(b.o.position.x - qomP.x, b.o.position.z + 1.05 - qomP.z);
      b.halqa.material.opacity = d < 3.2 ? 0.75 + Math.sin(vaqt * 6) * 0.2 : 0.35;
      if (d < engD) (engD = d), (eng = b);
    }
    if (eng && engD < 3.4) {
      if (Q.tanlov !== eng.j || !yaqin.classList.contains('bor')) {
        yaqinHarf.textContent = HARF[eng.j];
        yaqinHarf.style.background = JAVOB_RANG[eng.j % 4];
        yaqinMatn.textContent = Q.q.o[eng.j];
        yaqin.classList.add('bor');
        hud.yaqin(eng.j);
      }
    } else if (yaqin.classList.contains('bor')) (yaqin.classList.remove('bor'), hud.yaqin(-1));
    const ichida = eng && engD < 1.05;
    if (ichida && Q.tanlov === eng.j) Q.ushlash += dt;
    else Q.ushlash = 0;
    if (eng && engD < 3.4) Q.tanlov = eng.j;
    for (const b of javobBayroq) {
      const u = b === eng && ichida ? Math.min(1, Q.ushlash / 0.8) : 0;
      if ((b.tol.userData.u || 0) !== u) {
        b.tol.userData.u = u;
        b.tol.geometry.dispose();
        b.tol.geometry = new RingGeometry(0.62, 0.84, 40, 1, Math.PI / 2, Math.max(0.001, u * Math.PI * 2));
      }
    }
    if (ichida && Q.ushlash >= 0.8) tanla(eng.j);
    // savol qo'mondon tepasida suzadi; yurganda biroz shaffof — oldidagi bayroqlar ko'rinsin
    const tor = kamera.aspect < 1.15;
    const sw = tor ? 4.6 : 5.6;
    savolSprite.scale.set(sw, sw * (470 / 1024), 1);
    savolSprite.position.set(qomP.x, 2.35 + (sw * 470) / 1024 / 2 + Math.sin(vaqt * 2) * 0.06, qomP.z);
    savolMat.opacity += ((kuch > 0.05 ? 0.95 : 1) - savolMat.opacity) * Math.min(1, dt * 5);
  }
  /** Kamera: savol paytida qo'mondon ortidan (3-shaxs), jangda — dala tomondan, tepadan qiyshiq. */
  function kameraQoy(dt, sk) {
    const tor = kamera.aspect < 1.15;
    const fov = kamRejim === 'qomondon' ? (tor ? 66 : 55) : tor ? 64 : 52;
    if (Math.abs(kamera.fov - fov) > 0.05) {
      kamera.fov += (fov - kamera.fov) * Math.min(1, dt * 3);
      kamera.updateProjectionMatrix();
    }
    if (kamRejim === 'qomondon') {
      // 22.12: telefonda savol tepada, javoblar pastda — qo'mondon o'rtada ko'rinsin (uzoqroq, pastroqqa qaraydi)
      const d = (tor ? 11 : 8.6) - kamEgish * 1.5;
      const bal = (tor ? 9 : 8) + kamEgish * 3;
      const ol = tor ? 3 : 7;
      _k1.set(qomP.x + Math.sin(kamYaw) * d, bal, qomP.z + Math.cos(kamYaw) * d);
      _k2.set(qomP.x - Math.sin(kamYaw) * ol, tor ? 1 : 2.2, qomP.z - Math.cos(kamYaw) * ol);
    } else {
      const sway = Math.sin(vaqt * 0.15) * 0.8;
      _k1.set((tor ? 14 : 19) + sway, tor ? 15 : 13.5, tor ? -25 : -26);
      _k2.set((tor ? -4 : -3) + sway * 0.3, tor ? 3 : 4.5, tor ? -5 : -7); // 22.12: osmon va baland minoralar ko'rinsin
    }
    const f = Math.min(1, dt * (kamRejim === 'qomondon' ? 6 : 2.2));
    kamPos.lerp(_k1, f);
    kamQara.lerp(_k2, f);
    kamera.position.set(kamPos.x + (Math.random() - 0.5) * sk, kamPos.y + (Math.random() - 0.5) * sk, kamPos.z);
    kamera.lookAt(kamQara);
  }

  // ---------- Kirish moslashuvi ----------
  const ol = new ResizeObserver(() => {
    const { width, height } = sahna.getBoundingClientRect();
    if (!width || !height) return;
    r.setSize(width, height, false);
    kompozer?.setSize(width, height);
    kamera.aspect = width / height;
    kamera.updateProjectionMatrix();
  });
  ol.observe(sahna);

  // ---------- Kadr sikli ----------
  let oldingi = performance.now();
  let vaqt = 0;
  let kadrlar = 0;
  let sekinKadr = 0;
  let bayram = 0;
  const vaqtincha = new Vector3();
  const tozala = () => {
    ol.disconnect();
    hud.yop();
    scene.traverse(o => o.geometry?.dispose());
    for (const m of Object.values(M)) (m.map?.dispose(), m.dispose());
    scene.background?.dispose();
    scene.environment?.dispose();
    kompozer?.dispose();
    r.dispose();
    ovoz.yop();
    bosh.yop();
    savolTex?.dispose();
    javobBayroq.forEach(b => b.mat.map?.dispose());
  };
  const yurgiz = (b, dt) => {
    if (!b.yur) return false;
    const p = b.g.position;
    const dx = b.yur.x - p.x;
    const dz = b.yur.z - p.z;
    const d = Math.hypot(dx, dz);
    const q = b.yur.v * dt;
    if (d <= q) {
      p.x = b.yur.x;
      p.z = b.yur.z;
      b.yur = null;
      return true;
    }
    p.x += (dx / d) * q;
    p.z += (dz / d) * q;
    const burch = Math.atan2(dx, dz);
    let farq = burch - b.g.rotation.y;
    farq = Math.atan2(Math.sin(farq), Math.cos(farq));
    b.g.rotation.y += farq * Math.min(1, dt * 6);
    return false;
  };
  const sikl = now => {
    if (!canvas.isConnected || !hud.joyda()) return tozala();
    requestAnimationFrame(sikl);
    const dt = Math.min(0.1, (now - oldingi) / 1000);
    oldingi = now;
    vaqt += dt;
    for (let k = kutishlar.length - 1; k >= 0; k--) if (kutishlar[k].t <= vaqt) kutishlar.splice(k, 1)[0].fn();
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
    // himoyachilar
    for (const tur of ['kamonchi', 'nayzador'])
      for (const k of himoya[tur]) k.mixlar[0].update(dt);
    for (const m of himoya.manjanik) {
      if (m.otish) {
        m.otish = Math.max(0, m.otish - dt * 2.2);
        m.yelka.rotation.x = -0.55 + Math.sin((1 - m.otish) * Math.PI) * 1.9;
        if (!m.otish) m.tosh.visible = true;
      }
    }
    // otliqlarimiz
    for (const c of bizOtliq) {
      if (!c.g.visible) continue;
      c.mixlar.forEach(m => m.update(dt));
      const p = c.g.position;
      if (c.vazifa === 'chiq') {
        c.yur = c.yur || { x: p.x, z: -4, v: 7 };
        if (yurgiz(c, dt)) c.vazifa = 'jang';
      } else if (c.vazifa === 'jang') {
        const t = tiriklar();
        if (!c.nish || !c.nish.tirik) c.nish = t.sort((a, b) => a.g.position.distanceTo(p) - b.g.position.distanceTo(p))[0];
        if (c.nish) {
          c.yur = { x: c.nish.g.position.x, z: c.nish.g.position.z + 1.2, v: 8.5 };
          yurgiz(c, dt);
          if (p.distanceTo(c.nish.g.position) < 2.2) {
            urildi(c.nish, c.nish.tur === 'fil' ? 1 : 2);
            c.nish = null;
          }
        } else c.vazifa = 'qayt';
      } else if (c.vazifa === 'qayt') {
        // avval darvoza oldiga, keyin ichkariga
        c.yur = p.z < -3.4 ? { x: c.uy.x, z: -3.2, v: 8.5 } : { x: c.uy.x, z: c.uy.z, v: 6 };
        if (yurgiz(c, dt) && p.z > 4) {
          c.vazifa = null;
          c.g.visible = false;
          c.ot.a.timeScale = 1;
        }
      }
    }
    todaYangila(dt);
    pardaYangila(dt);
    // dushmanlar
    for (let k = yovlar.length - 1; k >= 0; k--) {
      const b = yovlar[k];
      b.mixlar.forEach(m => m.update(dt));
      if (b.tirik) {
        const yurdi = !!b.yur;
        const keldi = yurgiz(b, dt);
        if (keldi && b.odam && b.tur === 'piyoda') b.odam.ijro('Idle');
        if (keldi && b.itaruvchi) b.itaruvchi.forEach(c => c.ijro('Idle'));
        if (b.ot) b.ot.a.timeScale = yurdi ? 1.3 : 0.25;
        if (b.oyoqlar) {
          const f = yurdi ? Math.sin(vaqt * 4) * 0.35 : 0;
          b.oyoqlar.forEach((o, j) => (o.rotation.x = j === 0 || j === 3 ? f : -f));
          b.tana.position.y = yurdi ? Math.abs(Math.sin(vaqt * 4)) * 0.06 : 0;
        }
        if (b.xoda) b.xoda.position.z += (0 - b.xoda.position.z) * Math.min(1, dt * 3);
        if (!yurdi && !b.yur && b.tur !== 'manjanik') {
          // dushman qal'aga qarab turadi
          b.g.rotation.y += (0 - b.g.rotation.y) * Math.min(1, dt * 3);
        }
        if (b.otish !== undefined && b.otish) {
          b.otish = Math.max(0, b.otish - dt * 2);
          b.yelka.rotation.x = -0.55 + Math.sin((1 - b.otish) * Math.PI) * 1.9;
          if (!b.otish) b.tosh.visible = true;
        }
      } else {
        b.olim += dt;
        if (!b.odam || b.tur !== 'piyoda') {
          // ot, fil, taran, manjanik — yonboshiga ag'dariladi
          const qiya = Math.min(1, b.olim / 0.7);
          if (b.tur === 'otliq') b.ot.o.rotation.z = qiya * 1.45;
          else if (b.tur !== 'taran' && b.tur !== 'manjanik') b.g.rotation.z = qiya * 1.3;
          else b.g.rotation.x = -qiya * 0.15;
        }
        if (b.olim > 2.2) b.g.position.y -= dt * 1.2;
        if (b.olim > 3.6) {
          scene.remove(b.g);
          yovlar.splice(k, 1);
        }
      }
    }
    // darvoza
    darvoza.och += (darvoza.ochQ - darvoza.och) * Math.min(1, dt * 3);
    darvoza.silk *= 1 - Math.min(1, dt * 4);
    const sd = Math.sin(vaqt * 60) * darvoza.silk * 0.12;
    darvoza.chap.rotation.y = -darvoza.och * 1.7 + sd;
    darvoza.ong.rotation.y = darvoza.och * 1.7 - sd;
    if (zarbalar >= 2 && Math.random() < dt * 6) {
      const m = new Mesh(zGeo, tutun);
      m.position.set((Math.random() - 0.5) * 3, 3.8, -0.6);
      m.scale.setScalar(3);
      m.userData = { v: new Vector3(0, 1.6, 0), t: 1.6, g: -0.2 };
      scene.add(m);
      zarrachalar.push(m);
    }
    // snaryadlar
    for (let k = snaryadlar.length - 1; k >= 0; k--) {
      const s = snaryadlar[k];
      s.t += dt;
      const u = Math.min(1, s.t / s.T);
      vaqtincha.lerpVectors(s.dan, s.ga, u);
      vaqtincha.y += Math.sin(u * Math.PI) * s.tepa;
      if (s.tur === 'oq') s.m.lookAt(vaqtincha);
      s.m.position.copy(vaqtincha);
      if (u >= 1) {
        scene.remove(s.m);
        snaryadlar.splice(k, 1);
        s.tegdi?.();
      }
    }
    // zarrachalar
    for (let k = zarrachalar.length - 1; k >= 0; k--) {
      const m = zarrachalar[k];
      const u = m.userData;
      u.t -= dt;
      u.v.y -= u.g * dt;
      m.position.addScaledVector(u.v, dt);
      m.rotation.x += dt * 6;
      m.material.opacity = Math.min(1, u.t * 1.5);
      if (u.t <= 0) (scene.remove(m), zarrachalar.splice(k, 1));
    }
    // bayroqlar hilpiraydi
    for (const b of bayroqlar) {
      const p = b.geometry.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j);
        p.setZ(j, Math.sin(x * 3 - vaqt * 6) * 0.12 * (x + 0.8));
      }
      p.needsUpdate = true;
    }
    // g'alaba mushaklari
    if (bayram > 0) {
      bayram -= dt;
      if (Math.random() < dt * 3) mushak(new Vector3((Math.random() - 0.5) * 26, 14 + Math.random() * 6, -4 - Math.random() * 12));
    }
    // kamera
    silkinish *= 1 - Math.min(1, dt * 5);
    qomYangila(dt);
    kameraQoy(dt, silkinish * 0.3);
    if (import.meta.env.DEV && globalThis.__q3?.kam) (kamera.position.set(...globalThis.__q3.kam[0]), kamera.lookAt(...globalThis.__q3.kam[1]));
    if (kompozer) kompozer.render();
    else r.render(scene, kamera);
  };
  requestAnimationFrame(sikl);

  // ---------- O'yin oqimi ----------
  let i = 0;
  let ok = 0;
  const flash = sinf => {
    flesh.className = 'o-q3__flesh';
    void flesh.offsetWidth;
    flesh.className = 'o-q3__flesh ' + sinf;
  };
  function savolBer() {
    const q = qs[i];
    tolqinChip.textContent = 'To‘lqin ' + (i + 1) + ' / ' + N;
    tolqin(i);
    savolKorsat(q, javob);
    if (i === 0) keyinroq(9000, () => maslahat.classList.add('yoq'));
  }
  async function javob(g, tez) {
    if (g) {
      ok++;
      oltin += 3 + (tez > 0.5 ? 1 : 0);
      yangilaQurish();
      flash('ok');
      ovoz.e('togri');
      chang(new Vector3(0, 6, 0), 18, '#ffd43b', 4);
    } else {
      flash('xato');
      ovoz.e('xato');
      await zarba();
    }
    await urush(g);
    i++;
    if (i >= N) {
      bayram = 3;
      for (const k of [...himoya.kamonchi, ...himoya.nayzador]) k.odam.ijro('Cheer');
      ovoz.e('olqish');
      return keyinroq(2600, () => X.fin(ok / N, N));
    }
    savolBer();
  }
  if (import.meta.env.DEV) globalThis.__q3 = { ...globalThis.__q3, qomP, tanla, Q, setYaw: y => (kamYaw = y), yovlar, himoya, bizOtliq, yov, javob: g => javob(g, 1), oltin: k => ((oltin += k), yangilaQurish()) };
  savolBer();
}
