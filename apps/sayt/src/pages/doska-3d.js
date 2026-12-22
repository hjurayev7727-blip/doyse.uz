// 22.12 (Sultan): doskada 3D poyga — telefonda o'quvchi o'z savolini yechadi, doskada esa 3D sahnada
// hamma o'quvchi qayerdaligi va kim marraga yaqinligi ko'rinadi. 3D modul kechiktirib yuklanadi;
// WebGL bo'lmasa yoki yuklanmasa oddiy 2D sahna qoladi (shu tugun ichida).

import { h } from '../core/dom.js';

/** 3D ko'rinishi bor sahnalar: sahna kaliti → 3D mavzu. */
export const SAHNA_3D = { maze: 'maze', minora: 'tower', tower: 'tower' };

let gl;
function webgl() {
  if (gl !== undefined) return gl;
  try {
    const c = document.createElement('canvas');
    gl = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    gl = false;
  }
  return gl;
}

/**
 * 2D sahnani ({node, yangila}) 3D bilan boyitadi: interfeys o'zgarmaydi.
 * @param {{node: HTMLElement, yangila: (pl: any[]) => void}} s2 — doska-sahna.js sahna() natijasi
 * @param {string} k — sahna kaliti (maze / minora / tower)
 * @param {{tanla?: (n: string) => void, ovoz?: (k: string) => void}} o
 */
export function sahna3d(s2, k, o = {}) {
  const mavzu = SAHNA_3D[k];
  if (!mavzu || !webgl() || new URLSearchParams(location.search).has('2d')) return s2;
  let oxirgi = null;
  let d3 = null;
  import('../oyin/doska3d.js')
    .then(m => m.doska3d(s2.node, mavzu, o)) // modellar va teksturalar yuklangach 2D o'rniga 3D chiqadi
    .then(d => {
      d3 = d;
      if (oxirgi) d3.yangila(oxirgi);
    })
    .catch(e => {
      console.warn('doska 3D:', e); // 2D qoladi
      d3 = null;
    });
  return {
    node: s2.node,
    yangila(pl) {
      oxirgi = pl;
      if (d3) d3.yangila(pl);
      else s2.yangila(pl);
    },
  };
}

/**
 * 22.12 (Sultan karta: «telefonda o'quvchining o'z qahramoni 3D dunyoda yuradi»): o'z tezligida rejimida
 * telefondagi savol ustida — o'quvchining o'z qahramoni o'yin dunyosida (Labirint yo'laklari / Qal'a jang maydoni).
 * WebGL yo'q yoki ?2d bo'lsa null (telefonda oddiy savol ekrani qoladi).
 */
export function tel3d(k) {
  const mavzu = SAHNA_3D[k];
  if (!mavzu || !webgl() || new URLSearchParams(location.search).has('2d')) return null;
  const node = h('div.jl-3d');
  let d3 = null;
  let oxirgi = null;
  import('../oyin/doska3d.js')
    .then(m => m.doska3d(node, mavzu, { tel: true }))
    .then(d => {
      d3 = d;
      if (oxirgi) d3.yangila(oxirgi);
    })
    .catch(e => console.warn('telefon 3D:', e));
  return {
    node,
    mavzu,
    yangila(qator) {
      oxirgi = [qator];
      d3?.yangila(oxirgi);
    },
  };
}
