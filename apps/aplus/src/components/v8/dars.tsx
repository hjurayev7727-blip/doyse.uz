// Dars tabi (v8, 16.11 prototip): virtual sinf xonasi, uy vazifasi konvertlari, guruh poygasi, kurs afishasi va
// hali bazasi yo'q bloklar (davomat pasporti, dars yozuvlari, ustozga savol) — «tez kunda».
import Link from "next/link";
import { startAssignment } from "@/app/app/mashq/actions";

const AV = ["#E9568C", "#3D9BE9", "#8A63D2", "#1FB5A8", "#FF8A1F", "#2FB866", "#C22E24", "#6A45AE", "#14897F"];
const ini = (n: string) => n.trim().split(/\s+/).map((w) => w.charAt(0)).join("").slice(0, 2).toUpperCase() || "?";

/** Sinf xonasi: doskada bugungi mavzu, partalarda guruhdoshlar (haftalik reytingdagilar), siz — sariq */
export function Classroom({ group, board, sub, mates, meId, live }: {
  group: string; board: string; sub: string; mates: { userId: string; name: string }[]; meId: string; live?: boolean;
}) {
  const seats = Array.from({ length: 12 }, (_, i) => mates[i] ?? null);
  return (
    <div className={`room${live ? " on" : ""}`}>
      {live && <span className="onair">● JONLI</span>}
      <div className="board"><small>{group}</small><b>{board}</b><small>{sub}</small></div>
      <div className="teacher"><span aria-hidden>👩‍🏫</span><span>Ustoz bilan dars</span><span className="sm" style={{ marginLeft: "auto" }}>{mates.length} talaba</span></div>
      <div className="desks" aria-label="Guruhdoshlar">
        {seats.map((m, i) => (
          <span key={i} className="desk">
            <i className={m ? "" : "em"} style={m ? { background: m.userId === meId ? "#F5B400" : AV[i % AV.length], color: m.userId === meId ? "#1B1A17" : undefined } : undefined}>
              {m ? (m.userId === meId ? "Siz" : ini(m.name)) : ""}
            </i>
            <u />
          </span>
        ))}
      </div>
    </div>
  );
}

export type Envelope = { id: number; title: string; sub: string; deadline: string | null; done: boolean };

/** Uy vazifalari — konvertlar: muhrli, muddat taymeri; bajarilgani «QABUL» muhri bilan */
export function Envelopes({ items }: { items: Envelope[] }) {
  if (!items.length) return null;
  return (
    <>
      <div className="h2">Uy vazifalari <small>ustoz topshiriqlari</small></div>
      <div className="envs">
        {items.map((e) => (
          <form key={e.id} action={startAssignment}>
            <input type="hidden" name="id" value={e.id} />
            <button className="env" disabled={e.done} aria-label={`${e.title}${e.done ? " — bajarildi" : ""}`}>
              <span className="seal2" aria-hidden>A+</span>
              {e.done && <span className="stmp">QABUL</span>}
              <span className="in2">
                <span className="ic y" aria-hidden>📝</span>
                <span className="tx" style={{ flex: 1, minWidth: 0 }}><b>{e.title}</b><span className="sm">{e.sub}</span></span>
                {!e.done && e.deadline && <span className="dl">⏳ {e.deadline}</span>}
              </span>
            </button>
          </form>
        ))}
      </div>
    </>
  );
}

/** Guruh poygasi: haftalik ochko bo'yicha yo'lakchalar */
export function Race({ rows, meId }: { rows: { userId: string; name: string; total: number }[]; meId: string }) {
  if (!rows.length) return null;
  const top = Math.max(1, ...rows.map((r) => r.total));
  const shown = rows.slice(0, 5);
  const me = rows.findIndex((r) => r.userId === meId);
  if (me >= 5) shown.push(rows[me]);
  return (
    <>
      <div className="h2">Guruh poygasi <small>shu hafta · ball</small></div>
      <Link href="/app/dars/hafta" className="race" aria-label="Guruh reytingi">
        {shown.map((r, i) => (
          <div key={r.userId} className={`lane${r.userId === meId ? " my" : ""}`}>
            <span className="rn" style={{ left: `${8 + (r.total / top) * 70}%` }}>
              <i style={{ background: r.userId === meId ? "#F5B400" : AV[i % AV.length], color: r.userId === meId ? "#1B1A17" : undefined }}>{r.userId === meId ? "S" : ini(r.name)}</i>
              <b>{r.userId === meId ? "Siz" : r.name.split(" ")[0]} · {Number.isInteger(r.total) ? r.total : r.total.toFixed(1)}</b>
            </span>
          </div>
        ))}
      </Link>
    </>
  );
}

/** Hali bazasi yo'q bloklar (2-bosqich) */
export function DarsSoon() {
  return (
    <div className="two">
      <div className="cd mini is-soon"><span className="ic n" aria-hidden>🛂</span><b>Davomat pasporti</b><span className="soon">tez kunda</span></div>
      <div className="cd mini is-soon"><span className="ic n" aria-hidden>🎬</span><b>Dars yozuvlari</b><span className="soon">tez kunda</span></div>
      <div className="cd mini is-soon" style={{ gridColumn: "1 / -1" }}><span className="ic n" aria-hidden>📮</span><b>Ustozga savol qutisi</b><span className="sm">Hozircha savolni Telegram guruhda yozing</span><span className="soon">tez kunda</span></div>
    </div>
  );
}

