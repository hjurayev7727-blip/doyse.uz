# Kalitlar ro'yxati (maxfiy fayllar inventari)

Holat: 14.11.2026. Qidirilgan joylar: `/Users/sultan/CLAUDE AI` (barcha loyihalar) va `~/.config`.
`node_modules`, `.git`, `.next`, `.turbo`, `.wrangler` ichiga kirilmadi.

**Bu hujjatda birorta ham kalit qiymati yo'q** — faqat fayl yo'li, kalit NOMLARI va SHA-256 xeshining
boshi (bir xil faylni topish uchun). Hech narsa o'chirilmadi, ko'chirilmadi, o'zgartirilmadi.

Qisqartma: `AS/` = `/Users/sultan/CLAUDE AI/AI STARTUPS/`.

## Xulosa

| Jiddiylik | Soni | Nima |
|---|---|---|
| 🔴 Yuqori | 0 | Hech bir haqiqiy kalit gitga commit qilinmagan va GitHub'ga chiqmagan (tekshirilgan repolar: doyse.uz, eski DOYSE `_doyse_prod19`, `doyse_v31`, APLUS, ILMIY AGENT). |
| 🟠 O'rta | 3 guruh (9 fayl) | 1) ILMIY AGENT'ning 6 ta eskirgan worktree'sida haqiqiy kalitlar nusxasi; 2) 2 ta `.open-next/cloudflare/next-env.mjs` — build ichiga kalitlar yozilib qolgan; 3) eski `APLUS/.env.local` — boshqa (eski) kalitlar to'plami. |
| 🟢 Past | 53 fayl | 53 ta DOYSE `.dev.vars` — hammasi bir xil, **faqat soxta sinov qiymatlari**; `doyse_v31` da shu soxta `.dev.vars` gitda kuzatiladi (faqat lokal); GitHub CLI tokeni eskirgan. |

Tavsiya turlari: **kerak** — ishlatiladi, joyida qoladi · **o'chirish mumkin** — ortiqcha nusxa (faqat egasi tasdig'i bilan, `~/.Trash` ga) · **Cloudflare secret'ga ko'chirish kerak** — kalit kod/build ichida turibdi, `wrangler secret put` orqali saqlanishi kerak.

## 1. Haqiqiy kalitlar bor fayllar

| # | Fayl | Loyiha | Kalit nomlari | Xesh | Git | Holat | Tavsiya |
|---|---|---|---|---|---|---|---|
| 1 | `~/.config/doyse/cf_token` | DOYSE deploy | Cloudflare API tokeni (bitta qator) | `4985c7399cc0` | git'dan tashqarida | faol; `scripts/deploy-doyse.sh` o'qiydi; huquq `600` ✅ | **kerak**. Cloudflare panelida token faqat kerakli ruxsatlarga (Workers, D1, R2) cheklanganini tekshiring. |
| 2 | `AS/APLUS HUQUQ/AKTIV/aplus-yagona/.env.local` | A+ Huquq (asosiy) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`, `TELEGRAM_BOT_TOKEN`, `DATABASE_URL`, `TELEGRAM_WEBHOOK_SECRET`, `CRON_SECRET`, `ANTHROPIC_API_KEY`, `PAYME_MERCHANT_ID`, `PAYME_FORWARD_SECRET`, `TELEGRAPH_TOKEN`, `DOYSE_SSO_SECRET` | `619a240d2b8a` | ignored ✅ | faol (lokal ishlash uchun) | **kerak**. Prod'da bu qiymatlar Cloudflare secrets'da bo'lishi shart (6-band). |
| 3 | `AS/APLUS HUQUQ/AKTIV/aplus-oyin/.env.local` | A+ Huquq (o'yin branchi) | 2-band bilan bir xil | `619a240d2b8a` | ignored ✅ | 2-bandning **aynan nusxasi** | **o'chirish mumkin** — branch ishi tugagach (hozir faol ish bo'lsa, qoldiring). |
| 4 | `AS/APLUS HUQUQ/AKTIV/APLUS/.env.local` | A+ Huquq (eski asosiy papka) | 2-band nomlari, `TELEGRAPH_TOKEN`/`DOYSE_SSO_SECRET` siz | `9888cca1e1f0` | ignored ✅ | **eski versiya** (21.10), boshqa bot tokeni | 🟠 Ichidagi eski kalitlar hali amal qiladimi — egasi tekshirsin (masalan, eski Telegram bot tokeni @BotFather'da bekor qilinganmi). Keyin **o'chirish mumkin**. |
| 5 | `AS/ILMIY AGENT/AKTIV/ilmiy-yagona/.env.local` | Ilmiy Agent (asosiy) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_ADMIN_CHAT_ID`, `CRON_SECRET`, `ANTHROPIC_API_KEY`, `CONTACT_EMAIL`, `VERCEL_OIDC_TOKEN`, `GEMINI_API_KEY` | `8ebfa88f963a` | ignored ✅ | faol | **kerak**. |
| 6 | `AS/ILMIY AGENT/AKTIV/ilmiy-agent/.env.local` | Ilmiy Agent (main) | 5-band bilan bir xil | `8ebfa88f963a` | ignored ✅ | 5-bandning aynan nusxasi | ikkala papka ham faol bo'lsa — **kerak**; bittasi eskirgan bo'lsa — **o'chirish mumkin**. |
| 7–12 | `AS/ILMIY AGENT/AKTIV/ilmiy-agent/.wt/{admin,bot,kurs,profil,v8,v9}/.env.local` (6 ta) | Ilmiy Agent, eski worktree'lar | 5-band bilan bir xil | `8ebfa88f963a` | worktree uzilgan (git ularni `prunable` deydi — eski `LOYIHALAR STARTAP` yo'liga bog'langan) | 🟠 **eskirgan nusxalar** | **o'chirish mumkin** — 6 ta ortiqcha haqiqiy kalit nusxasi. Avval o'sha papkalarda saqlanmagan ish yo'qligini tekshiring. |
| 13 | `AS/APLUS HUQUQ/AKTIV/aplus-yagona/.open-next/cloudflare/next-env.mjs` | A+ Huquq, build natijasi | `.env.local` dagi kalitlar build ichiga yozilgan | `86b9174f2790` | ignored ✅ | 🟠 har build'da qayta yasaladi | **Cloudflare secret'ga ko'chirish kerak**: kalitlar Worker kodiga «pishib» qolmasligi uchun prod qiymatlari faqat `wrangler secret put` orqali bo'lsin, build paytida `.env.local` ishlatilmasin. Faylning o'zini **o'chirish mumkin** (qayta tiklanadi). |
| 14 | `AS/ILMIY AGENT/AKTIV/ilmiy-yagona/.open-next/cloudflare/next-env.mjs` | Ilmiy Agent, build natijasi | 13-band kabi | `4ebdf02bf438` | ignored ✅ | 🟠 | 13-band bilan bir xil tavsiya. |

