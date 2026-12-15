// N5/N16/N19 (14.12): doska temalari, yaratuvchining o'z foni va «Mening shablonlarim».
// Tema — faqat ko'rinish (CSS o'zgaruvchilari .jl-doska / .jl telefon ildizida). Fon rasmi va shablonlar ustoz brauzerida saqlanadi.

// [nom, fon, yuza, matn, urg'u, 4 javob rangi]
export const TEMALAR = {
  doyse: ['Doyse', '#fbf6ea', '#ffffff', '#1d1a14', '#f5b400', ['#e5323c', '#1f6fd6', '#d99a00', '#2c9a3e']],
  tun: ['Tun', '#141a2e', '#1f2745', '#f3f5ff', '#ffcf3d', ['#ff5a67', '#4d8dff', '#ffb627', '#38c172']],
  sud: ['Sud zali', '#3a1418', '#52202a', '#fff4e2', '#e8b04b', ['#c8323c', '#2f5fa8', '#c89220', '#2f7d4a']],
  kodeks: ['Kodeks', '#163a2c', '#1f4d3b', '#f6f1e3', '#d9b35b', ['#d64545', '#3f7fd1', '#d9a521', '#4cae6b']],
  okean: ['Okean', '#e7f5fb', '#ffffff', '#0c2c3c', '#0a8fc4', ['#ef476f', '#118ab2', '#ffb703', '#06a77d']],
  quyosh: ['Quyosh', '#fff1d6', '#ffffff', '#3b2405', '#ff8a00', ['#e63946', '#3a86ff', '#ffbe0b', '#2a9d8f']],
  binafsha: ['Binafsha', '#2b1a4a', '#3a2563', '#f7f2ff', '#c89bff', ['#ff5d8f', '#5b8cff', '#ffc145', '#3ddc97']],
  neon: ['Neon', '#0b0b12', '#181826', '#f2f2ff', '#39ff88', ['#ff3b6b', '#3bb4ff', '#ffe03b', '#39ff88']],
  qor: ['Qor', '#f2f6fc', '#ffffff', '#16233a', '#3d7bff', ['#e5484d', '#3d7bff', '#e8a317', '#30a46c']],
  shokolad: ['Shokolad', '#2e2019', '#3d2b22', '#fbefe4', '#f0a35e', ['#e2574c', '#4d8fd6', '#e8b04b', '#5fae6e']],
  yalpiz: ['Yalpiz', '#e6f7ef', '#ffffff', '#11352a', '#13a36b', ['#e5484d', '#2f80ed', '#f2a900', '#13a36b']],
  olov: ['Olov', '#2a0d06', '#3d140a', '#fff0e6', '#ff6a2b', ['#ff3d3d', '#2f8fff', '#ffb22b', '#28b463']],
  // Y8/Y15 (15.12): Yangi yil — klassik qizil-yashil + oltin; mavsumda (15.12–15.01) standart tema
  yangiyil: ['Yangi yil', '#ffffff', '#f3f6f4', '#1d1a14', '#c41f31', ['#d6283a', '#2f7be0', '#e8a317', '#2fa65a']], // D13 (15.12): oq fon, rangli kartalar
};
export function temaQo(el, k = 'doyse', oz = {}) {
  const t = TEMALAR[k] || TEMALAR.doyse;
  const [, fon, yuza, matn, urg, J] = t;
  el.dataset.tema = TEMALAR[k] ? k : 'doyse';
  const s = el.style;
  s.setProperty('--dt-fon', oz.rang || fon);
  s.setProperty('--dt-yuza', yuza);
  s.setProperty('--dt-matn', matn);
  s.setProperty('--dt-urg', urg);
  s.setProperty('--dt-urg-m', ['yangiyil', 'okean', 'qor'].includes(k) ? '#fff' : '#1d1a14'); // urg'u ustidagi yozuv
  J.forEach((c, i) => s.setProperty('--dt-j' + i, c));
  s.setProperty('--dt-rasm', oz.rasm ? `url("${oz.rasm}")` : 'none');
  el.classList.toggle('dt-qorongi', ['tun', 'sud', 'kodeks', 'binafsha', 'neon', 'shokolad', 'olov'].includes(k));
  el.classList.toggle('dt-yangiyil', k === 'yangiyil');
}
export const temaNamuna = k => {
  const [nom, fon, yuza, , urg, J] = TEMALAR[k];
  return { nom, fon, yuza, urg, J };
};

/* N16: o'z foni (Premium) — rasm kichraytirilib data URL qilib saqlanadi (doskada faqat ustoz brauzeri ko'rsatadi) */
const FON = 'dy_doska_fon';
export const ozFon = () => {
  try {
    return JSON.parse(localStorage.getItem(FON) || '{}');
  } catch {
    return {};
  }
};
export const ozFonSaqla = o => {
  try {
    localStorage.setItem(FON, JSON.stringify(o || {}));
    return true;
  } catch {
    return false; // joy yetmadi
  }
};
export function rasmKichrayt(fayl, en = 1600) {
  return new Promise((ok, yoq) => {
    const r = new FileReader();
    r.onerror = yoq;
    r.onload = () => {
      const im = new Image();
      im.onerror = yoq;
      im.onload = () => {
        const k = Math.min(1, en / im.width);
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.78));
      };
      im.src = r.result;
    };
    r.readAsDataURL(fayl);
  });
}

/* N19: «Mening shablonlarim» — sozlamalar to'plami nom bilan */
const SH = 'dy_jonli_shablon';
export const shablonlar = () => {
  try {
    return JSON.parse(localStorage.getItem(SH) || '[]');
  } catch {
    return [];
  }
};
export function shablonSaqla(nom, o) {
  const L = shablonlar().filter(x => x.nom !== nom);
  L.unshift({ nom: String(nom).slice(0, 30), o, ts: Date.now() });
  localStorage.setItem(SH, JSON.stringify(L.slice(0, 12)));
}
export const shablonOchir = nom => localStorage.setItem(SH, JSON.stringify(shablonlar().filter(x => x.nom !== nom)));
// oxirgi ishlatilgan sozlamalar — keyingi safar shundan boshlanadi
const OX = 'dy_jonli_oxirgi';
export const oxirgi = () => {
  try {
    return JSON.parse(localStorage.getItem(OX) || 'null');
  } catch {
    return null;
  }
};
export const oxirgiSaqla = o => localStorage.setItem(OX, JSON.stringify(o));
