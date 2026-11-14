// Lokal ko'rinish uchun soxta ma'lumot (ADMIN_MOCK=1, faqat production bo'lmagan rejim).
import type { AplusOverview, AplusUserHit, AplusUserStatus, DoyseOverview, DoyseUserHit, DoyseUserStatus, UserQuery } from "@doyse/api";

export const doyseOverview: DoyseOverview = { users_total: 18_432, users_new_today: 57, premium_active: 1_204, payments_month_uzs: 41_250_000, payments_month_n: 312, groups_active: 23 };
export const aplusOverview: AplusOverview = { users_total: 9_871, new_today: 31, premium_active: 2_140, rev_month: 96_400_000, rev_month_n: 418, active_today: 1_366, groups_active: 17 };

const people = [
  { tg: 1912830573, name: "Sardor Karimov", username: "sardor_k" },
  { tg: 700100200, name: "Madina Yusupova", username: "madina_y" },
  { tg: 650400300, name: "Sardorbek Aliyev", username: null },
];

const hit = (q: UserQuery) => people.filter((p) => ("tg" in q ? p.tg === q.tg : `${p.name} ${p.username ?? ""}`.toLowerCase().includes(q.name.toLowerCase())));
export const doyseSearch = (q: UserQuery): DoyseUserHit[] => hit(q);
export const aplusSearch = (q: UserQuery): AplusUserHit[] => hit(q).filter((p) => p.tg !== 650400300).map((p, i) => ({ id: `0b9c1a2e-3d4f-4a5b-8c6d-7e8f9a0b1c2${i}`, ...p }));

export function doyseUser(tg: number): DoyseUserStatus | null {
  const p = people.find((x) => x.tg === tg);
  return !p ? null : { ...p, rol: "abituriyent", tarif: "premium", premium_until: "2026-12-31", created_at: "2026-03-14", last_seen: "2026-11-14",
    groups: [{ id: 4, name: "LEADER — DHN", paid_until: "2026-12-23" }],
    payments: [{ id: 981, amount_uzs: 99_000, status: "paid", created_at: "2026-11-01" }, { id: 702, amount_uzs: 99_000, status: "paid", created_at: "2026-10-01" }] };
}

export function aplusUser(tg: number): AplusUserStatus | null {
  const p = aplusSearch({ tg })[0];
  return p ? { ...p, role: "student", blocked: false, created_at: "2026-05-02", premium_until: "2027-01-15",
    groups: [{ id: 12, name: "Huquq 11-sinf", paid_until: "2026-12-05" }],
    payments: [{ id: "a1f0c2d4-0000-4000-8000-000000000001", amount_uzs: 149_000, status: "paid", provider: "payme", created_at: "2026-10-15" }, { id: "a1f0c2d4-0000-4000-8000-000000000002", amount_uzs: 149_000, status: "pending", provider: "manual", created_at: "2026-11-13" }] } : null;
}
