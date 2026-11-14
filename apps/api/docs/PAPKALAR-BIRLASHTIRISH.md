# DOYSE papkalarini birlashtirish — hisobot va reja (20.10.2026)

Maqsad: hamma sessiya bitta prod asosidan (`main` = hozirgi prod 7938c96) ishlasin, eski papkadan deploy qilish xavfi yo'qolsin.
Holat (20.10, tasdiqdan keyin bajarildi): 0–5 qadamlar bajarildi; zaxira `ARXIV/papkalar-1910/`, teglar `arxiv/1910/*` va `prod` (7938c96). Push/deploy qilinmagan.
Sandbox `.git/worktrees/*` metama'lumotini o'chirtirmadi — `git worktree prune` va eski branchlarni o'chirish foydalanuvchi terminalida bajariladi (3-qadam). `birlash_deploy.sh` `deploy.sh` ga ko'chirildi va o'chirildi.

## 1. Hozirgi holat

| Papka | Branch | HEAD | birlash-1910 da yo'q commit | Commit qilinmagan | Xulosa |
|---|---|---|---|---|---|
| `AKTIV/_doyse_prod19` | birlash-1910 | 7938c96 | — (bu prod) | `?? birlash_deploy.sh` | **Prod.** Asosiy papka bo'ladi |
| `AKTIV/_doyse_dhn` | dhn-full | 42ca9ea | 0 | 74 fayl | Hammasi prodda (2-bo'lim) |
| `AKTIV/_doyse_head` | darslik-quiz-nurpay | 52bcc37 | 2 (100db5b, 52bcc37) | 0 | Hammasi prodda (3-bo'lim) |
| `AKTIV/_doyse_kanal` | kanal-fix-prod | f7f6140 | 2 (5ab16c4, f7f6140) | `node_modules` (symlink) | Patch bo'yicha prodda bor |
| `AKTIV/doyse_v31` | main | 49e9f76 (12.10) | 0 (22 commit orqada) | 84 o'zgargan + 220 yangi | **Asosiy `.git` va `node_modules` shu yerda.** Eski ishchi nusxa (4-bo'lim) |
| `ARXIV/agent-worktrees/*` (15 ta) | worktree-agent-*, fix/fan-separation-games | turli | 0 | 13 tasi toza; 2 tasida faqat `.dev.vars` | Hammasi prod tarixida |
| (papkasiz) | worktree-agent-a00aad300983dbd72 | a2c6e20 | 0 | — | Prod tarixida |

`git stash` bo'sh. GitHub `origin/main` = 8ac6585 (7938c96 ning toza snapshoti).

## 2. `_doyse_dhn` ishchi o'zgarishlari — fayl bo'yicha tekshiruv

74 ta o'zgargan/yangi fayl (`git hash-object` ↔ `birlash-1910:<fayl>`):

- **70 tasi bayt-bayt bir xil** — shu jumladan yangi fayllar `src/dhngp.mjs`, `src/ph.mjs`, `quiz/games/dhn_juft.json`, `dhn_tasnif.json`, `test/dhngp.test.mjs`, `test/ph.test.mjs`, `scripts/*`, `wrangler.toml`, `deploy.sh`.
- `site/games.js`, `site/talaba.html` — ab1e7b0 (birlashma) dagi bilan bir xil, keyin prodda yangilangan (kesh `?v=`).
- `src/games.mjs`, `test/games.test.mjs` — 3 tomonlama solishtiruv (asos 42ca9ea): DHN o'zgarishi (`FG` importi, `juft` juftlash testi, «dhn 5 / qolgan 3» o'yin soni) prodda **umumlashtirilgan** shaklda bor (`FG0`+`FO`, `FG[fan].juft`, «dhn 5, xoh 8, kh/fh 9»). Yo'qolgan qism yo'q.

**Xulosa: `_doyse_dhn` dagi ishning hammasi birlash-1910 da.**

## 3. Boshqa branchlar

