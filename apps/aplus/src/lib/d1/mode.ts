// DB=d1|supabase bayrog'i (alohida fayl: proxy.ts kabi yengil joylar D1 klientini import qilmasin).
// Standart — supabase: bayroq qo'yilmasa jonli A+ xatti-harakati o'zgarmaydi.
export const dbMode = (): "d1" | "supabase" => (process.env.DB === "d1" ? "d1" : "supabase");
