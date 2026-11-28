// Ba'zi muhitlarda uz-UZ oy nomlari yo'q («M11 28, Sat») — nomlar o'zimizda, Intl faqat raqamlarni beradi (Toshkent vaqti).
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const DAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

type Opts = { month: "long" | "short"; weekday?: "long"; year?: "numeric"; hour?: "2-digit"; minute?: "2-digit" };

export function uzDate(d: Date, o: Opts): string {
  // en-CA: yyyy-mm-dd, hamma muhitda bor
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const p = (t: Intl.DateTimeFormatPartTypes) => parts.find((x) => x.type === t)?.value ?? "";
  const y = Number(p("year")), m = Number(p("month")) - 1, day = Number(p("day"));
  const name = o.month === "short" ? MONTHS[m].slice(0, 3) : MONTHS[m];
  let s = `${day}-${name}`;
  if (o.year) s = `${y}-yil ${s}`;
  if (o.weekday) s = `${DAYS[new Date(Date.UTC(y, m, day)).getUTCDay()]}, ${s}`;
  if (o.hour) s += `, ${p("hour")}:${p("minute")}`;
  return s;
}
