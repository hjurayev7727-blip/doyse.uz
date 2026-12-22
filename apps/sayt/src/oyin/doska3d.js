// 22.12 (Sultan): «doska va telefonda ikki xil bo'lsin. Doskada kim qayerda ekanligi va kim marraga yaqin qolgani
// ko'rinib tursin». Keyin: «hali juda oddiy» — shuning uchun doskada o'yinlarning o'z real dunyosi va modellari:
//  • Qal'a (tower): qala3d.js dunyosining o'zi (qal'a, dala, shom osmoni, bloom) — har o'quvchi otliq sarboz,
//    STARTdan qal'a darvozasigacha chopadi;
//  • Labirint (maze): madrasa hovlisi — har o'quvchining o'z gilam yo'lagi, real talaba (yigit/qiz) modellari yuradi,
//    oxirida koshin peshtoq (MARRA).
// Joy = yechgan savollar ulushi (poygaQator v). Peshqadamga oltin nur, chap tepada «Marraga eng yaqin» TOP-3.
// CSP: faqat TextureLoader (<img>), WASM/blob yo'q.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AnimationMixer,
  Box3,
  BoxGeometry,
  CanvasTexture,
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
  MirroredRepeatWrapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  RingGeometry,
  Scene,
  Shape,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { h } from '../core/dom.js';
import { avatarRang } from '../pages/doska-sahna.js';
import { TEX } from './labirint3d.js';
import { qalaDoska } from './qala3d.js';
import './doska3d.css';

const OILA = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MEDAL = ['#FFC800', '#d9dee6', '#e0a26a'];
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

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

/** Yorliq: o'rin doirasi + ism (✓ — marraga yetdi). Markazga tekislangan. */
function yorliqChiz(c, { orin, n, d, ong }) {
  const g = c.getContext('2d');
  const w = c.width;
  const hh = c.height;
  g.clearRect(0, 0, w, hh);
  const medal = orin <= 3 ? MEDAL[orin - 1] : null;
  const ism = (n.length > 13 ? n.slice(0, 12) + '…' : n) + (d ? ' ✓' : '');
  g.font = `800 40px ${OILA}`;
  const iw = g.measureText(ism).width;
  const umumiy = Math.min(w - 8, 74 + iw + 22);
  const x0 = ong ? w - umumiy - 4 : (w - umumiy) / 2;
  pill(g, x0, 6, umumiy, hh - 12, (hh - 12) / 2);
  g.fillStyle = d ? 'rgba(22,101,52,0.95)' : 'rgba(15,23,42,0.9)';
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = medal || 'rgba(255,255,255,0.4)';
  g.stroke();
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
}

