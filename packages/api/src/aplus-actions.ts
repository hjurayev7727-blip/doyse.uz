// DOYSE Worker → A+ `/api/doyse` kanali: ruxsat etilgan amallar va uzatiladigan maydonlar.
// Bu faylda zod yo'q — Worker to'plamiga faqat shu ro'yxatlar kiradi (hajm limiti 3 MB).
// Yangi amal: avval shu yerga, keyin A+ route'iga (apps/aplus/src/app/api/doyse) va DOYSE sahifasiga.
export const APLUS_ACTIONS = [
  "home", "mock.start", "blitz.start", "daily.start", "attempt", "mock.save", "mock.finish", "answer", "finish", "groups.open",
  "dars.home", "dars.notes", "dars.material", "dars.read", "dars.start", "dars.join", "dars.payme", "dars.teacher",
  "dars.extra", "dars.quiz", "dars.tg", "dars.ext", "dars.ask", "dars.vote", "dars.remind", "dars.request", "dars.tempo",
  "mashq.home", "mashq.start", "smart.start", "review.start", "rating", "league", "contests", "contest.start", "contest.save", "contest.finish", "results", "premium",
  "diag.start", "mock.random", "contest.seen", "ai.explain", "ai.regrade", "report", "premium.payme", "promo", "game.set", "game.done",
] as const;

// 20.11: APLUS_RO=1 (sinov, A+ prod bazasiga ulangan) — faqat shu amallar o'tadi; start/save/finish/answer/join/payme/report/promo/ai.* va boshqa yozuvchilar bloklanadi
export const APLUS_RO_OK = ["home", "dars.home", "dars.notes", "dars.material", "dars.read", "dars.extra", "dars.quiz", "mashq.home", "rating", "league", "contests", "results"] as const;

export const APLUS_FORWARD_KEYS = [
  "variant", "id", "attempt", "q", "response", "ms", "group", "option", "full_name", "phone", "data", "slug", "period", "question", "message", "plan", "code", "back", "answers", "body", "anon", "tempo",
] as const;
