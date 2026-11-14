// 09.10 (o'sish v2, poll #5): natija lahzasida do'st taklifi — bonus aniq yozilgan karta + ulashish (referal havola bilan).
import { Gift } from "lucide-react";
import { ShareButton } from "./share-button";
import type { ShareKind } from "@/app/app/share-actions";

export function RefNudge({ kind, refId, label }: { kind: ShareKind; refId?: string | number; label: string }) {
  return (
    <section className="card space-y-3 border-gold/50">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold-soft text-gold-text"><Gift size={20} aria-hidden /></span>
        <div>
          <p className="font-bold">Do‘stingizni chaqiring — ikkalangizga foyda</p>
          <p className="mt-0.5 text-sm text-mute">Do‘stingiz Premium’ga −30% oladi. U 10 ta savol yechsa — sizga +3 kun, Premium olsa — ikkalangizga +7 kun.</p>
        </div>
      </div>
      <ShareButton kind={kind} refId={refId} label={label} className="btn-gold w-full" />
    </section>
  );
}
