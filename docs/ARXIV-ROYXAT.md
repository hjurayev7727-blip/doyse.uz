# Eski DOYSE / A+ papkalar: ARXIV ro'yxati (faqat taklif)

Sana: 15.11.2026. Hozircha hech narsa ko'chirilmadi va o'chirilmadi. Quyidagi jadval egasi ko'rib chiqishi uchun tayyorlangan taklifdir.

Belgilar: **QOLADI** (AKTIV) · **ARXIV** · **SAVAT** (`~/.Trash`, faqat qayta tiklanadigan narsa, faqat egasining tasdig'i bilan).

## Eng muhim topilma

`DOYSE/AKTIV/doyse_v31` oddiy papka emas. U eski DOYSE'ning **yagona git ombori** (`.git`, 471 MB). Shu ombor ichida 61 ta branch bor, jami 396 ta commit GitHub'ga yuborilmagan (`origin/main` ancha orqada). Yangi monorepoda (`EKOTIZIM/doyse.uz`) faqat 42 ta commit bor va `remote` yo'q, ya'ni eski tarix u yerga o'tmagan. Shuning uchun `doyse_v31` **hech qachon** o'chirilmasligi kerak, ARXIV ga ham ko'chirilmasligi kerak (ARXIV qoidasi: git repo ichida ARXIV ochilmaydi). `_doyse_*` papkalarining hammasi shu ombordan ochilgan **git worktree**'lar, ularning `.git` fayli `doyse_v31/.git/worktrees/...` ga ishora qiladi. Worktree papkasini oddiy ko'chirsak, git bog'lanishi uziladi.

`_doyse_prod19/node_modules` esa `../doyse_v31/node_modules` ga symlink. `doyse_v31` yo'qolsa, favqulodda qaytarish (`QAYTARISH=1 sh deploy.sh`) ishlamaydi.

## Jadval

| Papka | Hajmi | Oxirgi o'zgarish | Nima uchun / holati | Taklif |
|---|---|---|---|---|
| `DOYSE/AKTIV/_doyse_prod19` | 401 MB | 11.11 (deploy.sh 14.11) | Favqulodda qaytarish yo'li. `deploy.sh` yopiq, faqat `QAYTARISH=1`. Branch `main`, toza. `.dev.vars` bor (fayl nomi), `.wrangler` 122 MB | **QOLADI** (faqat `.wrangler` 122 MB ni keyinroq tozalash mumkin) |
| `DOYSE/AKTIV/doyse_v31` | 999 MB (`.git` 471 MB, `node_modules` 318 MB) | 14.11 | Eski DOYSE'ning git ombori va umumiy `node_modules`. HEAD ajratilgan (detached), ba'zi fayllar o'zgargan. `.dev.vars` bor | **QOLADI**, tegilmaydi |
| `DOYSE/AKTIV/doyse_yoqlama` | 2 MB | 15.11 | Git yo'q, `_zaxira_*` papkalari bor, bugun o'zgargan, ya'ni ishlatilyapti | **QOLADI** |
| 8 ta yangi worktree: `_doyse_abit`, `_fanlar`, `_kirish`, `_ovoz`, `_studiya`, `_talaba3`, `_test1411`, `_ustozk` | ~2,5 GB (294–339 MB dan) | 14.11 | Oxirgi 24 soat ichida o'zgargan. Kodi `main` ga qo'shilgan, lekin monorepoga to'liq o'tganligi tekshirilmagan. `_talaba3/dizayn/platforma-v6` ichida hozir jarayon ishlayapti (pid 90910) | **QOLADI** hozircha. Egasi "monorepoda hammasi bor" desa, keyingi bosqichda **SAVAT** |
| `DOYSE/AKTIV/_doyse_sayt` | 503 MB | 09.11 | Branch `sayt-v2`. Gitga kirmagan **59 ta fayl** bor (`dizayn/brend-v2`, `platforma-v1`, `platforma-v17` rasmlari va namunalar) | Avval shu 59 faylni `DOYSE/ZAXIRA/` ga nusxalash, keyin **SAVAT**. Hozircha **QOLADI** |
| 44 ta eski worktree (ro'yxat quyida) | **12,6 GB** | 21.10 – 13.11 | Hammasi toza (o'zgarmagan fayl 0, gitga kirmagan fayllar kam), branchlari `doyse_v31` da saqlanadi. `git worktree add` bilan istalgan vaqt qayta ochiladi | **SAVAT** (egasi tasdig'i bilan) |
| `_doyse_bosh2`, `_huquqiy`, `_kanal3`, `_millioner` (yuqoridagi 44 tadan) | ~1,0 GB | 09–12.11 | Gitga kirmagan fayllar bor: bosh2 (5 ta jpeg/mp4 sinov fayli), huquqiy (2: `namuna-bosh.html`, `namuna-shisha.css`), kanal3 (1 ta txt), millioner (`docs/namuna/`) | O'chirishdan oldin shu fayllarni ko'rib chiqish; kerak bo'lmasa o'zi bilan **SAVAT** |
| `_doyse_boshblok` (yuqoridagi 44 tadan) | 266 MB | 10.11 | Branch `boshblok` da `main` ga kirmagan 3 ta commit bor (Bosh sahifa v20 namuna). Commitlar `doyse_v31` da saqlanadi | Worktree **SAVAT**, branch qoladi |
| `DOYSE/AKTIV/*.sh` (`chiqarish-*.sh`, `reg8807.sh`, `memq.sh`, `oqish-egasi.sh`, `ak_import_qism.sh`) | <10 KB | 22.10 – 13.11 | Eski bir martalik joylash skriptlari. Hozirgi deploy `scripts/deploy-doyse.sh` | **ARXIV** (`DOYSE/ARXIV/`, README bor) |
| `DOYSE/` ildizidagi `*-NAMUNA-*.html`, `TALABA-DOSYE-*`, `ABITURIYENT-*`, `USTOZ-*`, `RAQOBAT-TAHLIL-1211.html`, `TELEFON-v3/`, `BOSH-SAHIFA-V2/`, `FISHKA-XARITA/`, `AKADEMIYA/`, `TEST-2210/` | ~12 MB | 22.10 – 15.11 | Eski dizayn namunalari va tahlillar. **Diqqat:** `TELEFONSIZ-NAMUNA-1511.html` bugungi, boshqa sessiya ishi, tegilmasin | **ARXIV** (eski v1/v2 namunalar), yangi va tasdiqlanganlari **QOLADI** (qaror egasida) |
| `DOYSE/ARXIV` | 7,9 MB | 14.11 | Allaqachon bor, README mavjud | **QOLADI** |
| `DOYSE/ZAXIRA` | 34 MB | 11.11 | Prod D1 nusxalari (`prod_d1_*.sql`, `payme-integratsiya`). Muhim fayllar | **QOLADI**, tegilmaydi |
| `EKOTIZIM/doyse.uz` | 9,5 GB (`node_modules` 1,0 GB, `.git` 323 MB) | bugun | Yangi monorepo (prod). Boshqa sessiyalar ishlayapti. `apps/api` da hozir `workerd` yuryapti | **QOLADI**, tegilmaydi |
| `EKOTIZIM/doyse.uz-fanlar21` | 411 MB | 15.11 | Monoreponing git worktree'i (branch `fanlar21`, toza, 0 ta o'zgarish). Hozir boshqa sessiya ishlatayotgan bo'lishi mumkin | **QOLADI**. Tugagach `git worktree remove` bilan **SAVAT** |
| `EKOTIZIM/migratsiya` | 153 MB | 10.11 | Ilmiy agent → A+ bazasi ko'chirish skriptlari, dump (6 MB), `pgsql/` (147 MB). Hujjat `docs/YAGONA-TIZIM-RUNBOOK.md` unga havola qiladi | **QOLADI** (skriptlar va dump muhim). `pgsql/` mahalliy Postgres o'rnatmasi bo'lsa regeneratsiya qilinadi, lekin buni tekshirmadim |
| `EKOTIZIM/ZAXIRA`, `EKOTIZIM/docs`, `EKOTIZIM/dizayn`, `EKOTIZIM/ARXIV` | 87 MB / 7 MB / 0,7 MB / 4 KB | 15.11 gacha | D1 nusxalari (`doyse-d1-2026-11-14/15`), `kochirish-20261104-1134` (A+ dump), joriy hujjatlar | **QOLADI** |
| `APLUS HUQUQ/AKTIV/aplus-yagona` | 2,1 GB (`.next` 932 MB, `node_modules` 944 MB) | 14.11 | **A+ prod hali shu yerdan joylanadi** va `scripts/sinx-aplus.sh` shu papkadan o'qiydi. Branch `yagona-tizim`, 2 ta gitga kirmagan fayl, `.env.local` bor (nomi) | **QOLADI**. Faqat `.next` (932 MB) regeneratsiya qilinadi: **SAVAT** mumkin, ammo joylashdan oldin qayta qurish kerak bo'ladi |
| `APLUS HUQUQ/AKTIV/APLUS` | 1,4 GB (`node_modules` 610 MB) | 31.10 | Barcha A+ worktree'larning git ombori. Branch `main`, **128 ta saqlanmagan o'zgarish** (13 ta o'zgargan, 115 ta yangi fayl), `.env.local` bor | **QOLADI**, tegilmaydi (o'zgarishlar commit qilinmagan, yo'qotsa tiklanmaydi) |
| `APLUS HUQUQ/AKTIV/aplus-exists` | 100 MB | 14.11 | `aplus-yagona` bilan bir xil commit (`cab2e68`), monorepoga o'tgan manba. Toza | **SAVAT** (worktree, branch qoladi) |
| `aplus-oyin`, `aplus-tuzat5` | 100 MB dan | 14.11, 11.11 | Toza, branchlari `yagona-tizim` ga to'liq kirgan (0 ta ortiqcha commit). `aplus-oyin` da `.env.local` bor | **SAVAT**, avval `.env.local` ni egasi ko'rsin |
| `aplus-doyse` | 100 MB | 08.11 | Toza, lekin branch `doyse-bolim` da `yagona-tizim` ga kirmagan **1 ta commit** bor | Worktree **SAVAT**, branch qoladi (commit `APLUS/.git` da saqlanadi) |
| `APLUS HUQUQ/AKTIV/aplus-namuna` | 223 MB | 18.10 | Git yo'q, 2 ta `.wav` (~37 MB) va ichida 183 MB `ARXIV/` bor. Eski namuna | **ARXIV** (A+ loyihasining `APLUS HUQUQ/ARXIV/` ga) |
| `APLUS HUQUQ/ARXIV`, `APLUS HUQUQ/ZAXIRA` | kichik | — | Allaqachon bor (README bor) | **QOLADI** |

### 44 ta eski worktree (SAVAT taklifi)

`_doyse_1111, _aplusfix, _akademiya, _blok, _bosh2*, _boshblok*, _boshuz, _dars, _doskafix, _duel, _ekspert, _ekspert2, _footer, _huquqiy*, _kanal3*, _ligafix, _likefix, _lvfix, _maruza, _masofaviy, _millioner*, _minibrauzer, _ochiqdars, _od, _oyin3, _oyin3mini, _oyin4, _oyinfix, _pul, _r_ism, _r_kurs, _r_mobil, _r_natija, _r_sahifa, _reliz, _sem104, _shohsupa, _shtabadmin, _studicata, _talaba, _tuzat5, _unmute, _xavfsizlik, _yagona`

(* = gitga kirmagan fayllari bor, yuqorida ko'rsatilgan.)

Eng og'irlari: `_studicata` 1,2 GB (shundan `.wrangler` 947 MB), `_sayt` 503 MB, `_ekspert` 465 MB, `_tuzat5` 445 MB, `_boshuz` 435 MB.

## Jami (taxminiy, `du` bo'yicha)

| Taklif | Bo'shaydigan joy |
|---|---|
| 44 ta eski DOYSE worktree → SAVAT | **12,6 GB** |
| `_doyse_sayt` (59 faylni saqlagandan keyin) → SAVAT | 0,5 GB |
| 8 ta yangi DOYSE worktree (egasi tasdig'idan keyin, keyingi bosqich) | ~2,5 GB |
| `_doyse_prod19/.wrangler` (qayta hosil bo'ladi) | 0,12 GB |
| A+: `aplus-exists`, `-oyin`, `-tuzat5`, `-doyse` worktree'lari | ~0,4 GB |
| A+: `aplus-yagona/.next` (regeneratsiya) | 0,9 GB |
| A+: `aplus-namuna` → ARXIV (joy bo'shamaydi, tartib uchun) | 0 |
| **Jami SAVAT bo'yicha** | **~17 GB** (shundan darhol xavfsizi: 12,6 + 0,4 = ~13 GB) |

ARXIV ga ko'chiriladigan narsalar (skriptlar, namunalar) bir necha o'n MB, ya'ni joy tejash emas, tartib uchun.

## Xavflar

1. **`doyse_v31` ni tegmaslik.** Tarixning yagona nusxasi shu yerda, GitHub'dagi nusxa 396 commit orqada. Kerak bo'lsa, o'chirishdan oldin `git push` yoki `git bundle` bilan nusxa olish tavsiya etiladi (men buni qilmadim).
2. **Worktree'ni oddiy `rm`/Savat bilan o'chirish** `doyse_v31/.git/worktrees/` da yetim yozuv qoldiradi. To'g'ri yo'l: `git worktree remove <papka>` (yoki Savatga tashlagandan keyin `git worktree prune`). Branchlar bunda saqlanadi.
3. **Gitga kirmagan fayllar** (`_sayt` 59 ta, `_bosh2` 5, `_huquqiy` 2, `_kanal3` 1, `_millioner` papkasi) worktree bilan birga yo'qoladi. Avval ko'rib chiqish va kerakligini `DOYSE/ZAXIRA/` ga nusxalash shart.
4. **`.dev.vars` va `.env.local`**. Deyarli har worktree'da `.dev.vars` (~530 bayt) bor, A+ da `.env.local` bor. Ichiga qaramadim. Savatga tashlashdan oldin ular `apps/api/.dev.vars` va hozirgi kalitlarning nusxasi emasligini egasi bilishi kerak. Maxfiy kalitning ortiqcha nusxasi o'chiriladi (CLAUDE.md), lekin yagona nusxa bo'lsa, ZAXIRA ga.
5. **Ishlayotgan jarayonlar.** `EKOTIZIM/doyse.uz` ichida ko'p `node`/`workerd` bor (boshqa sessiyalar). `DOYSE/AKTIV/_doyse_talaba3/dizayn/platforma-v6` ichida ham jarayon ishlayapti. `launchd` da bu papkalarga bog'langan ish topilmadi: `~/Library/LaunchAgents` da faqat `uz.sulton.dskeys-mount.plist` bor (u `~/DSKEYS.dmg` ni ulaydi, papkalarga aloqasi yo'q). `uz.doyse.zaxira.plist` **mavjud emas**, `crontab` ham bo'sh. Ya'ni vaqt bo'yicha zaxira ishi bu yerda ishlamayapti, buni alohida tekshirish kerak.
6. **A+ hali eski papkadan joylanadi.** `aplus-yagona` va `APLUS` (128 ta commit qilinmagan o'zgarish) ARXIV/SAVAT ga berilmaydi.
7. **"Merged" belgisi.** "Main'ga kirgan" degani `doyse_v31` ning lokal `main` ga nisbatan. Monorepoga to'liq o'tganini bu belgilamaydi (monorepo tarixsiz nusxa). Shuning uchun 8 ta yangi worktree'ni hozir tegmaslik tavsiya qilindi.
8. **Tekshirilmagan:** `EKOTIZIM/migratsiya/pgsql` ning nima ekani; `.dev.vars` ning ichi (ataylab); har worktree'dagi `.wrangler/state` ichida lokal D1 ma'lumotlari bor-yo'qligi (u faqat sinov ma'lumoti bo'lishi kerak, lekin ko'rmadim).

## Keyingi qadam (egasining qarori)

1. 44 ta eski worktree'ni Savatga o'tkazishga ruxsat (yoki ro'yxatdan chiqarish kerak bo'lgan papkalarni belgilash).
2. `_doyse_sayt` va 4 ta papkadagi gitga kirmagan fayllarni ko'rib chiqish.
3. `doyse_v31` uchun `git push`/`bundle` zaxirasi kerakmi.

*Bu fayl commit qilinmagan (untracked). Boshqa sessiya shu repoda commit qiladi.*
