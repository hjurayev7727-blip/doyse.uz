// Savol manbasi (o'qituvchi qarori 2026-10-04, quiz/MANBA.md): "58:2" -> «📚 Manba: JK 58-m. 2-q.»; "17" -> faqat modda; "25:3;58:2" — ikki manba
const DARS = {
  uz: 'Rustambayev M.X., Nurmuhammedova G.B. «Jinoyat huquqi» – 2026, ',
  ru: 'Рустамбаев М.Х., Нурмухаммедова Г.Б. «Уголовное право» – 2026, ',
  en: 'Rustambayev M.X., Nurmuhammedova G.B. «Criminal Law» – 2026, ',
};
const one = (x, L) => {
  const [a, p] = String(x).trim().split(':');
  if (!a) return '';
  if (a === 'D') return (DARS[L] || DARS.uz) + p + (L === 'ru' ? ' глава' : L === 'en' ? ' chapter' : ' bob'); // 13.10: faqat darslikka tayangan savol — «D:XIV»
  if (L === 'ru') return 'ст. ' + a + (p ? ' ч. ' + p : '');
  if (L === 'en') return 'Art. ' + a + (p ? '(' + p + ')' : '');
  return a + '-m.' + (p ? ' ' + p + '-q.' : '');
};
const HEAD = { uz: '📚 Manba: JK ', ru: '📚 Источник: УК ', en: '📚 Source: CC ' };
export function fmtSrc(s, L = 'uz') {
  const parts = String(s || '')
    .split(';')
    .map(x => one(x, L))
    .filter(Boolean);
  return parts.length
    ? (/^D:/.test(String(s).trim()) ? (HEAD[L] || HEAD.uz).replace(/(JK|УК|CC) $/, '') : HEAD[L] || HEAD.uz) +
        parts.join(', ')
    : '';
}
