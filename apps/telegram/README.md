# @doyse/telegram — DOYSE Telegram Mini App (`mini.doyse.uz`)

Talaba ilovasi alohida statik sayt sifatida, doyse.uz bilan bir xil yorug' ranglarda.

```
npm run build -w @doyse/telegram   # → apps/telegram/dist (Cloudflare Pages shu papkani yuklaydi)
npm test -w @doyse/telegram
```

## Tuzilma

| Joy | Nima |
|---|---|
| `src/index.html` | Mini App sahifasi — `apps/web/site/talaba.html` dan ajratilgan nusxa, inline CSS dagi ~200 ta qattiq rang tokenlarga almashtirilgan |
| `src/mini.css` | Oxirgi rang qatlami: eski qatlamlarning o'zgaruvchilari (`--bg`, `--x-*`, `--y-*`, `--ac`…) → `packages/ui/tokens.css` tokenlari |
| `src/manifest.json`, `src/_headers` | Mini App'ning o'z PWA manifesti va CSP |
| `build.mjs` | `src/` + `apps/web/site` dagi umumiy fayllar + tokenlar → `dist/` |
| `docs/*.png` | 14.11 dagi eski (v33) skrinshotlar 16.11 da `EKOTIZIM/ARXIV/dizayn-2026-11-16/telegram-docs/` ga ko'chirildi; yangisini `docs/shot-prep.sh` bilan olish mumkin |

**Umumiy fayllar nusxalanmaydi.** `x.js`, `data.js`, `v33.js`, `x.css`, shriftlar va h.k. build vaqtida `apps/web/site` dan olinadi (ro'yxat `index.html` dagi havolalardan avtomatik). Sabab: ularni hozir prod `talaba.html`, `shtab.html`, `panel.html` ham ishlatadi — manba bitta qolsin. Faqat Mini App'niki bo'lganlari ham (`arena.css`, `v33.css`, `center.js`, `modes.js`, `v30.js`, `games.js`, `g31.js`, `o3mini.js`) hozircha o'sha yerda: prod `talaba.html` ularsiz ishlamaydi. Prod `mini.doyse.uz` ga to'liq o'tgach ularni `src/` ga ko'chirish mumkin.

**Ranglar.** `tokens.css` dan faqat 1-bo'lim (tokenlar) olinadi — qolgan bo'limlar sayt klasslariga (`.pill`, `.ghost`…) yozilgan va Mini App klasslari bilan to'qnashadi. `x.css`/`v33.css`/`arena.css` sayt bilan umumiy, shuning uchun manbada o'zgartirilmaydi: build `dist` nusxasidagi eski zumrad (hue 163–178) va marjon (hue 8–18) ranglarini tokenlarga almashtiradi (`recolor`). Holat ranglari (to'g'ri/xato), fan ranglari, «Tungi sud» mavzusi tegilmaydi. Telegram qorong'i bo'lsa ham ilova yorug' (`html.dk` olib tashlanadi), Telegram sarlavha/fon/pastki panel rangi — `--c-bg`.

**Test** (`test.mjs`): dist da har bir havola bor; inline CSS va `mini.css` da qattiq rang yo'q; dist dagi `x.css`/`v33.css`/`arena.css` da eski palitra qolmagan; 16 ta matn/fon token jufti WCAG AA (≥ 4,5:1).

## Skrinshotlar

`sh docs/shot-prep.sh` → `docs/_shot/` (dist + `docs/mock.js`: `/api` sahifa ichida javob beradi, prodga so'rov ketmaydi). Keyin Chrome (chrome-devtools) da `file://…/docs/_shot/index.html`, 375×812; kontrast tekshiruvi — `docs/aa.js`.

## Jonli seminar xonasi simulyatsiyasi (25.11)

Xona m6 da (`src/m6xona.js`; dvigatel `index.html` da; zaxira `?room=KOD&eski=1`). To‘liq sessiya: `sh docs/shot-prep.sh`, so‘ng `docs/_shot/index.html?room=AB12&sim=1` (375×812, Playwright route bilan `https://mini.doyse.uz/` ga bog‘lab) va `await __SIM.run()` → `{ok, fail, log}`. `docs/xona-sim.js` — soxta WebSocket/server va ustoz ssenariysi (2 jamoa, jamoa tanlash, lobbi, savol, joker, SOYA, anti-cheat, bosqich yakuni, ichki duel, tomosha, pauza, ovoz, yakun, chiqish). Oxirgi natija va har bosqich skrinshoti: `docs/xona-m6/`.
