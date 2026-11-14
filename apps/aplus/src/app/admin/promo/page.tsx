import type { Metadata } from "next";
import { requirePerm } from "@/lib/auth";
import { env } from "@/lib/env";
import { serverNow } from "@/lib/dates";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PageHead, RecordCard } from "../_ui/blocks";
import { RowMenu, SheetButton } from "../_ui/menu";
import { deletePromo, togglePromo } from "./actions";
import { PromoForm, type PromoValues } from "./form";

export const metadata: Metadata = { title: "Admin · Promo-kodlar" };

type Row = PromoValues & { used: number; created_at: string; promo_redemptions: { at: string; profiles: { full_name: string; telegram_username: string | null } | null }[] };
const SCOPE: Record<string, string> = { all: "Premium va Dars", premium: "Premium", dars: "Dars" };
const d = (s: string) => new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" });

/** Promo-kodlar: bepul Premium kunlari yoki chegirma; har kartada «…» — tahrir, kim ishlatgan, bot havolasi, o'chirish */
export default async function Promo() {
  await requirePerm("premium");
  const { data } = await createSupabaseAdmin().from("promo_codes")
    .select("code, kind, days, pct, scope, max_uses, used, expires_at, active, note, created_at, promo_redemptions(at, profiles(full_name, telegram_username))")
    .order("created_at", { ascending: false }).limit(60).returns<Row[]>();
  const now = new Date(serverNow()).toISOString();
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";

  return (
    <div className="space-y-4">
      <PageHead title="Promo-kodlar" sub="Bepul Premium kunlari yoki chegirma (%). Har kishi bir marta."
        action={<SheetButton label="+ Yangi" title="Yangi promo-kod" className="btn-gold shrink-0 px-3.5! py-2! text-sm!"><PromoForm /></SheetButton>} />
      {!data?.length && <p className="card text-center text-sm text-mute">Hali kod yo‘q — «+ Yangi» bosing.</p>}
      {(data ?? []).map((c) => {
        const dead = !c.active || (c.expires_at && c.expires_at < now) || (c.max_uses != null && c.used >= c.max_uses);
        const what = c.kind === "discount" ? `−${c.pct}% · ${SCOPE[c.scope] ?? c.scope}` : `+${c.days} kun Premium`;
        const link = `https://t.me/${bot}?startapp=p_${c.code}`;
        return (
          <RecordCard key={c.code} title={<span className="font-mono tracking-wider">{c.code}</span>}
            sub={`${what} · ${c.used}${c.max_uses ? ` / ${c.max_uses}` : ""} marta${c.expires_at ? ` · ${d(c.expires_at)} gacha` : ""}${c.note ? ` · ${c.note}` : ""}`}
            status={dead ? { label: c.active ? "Tugagan" : "O‘chirilgan", tone: "no" } : { label: "Faol", tone: "ok" }}
            actions={
              <div className="flex w-full items-center justify-between gap-2">
                <small className="truncate text-mute">t.me/{bot}?startapp=p_{c.code}</small>
                <RowMenu label={`${c.code}: amallar`} items={[
                  { label: "Tahrirlash", title: `${c.code} — tahrirlash`, sheet: <PromoForm values={c} /> },
                  {
                    label: `Kim ishlatgan (${c.used})`, title: `${c.code} — ishlatganlar`,
                    sheet: c.promo_redemptions.length ? (
                      <ul className="card divide-y divide-line p-0!">
                        {c.promo_redemptions.sort((a, b) => b.at.localeCompare(a.at)).map((r, i) => (
                          <li key={i} className="flex justify-between px-4 py-2.5 text-sm"><span>{r.profiles?.full_name ?? "—"}{r.profiles?.telegram_username && <small className="text-mute"> @{r.profiles.telegram_username}</small>}</span><small className="text-mute">{d(r.at)}</small></li>
                        ))}
                      </ul>
                    ) : <p className="text-sm text-mute">Hali hech kim ishlatmagan.</p>,
                  },
                  { label: "Mini App havolasini nusxalash", copy: link },
                  { label: "Kodni nusxalash", copy: c.code },
                  c.active ? { label: "O‘chirib qo‘yish", action: togglePromo, fields: { code: c.code, on: "0" } } : { label: "Yoqish", action: togglePromo, fields: { code: c.code, on: "1" } },
                  { label: c.used ? "O‘chirish (arxiv)" : "O‘chirish", action: deletePromo, fields: { code: c.code }, confirm: c.used ? "Kod ishlatilgan — o‘chirib qo‘yiladi, tarix saqlanadi. Davom etasizmi?" : "Kod butunlay o‘chiriladi. Rostdan ham?", danger: true },
                ]} />
              </div>
            } />
        );
      })}
    </div>
  );
}
