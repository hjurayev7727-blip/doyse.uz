const NS = 'http://www.w3.org/2000/svg';
/** Kahoot shakllari: uchburchak, romb, doira, kvadrat.
 * 17.12 (Sultan 4-karta: «belgilar hamma o'yin va telefondan olinsin, rang yetadi»): shakl ko'rinmaydi — javob rangi va katta matn qoladi. */
export function shakl(j) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.classList.add('o-shakl');
  s.style.display = 'none';
  const p = document.createElementNS(NS, j % 4 === 2 ? 'circle' : j % 4 === 3 ? 'rect' : 'path');
  if (j % 4 === 0) p.setAttribute('d', 'M12 3 22 20H2z');
  if (j % 4 === 1) p.setAttribute('d', 'M12 2 22 12 12 22 2 12z');
  if (j % 4 === 2) (p.setAttribute('cx', 12), p.setAttribute('cy', 12), p.setAttribute('r', 9));
  if (j % 4 === 3) (p.setAttribute('x', 4), p.setAttribute('y', 4), p.setAttribute('width', 16), p.setAttribute('height', 16));
  p.setAttribute('fill', 'currentColor');
  s.append(p);
  return s;
}