/** Guruhsiz: kurs afishasi */
export function CoursePoster() {
  return (
    <div className="P" data-lg="off">
      <div className="poster2">
        <span className="big3" aria-hidden>🎓</span>
        <span className="k">KURS · ONLAYN · USTOZ BILAN</span>
        <h4>A+ LEADER</h4>
        <span style={{ fontWeight: 800 }}>Imtihongacha ustoz bilan — har kuni reja asosida</span>
        <span className="sm" style={{ color: "#D8CFF5" }}>Har kuni dars, kunlik vazifa, jonli quiz, har juma sertifikat testi</span>
      </div>
      <div className="cd row is-soon"><span className="ic r" aria-hidden>▶️</span><span className="tx"><b>Bepul sinov darsi</b><span className="sm">yozuvdan namuna</span></span><span className="soon">tez kunda</span></div>
    </div>
  );
}

/** Davomat pasporti: guruhning so'nggi jonli quizlari — savollarning kamida yarmiga javob berilsa shtamp (avtomatik) */
export function Passport({ group, days }: { group: string; days: { day: string; ok: boolean }[] }) {
  const slots = Array.from({ length: 10 }, (_, i) => days.slice(-10)[i] ?? null);
  const got = days.slice(-10).filter((d) => d.ok).length;
  const COLS = ["#F0483C", "#2FB866", "#E8C46A", "#3D9BE9", "#E9568C"];
  return (
    <>
      <div className="h2">Davomat pasporti <small>{got}/10 · jonli quizdan</small></div>
      <div className="pass">
        <span className="k">{group} · davomat pasporti</span>
        <div className="slots">
          {slots.map((s, i) => s?.ok
            ? <span key={i} className="slot on" style={{ color: COLS[i % 5], borderColor: COLS[i % 5], transform: `rotate(${((i * 37) % 24) - 12}deg)` }}>✓<br />{s.day}</span>
            : <span key={i} className="slot">{s ? `✕ ${s.day}` : i === 9 ? "🏅" : i + 1}</span>)}
        </div>
        <span className="sm" style={{ color: "#C9D3E0" }}>{days.length ? "Jonli quizda savollarning yarmiga javob bersangiz — shtamp." : "Birinchi jonli quizdan keyin shtamplar shu yerda chiqadi."}</span>
      </div>
    </>
  );
}

/** Dars materiallari (kinoteka): o'tgan dars kunlari — mavzu va materiallar soni */
export function Kinoteka({ items }: { items: { day: string; title: string; n: number }[] }) {
  if (!items.length) return null;
  const G = ["#2477BD,#3D9BE9", "#C22E24,#F0483C", "#BE3A6C,#E9568C", "#14897F,#1FB5A8", "#6A45AE,#8A63D2"];
  return (
    <>
      <div className="h2">Dars materiallari <small>o‘tgan kunlar</small></div>
      <div className="films">
        {items.slice(0, 8).map((m, i) => (
          <Link key={m.day} className="film" href="/app/dars/kunlar">
            <span className="th" style={{ background: `linear-gradient(135deg,${G[i % G.length]})` }}>📘<em>{m.day}</em></span>
            <b>{m.title}</b><span className="sm">{m.n ? `${m.n} ta material` : "topshiriqlar"}</span>
          </Link>
        ))}
      </div>
    </>
  );
}

export type AskedQ = { id: number; name: string; body: string; answered: boolean; votes: number; mine: boolean; voted: boolean };

/** Ustozga savol qutisi: savollar guruhning haftalik ovozli javobiga tushadi (care_questions); «menda ham» 👍 */
export function QuestionBox({ items, ask, vote, note }: { items: AskedQ[]; ask: (fd: FormData) => Promise<void>; vote: (fd: FormData) => Promise<void>; note?: string | null }) {
  return (
    <>
      <div className="h2" id="savol">Ustozga savol <small>haftalik ovozli javobda</small></div>
      <div className="cd" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {note && <p className="notice ok" role="status" style={{ margin: 0 }}>{note}</p>}
        <form action={ask} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <textarea name="body" required minLength={5} maxLength={800} placeholder="Savolingizni yozing…" aria-label="Ustozga savol"
            style={{ font: "inherit", fontWeight: 700, fontSize: 14, minHeight: 62, borderRadius: 14, border: "1.5px solid var(--p-line)", background: "var(--p-bg)", padding: "9px 10px", color: "var(--p-ink)" }} />
          <div className="row"><label className="sm" style={{ flex: 1, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" name="anon" value="1" /> Anonim yuborish</label>
            <button className="pbtn yl sm2" style={{ width: "auto" }}>Yuborish</button></div>
        </form>
        {items.map((q) => (
          <div key={q.id} className="row" style={{ alignItems: "flex-start", borderTop: "1px solid var(--p-line)", paddingTop: 8, flexShrink: 0 }}>
            <form action={vote}><input type="hidden" name="id" value={q.id} />
              <button className="pill" aria-pressed={q.voted} aria-label="Menda ham shu savol" disabled={q.mine}>👍 {q.votes}</button></form>
            <span className="tx"><b style={{ fontSize: 13.5 }}>{q.body}</b><span className="sm">{q.mine ? "Siz" : q.name}{q.answered ? " · ✅ ustoz javob berdi" : " · javob kutilmoqda"}</span></span>
          </div>
        ))}
      </div>
    </>
  );
}