## 2. Faqat soxta / bo'sh qiymatli fayllar (xavf yo'q)

| Fayl | Soni | Kalit nomlari | Xesh | Git | Tavsiya |
|---|---|---|---|---|---|
| `AS/EKOTIZIM/doyse.uz/apps/api/.dev.vars` | 1 | `BOT_TOKEN`, `TG_SECRET`, `TG_API`, `BOT_USERNAME`, `APP_URL`, `PAYME_MERCHANT_ID`, `PAYME_KEY`, `PAYME_TEST`, `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, `CLICK_SECRET`, `APLUS_PAYME_URL`, `APLUS_PAYME_SECRET`, `STARS_ON`, `PAYME_LIVE` | `61fbd34c2588` | ignored ✅ | **kerak** — lokal testlar uchun. Barcha qiymatlar soxta (`test`/`local` so'zli, manzillar `127.0.0.1`). |
| `AS/DOYSE/AKTIV/_doyse_*/.dev.vars` | 51 | yuqoridagi bilan bir xil | `61fbd34c2588` | ignored ✅ | Aynan nusxalar, soxta. Eski worktree'lar bilan birga **o'chirish mumkin** (`_doyse_prod19` ning 53 ta worktree.si bor — ularni tozalash alohida qaror). |
| `AS/DOYSE/AKTIV/doyse_v31/.dev.vars` | 1 | yuqoridagi bilan bir xil | `61fbd34c2588` | ⚠️ **gitda kuzatiladi** (commit `44850ff`, GitHub'ga chiqmagan) | Qiymatlar soxta — xavf yo'q. `doyse_v31` eski nusxa: **o'chirish mumkin** yoki u yerda `.dev.vars` ni `.gitignore` ga qo'shish. |
| `AS/EKOTIZIM/doyse.uz/scripts/sinov.env` | 1 | `SINOV_D1_ID` | `d13b99678a61` | ignored ✅ | **kerak**. Sir emas (D1 baza ID). |
| `AS/DOYSE/AKTIV/doyse_v31/test/_settoken.sh` | 1 | `CLOUDFLARE_API_TOKEN` (qiymat yo'q — kiritishni so'raydi) | `4511fb7ab14b` | untracked, ignore'da yo'q | Ichida kalit yo'q. Eski papka bilan birga **o'chirish mumkin**. |
| `AS/EKOTIZIM/migratsiya/cron-secret-from-vault.sh` | 1 | `CRON_SECRET`, `SUPABASE_SECRET_KEY` (nomlari; qiymat yo'q) | `10e41996dbd7` | git'dan tashqarida | Ichida kalit yo'q. **kerak** (migratsiya ishi tugaguncha). |
| `AS/APLUS HUQUQ/AKTIV/*/.env.example` | 6 | `TELEGRAM_BOT_TOKEN` va boshqalar | `eba698e5e02b` | kuzatiladi (namuna) | `TELEGRAM_BOT_TOKEN` namuna qiymati — soxta (ichida «test»), haqiqiy bot ID ga mos emas. Xavf yo'q. |
| `AS/APLUS HUQUQ/AKTIV/*/tests/routes.test.ts` | 7 | `sb_secret_xxxx…` | `7f0f46d0a8da` | kuzatiladi | Soxta sinov qiymati, haqiqiysidan farq qiladi. Xavf yo'q. |
| `AS/ILMIY AGENT/AKTIV/*/.env.example` | 8 | kalit nomlari, qiymatlar bo'sh | `6fa3eec0f6bc` | kuzatiladi | Xavf yo'q. |
| `AS/EKOTIZIM/doyse.uz/.claude/worktrees/admin-next-*/apps/admin/.env.example` | 1 | nomlar, qiymatlar bo'sh | `f0a6d24510ed` | ignored | Xavf yo'q. ⚠️ Eslatma: `.gitignore` dagi `.env*` qoidasi `.env.example` ni ham yopadi — admin namunasini gitga qo'shish uchun `!.env.example` istisnosi kerak bo'ladi. |

## 3. Git tarixi tekshiruvi

| Repo | Natija |
|---|---|
| `doyse.uz` (monorepo, 8 commit) | Toza. Faqat sinov uchun soxta `BOT_TOKEN`. Batafsil: `docs/GITHUB.md`. |
| `_doyse_prod19` (eski DOYSE, 471 commit) | Haqiqiy shakldagi Telegram/Anthropic/Supabase kaliti **topilmadi**. `.dev.vars` ikki commit'da bor (`44850ff`, `b599530`) — faqat soxta qiymatlar va ikkalasi ham GitHub'dagi branchlarda **yo'q** (faqat lokal). `scripts/TOKEN_QOYISH.command` ichida qiymat yo'q (kiritishni so'raydi); topilgan `phc_…` — PostHog ochiq loyiha kaliti (sir emas). Shunga qaramay, rejadagidek toza snapshot bilan push qilish xavfsizroq yo'l bo'lib qoladi. |
| APLUS, ILMIY AGENT | 09.11 auditi (gitleaks) toza deb topgan; bu safar tarix qayta skanerlanmadi — faqat joriy fayllar. |

## 4. Egasi bajaradigan qadamlar (tavsiya tartibida)

1. **ILMIY AGENT eski worktree'lari** (`ilmiy-agent/.wt/*`, 6 ta): saqlanmagan ish yo'qligini tekshirib, papkalarni `~/.Trash` ga tashlash va `git -C "AS/ILMIY AGENT/AKTIV/ilmiy-agent" worktree prune`. Bu 6 ta haqiqiy kalit nusxasini yo'qotadi.
2. **Eski `APLUS/.env.local`**: ichidagi eski Telegram bot tokeni va boshqa kalitlar hali faolmi — tekshirish; kerak bo'lmasa bekor qilish va faylni `~/.Trash` ga.
3. **`.open-next` build'lari** (A+ va Ilmiy): prod kalitlari faqat Cloudflare secrets'da bo'lishini tasdiqlash; `.open-next` papkalari qayta tiklanadi — **o'chirish mumkin**.
4. **DOYSE eski worktree'lari** (`_doyse_*`, 53 ta worktree): ulardagi `.dev.vars` xavfsiz, lekin papkalar ko'p joy oladi — ARXIV qoidasi bo'yicha alohida tozalash.
5. **`cf_token`**: joyida qoladi; Cloudflare panelida ruxsatlar doirasini tekshirish.
6. **GitHub CLI**: `gh auth login` — token eskirgan (`docs/GITHUB.md`, 0-qadam).

## 5. Cheklovlar (sinalmagan)

- Qidiruv naqshlarga asoslangan: Telegram token, `sk-ant-`, `sb_secret_`, OpenAI, JWT, private key, va `BOT_TOKEN=`/`PAYME_KEY=`/`CLICK_SECRET=`/`SUPABASE_SECRET*=`/`CLOUDFLARE_API_TOKEN=`/`ANTHROPIC_API_KEY=` qiymatlari. Boshqa formatdagi kalit (masalan, nomi g'ayrioddiy o'zgaruvchi) o'tkazib yuborilgan bo'lishi mumkin.
- `~/.config` dan tashqari uy papkasi (`~/.zshrc`, `~/.wrangler`, `~/.npmrc` va h.k.) tekshirilmadi.
- Kalitlar hali amal qiladimi — tekshirilmadi (buning uchun ularni ishlatish kerak bo'lardi).
- Hajmi 2 MB dan katta fayllar ichi o'qilmadi.
