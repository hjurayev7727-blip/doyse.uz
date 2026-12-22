// 22.12 (Sultan karta: «o'quvchi qahramonini telefonda tanlaydi»): 3D Labirint/Qal'a qahramoni — jinsi va rangi.
// Kod: «y3» = yigit, 3-rang; «q0» = qiz, 0-rang. Telefonda tanlanadi (live.qah), doskada ham shu qahramon yuradi.
export const QAH_RANG = ['#e03131', '#1c7ed6', '#2f9e44', '#f08c00', '#9c36b5', '#0c8599', '#d6336c', '#5c940d'];
export const QAH_KALIT = 'dy_qah';
const tog = qh => /^[yq][0-7]$/.test(String(qh || ''));
export const qahRang = qh => (tog(qh) ? QAH_RANG[+qh[1]] : null);
export const qahQizmi = (qh, zaxira) => (tog(qh) ? qh[0] === 'q' : zaxira);
export function qahSaqlangan() {
  try {
    const v = localStorage.getItem(QAH_KALIT);
    return tog(v) ? v : '';
  } catch {
    return '';
  }
}