- **darslik-quiz-nurpay (`_doyse_head`)**: 100db5b (XOH/KH/FH 38 mavzu) ab1e7b0 ga birlashtirilgan — 130 fayldan 120 tasi bir xil; qolgan 10 tasi (`quiz/fanoyin/build|check|gen.mjs`, `run.sh`, `namuna/fh_f12.html`, `ver/fh_f12.json`, `src/games.mjs`, `src/fanoyin_data.mjs`, `test/_fanoyin_run.sh`, `test/games.test.mjs`) keyingi commitlarda (ab1e7b0 «DHN formatida juftlash», 295ddd2, 7938c96) ataylab o'zgartirilgan. 52bcc37 — faqat `node_modules` symlinki, prodda xuddi shu qiymat (`../doyse_v31/node_modules`).
- **kanal-fix-prod (`_doyse_kanal`)**: `git cherry` — ikkala commit prodda patch-ekvivalent (eea9c6b, e451b21).
- **main va 15 ta agent branchi**: birlash-1910 ning ajdodlari (ahead=0).

## 4. `doyse_v31` (main) ishchi nusxasi — yagona noaniq joy

304 ta o'zgarishdan 267 tasi prod bilan bir xil. Qolganlari:

- 21 ta kod fayli (`src/*.mjs`, `site/*.js|html`, `test/*`) — prod tarixidagi eski versiyalar (f19052d 13.10, eacafcf 14.10) yoki 3 tomonlama solishtiruvda prodda bor. Yo'qolish yo'q.
- **`dizayn/darslik/doyse-prototip.html`, `prototip.js`, `prototip.mjs`** — v31 dagi nusxa 13.10 19:26 da saqlangan, prodda 13.10 16:47 dagi commit (f19052d). Farq: +196/−49, +178/−26, +20/−2. Bu deploy qilinmaydigan dizayn prototipi; **keyinroq tahrirlangan bo'lishi mumkin**. Zaxiraga olinadi (5-bo'lim, 0-qadam); kerak bo'lsa keyin `main` ga commit qilinadi.
- Prodda yo'q yordamchi skriptlar: `DOYSE_DEPLOY.command`, `TOKEN_QOYISH.command`, `test/_commit.sh`, `test/_mkclean.sh`, `test/_reg8797.sh`, `test/_settoken.sh` — bir martalik; zaxiraga olinadi. Maxfiy qiymat yo'q (token so'raydi, saqlamaydi).
- `.dev.vars` — `main` branchida **git'da kuzatiladi** (eski tarixda kalitlar bor), prodda `.gitignore` da. v31 ni prod commitga o'tkazsa git uni o'chiradi → avval nusxa olinadi.

**Xavf (eng muhimi):** `doyse_v31/DOYSE_DEPLOY.command` ikki marta bosilsa `doyse_v31/deploy.sh` ni ishga tushiradi va **12.10 dagi eski, commit qilinmagan nusxani prodga chiqaradi**. Hozirgi `deploy.sh` (hamma papkada) hech qanday tekshiruvsiz `wrangler deploy` qiladi.

## 5. Bajariladigan buyruqlar (tasdiqdan keyin, tartib bilan)

```bash
R="/Users/sultan/CLAUDE AI/LOYIHALAR STARTAP/DOYSE"
P="$R/AKTIV/_doyse_prod19"
A="$R/ARXIV/papkalar-1910"; mkdir -p "$A"
```

**0. Zaxira (hech narsa o'chmaydi)**
```bash
cd "$R/AKTIV/doyse_v31"
git status --porcelain -uall > "$A/v31-status.txt"
git diff --binary HEAD > "$A/v31-ishchi.diff"
git ls-files -o --exclude-standard -z | tar --null -T - -czf "$A/v31-yangi-fayllar.tgz"
cp .dev.vars "$A/v31.dev.vars" && chmod 600 "$A/v31.dev.vars"
cd "$R/AKTIV/_doyse_dhn"
git diff --binary HEAD > "$A/dhn-ishchi.diff"
git ls-files -o --exclude-standard -z | tar --null -T - -czf "$A/dhn-yangi-fayllar.tgz"
```

**1. Har branchga lokal arxiv tegi (GitHub ga push qilinmaydi)**
```bash
cd "$P"
for b in $(git for-each-ref --format='%(refname:short)' refs/heads); do git tag "arxiv/1910/$b" "$b"; done
git tag prod 7938c96
```

**2. `main` ni prodga ko'chirish**
```bash
git -C "$R/AKTIV/doyse_v31" switch --detach      # fayllarga tegmaydi, faqat main ni bo'shatadi
git -C "$P" branch -f main birlash-1910
git -C "$P" switch main
git -C "$P" branch -d birlash-1910
```

**3. Eski worktree'larni olib tashlash** (zaxira va teglar bor; `--force` — commit qilinmagan nusxalar uchun)
```bash
cd "$P"
for w in "$R/AKTIV/_doyse_dhn" "$R/AKTIV/_doyse_head" "$R/AKTIV/_doyse_kanal" "$R"/ARXIV/agent-worktrees/agent-*; do git worktree remove --force "$w"; done
git worktree prune
git branch -D dhn-full darslik-quiz-nurpay kanal-fix-prod fix/fan-separation-games $(git for-each-ref --format='%(refname:short)' 'refs/heads/worktree-agent-*')
git worktree list   # kutiladi: doyse_v31 (detached) + _doyse_prod19 [main]
```
Eslatma: `.wrangler/state` (lokal D1) ham shu papkalar bilan o'chadi — prod19 da o'zining nusxasi bor.

**4. `doyse_v31` dan deploy qilib bo'lmasin** (u `.git` va `node_modules` uchun qoladi, ishlash uchun emas)
```bash
cd "$R/AKTIV/doyse_v31"
mv deploy.sh deploy.sh.ESKI-ISHLATMA
mv DOYSE_DEPLOY.command DOYSE_DEPLOY.command.ESKI-ISHLATMA
printf '#!/bin/sh\necho "❌ doyse_v31 eski nusxa. Deploy faqat AKTIV/_doyse_prod19 (main) dan."; exit 1\n' > deploy.sh
```

**5. `deploy.sh` ga himoya** (`_doyse_prod19/deploy.sh`, `set -e` dan keyin; commit qilinadi)
```sh
B=$(git symbolic-ref --short -q HEAD || true)
[ "$B" = main ] || { echo "❌ Deploy faqat main branchdan (hozir: ${B:-detached})."; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "❌ Commit qilinmagan o'zgarish bor — wrangler papkani yuklaydi, commitni emas:"; git status --short; exit 1; }
git merge-base --is-ancestor prod HEAD || { echo "❌ HEAD oxirgi prod ($(git rev-parse --short prod)) ni o'z ichiga olmaydi — eski nusxa."; exit 1; }
```
va oxirida, muvaffaqiyatli deploydan keyin: `git tag -f prod HEAD`.
`prod` tegi tekshiruvi papkadan qat'i nazar ishlaydi: prod ishini o'z ichiga olmagan har qanday commit deploy qilinmaydi.
`birlash_deploy.sh` (bir martalik) dagi GitHub toza snapshot bosqichi `deploy.sh` ga ko'chiriladi, fayl o'chiriladi.

**6. Yo'llarni yangilash**
- `/Users/sultan/CLAUDE AI/.claude/launch.json` → `doyse-head-site` dagi `_doyse_head` → `_doyse_prod19`.
- `DOYSE/CLAUDE.md` 3-bo'limiga: «Asosiy papka — `AKTIV/_doyse_prod19` (main). Yangi ish uchun `git worktree add ../_doyse_<nom> -b <nom> main`; deploy faqat main ga birlashtirgandan keyin.»
- Xotira: `doyse-v31-profil` dagi «ASOSIY KOD doyse_v31» yozuvini yangilash.

**7. Tekshiruv**
```bash
git -C "$P" status --short   # bo'sh
git -C "$P" log --oneline -1 # 7938c96 (yoki hisobot commiti)
sh "$R/AKTIV/doyse_v31/deploy.sh"   # kutiladi: «❌ doyse_v31 eski nusxa…», exit 1
```
Shu hisobot fayli hozir commit qilinmagan — u `_doyse_prod19` da turganda deploy himoyasi ishlamaydi (git status toza emas). 5-qadamdagi `deploy.sh` o'zgarishi bilan birga commit qilinadi.

## 6. Ochiq savol

`dizayn/darslik/` prototiplarining v31 dagi keyingi nusxasi (13.10 19:26) faqat zaxirada qoladi. Kerak bo'lsa: `tar -xzf "$A/v31-yangi-fayllar.tgz" -C "$P" dizayn/darslik` → ko'rib chiqib `main` ga commit.
