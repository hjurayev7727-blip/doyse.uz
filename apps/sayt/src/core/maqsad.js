// 17.12 (Sultan karta 3/13): kunlik maqsadni talaba o'zi tanlaydi — 10 / 20 / 30 savol, standart 10 (kunlik test bilan bir xil).
// Qiymat dy_maqsad da (hisobga sinxron: core/sinx.js).
export const MAQSADLAR = [10, 20, 30];
export function kunlikMaqsad() {
  let v = 0;
  try {
    v = +localStorage.getItem('dy_maqsad') || 0;
  } catch {}
  return v >= 5 ? v : 10;
}
export function maqsadQoy(v) {
  try {
    localStorage.setItem('dy_maqsad', String(v));
  } catch {}
}
