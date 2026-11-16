// Sahifa o'tishida bo'sh oyna o'rniga — skelet (ma'lumot server'dan kelguncha)
export default function Loading() {
  return (
    <div className="load" role="status" aria-live="polite">
      <span className="sr">Yuklanmoqda…</span>
      <i className="sk h" /><div className="kpis">{[0, 1, 2, 3].map((n) => <i key={n} className="sk card" />)}</div><i className="sk card tall" />
    </div>
  );
}
