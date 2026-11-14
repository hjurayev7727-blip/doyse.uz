# GitHub: yopiq repo tayyorgarligi (doyse.uz monorepo)

Holat: 14.11.2026. Bu hujjat — **faqat yo'riqnoma**. Hech narsa hali GitHub'ga chiqarilmagan;
quyidagi buyruqlarni egasi o'zi (yoki tasdiq bergandan keyin asosiy sessiya) bajaradi.

## 1. Tekshiruv natijasi (push qilishdan oldin)

| Nima tekshirildi | Natija |
|---|---|
| GitHub hisobi (`gh auth status`) | `hjurayev7727-blip`, lekin **token yaroqsiz** (keyring'dagi kalit eskirgan). Push'dan oldin qayta kirish kerak — 2-bo'lim, 0-qadam. |
| Repo fayllari (3479 ta kuzatiladigan fayl) | Haqiqiy kalit **topilmadi**. Qidirilgan naqshlar: Telegram bot tokeni, `sk-ant-`, `sb_secret_`, OpenAI, GitHub token, Cloudflare API token, Google/AWS kalitlari, JWT, private key, `BOT_TOKEN=`/`PAYME_KEY=`/`CLICK_SECRET=`/`SUPABASE_SECRET*=` qiymatlari. |
| Yagona signal | `apps/api/test/*.sh`, `apps/api/test/gate.sh`, `apps/api/test/sayt.e2e.mjs` — `BOT_TOKEN` ga **soxta sinov qiymati** (ichida «test» so'zi bor, haqiqiy token shakliga mos emas). Xavf yo'q. |
| Git tarixi (8 commit, barcha branchlar) | Haqiqiy kalit yo'q; `.dev.vars`, `.env*`, `cf_token`, `sinov.env`, `*.pem`, `*.key` fayllari **hech qachon** commit qilinmagan. Faqat yuqoridagi soxta `BOT_TOKEN` tarixda ham bor. |
| `.gitignore` | `.dev.vars`, `.env*`, `scripts/sinov.env`, `apps/api/.wrangler.sinov.toml`, `.claude/`, build natijalari yopilgan. Diskdagi `apps/api/.dev.vars` va `scripts/sinov.env` — `ignored` (gitga tushmaydi). |
| `apps/api/wrangler.toml` | Faqat ochiq sozlamalar: D1 baza ID, Payme kassa ID (merchant ID — sir emas, to'lov sahifasida ham ko'rinadi), bot nomi. Maxfiy kalitlar u yerda yo'q — ular `wrangler secret put` orqali Cloudflare'da. |
| Deploy himoyasi | `scripts/deploy-doyse.sh` maxfiy fayl gitda bo'lsa deploy'ni to'xtatadi (allaqachon bor). |

Xulosa: monorepo tarixi toza — eski DOYSE repodagidek «toza snapshot» kerak emas, tarix bilan birga push qilsa bo'ladi.

## 2. CI (`.github/workflows/ci.yml`) — lokal sinov

CI qadamlari: `actions/checkout@v4` → `setup-node@v4` (Node 24, npm kesh) → `npm ci` → `npx turbo run build test`.

Lokal takrorlandi (`act` o'rnatilmagan, qadamlar qo'lda):

| Qadam | Natija |
|---|---|
| `npm ci` (Node 24.21, npm 11.19, `package-lock.json` bilan) | ✅ o'tdi |
| `@doyse/web#build` (`python3 dizayn/platforma-v6/build_site.py`) | ✅ o'tdi — 106 SEO sahifa yig'ildi |
| `@doyse/api#test` (`node --test`) | ✅ 5/5 |
| `@doyse/server#test` (`GATE_UNIT=1 sh test/gate.sh`, serversiz testlar) | ✅ «Serversiz testlar o'tdi» |
| Jami | ✅ 3/3 vazifa |

Paket nomlari: `@doyse/web`, `@doyse/server` (`apps/api`), `@doyse/api`, `@doyse/config`, `@doyse/ui` — `turbo.json` dagi `@doyse/server#test` → `@doyse/web#build` bog'lanishi to'g'ri ishlaydi.

Python: sayt build'i faqat Python standart kutubxonasini ishlatadi (`json`, `pathlib`, `re`, `subprocess`) va esbuild'ni `node_modules` dan oladi. `ubuntu-latest` da `python3` oldindan o'rnatilgan, shuning uchun `ci.yml` ga alohida Python qadami **qo'shilmadi**. Agar kelajakda tashqi Python paket kerak bo'lsa — `actions/setup-python@v5` qo'shiladi.

Sinalmagan: GitHub serverida haqiqiy ishga tushish (repo hali yo'q). Lokal muhit macOS edi, CI esa Linux — farq kutilmaydi, lekin birinchi push'dan keyin Actions natijasini ko'rib chiqing.

## 3. Egasi bajaradigan buyruqlar (tartib bilan)

Hammasi monorepo ildizida: `cd "/Users/sultan/CLAUDE AI/AI STARTUPS/EKOTIZIM/doyse.uz"`.

### 0-qadam. GitHub'ga qayta kirish (token eskirgan)

```bash
gh auth login -h github.com -p https -w
```

Brauzer ochiladi, kod bilan tasdiqlaysiz. Keyin tekshiring:

```bash
gh auth status
```

### 1-qadam. Yopiq repo yaratish

Nom taklifi: **`doyse.uz`** (papka va paket nomi bilan bir xil). Muqobil: `doyse-monorepo`.
Eski `hjurayev7727-blip/doyse` repo tegilmaydi — u alohida qoladi.

```bash
gh repo create hjurayev7727-blip/doyse.uz --private --description "DOYSE monorepo: apps/api, apps/web, packages" --disable-wiki
```

### 2-qadam. `origin` ulash va birinchi push

Avval main branchda ekanini va ishchi daraxt toza ekanini tekshiring:

```bash
git status --short && git branch --show-current
```

Push'dan oldin oxirgi himoya — maxfiy fayl gitda emasligi (bo'sh chiqishi kerak):

```bash
git ls-files | grep -E "(^|/)\.dev\.vars|(^|/)\.env|cf_token|sinov\.env$"
```

```bash
git remote add origin https://github.com/hjurayev7727-blip/doyse.uz.git
```

```bash
git push -u origin main
```

Push'dan keyin GitHub → Actions bo'limida «tekshiruv» ishi yashil bo'lishini kuting.

### 3-qadam. Branch himoyasi (main'ga faqat PR orqali, CI o'tishi shart)

CI ishi nomi — `build-test` (u kamida bir marta ishlagan bo'lishi kerak, aks holda GitHub uni tanlashga bermaydi).

```bash
gh api -X PUT repos/hjurayev7727-blip/doyse.uz/branches/main/protection --input - <<'JSON'
{
  "required_status_checks": { "strict": true, "contexts": ["build-test"] },
  "enforce_admins": false,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
```

Izoh:
- `required_approving_review_count: 0` — yakka egasi o'z PR'ini o'zi birlashtira oladi, lekin to'g'ridan-to'g'ri `main` ga push qilib bo'lmaydi va CI yashil bo'lmasa birlashmaydi.
- `enforce_admins: false` — favqulodda holatda egasi himoyani chetlab o'ta oladi. Qattiqroq bo'lsin desangiz `true` qiling.
- Yopiq repoda branch himoyasi GitHub **Free** tarifida ishlamasligi mumkin (Pro/Team kerak). Buyruq «Upgrade to GitHub Pro» xatosini bersa — ikki yo'l: tarifni oshirish yoki himoyasiz qoldirib, faqat PR orqali ishlash odatini saqlash.

Tekshirish:

```bash
gh api repos/hjurayev7727-blip/doyse.uz/branches/main/protection --jq '.required_status_checks.contexts'
```

### 4-qadam (ixtiyoriy). Qo'shimcha himoya

GitHub → Settings → Code security: **Secret scanning** va **Push protection** ni yoqing — kalit tasodifan commit qilinsa, GitHub push'ni o'zi to'xtatadi.

## 4. Nima qilinmadi

- Repo yaratilmadi, `origin` qo'shilmadi, push qilinmadi — egasining tasdig'i kerak.
- Cloudflare secrets'ga hech narsa yozilmadi.
- Kalitlar ro'yxati va tozalash tavsiyalari — `docs/KALITLAR-ROYXATI.md`.
