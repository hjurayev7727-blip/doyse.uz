"use client";
// Yangi / tahrir e'lon (v6g, dizayn/v6g/17): tepada jonli ko'rinish; teg, tugma va amal (startapp), rang, karusel, auditoriya, vaqt.
import { useState } from "react";
import { saveAnnouncement } from "./actions";

export type AnnValues = {
  id?: number; title: string; body: string; tag: string; button_text: string; action: string; color: string;
  carousel: boolean; audience: string; starts_at: string; ends_at: string; status: string;
};
const TAGS = [["yangilik", "Yangilik"], ["musobaqa", "Musobaqa"], ["aksiya", "Aksiya"], ["hamkor", "Hamkor"]] as const;
const SW: Record<string, [string, string, string]> = {
  gold: ["#F5B400", "#D9921A", "#4A2C00"], blue: ["#706C62", "#373530", "#fff"], green: ["#12B76A", "#0A7F49", "#fff"],
  purple: ["#6D685E", "#4C4842", "#fff"], red: ["#E5394B", "#B02232", "#fff"], navy: ["#1C1B19", "#0B0A09", "#fff"],
};

export function AnnForm({ v, error }: { v: AnnValues; error?: string | null }) {
  const [title, setTitle] = useState(v.title);
  const [tag, setTag] = useState(v.tag);
  const [color, setColor] = useState(v.color);
  const [later, setLater] = useState(Boolean(v.starts_at));
  const [bg, edge, ink] = SW[color] ?? SW.gold;
  return (
    <form action={saveAnnouncement} className="A sec-admin" data-live>
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div className="prev" style={{ background: bg, color: ink, boxShadow: `inset 0 -5px 0 ${edge}` }} aria-live="polite">
        KO‘RINISH · {TAGS.find(([k]) => k === tag)?.[1].toUpperCase()}
        <b>{title || "Sarlavha"}</b>
      </div>
      {error && <p className="notice err" role="alert">{error}</p>}
      <div className="fld"><label htmlFor="a-t">Sarlavha</label>
        <input id="a-t" name="title" required minLength={3} maxLength={120} className="inp" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div className="fld"><label htmlFor="a-b">Matn</label>
        <textarea id="a-b" name="body" maxLength={600} className="inp ta" defaultValue={v.body} /></div>
      <div className="fld"><label>Teg</label>
        <div className="chips2">
          {TAGS.map(([k, l]) => (
            <label key={k}><input type="radio" name="tag" value={k} checked={tag === k} onChange={() => setTag(k)} /><span>{l}</span></label>
          ))}
        </div></div>
      <div className="row2">
        <div className="fld"><label htmlFor="a-bt">Tugma matni</label><input id="a-bt" name="button_text" maxLength={40} className="inp" defaultValue={v.button_text} placeholder="Qatnashaman" /></div>
        <div className="fld"><label htmlFor="a-ac">Amal</label><input id="a-ac" name="action" className="inp" defaultValue={v.action} placeholder="startapp=musobaqa" /></div>
      </div>
      <p className="-mt-1 mb-2.5 text-[.75rem] font-bold text-mute">Amal: ilova yo‘li (/app/…), shu bot Mini App’i (startapp=…) yoki hamkor (tg:doyse_uz_bot?startapp=…). Sayt havolasi emas.</p>
      <div className="fld"><label>Rang</label>
        <div className="sws">
          {Object.entries(SW).map(([k, [c]]) => (
            <label key={k} aria-label={k}><input type="radio" name="color" value={k} checked={color === k} onChange={() => setColor(k)} /><i style={{ background: c, display: "block" }} /></label>
          ))}
        </div></div>
      <label className="tgl">
        <span>Karuselda ko‘rsatish<small>Aks holda faqat lentada</small></span>
        <input type="checkbox" name="carousel" defaultChecked={v.carousel} />
        <span className="sw2" aria-hidden />
      </label>
      <div className="fld"><label>Auditoriya</label>
        <div className="chips2">
          {([["all", "Hammaga"], ["premium", "Premium"], ["free", "Bepul"]] as const).map(([k, l]) => (
            <label key={k}><input type="radio" name="audience" value={k} defaultChecked={v.audience === k} /><span>{l}</span></label>
          ))}
        </div></div>
      <div className="fld"><label>Vaqt</label>
        <div className="chips2">
          <label><input type="radio" name="when" checked={!later} onChange={() => setLater(false)} /><span>Hozir</span></label>
          <label><input type="radio" name="when" checked={later} onChange={() => setLater(true)} /><span>Belgilangan vaqt</span></label>
        </div>
        {later && (
          <div className="mt-2 grid gap-2">
            <input type="datetime-local" name="starts_at" className="inp" defaultValue={v.starts_at} aria-label="Boshlanish (Toshkent)" required />
            <input type="datetime-local" name="ends_at" className="inp" defaultValue={v.ends_at} aria-label="Tugash (ixtiyoriy)" />
          </div>
        )}
      </div>
      <div className="foot2">
        <button name="status" value="draft" className="btn blue" style={{ flex: 1 }}>Qoralama</button>
        <button name="status" value="active" className="btn acc" style={{ flex: 1.4, height: 52, fontSize: 16 }}>{later ? "Rejalashtirish" : "E’lon qilish"}</button>
      </div>
    </form>
  );
}