function lavha(matn, rang = '#FFC800') {
  return new Sprite(
    new SpriteMaterial({
      map: kanvas(512, 160, (g, w, hh) => {
        pill(g, 8, 8, w - 16, hh - 16, 40);
        g.fillStyle = '#0F172A';
        g.fill();
        g.lineWidth = 8;
        g.strokeStyle = rang;
        g.stroke();
        g.font = `900 84px ${OILA}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = rang;
        g.fillText(matn, w / 2, hh / 2 + 4);
      }),
      toneMapped: false,
      depthTest: false,
    }),
  );
}

/** Yerga yotqizilgan matn. */
function yerMatn(matn, w, hh, rang = 'rgba(255,255,255,0.9)') {
  const t = kanvas(512, 160, (g, cw, ch) => {
    g.font = `900 120px ${OILA}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fillText(matn, cw / 2 + 4, ch / 2 + 6);
    g.fillStyle = rang;
    g.fillText(matn, cw / 2, ch / 2);
  });
  const m = new Mesh(new PlaneGeometry(w, hh), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

function gltfYuklovchi() {
  const l = new GLTFLoader();
  l.register(parser => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return { name: 'dy_img_tekstura' };
  });
  return l;
}

// =====================================================================================
// Qal'a: qala3d.js dunyosi, o'quvchilar — otliq sarbozlar
// =====================================================================================
function qalaMoslama() {
  return qalaDoska(ctx => {
    const { scene, kamera, r, kompozer, canvas, chavandoz, darvoza } = ctx;
    const Z0 = -62; // START
    const Z1 = -7; // darvoza oldi (MARRA)
    const startChiz = new Mesh(new PlaneGeometry(60, 0.5), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }));
    startChiz.rotation.x = -Math.PI / 2;
    startChiz.position.set(0, 0.06, Z0);
    const st = yerMatn('START', 9, 2.8);
    st.position.set(0, 0.07, Z0 - 2.4);
    st.rotation.z = Math.PI;
    scene.add(startChiz, st);
    for (const f of [0.25, 0.5, 0.75]) {
      const c = new Mesh(new PlaneGeometry(60, 0.18), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false }));
      c.rotation.x = -Math.PI / 2;
      c.position.set(0, 0.05, Z0 + f * (Z1 - Z0));
      scene.add(c);
    }
    const lav = lavha('🏁 MARRA');
    lav.scale.set(8, 2.5, 1);
    lav.position.set(0, 15.5, -1);
    scene.add(lav);
    // chang bulutlari (chopayotgan otlar ortida)
    const changTex = kanvas(64, 64, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(243,217,176,0.9)');
      gr.addColorStop(1, 'rgba(243,217,176,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    });
    const chang = [];
    for (let k = 0; k < 60; k++) {
      const s = new Sprite(new SpriteMaterial({ map: changTex, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false;
      scene.add(s);
      chang.push({ s, t: 1 });
    }
    let changK = 0;
    const tozon = (x, z) => {
      const c = chang[changK++ % chang.length];
      c.t = 0;
      c.s.visible = true;
      c.s.position.set(x + (Math.random() - 0.5) * 0.8, 0.5, z - 1.2);
    };
    let ochiq = 0;
    return {
      scene,
      kamera,
      canvas,
      render: () => (kompozer ? kompozer.render() : r.render(scene, kamera)),
      olcham(w, hh) {
        r.setSize(w, hh, false);
        kompozer?.setSize(w, hh);
      },
      yarat(n) {
        const c = chavandoz('knight');
        const rang = avatarRang(n);
        // o'quvchi rangidagi bayroqcha va ot ostida halqa
        const bay = new Group();
        const ustun = new Mesh(new CylinderGeometry(0.035, 0.035, 2.6, 6), new MeshStandardMaterial({ color: '#4a3020' }));
        ustun.position.y = 1.3;
        const mato = new Mesh(new PlaneGeometry(0.9, 0.5), new MeshStandardMaterial({ color: rang, side: DoubleSide, roughness: 0.7 }));
        mato.position.set(0, 2.3, -0.45);
        mato.rotation.y = Math.PI / 2;
        bay.add(ustun, mato);
        bay.position.set(0.45, 1.6, -0.5);
        c.g.add(bay);
        const halqa = new Mesh(new RingGeometry(1.2, 1.55, 32), new MeshBasicMaterial({ color: rang, transparent: true, opacity: 0.85, side: DoubleSide, depthWrite: false }));
        halqa.rotation.x = -Math.PI / 2;
        halqa.position.y = 0.06;
        c.g.add(halqa);
        const urilish = [];
        c.g.traverse(m => m.isMesh && urilish.push(m));
        let changT = 0;
        return {
          g: c.g,
          urilish,
          boy: 3.4,
          yangila(dt, yur, d, vaqt) {
            c.ot.mix.update(yur ? dt * 1.25 : d ? dt * 0.12 : 0);
            c.odam.mix.update(dt);
            mato.rotation.x = Math.sin(vaqt * 9) * 0.15;
            changT -= dt;
            if (yur && changT <= 0) {
              changT = 0.12;
              tozon(c.g.position.x, c.g.position.z);
            }
          },
        };
      },
      joy(j, v, d, son) {
        const sp = Math.min(3.2, 50 / Math.max(1, son));
        const x = (j - (son - 1) / 2) * sp;
        // marraga yetganlar darvoza oldida qator-qator saf tortadi
        if (d) return { x: ((j % 8) - 3.5) * 2.4, z: Z1 + 2 - Math.floor(j / 8) * 3.2 };
        return { x, z: Z0 + v * (Z1 - Z0) };
      },
      kameraJoyla(aspect, son) {
        const keng = Math.min(3.2, 50 / Math.max(1, son)) * son;
        const tor = Math.max(1, 1.9 / aspect);
        const d2 = Math.max(1, keng / 40) * tor;
        kamera.fov = 50;
        kamera.position.set(0, 13 * d2 + 3, Z0 - 13 * d2);
        kamera.lookAt(0, 2, Z0 + 0.58 * (Z1 - Z0));
        kamera.updateProjectionMatrix();
      },
      kadr(dt, vaqt, tugaganBor) {
        ochiq += ((tugaganBor ? 1 : 0) - ochiq) * Math.min(1, dt * 2);
        darvoza.chap.rotation.y = ochiq * 1.4;
        darvoza.ong.rotation.y = -ochiq * 1.4;
        for (const c of chang) {
          if (c.t >= 1) continue;
          c.t += dt / 1.4;
          if (c.t >= 1) {
            c.s.visible = false;
            continue;
          }
          const s = 1 + c.t * 3.5;
          c.s.scale.set(s, s * 0.7, 1);
          c.s.position.y += dt * 0.5;
          c.s.material.opacity = 0.5 * (1 - c.t);
        }
        lav.position.y = 15.5 + Math.sin(vaqt * 1.5) * 0.2;
      },
      tozala() {
        scene.traverse(m => {
          m.geometry?.dispose();
          const mt = m.material;
          for (const x of Array.isArray(mt) ? mt : mt ? [mt] : []) (x.map?.dispose(), x.dispose());
        });
        kompozer?.dispose?.();
        r.dispose();
        r.forceContextLoss?.();
      },
    };
  });
}

// =====================================================================================
// Labirint: madrasa hovlisi, gilam yo'laklar, real talabalar
// =====================================================================================
async function labirintMoslama() {
  const l = gltfYuklovchi();
  const [yigit, qiz, harakat] = await Promise.all(['/rasm/oyin/l3/talaba-yigit.glb', '/rasm/oyin/l3/talaba-qiz.glb', '/rasm/oyin/qala3d/harakat2.glb'].map(u => l.loadAsync(u)));
  const L = 46;
  const X0 = -L / 2;
  const X1 = L / 2;
  const QADAM = 2.3;

  const canvas = document.createElement('canvas');
  const r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  r.outputColorSpace = SRGBColorSpace;
  r.toneMapping = ACESFilmicToneMapping;
  r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFSoftShadowMap;
  const scene = new Scene();
  scene.background = TEX.osmon();
  scene.fog = new Fog('#efdcb2', 170, 420);
  const kamera = new PerspectiveCamera(42, 16 / 9, 0.5, 700);
  const pm = new PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.25;
  pm.dispose();
  const kompozer = new EffectComposer(r);
  kompozer.renderTarget1.samples = kompozer.renderTarget2.samples = 4;
  kompozer.addPass(new RenderPass(scene, kamera));
  kompozer.addPass(new UnrealBloomPass(new Vector2(512, 512), 0.12, 0.4, 0.97));
  kompozer.addPass(new OutputPass());

  scene.add(new HemisphereLight('#fff4de', '#9a7250', 1.1));
  const quyosh = new DirectionalLight('#ffe0ad', 2.6);
  quyosh.position.set(-20, 36, 26);
  quyosh.castShadow = true;
  quyosh.shadow.mapSize.set(2048, 2048);
  Object.assign(quyosh.shadow.camera, { left: -44, right: 44, top: 34, bottom: -34, near: 1, far: 140 });
  quyosh.shadow.bias = -0.0004;
  scene.add(quyosh);

  const tex = (t, rx, ry) => {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
  };
  const yuk = (u, rx, ry) => {
    const t = new TextureLoader().load(u);
    t.colorSpace = SRGBColorSpace;
    return tex(t, rx, ry);
  };
  const M = {
    pol: new MeshStandardMaterial({ map: yuk('/rasm/oyin/l3/marmar.webp', 16, 6), roughness: 0.3, metalness: 0.05 }),
    tash: new MeshStandardMaterial({ map: yuk('/rasm/oyin/l3/tosh.webp', 70, 56), color: '#eadcc2', roughness: 0.9 }),
    gilam: new MeshStandardMaterial({ map: tex(TEX.gilam(), 1, 1), roughness: 0.95 }),
    devor: new MeshStandardMaterial({ map: tex(TEX.devor(true), 1, 1), roughness: 0.9 }),
    koshin: new MeshStandardMaterial({ map: yuk('/rasm/oyin/l3/koshin.webp', 2, 5), roughness: 0.45 }),
    koshinP: new MeshStandardMaterial({ map: yuk('/rasm/oyin/l3/koshin.webp', 0.25, 0.25), roughness: 0.45 }),
    tosh: new MeshStandardMaterial({ map: yuk('/rasm/oyin/l3/tosh.webp', 4, 1), color: '#f1e4cc', roughness: 0.85 }),
    gumbaz: new MeshStandardMaterial({ color: '#2fa7c4', roughness: 0.3, metalness: 0.15 }),
    oltin: new MeshStandardMaterial({ color: '#d8a524', metalness: 0.7, roughness: 0.3 }),
    buta: new MeshStandardMaterial({ map: yuk('/rasm/oyin/l3/buta.webp', 1, 1), color: '#9ccc72', roughness: 0.9 }),
    tuvak: new MeshStandardMaterial({ color: '#b5653a', roughness: 0.8 }),
    suv: new MeshStandardMaterial({ color: '#4fb6d8', roughness: 0.08, metalness: 0.3, emissive: '#0b3b52' }),
    oq: new MeshBasicMaterial({ color: '#ffffff' }),
  };
  M.gilam.map.repeat.set(1, (L + 2) / 2.4);
  const qosh = (geo, mat, x, y, z, ota = scene, soya = true) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = soya;
    m.receiveShadow = true;
    ota.add(m);
    return m;
  };
  {
    const t = new TextureLoader().load('/rasm/oyin/qala3d/fon.webp');
    t.colorSpace = SRGBColorSpace;
    t.wrapS = MirroredRepeatWrapping;
    t.repeat.set(4, 1);
    const fon = new Mesh(new CylinderGeometry(320, 320, 360, 64, 1, true), new MeshBasicMaterial({ map: t, side: DoubleSide, fog: false, toneMapped: false }));
    fon.position.y = 40;
    scene.add(fon);
  }
  const tash = qosh(new PlaneGeometry(500, 400), M.tash, 0, -0.02, 0, scene, false);
  tash.rotation.x = -Math.PI / 2;

  const dunyo = new Group();
  scene.add(dunyo);
  let kenglik = 0;
  const lavhaM = lavha('🏁 MARRA');
  lavhaM.scale.set(8, 2.5, 1);
  scene.add(lavhaM);

  // madrasa: orqada ravoqli devor (tokchalar), gumbazlar, minoralar; marra — koshin peshtoq
  function qurish(son) {
    const W = Math.max(10, son * QADAM + 3);
    if (Math.abs(W - kenglik) < 0.01) return;
    kenglik = W;
    for (const c of [...dunyo.children]) dunyo.remove(c);
    const zOrqa = -W / 2 - 1.2;
    const zOld = W / 2 + 1.2;
    const pol = qosh(new PlaneGeometry(L + 20, W + 3), M.pol, 1, 0, 0, dunyo, false);
    pol.rotation.x = -Math.PI / 2;
    // har o'quvchiga gilam yo'lak (uzunasiga)
    const gilamGeo = new PlaneGeometry(QADAM * 0.62, L + 2);
    for (let j = 0; j < son; j++) {
      const g = qosh(gilamGeo, M.gilam, 0, 0.02, (j - (son - 1) / 2) * QADAM, dunyo, false);
      g.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    }
    // orqa devor: tokchali bloklar (har biri 4 × 5.5, ikki qavat)
    const devorGeo = new BoxGeometry(4, 5.5, 0.9);
    const devorMat = [M.tosh, M.tosh, M.tosh, M.tosh, M.devor, M.tosh];
    for (let x = X0 - 10; x <= X1 + 12; x += 4) for (const y of [2.75, 8.25]) qosh(devorGeo, devorMat, x, y, zOrqa - 0.45, dunyo);
    qosh(new BoxGeometry(L + 26, 0.8, 1.8), M.tosh, 1, 11.3, zOrqa - 0.45, dunyo);
    // devor ortida gumbazlar va minoralar
    for (const [x, rr, hh] of [
      [-14, 4.5, 12],
      [6, 6, 13],
      [24, 4, 11.5],
    ]) {
      qosh(new CylinderGeometry(rr, rr, hh, 32), M.tosh, x, hh / 2, zOrqa - 9, dunyo);
      qosh(new CylinderGeometry(rr * 0.98, rr * 0.98, 1.6, 32), M.koshin, x, hh + 0.8, zOrqa - 9, dunyo);
      const g = qosh(new SphereGeometry(rr, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.gumbaz, x, hh + 1.6, zOrqa - 9, dunyo);
      g.scale.y = 1.35;
      qosh(new SphereGeometry(0.45, 12, 8), M.oltin, x, hh + 1.6 + rr * 1.35 + 0.3, zOrqa - 9, dunyo);
    }
    for (const x of [-26, -4, 16, 34]) {
      qosh(new CylinderGeometry(1.1, 1.6, 26, 24), M.koshin, x, 13, zOrqa - 5, dunyo);
      qosh(new CylinderGeometry(1.8, 1.2, 1.6, 24), M.tosh, x, 26.6, zOrqa - 5, dunyo);
      const g = qosh(new SphereGeometry(1.25, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.gumbaz, x, 27.4, zOrqa - 5, dunyo);
      g.scale.y = 1.5;
    }
    // old tomonda: past marmar chegara, gul tuvaklar, favvoralar
    qosh(new BoxGeometry(L + 22, 0.55, 0.8), M.tosh, 1, 0.28, zOld, dunyo);
    for (let x = X0 - 6; x <= X1 + 8; x += 6) {
      qosh(new CylinderGeometry(0.55, 0.4, 0.8, 16), M.tuvak, x, 0.4, zOld + 1.4, dunyo);
      qosh(new SphereGeometry(0.85, 16, 12), M.buta, x, 1.35, zOld + 1.4, dunyo);
    }
    for (const x of [X0 + L * 0.25, X0 + L * 0.75]) {
      qosh(new CylinderGeometry(2.2, 2.4, 0.6, 32), M.tosh, x, 0.3, zOld + 4.5, dunyo);
      qosh(new CylinderGeometry(2, 2, 0.1, 32), M.suv, x, 0.6, zOld + 4.5, dunyo, false);
      qosh(new CylinderGeometry(0.18, 0.25, 1.6, 12), M.tosh, x, 1.2, zOld + 4.5, dunyo);
      qosh(new SphereGeometry(0.5, 16, 10), M.suv, x, 2.1, zOld + 4.5, dunyo, false);
    }
    // START va oraliq chiziqlar
    const startC = qosh(new PlaneGeometry(0.35, W), M.oq, X0, 0.04, 0, dunyo, false);
    startC.rotation.x = -Math.PI / 2;
    const st = yerMatn('START', 6, 1.9);
    st.rotation.z = Math.PI / 2;
    st.position.set(X0 - 2, 0.05, 0);
    dunyo.add(st);
    for (const f of [0.25, 0.5, 0.75]) {
      const c = qosh(new PlaneGeometry(0.12, W), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), X0 + f * L, 0.045, 0, dunyo, false);
      c.rotation.x = -Math.PI / 2;
    }
    // marra: koshin peshtoq (ravoq teshigi bilan) — yo'laklar ustidan
    const sh = new Shape();
    const pw = W / 2 + 2.2;
    const ph = 13;
    sh.moveTo(-pw, 0);
    sh.lineTo(pw, 0);
    sh.lineTo(pw, ph);
    sh.lineTo(-pw, ph);
    sh.lineTo(-pw, 0);
    const yo = new Shape();
    const iw = W / 2 + 0.2;
    yo.moveTo(-iw, 0);
    yo.lineTo(iw, 0);
    yo.lineTo(iw, 6.5);
    yo.quadraticCurveTo(iw * 0.95, 9.6, 0, 10.6);
    yo.quadraticCurveTo(-iw * 0.95, 9.6, -iw, 6.5);
    yo.lineTo(-iw, 0);
    sh.holes.push(yo);
    const pt = qosh(new ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: false, curveSegments: 16 }), [M.koshinP, M.tosh], X1 + 2.4, 0, 0, dunyo);
    pt.rotation.y = Math.PI / 2;
    for (const z of [-pw - 0.8, pw + 0.8]) {
      qosh(new CylinderGeometry(0.9, 1.1, 17, 20), M.koshin, X1 + 3.5, 8.5, z, dunyo);
      const g = qosh(new SphereGeometry(1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.gumbaz, X1 + 3.5, 17, z, dunyo);
      g.scale.y = 1.5;
    }
    const sk = kanvas(64, 512, (g, w, hh) => {
      for (let y = 0; y < hh / 32; y++)
        for (let x = 0; x < 2; x++) {
          g.fillStyle = (x + y) % 2 ? '#111' : '#fff';
          g.fillRect(x * 32, y * 32, 32, 32);
        }
    });
    sk.wrapT = RepeatWrapping;
    sk.repeat.set(1, W / 8);
    const mc = qosh(new PlaneGeometry(1.2, W), new MeshBasicMaterial({ map: sk }), X1, 0.05, 0, dunyo, false);
    mc.rotation.x = -Math.PI / 2;
    const parda = qosh(new PlaneGeometry(W, 9), new MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.12, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }), X1 + 2.2, 4.5, 0, dunyo, false);
    parda.rotation.y = Math.PI / 2;
    lavhaM.position.set(X1 + 3, 15.2, 0);
  }

  // talaba modellari — Hips tinch holat farqi tuzatiladi (aks holda yotib qoladi)
  const suyak = (sc, nom) => {
    let t = null;
    sc.traverse(m => !t && m.name === nom && (t = m));
    return t;
  };
  const klipla = model => {
    const hS = suyak(harakat.scene, 'mixamorigHips');
    const hT = suyak(model.scene, 'mixamorigHips');
    const tuz = hS && hT ? hT.quaternion.clone().multiply(hS.quaternion.clone().invert()) : null;
    const _q = new Quaternion();
    return Object.fromEntries(
      harakat.animations.map(c => {
        const k = c.clone();
        k.tracks = k.tracks
          .filter(t => t.name.endsWith('.quaternion'))
          .map(t => {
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
  };
  const MOD = { yigit: { m: yigit, k: klipla(yigit) }, qiz: { m: qiz, k: klipla(qiz) } };
  for (const x of Object.values(MOD)) {
    x.m.scene.updateMatrixWorld(true);
    x.ol = 3 / (new Box3().setFromObject(x.m.scene).getSize(new Vector3()).y || 1);
  }

  return {
    scene,
    kamera,
    canvas,
    render: () => kompozer.render(),
    olcham(w, hh) {
      r.setSize(w, hh, false);
      kompozer.setSize(w, hh);
    },
    yarat(n) {
      const kim = hash(n) % 2 ? 'qiz' : 'yigit';
      const { m, k, ol } = MOD[kim];
      const o = skClone(m.scene);
      o.scale.setScalar(ol);
      o.rotation.y = Math.PI / 2; // +x (marra) tomonga
      const urilish = [];
      o.traverse(x => {
        if (x.isMesh) {
          x.castShadow = true;
          x.frustumCulled = false;
          urilish.push(x);
        }
      });
      const g = new Group();
      g.add(o);
      const halqa = new Mesh(new RingGeometry(0.62, 0.86, 32), new MeshBasicMaterial({ color: avatarRang(n), transparent: true, opacity: 0.9, side: DoubleSide, depthWrite: false }));
      halqa.rotation.x = -Math.PI / 2;
      halqa.position.y = 0.05;
      g.add(halqa);
      const mix = new AnimationMixer(o);
      const idle = mix.clipAction(k.Idle);
      const yur = mix.clipAction(k.Walk);
      idle.play();
      yur.play();
      yur.setEffectiveWeight(0);
      mix.update(Math.random() * 2);
      let w = 0;
      return {
        g,
        urilish,
        boy: 3.2,
        yangila(dt, yuryapti, d, vaqt) {
          w += ((yuryapti ? 1 : 0) - w) * Math.min(1, dt * 6);
          yur.setEffectiveWeight(w);
          idle.setEffectiveWeight(1 - w);
          mix.update(dt);
          o.rotation.y = d ? Math.PI * 1.1 + Math.sin(vaqt * 1.5) * 0.3 : Math.PI / 2;
        },
      };
    },
    joy(j, v, d, son) {
      return { x: d ? X1 + 3.4 + (j % 3) * 0.9 : X0 + v * L, z: (j - (son - 1) / 2) * QADAM };
    },
    kameraJoyla(aspect, son) {
      qurish(son);
      const vy = Math.tan((kamera.fov * Math.PI) / 360);
      const hx = vy * aspect;
      const d = Math.max((L + 8) / 2 / hx + kenglik * 0.45, (kenglik * 0.62 + 8) / 2 / vy); // old qatorlar kameraga yaqin — kadrdan chiqmasin
      const a = (32 * Math.PI) / 180;
      kamera.position.set(2, Math.sin(a) * d + 1, Math.cos(a) * d + 1);
      kamera.lookAt(2, 1.5, -0.5);
      kamera.updateProjectionMatrix();
    },
    kadr(_dt, vaqt) {
      lavhaM.position.y = 15.2 + Math.sin(vaqt * 1.5) * 0.2;
    },
    tozala() {
      scene.traverse(m => m.geometry?.dispose());
      for (const x of Object.values(M)) (x.map?.dispose(), x.dispose());
      kompozer.dispose?.();
      r.dispose();
      r.forceContextLoss?.();
    },
  };
}

// =====================================================================================
// Umumiy boshqaruv: o'quvchilar, yorliqlar, TOP-3, bosish
// =====================================================================================
export async function doska3d(host, mavzu, o = {}) {
  const qala = mavzu === 'tower';
  const A = await (qala ? qalaMoslama() : labirintMoslama());
  if (!A) throw new Error('3d');
  const { scene, kamera, canvas } = A;
  canvas.className = 'd3-kanvas';
  const top3 = h('ol.d3-top');
  const ust = h('div.d3-ust', h('div.d3-top-sar', '🏁 Marraga eng yaqin'), top3);
  const qatlam = h('div.d3', canvas, ust);
  host.classList.add('ds-3d-on');
  host.append(qatlam);

  // peshqadam nuri
  const nur = new Mesh(new CylinderGeometry(0.7, 1.2, 16, 24, 1, true), new MeshBasicMaterial({ color: '#ffb800', transparent: true, opacity: 0.12, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }));
  nur.visible = false;
  scene.add(nur);

  const odamlar = new Map();
  let urilish = [];
  let son = 1;
  const pufaklar = [];
  const pufakTex = {};
  const pufakT = (matn, rang) => {
    pufakTex[matn] ||= kanvas(256, 128, g => {
      g.font = `900 84px ${OILA}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 10;
      g.strokeStyle = 'rgba(0,0,0,0.5)';
      g.strokeText(matn, 128, 66);
      g.fillStyle = rang;
      g.fillText(matn, 128, 66);
    });
    return pufakTex[matn];
  };
  function pufak(t, matn, rang) {
    const s = new Sprite(new SpriteMaterial({ map: pufakT(matn, rang), transparent: true, depthTest: false, toneMapped: false, sizeAttenuation: false }));
    s.scale.set(0.07, 0.035, 1);
    s.position.set(t.p.x, t.m.boy + 1.6, t.p.z);
    s.renderOrder = 11;
    scene.add(s);
    pufaklar.push({ s, umr: 0 });
  }
  function odamYarat(n, j) {
    const m = A.yarat(n);
    const yc = document.createElement('canvas');
    yc.width = 512;
    yc.height = 84;
    const yt = new CanvasTexture(yc);
    yt.colorSpace = SRGBColorSpace;
    const yorliq = new Sprite(new SpriteMaterial({ map: yt, depthTest: false, toneMapped: false, sizeAttenuation: false }));
    yorliq.renderOrder = 10;
    // Qal'ada yorliq otliq tepasida; Labirintda (yon ko'rinish) qahramon ortida, o'z yo'lagida
    if (qala) yorliq.center.set(0.5, 0);
    else yorliq.center.set(1, 0.5);
    for (const u of m.urilish) u.userData.n = n;
    scene.add(m.g, yorliq);
    const p0 = A.joy(j, 0, false, son);
    const t = { n, m, j, yorliq, yc, yt, p: new Vector3(p0.x, 0, p0.z), tp: new Vector3(p0.x, 0, p0.z), vy: 0, y: 0, kalit: '' };
    m.g.position.copy(t.p);
    return t;
  }

  let birinchi = true;
  let peshqadam = null;
  let tugaganBor = false;
  function yangila(pl) {
    const ruyxat = pl.slice(0, 40);
    const kor = new Set(ruyxat.map(x => x.n));
    let ozgardi = false;
    for (const [n, t] of odamlar)
      if (!kor.has(n)) {
        scene.remove(t.m.g, t.yorliq);
        t.yt.dispose();
        odamlar.delete(n);
        ozgardi = true;
      }
    for (const x of ruyxat) {
      if (odamlar.has(x.n)) continue;
      const band = new Set([...odamlar.values()].map(u => u.j));
      let j = 0;
      while (band.has(j)) j++;
      odamlar.set(x.n, odamYarat(x.n, j));
      ozgardi = true;
    }
    if (ozgardi) urilish = [...odamlar.values()].flatMap(t => t.m.urilish);
    const yangiSon = Math.max(1, ...[...odamlar.values()].map(t => t.j + 1));
    if (yangiSon !== son) {
      son = yangiSon;
      joyla();
    }
    const tart = [...ruyxat].sort((a, b) => (b.d ? 1 : 0) - (a.d ? 1 : 0) || (b.v || 0) - (a.v || 0) || (b.s || 0) - (a.s || 0));
    let yangiTogri = false;
    tugaganBor = false;
    tart.forEach((x, i) => {
      const t = odamlar.get(x.n);
      t.v = Math.max(0, Math.min(1, x.v || 0));
      t.d = !!x.d;
      tugaganBor ||= t.d;
      t.orin = i + 1;
      if (!birinchi) {
        if (x.t != null && t.to != null && x.t > t.to) {
          t.vy = 4;
          pufak(t, '+' + (x.t - t.to), '#4ade80');
          yangiTogri = true;
        }
        if (x.x != null && t.xo != null && x.x > t.xo) pufak(t, '✗', '#f87171');
      }
      t.to = x.t;
      t.xo = x.x;
      const kalit = `${t.orin}|${x.n}|${t.d}`;
      if (kalit !== t.kalit) {
        t.kalit = kalit;
        yorliqChiz(t.yc, { orin: t.orin, n: x.n, d: t.d, ong: !qala });
        t.yt.needsUpdate = true;
      }
    });
    for (const t of odamlar.values()) {
      const p = A.joy(t.j, t.v || 0, t.d, son);
      t.tp.set(p.x, 0, p.z);
    }
    if (yangiTogri) o.ovoz?.(qala ? 'tower' : 'maze');
    birinchi = false;
    peshqadam = tart[0] && (tart[0].v > 0 || tart[0].d) ? odamlar.get(tart[0].n) : null;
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

  function joyla() {
    const w = qatlam.clientWidth || 800;
    const hh = qatlam.clientHeight || 450;
    A.olcham(w, hh);
    kamera.aspect = w / hh;
    A.kameraJoyla(kamera.aspect, son);
    for (const t of odamlar.values()) {
      const p = A.joy(t.j, t.v || 0, t.d, son);
      t.tp.set(p.x, 0, p.z);
    }
  }
  const ro = new ResizeObserver(() => joyla());
  ro.observe(qatlam);

  const ray = new Raycaster();
  const _p = new Vector2();
  canvas.addEventListener('click', e => {
    if (!o.tanla) return;
    const rc = canvas.getBoundingClientRect();
    _p.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(_p, kamera);
    const t = ray.intersectObjects(urilish, false)[0];
    if (t) o.tanla(t.object.userData.n);
  });

  let oldingi = performance.now();
  let vaqt = 0;
  let ulandi = false;
  let tirik = true;
  const _v = new Vector3();
  function kadr(hozir) {
    if (!tirik) return;
    if (qatlam.isConnected) ulandi = true;
    else if (ulandi) return tozala();
    const dt = Math.min(0.05, (hozir - oldingi) / 1000);
    oldingi = hozir;
    vaqt += dt;
    const yS = qala ? 0.036 : 0.033; // yorliq balandligi — ekran balandligiga nisbatan (doim o'qiladi)
    for (const t of odamlar.values()) {
      _v.subVectors(t.tp, t.p);
      const yur = _v.length() > 0.08;
      t.p.addScaledVector(_v, Math.min(1, dt * (qala ? 1.4 : 1.6)));
      t.vy -= 12 * dt;
      t.y = Math.max(0, t.y + t.vy * dt);
      if (t.y === 0) t.vy = Math.max(0, t.vy);
      t.m.g.position.set(t.p.x, t.y, t.p.z);
      t.m.yangila(dt, yur, t.d, vaqt);
      // qo'shni yo'laklar yorliqlari ustma-ust tushmasin: Qal'ada 3 qator, Labirintda 2 qator
      if (qala) t.yorliq.position.set(t.p.x, t.m.boy + 0.35 + (t.d ? 0 : t.j % 3) * 2, t.p.z);
      else t.yorliq.position.set(t.p.x - 0.8, 0.5, t.p.z);
      t.yorliq.scale.set(yS * 6.1, yS, 1);
    }
    if (peshqadam) {
      nur.visible = true;
      nur.position.set(peshqadam.p.x, 8, peshqadam.p.z);
      nur.material.opacity = 0.1 + Math.sin(vaqt * 3) * 0.04;
    } else nur.visible = false;
    for (let i = pufaklar.length - 1; i >= 0; i--) {
      const p = pufaklar[i];
      p.umr += dt;
      p.s.position.y += dt * 1.6;
      p.s.material.opacity = Math.max(0, 1 - p.umr / 1.4);
      if (p.umr > 1.4) {
        scene.remove(p.s);
        p.s.material.dispose();
        pufaklar.splice(i, 1);
      }
    }
    A.kadr?.(dt, vaqt, tugaganBor);
    A.render();
    requestAnimationFrame(kadr);
  }
  function tozala() {
    tirik = false;
    ro.disconnect();
    for (const t of odamlar.values()) t.yt.dispose();
    A.tozala();
  }
  if (import.meta.env?.DEV) globalThis.__d3 = { scene, kamera, odamlar };
  joyla();
  requestAnimationFrame(kadr);
  return { yangila };
}
