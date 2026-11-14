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
};
