// Profil (v8 2-bosqich): do'stlar (juft seriya yoqish, duel), taklif havolasi va tanga do'koni kartasi.
import Link from "next/link";
import { togglePair } from "@/app/app/v8-actions";
import type { Friend } from "@/lib/social";
import { ShareLink } from "./client";

const AV = ["#E9568C", "#3D9BE9", "#8A63D2", "#1FB5A8", "#FF8A1F", "#2FB866"];

export function FriendsCard({ friends, inviteUrl }: { friends: Friend[]; inviteUrl: string }) {
  return (
    <>
      <div className="h2" id="dostlar">Do‘stlar <small>{friends.length} ta</small></div>
      <div className="cd" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {!friends.length && <span className="sm">Do‘stingizga havola yuboring: u bosgach do‘st bo‘lasiz, juft seriya va duel ochiladi.</span>}
        {friends.map((f, i) => (
          <div key={f.id} className="row">
            <span className="av3" style={{ background: AV[i % AV.length] }}>{f.name.charAt(0)}</span>
            <span className="tx"><b>{f.name}</b><span className="sm">{f.pair ? `🔥 ${f.streak} kun juft seriya · bugun ${f.todayThem ? "✅" : "⏳"}` : `7 kunda ${f.answered7} savol`}</span></span>
            <form action={togglePair}>
              <input type="hidden" name="id" value={f.id} /><input type="hidden" name="on" value={f.pair ? "0" : "1"} />
              <button className="pill" aria-label={f.pair ? "Juft seriyani o‘chirish" : "Juft seriyani yoqish"}>{f.pair ? "🤝 juft" : "🤝 +"}</button>
            </form>
            <Link className="pill" href="/app/duel">⚔️</Link>
          </div>
        ))}
        <ShareLink url={inviteUrl} text="Keling, huquqdan birga tayyorlanamiz: juft seriya va duel 🤝" label="➕ Do‘st qo‘shish" />
      </div>
    </>
  );
}

export function ShopCard({ coins }: { coins: number | null }) {
  return (
    <Link className="cd row" href="/app/dokon">
      <span className="ic y" aria-hidden>🪙</span>
      <span className="tx"><b>Tanga do‘koni{coins != null ? ` · ${coins}` : ""}</b><span className="sm">muzlatgich · oltin ramka · qalpoq · sinov varianti</span></span>
      <span className="chev">›</span>
    </Link>
  );
}
