// Faqat ishlab chiqish uchun: Tayyorlov oynasi — bepul va Premium holatda
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/app-nav";
import { SectionTitle } from "@/components/ui";
import { PrepList, SmartHero, type PrepState } from "@/app/app/mashq/prep-list";
import { DevHeader } from "../header";
import { ScriptSwitch } from "@/components/script-switch";

const STATES: Record<string, PrepState> = {
  bepul: { diagnosticDone: true, reviewDue: 12, dailyResult: "7/10", blitzLeft: 1 },
  premium: { diagnosticDone: true, reviewDue: 8, dailyResult: null, blitzLeft: null },
};
const SKILLS = [["Mahalliy hokimiyat", 17, 41, 1], ["Sud hokimiyati", 24, 55, 2], ["Konstitutsiya asoslari", 31, 74, 3], ["Fuqarolik huquqi", 12, 67, 2]] as const;

export default async function DevPrep({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const s = STATES[typeof sp.holat === "string" && sp.holat in STATES ? sp.holat : "bepul"];
  return (
    <div className="min-h-dvh bg-bg pb-28">
      <DevHeader cyr={sp.yozuv === "kirill"} />
      <main className="space-y-4 p-4">
        <SmartHero weak={{ title: "Mahalliy hokimiyat", pct: 41 }} used={14} target={20} />
        <PrepList s={s} />
        <section className="pt-3">
          <SectionTitle>Mavzular bo&apos;yicha darajangiz</SectionTitle>
          <ul className="card divide-y divide-line p-0!">
            {SKILLS.map(([t, n, acc, lvl]) => (
              <li key={t} className="flex items-center gap-4 px-5 py-3">
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{t}</span><span className="text-xs text-mute">{n} ta javob · {acc}% to&apos;g&apos;ri</span></span>
                <span className="flex gap-1">{[1, 2, 3].map((l) => <span key={l} className={`h-2 w-6 rounded-full ${l <= lvl ? "bg-gold" : "bg-line"}`} />)}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <BottomNav activePath="/app/mashq" />
      <ScriptSwitch script={sp.yozuv === "kirill" ? "cyrillic" : "latin"} />
    </div>
  );
}
