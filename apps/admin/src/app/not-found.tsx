import Link from "next/link";

export default function NotFound() {
  return (
    <section className="card state">
      <h1>Bunday sahifa yo&apos;q</h1>
      <p className="sub">Havola eskirgan yoki noto&apos;g&apos;ri yozilgan.</p>
      <Link href="/" className="btn p">Bugun sahifasiga</Link>
    </section>
  );
}
