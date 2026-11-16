// «Mening loyihalarim» (yagona tizim, 04.11 B varianti): Profil ID va boshqa loyihalar kartochkasi uchun sof mantiq.
// Ma'lumot bazadagi public.person_projects(uuid) dan keladi (EKOTIZIM/migratsiya/merge-template.sql, 4c).
export type AppCode = "aplus" | "ilmiy" | "doyse";
export type HubApp = { app: AppCode; premium: boolean; until: string | null };
export type Projects = { profile_no: number | null; apps: HubApp[] };

export const PROJECTS: { app: AppCode; title: string; sub: string; icon: string; bot: string }[] = [
  { app: "aplus", title: "DOYSE · A+", sub: "Sertifikat testlari", icon: "A+", bot: "aplushuquq_bot" },
  { app: "ilmiy", title: "Ilmiy agent", sub: "Maqola · dissertatsiya", icon: "IA", bot: "ilmiyagentbot" },
  { app: "doyse", title: "DOYSE", sub: "Jinoyat huquqi seminarlari", icon: "D", bot: "doyse_uz_bot" },
];

/** Ilovalarda ko'rinadigan Profil ID: 1283 → HJ-001283 */
export const profileCode = (no: number) => `HJ-${String(no).padStart(6, "0")}`;

export type ProjectRow = (typeof PROJECTS)[number] & { status: "here" | "premium" | "joined" | "open"; note: string; url: string | null };

const fmt = (iso: string) => new Date(iso).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" });

/** Joriy ilova birinchi, keyin qolganlari; joriydan boshqasiga Mini App havolasi (startapp=src_<joriy>) */
export function projectRows(p: Projects, here: AppCode): ProjectRow[] {
  const by = new Map(p.apps.map((a) => [a.app, a]));
  return [...PROJECTS].sort((a, b) => Number(b.app === here) - Number(a.app === here)).map((x) => {
    const m = by.get(x.app);
    const status = m?.premium ? "premium" : x.app === here ? "here" : m ? "joined" : "open";
    const note = m?.premium ? (m.until ? `Premium ${fmt(m.until)}gacha` : "Premium") : x.app === here ? "Siz shu yerdasiz" : m ? "Ulangan" : "Hali kirmagansiz";
    return { ...x, status, note, url: x.app === here ? null : `https://t.me/${x.bot}?startapp=src_${here}` };
  });
}
