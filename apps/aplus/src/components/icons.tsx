// Emoji o'rniga yagona chiziqli ikonkalar (lucide) — nishonlar va reyting o'rinlari.
import { Award, BookOpen, CalendarCheck, CircleCheck, Flame, Gem, PenLine, Target, Trophy, type LucideIcon } from "lucide-react";

const BADGE_ICONS: Record<string, LucideIcon> = {
  first_test: Target,
  q_100: PenLine,
  q_500: BookOpen,
  streak_7: Flame,
  streak_30: Gem,
  daily_7: CalendarCheck,
  no_mistakes: CircleCheck,
  mock_a_plus: Trophy,
  contest_top3: Award,
};

export function BadgeIcon({ code, size = 22, className = "" }: { code: string; size?: number; className?: string }) {
  const Icon = BADGE_ICONS[code] ?? Award;
  return <Icon size={size} strokeWidth={1.7} className={className} aria-hidden />;
}

const RANK_STYLE = [
  "bg-gold-grad text-navy",
  "bg-[#dcdbd7] text-[#47443e]",
  "bg-[#e6c2a0] text-[#5c3a1c]",
];

/** Reytingdagi o'rin: top-3 — rangli doira (oltin/kumush/bronza), qolganlari — oddiy raqam */
export function RankMark({ rank }: { rank: number }) {
  if (rank > 3) return <span className="inline-block w-8 text-center font-bold tabular-nums text-mute">{rank}</span>;
  return (
    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[.8125rem] font-bold tabular-nums ${RANK_STYLE[rank - 1]}`}>
      {rank}
    </span>
  );
}
