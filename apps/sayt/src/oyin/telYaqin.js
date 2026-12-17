/** Telefon sahnasi (17.12): o'yinchining o'zi va reytingda eng yaqin ikki raqibi. v — uchovining eng yuqori baliga nisbatan 0..1. */
export function telYaqin(board, men, ball = 0) {
  const raqib = (board || [])
    .filter(x => x.n !== men)
    .map(x => ({ n: x.n, s: x.s || 0, ...(x.u ? { u: x.u } : {}) }))
    .sort((a, b) => Math.abs(a.s - ball) - Math.abs(b.s - ball))
    .slice(0, 2);
  const eng = Math.max(1, ball, ...raqib.map(x => x.s));
  const u = (board || []).find(x => x.n === men)?.u; // 17.12: do'kondan taqilgan transport
  return [{ n: men, s: ball, men: true, ...(u ? { u } : {}) }, ...raqib].map(x => ({ ...x, v: Math.max(0, x.s) / eng }));
}
