"use client";
// Sahifada kutilmagan xato — standart inglizcha oyna o'rniga
// Next 16: retry() — ma'lumotni qayta oladi (reset() faqat qayta chizadi)
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="card state" role="alert">
      <h1>Sahifa ochilmadi</h1>
      <p className="sub">Ma&apos;lumot olishda xato bo&apos;ldi. Qayta urining; takrorlansa — Statistika → Xatolar bo&apos;limiga qarang.</p>
      <button type="button" className="p" onClick={() => retry()}>Qayta urinish</button>
    </section>
  );
}
