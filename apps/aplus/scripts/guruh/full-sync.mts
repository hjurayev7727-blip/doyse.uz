// Boshlang'ich sinxron: platformadagi hamma Telegram hisoblarini guruhda tekshiradi (TG'dagilar → platforma guruhiga),
// platforma a'zosi TG'da bo'lmasa — shaxsiy havola. npx tsx --conditions=react-server scripts/guruh/full-sync.mts <group_id>
process.loadEnvFile(".env.local");
const { fullSync } = await import("../../src/lib/guruh.ts");
console.log(await fullSync(Number(process.argv[2] ?? 1), true));
