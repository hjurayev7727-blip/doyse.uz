// Admin «E'lonlar» ro'yxati (v6g, dizayn/v6g/16): holat filtri, rang chizig'i, teg/auditoriya/joy, ko'rish va bosish ulushi.
import Link from "next/link";
import { Ill } from "@/components/v6/ui";
import { COLORS, TAG_LABEL, type NewsColor, type NewsTag } from "@/lib/news";
import { deleteAnnouncement, setAnnouncementStatus } from "./actions";

export type AnnRow = {
  id: number; title: string; tag: NewsTag; color: NewsColor; carousel: boolean; audience: "all" | "premium" | "free";
  status: "draft" | "active" | "archived"; starts_at: string; ends_at: string | null; views: number; clicks: number; updated_at: string;
};
export type AnnFilter = "all" | "faol" | "rejada" | "qoralama";
const AUD = { all: "Hammaga", premium: "Premium", free: "Bepul" } as const;
const when = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });

export function stateOf(r: AnnRow, now: number): Exclude<AnnFilter, "all"> | "arxiv" {
  if (r.status === "archived" || (r.ends_at && Date.parse(r.ends_at) <= now)) return "arxiv";
  if (r.status === "draft") return "qoralama";
  return Date.parse(r.starts_at) > now ? "rejada" : "faol";
}

export function AnnList({ rows, filter, now, note }: { rows: AnnRow[]; filter: AnnFilter; now: number; note?: string | null }) {
  const st = rows.map((r) => ({ r, s: stateOf(r, now) }));
  const count = (f: AnnFilter) => (f === "all" ? st.length : st.filter((x) => x.s === f).length);
  const shown = filter === "all" ? st : st.filter((x) => x.s === filter);
  return (
    <div className="A sec-admin" data-live>
      <div className="body enter">
        <div className="sh2">
          <Ill id="il-mega" />
          <h3>E’lonlar<small>A+ tabidagi karusel va lenta</small></h3>
          <Link href="/admin/elonlar/tahrir" className="chip" style={{ marginLeft: "auto", fontSize: 14, background: "var(--acc)", color: "var(--acc-ink)", borderColor: "var(--acc)" }}>+ Yangi</Link>
        </div>
        {note && <p className="notice err" role="alert">{note}</p>}
        <nav className="seg" aria-label="Holat">
          {([["all", "Hammasi"], ["faol", "Faol"], ["rejada", "Rejada"], ["qoralama", "Qoralama"]] as const).map(([k, l]) => (
            <Link key={k} href={k === "all" ? "/admin/elonlar" : `/admin/elonlar?holat=${k}`} className={filter === k ? "on" : ""} aria-current={filter === k ? "page" : undefined}>
              {l}<em>{count(k)}</em>
            </Link>
          ))}
        </nav>
        {!shown.length && <p className="card text-center text-sm font-bold text-mute">Bu yerda hali e’lon yo‘q — «+ Yangi» bosing.</p>}
        {shown.map(({ r, s }) => (
          <div key={r.id} className="ann">
            <span className="sw" style={{ background: COLORS[r.color] }} />
            <div className="min-w-0 flex-1">
              <b>{r.title}</b>
              <div className="meta3">
                <span>{TAG_LABEL[r.tag]}</span><span>{AUD[r.audience]}</span>
                {s === "faol" && <span className="st-on">{r.carousel ? "Karuselda" : "Lentada"}</span>}
                {s === "rejada" && <span className="st-pl">{when(r.starts_at)}</span>}
                {s === "qoralama" && <span className="st-dr">Qoralama</span>}
                {s === "arxiv" && <span className="st-dr">Arxiv</span>}
              </div>
              <small>
                {s === "faol" || s === "arxiv" ? `${r.views.toLocaleString("ru-RU").replace(/ /g, " ")} ko‘rish · ${r.views ? Math.round((r.clicks / r.views) * 100) : 0}% bosish`
                  : s === "rejada" ? "Rejalashtirilgan" : `Tahrirlangan: ${when(r.updated_at)}`}
              </small>
              <details>
                <summary className="dots3" aria-label="Amallar">•••</summary>
                <div className="menu">
                  <Link href={`/admin/elonlar/tahrir?id=${r.id}`} className="rounded-[10px] border-2 border-b-[3px] border-line px-2.5 py-1 text-xs font-extrabold">Tahrirlash</Link>
                  <form action={setAnnouncementStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value={r.status === "active" ? "archived" : "active"} />
                    <button>{r.status === "active" ? "Arxivga" : "E’lon qilish"}</button>
                  </form>
                  <form action={deleteAnnouncement}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="del">O‘chirish</button>
                  </form>
                </div>
              </details>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
