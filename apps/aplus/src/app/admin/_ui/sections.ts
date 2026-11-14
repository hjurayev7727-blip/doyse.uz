// Admin panel tuzilmasi (2026-10-07): Bugun · Pul · Odamlar · Kontent · Yana — rolga qarab ko'rinadi
export type AdminRole = "admin" | "teacher" | "author" | "reviewer";
export type AdminLink = { href: string; label: string; hint?: string; roles: AdminRole[]; perm?: "payments" | "groups" | "broadcast" | "premium" | "support"; badge?: "payments" | "requests" | "reports" };
export type AdminTab = { key: "bugun" | "pul" | "odamlar" | "kontent" | "yana"; href: string; label: string; roles: AdminRole[]; links: AdminLink[] };

const ALL: AdminRole[] = ["admin", "teacher", "author", "reviewer"];
const CONTENT: AdminRole[] = ["admin", "author", "reviewer"];

export const ADMIN_TABS: AdminTab[] = [
  { key: "bugun", href: "/admin", label: "Bugun", roles: ALL, links: [] },
  {
    key: "pul", href: "/admin/tolovlar", label: "Pul", roles: ["admin"], links: [
      { href: "/admin/tolovlar", label: "To‘lovlar", hint: "Cheklarni tasdiqlash, qaytarish, tarix", roles: ["admin"], perm: "payments", badge: "payments" },
      { href: "/admin/tariflar", label: "Tariflar", hint: "Premium va Dars narxlari, tartib, chegirma", roles: ["admin"] },
      { href: "/admin/sozlamalar", label: "Rekvizitlar", hint: "Karta, Payme", roles: ["admin"] },
      { href: "/admin/promo", label: "Promo-kodlar", hint: "Bepul Premium kunlari kodlari", roles: ["admin"], perm: "premium" },
      { href: "/admin/ulush", label: "Ustozlar ulushi", hint: "Oyma-oy hisob: guruh to‘lovlari × foiz", roles: ["admin"] },
    ],
  },
  {
    key: "odamlar", href: "/admin/odamlar", label: "Odamlar", roles: ["admin", "teacher"], links: [
      { href: "/admin/sorovlar", label: "Dars so‘rovlari", hint: "Guruhga yozilish: chek, tarif, tasdiq", roles: ["admin", "teacher"], perm: "payments", badge: "requests" },
      { href: "/admin/foydalanuvchilar", label: "Foydalanuvchilar", hint: "Profil, Premium, guruh, blok, xabar", roles: ["admin"], perm: "premium" },
      { href: "/admin/guruhlar", label: "Guruhlar", hint: "Yangi guruh, ustoz, a’zolar, tarif, Telegram", roles: ["admin", "teacher"], perm: "groups" },
      { href: "/admin/xodimlar", label: "Xodimlar va huquqlar", hint: "Rol, qo‘shimcha huquq, ustoz ulushi", roles: ["admin"] },
    ],
  },
  {
    key: "kontent", href: "/admin/kontent", label: "Kontent", roles: CONTENT, links: [
      { href: "/admin/shikoyatlar", label: "Shikoyatlar", hint: "Savoldagi xatolar haqida xabarlar", roles: CONTENT, badge: "reports" },
      { href: "/app/kontent", label: "Savollar", hint: "Savol bazasi, tahrir, generator", roles: CONTENT },
      { href: "/admin/manbalar", label: "Manbalar va hamkorlar", hint: "Taklif havolalari, hamkor ulushi", roles: ["admin"] },
    ],
  },
  {
    key: "yana", href: "/admin/yana", label: "Yana", roles: ["admin"], links: [
      { href: "/admin/lidlar", label: "Lidlar", hint: "Operatorga kelgan so‘rovlar: AI xulosa, issiq/sovuq, javobni tasdiqlash", roles: ["admin"], perm: "support" },
      { href: "/admin/yordam", label: "Yordam suhbatlari", hint: "AI yordamchi va operatorga yozilganlar (bot va ilova)", roles: ["admin"], perm: "support" },
      { href: "/admin/xabar", label: "Ommaviy xabar", hint: "Botdan hammaga yoki segmentga", roles: ["admin"], perm: "broadcast" },
      { href: "/admin/elonlar", label: "E’lonlar", hint: "A+ tabidagi karusel va «Yangiliklar» lentasi", roles: ["admin"] },
      { href: "/admin/musobaqalar", label: "Musobaqalar", hint: "Yaratish, tahrir, bekor qilish, sovrin", roles: ["admin"] },
      { href: "/admin/bot-matnlar", label: "Bot matnlari", hint: "Salom va kunlik eslatmalar", roles: ["admin"] },
      { href: "/admin/vazifalar", label: "Guruh vazifalari", hint: "Botga yuborilgan yozma javoblar, guruh quizi natijalari", roles: ["admin"] },
      { href: "/admin/jurnal", label: "Faollik jurnali", hint: "Kim nimani tasdiqladi yoki rad etdi", roles: ["admin"] },
      { href: "/admin/sozlamalar", label: "Rekvizitlar", hint: "Karta, Payme", roles: ["admin"] },
    ],
  },
];

/** Rol va qo'shimcha huquqlar bo'yicha ko'rinadigan bo'limlar */
export function tabsFor(role: string, perms: string[] = []): AdminTab[] {
  const ok = (l: AdminLink) => l.roles.includes(role as AdminRole) || (l.perm != null && perms.includes(l.perm));
  return ADMIN_TABS
    .map((t) => ({ ...t, links: t.links.filter(ok) }))
    .filter((t) => t.key === "bugun" || t.links.length > 0)
    // «Pul» — to'g'ridan sahifa: huquq bo'lmasa birinchi ko'rinadigan bo'limga
    .map((t) => (t.key === "pul" && !t.links.some((l) => l.href === t.href) ? { ...t, href: t.links[0].href } : t));
}

/** Admin paneliga kirish: admin, muallif, ekspert yoki kamida bitta huquq. Ustoz — o'z rejimida (/ustoz), admin panelga kirmaydi */
export function isStaff(role: string, perms: string[] = []) {
  return ["admin", "author", "reviewer"].includes(role) || perms.length > 0;
}

/** Joriy yo'l qaysi tabga tegishli */
export function tabOf(path: string): AdminTab["key"] {
  if (path === "/admin") return "bugun";
  for (const t of ADMIN_TABS) if (t.key !== "bugun" && (path === t.href || t.links.some((l) => l.href.startsWith("/admin/") && path.startsWith(l.href)))) return t.key;
  return "yana";
}
