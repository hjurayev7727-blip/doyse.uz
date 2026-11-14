import { TelegramId } from "@doyse/api";
import { notFound } from "next/navigation";
import { userByTg } from "@/lib/data.ts";
import { SideBlock, day, som } from "../../ui.tsx";

export default async function User({ params }: { params: Promise<{ tg: string }> }) {
  const tg = TelegramId.safeParse(Number((await params).tg));
  if (!tg.success) notFound();
  const { doyse, aplus } = await userByTg(tg.data);
  const name = (doyse.ok && doyse.data?.name) || (aplus.ok && aplus.data?.name) || "Foydalanuvchi";
  return (
    <>
      <h1>{name}</h1>
      <p className="sub">Telegram ID: {tg.data}</p>
      <div className="two">
        <SideBlock title="holati" tag="doyse" s={doyse}>
          {(u) => !u ? <p className="sub">DOYSE da yo&apos;q.</p> : (
            <div className="card">
              <dl>
                <dt>Username</dt><dd>{u.username ? `@${u.username}` : "—"}</dd>
                <dt>Rol</dt><dd>{u.rol ?? "—"}</dd>
                <dt>Tarif</dt><dd className={u.tarif === "bepul" ? "" : "ok"}>{u.tarif}{u.premium_until && ` · ${day(u.premium_until)} gacha`}</dd>
                <dt>Ro&apos;yxatdan</dt><dd>{day(u.created_at)}</dd>
                <dt>Oxirgi faollik</dt><dd>{day(u.last_seen)}</dd>
                <dt>Guruhlar</dt><dd>{u.groups.map((g) => `${g.name} (${day(g.paid_until)})`).join(", ") || "—"}</dd>
              </dl>
              <Pays rows={u.payments.map((p) => ({ ...p, id: String(p.id), provider: "" }))} />
            </div>
          )}
        </SideBlock>
        <SideBlock title="holati" tag="aplus" s={aplus}>
          {(u) => !u ? <p className="sub">A+ da yo&apos;q.</p> : (
            <div className="card">
              <dl>
                <dt>Username</dt><dd>{u.username ? `@${u.username}` : "—"}</dd>
                <dt>Rol</dt><dd>{u.role}{u.blocked && <span className="no"> · bloklangan</span>}</dd>
                <dt>Premium</dt><dd className={u.premium_until ? "ok" : ""}>{u.premium_until ? `${day(u.premium_until)} gacha` : "yo'q"}</dd>
                <dt>Ro&apos;yxatdan</dt><dd>{day(u.created_at)}</dd>
                <dt>Guruhlar</dt><dd>{u.groups.map((g) => `${g.name} (${day(g.paid_until)})`).join(", ") || "—"}</dd>
              </dl>
              <Pays rows={u.payments} />
            </div>
          )}
        </SideBlock>
      </div>
    </>
  );
}

function Pays({ rows }: { rows: { id: string; amount_uzs: number; status: string; provider: string; created_at: string | null }[] }) {
  if (!rows.length) return <p className="sub" style={{ marginTop: 14 }}>To&apos;lov yo&apos;q.</p>;
  return (
    <table style={{ marginTop: 14 }}>
      <thead><tr><th>Sana</th><th>Summa</th><th>Holat</th></tr></thead>
      <tbody>
        {rows.map((p) => (
          <tr key={p.id}><td>{day(p.created_at)}</td><td>{som(p.amount_uzs)}</td><td className={p.status === "paid" ? "ok" : p.status === "pending" ? "" : "no"}>{p.status}{p.provider && ` · ${p.provider}`}</td></tr>
        ))}
      </tbody>
    </table>
  );
}
