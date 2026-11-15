// v2 odam qidiruvi: bitta odam topilsa — darhol kartasi; bir nechta bo'lsa — ro'yxat (DOYSE va A+ birga)
import { UserQuery } from "@doyse/api";
import Link from "next/link";
import { redirect } from "next/navigation";
import { search } from "@/lib/data.ts";
import { initials } from "@/lib/fmt.ts";
import { SideChip } from "../_c/Queue.tsx";

type Hit = { tg: number | null; name: string; username: string | null; side: ("doyse" | "aplus")[] };

export default async function Odam({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const raw = ((await searchParams).q ?? "").trim();
  const q = UserQuery.safeParse(raw);
  const res = q.success ? await search(q.data) : null;
  const hits = new Map<string, Hit>();
  for (const [side, s] of [["doyse", res?.doyse], ["aplus", res?.aplus]] as const) {
    if (!s?.ok) continue;
    for (const u of s.data) {
      const k = u.tg ? String(u.tg) : `${side}:${u.name}`, h = hits.get(k) ?? { tg: u.tg, name: u.name, username: u.username, side: [] };
      h.side.push(side); h.name ||= u.name; h.username ??= u.username; hits.set(k, h);
    }
  }
  const list = [...hits.values()];
  const one = list.length === 1 ? list[0] : undefined;
  if (one?.tg) redirect(`/odam/${one.tg}`);
  return (
    <>
      <div><h1>Odamlar</h1><p className="sub">Ism, @username yoki Telegram ID — DOYSE va A+ da birga qidiriladi. Topilgan odamning kartasida hamma amal bor.</p></div>
      <form className="q" action="/odam"><input name="q" defaultValue={raw} placeholder="Masalan: Madina yoki 1912830573" autoFocus aria-label="Qidiruv" /><button className="p" type="submit">Qidirish</button></form>
      {raw && !q.success && <p className="err">Kamida 2 belgi kiriting.</p>}
      {res && [res.doyse, res.aplus].map((s, i) => !s.ok && <p key={i} className="warn">{i ? "A+" : "DOYSE"}: {s.error}</p>)}
      {res && (
        <section className="card">
          <div className="hd"><h2>Topildi</h2><span className="chip">{list.length} ta</span></div>
          {!list.length ? <p className="empty">Hech kim topilmadi.</p> : (
            <div className="list">
              {list.map((u, i) => (
                <div className="item" key={u.tg ?? i}>
                  <div className="ava" style={{ width: 36, height: 36, fontSize: 13 }}>{initials(u.name)}</div>
                  <div className="t"><b>{u.tg ? <Link href={`/odam/${u.tg}`}>{u.name || "—"}</Link> : u.name || "—"}</b>
                    <span>{[u.username && `@${u.username}`, u.tg && `ID ${u.tg}`].filter(Boolean).join(" · ") || "Telegram bog'lanmagan"}</span></div>
                  <div className="split">{u.side.map((s) => <SideChip key={s} side={s} />)}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
