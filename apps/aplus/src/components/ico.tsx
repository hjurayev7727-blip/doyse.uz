// Ikonka vazifasidagi emoji → SVG ikonka (egasi qarori 16.11, 2a; lucide to'plami). Matn ichidagi emoji o'zgarmaydi.
// Ro'yxatda yo'q emoji — o'zi qoladi (ma'lumotdan kelgan, masalan admin tanlagan yangilik belgisi).
import {
  AlarmClock, ArrowLeft, ArrowRight, Award, BookOpen, BookOpenText, Bot, Brain, Calendar, ChartColumn, Check, CircleCheck, Coins, Crown, Dices,
  Eye, FileText, Flame, FolderOpen, Frame, Gem, Gift, GraduationCap, Handshake, Headphones, Hourglass, IdCard, Landmark, Link, Lock, Mail, Map as MapIcon,
  Medal, Megaphone, Newspaper, Package, Palette, Play, RefreshCw, RotateCw, Scissors, Snowflake, Square, Star, Swords, Target, ThumbsUp, Timer,
  Settings, TriangleAlert, Trophy, Users, Video, X, Zap, type LucideIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  "🔒": Lock, "⚔️": Swords, "⚔": Swords, "👩‍🏫": GraduationCap, "👨‍🏫": GraduationCap, "🎓": GraduationCap, "🎨": Palette, "🪙": Coins, "🎁": Gift,
  "⭐": Star, "★": Star, "👑": Crown, "🗺️": MapIcon, "🗺": MapIcon, "🏆": Trophy, "🏅": Medal, "📊": ChartColumn, "🎯": Target, "📅": Calendar, "❌": X, "✖": X,
  "⚡": Zap, "🔁": RefreshCw, "↻": RotateCw, "📝": FileText, "←": ArrowLeft, "→": ArrowRight, "✓": Check, "✅": CircleCheck, "🤝": Handshake,
  "⏱": Timer, "⏱️": Timer, "📚": BookOpen, "📖": BookOpenText, "🎲": Dices, "⚠️": TriangleAlert, "💎": Gem, "🧠": Brain, "🔥": Flame, "👁": Eye,
  "🏟️": Landmark, "🗂": FolderOpen, "🗂️": FolderOpen, "✂️": Scissors, "🔗": Link, "📢": Megaphone, "📦": Package, "🤖": Bot, "🎧": Headphones,
  "👥": Users, "⏹": Square, "⏰": AlarmClock, "⏳": Hourglass, "👍": ThumbsUp, "🎬": Video, "📮": Mail, "▶️": Play, "▶": Play, "❄️": Snowflake,
  "🖼️": Frame, "🪪": IdCard, "📰": Newspaper, "🛂": Award, "⚙️": Settings,
};

/** Emoji o'rniga ikonka (o'lchami matnga mos: 1em) */
export function Ico({ e, size = "1em" }: { e: string; size?: number | string }) {
  const I = MAP[e.trim()];
  return I ? <I size={size} strokeWidth={2.2} aria-hidden style={{ display: "inline-block", verticalAlign: "-0.125em", flex: "none" }} /> : <>{e}</>;
}
