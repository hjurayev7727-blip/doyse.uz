// P66b + P69 (12.12, Sultan): mavzu bitta o'yin yoki 10 savol bilan cheklanmaydi — mavzuning BARCHA savollari,
// cheksiz raundlar (har safar yangi aralash, xatolar qaytadi), natija = mavzu savollarining necha foizi o'zlashtirildi.
// Holat brauzerda: dy_oz_<set> = { o: [o'zlashtirilgan id], x: [xato id], n: jami }.
const K = s => 'dy_oz_' + s;
export function ozlash(set) {
  try {
    const v = JSON.parse(localStorage.getItem(K(set)) || 'null');
    return { o: new Set(v?.o || []), x: new Set(v?.x || []), n: v?.n || 0 };
  } catch {
    return { o: new Set(), x: new Set(), n: 0 };
  }
}
function saqla(set, s) {
  try {
    localStorage.setItem(K(set), JSON.stringify({ o: [...s.o], x: [...s.x], n: s.n }));
  } catch {}
}
export function ozlashYoz(set, id, ok, n) {
  const s = ozlash(set);
  if (n) s.n = n;
  if (ok) {
    s.o.add(id);
    s.x.delete(id);
  } else {
    s.o.delete(id);
    s.x.add(id);
  }
  saqla(set, s);
}
/** Foiz: o'zlashtirilgan / jami (jami noma'lum bo'lsa null). */
export function ozlashFoiz(set, n) {
  const s = ozlash(set);
  const jami = n || s.n;
  return jami ? Math.min(100, Math.round((s.o.size * 100) / jami)) : null;
}
/** Fan bo'yicha foiz: shu fan mavzularida o'zlashtirilgan savollar / fandagi hamma savollar. */
export function fanFoiz(fan, n) {
  if (!n) return 0;
  let k = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const t = localStorage.key(i);
    if (t.startsWith(K(fan + '-'))) k += ozlash(t.slice(K('').length)).o.size;
  }
  return Math.min(100, Math.round((k * 100) / n));
}
const aralash = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** Yangi raund: avval xatolar, keyin hali ko'rilmaganlar, keyin o'zlashtirilganlar — har safar yangi aralash. */
export function raund(set, qs, soni = 10) {
  const s = ozlash(set);
  const xato = aralash(qs.filter(q => s.x.has(q.id)));
  const yangi = aralash(qs.filter(q => !s.x.has(q.id) && !s.o.has(q.id)));
  const eski = aralash(qs.filter(q => s.o.has(q.id)));
  return aralash([...xato, ...yangi, ...eski].slice(0, Math.min(soni, qs.length)));
}
