"use client";
// Ildiz layout'idagi xato: o'z <html>/<body> i bilan, global uslublarsiz — shuning uchun ichki uslub (faqat yorug' tema).
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="uz" data-theme="light">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#F6F5F2", color: "#111", fontFamily: "system-ui, sans-serif" }}>
        <title>Xatolik · Doyse</title>
        <main style={{ maxWidth: "26rem", padding: "1rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.25rem", margin: "0 0 .5rem" }}>Sahifani ochib bo‘lmadi</h1>
          <p style={{ fontSize: ".875rem", color: "#4A4740", margin: "0 0 1rem" }}>Bizda vaqtinchalik nosozlik. Qayta urinib ko‘ring.</p>
          <button type="button" onClick={() => retry()}
            style={{ width: "100%", padding: ".85rem 1rem", border: 0, borderRadius: "14px", background: "#F5B400", color: "#111", fontWeight: 800, fontSize: "1rem" }}>
            Qayta urinish
          </button>
        </main>
      </body>
    </html>
  );
}
