// Vercel Cron o'rnini bosuvchi jadval. wrangler.jsonc triggers.crons va vercel.json bilan bir xil (tests/cf-crons.test.ts).
/** cron ifodasi (UTC) → GET yo'li. vercel.json dagi crons bilan bir xil. */
export const CRONS: Record<string, string> = {
  "0 1 * * *": "/api/cron/kurs",
  "0 3 * * *": "/api/cron/eslatma?slot=morning",
  "0 15 * * *": "/api/cron/eslatma?slot=evening",
  "0 7 * * *": "/api/cron/kanal",
  "0 8 * * *": "/api/cron/kanal",
  "30 15 * * *": "/api/cron/natija",
  "45 16 * * *": "/api/cron/natija",
  // 25.11 (D1 o'tishi): har daqiqalik tick Supabase pg_cron dan Worker ga; faqat DB=d1 da (cf-worker.ts), aks holda pg_cron bilan ikki marta yurardi
  "* * * * *": "/api/cron/tick",
};
/** vercel.json da yo'q (Vercel o'chgan) — faqat Cloudflare */
export const CF_ONLY = new Set(["* * * * *"]);
