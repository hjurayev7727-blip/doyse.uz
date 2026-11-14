import { UserQuery } from "@doyse/api";
import Link from "next/link";
import { search } from "@/lib/data.ts";
import { SideBlock } from "../ui.tsx";

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const raw = (await searchParams).q ?? "";
  const q = UserQuery.safeParse(raw);
  const res = q.success ? await search(q.data) : null;
  return (
    <>
      <h1>Foydalanuvchini qidirish</h1>
      <p className="sub">Telegram ID (faqat raqam) yoki ism / @username — DOYSE va A+ da birga qidiriladi.</p>
      <form className="q" action="/foydalanuvchi">
        <input name="q" defaultValue={raw} placeholder="1912830573 yoki Sardor" autoFocus aria-label="Telegram ID yoki ism" />
        <button type="submit">Qidirish</button>
      </form>
      {raw && !q.success && <div className="err">Kamida 2 belgi kiriting.</div>}
      {res && (
        <div className="two">
          <SideBlock title="topildi" tag="doyse" s={res.doyse}>
            {(list) => <Hits rows={list.map((u) => ({ tg: u.tg, name: u.name, username: u.username }))} />}
          </SideBlock>
          <SideBlock title="topildi" tag="aplus" s={res.aplus}>
            {(list) => <Hits rows={list} />}
          </SideBlock>
        </div>
      )}
    </>
  );
}

function Hits({ rows }: { rows: { tg: number | null; name: string; username: string | null }[] }) {
  if (!rows.length) return <p className="sub">Hech kim topilmadi.</p>;
  return (
    <div className="card">
      <table>
        <thead><tr><th>Ism</th><th>Username</th><th>Telegram ID</th></tr></thead>
        <tbody>
          {rows.map((u, i) => (
            <tr key={u.tg ?? `n${i}`}>
              <td>{u.tg ? <Link href={`/foydalanuvchi/${u.tg}`}>{u.name || "—"}</Link> : u.name || "—"}</td>
              <td>{u.username ? `@${u.username}` : "—"}</td>
              <td>{u.tg ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
