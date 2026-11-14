/** Sahifa almashayotganda darhol ko'rinadigan skelet — server javobini kutganda ekran "qotib" qolmasin. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4" role="status" aria-label="Yuklanmoqda">
      <div className="h-8 w-48 animate-pulse rounded-xl bg-line" />
      <div className="h-4 w-72 max-w-full animate-pulse rounded-lg bg-line" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card h-28 animate-pulse" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="card h-40 animate-pulse" />
        ))}
      </div>
      <span className="sr-only">Yuklanmoqda…</span>
    </div>
  );
}
