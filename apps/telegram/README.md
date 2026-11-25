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

**Umumiy fayllar nusxalanmaydi.** `score.js`, `data.js`, `doyse.js`, `lang.js`, `doysecha.js`, shriftlar va h.k. build vaqtida `apps/web/site` dan olinadi (ro'yxat `index.html` dagi havolalardan avtomatik). Ular sayt bilan umumiy — manba bitta. **25.11 tozalash:** Mini App faqat m6; eski interfeys qatlamlari (`x.js`, `xt.js`, `v33.js`, `v30.js`, `center.js`, `modes.js`, `dhn.js`, `games.js`, `g31.js`, `oyin3core.js`, `glass.*`, `x.css`, `v33.css`, `arena.css`) Mini App'ga yuklanmaydi (saytda qoladi).

**Ranglar.** `tokens.css` dan faqat 1-bo'lim (tokenlar) olinadi — qolgan bo'limlar sayt klasslariga (`.pill`, `.ghost`…) yozilgan va Mini App klasslari bilan to'qnashadi. Ilova faqat yorug' (`html.dk` olib tashlanadi), Telegram sarlavha/fon/pastki panel rangi — `--c-bg`. m6 ranglari faqat `m6.css` tokenlarida.

**Test** (`test.mjs`): dist da har bir havola bor va `?v=` mazmun xeshi; eski qatlamlar yuklanmaydi; inline CSS va `mini.css` da qattiq rang yo'q; tokenlar va m6 juftlari WCAG AA (≥ 4,5:1); m6 marshrut/rejim/tarif/kirill/xona statik testlari.

## Skrinshotlar

`sh docs/shot-prep.sh` → `docs/_shot/` (dist + `docs/mock.js`: `/api` sahifa ichida javob beradi, prodga so'rov ketmaydi). Keyin Chrome (chrome-devtools) da `file://…/docs/_shot/index.html`, 375×812; kontrast tekshiruvi — `docs/aa.js`.

## Jonli seminar xonasi simulyatsiyasi (25.11)

Xona m6 da (`src/m6xona.js`; dvigatel `index.html` da; eski `?eski=1` zaxirasi 25.11 da olib tashlandi). To‘liq sessiya: `sh docs/shot-prep.sh`, so‘ng `docs/_shot/index.html?room=AB12&sim=1` (375×812, Playwright route bilan `https://mini.doyse.uz/` ga bog‘lab) va `await __SIM.run()` → `{ok, fail, log}`. `docs/xona-sim.js` — soxta WebSocket/server va ustoz ssenariysi (2 jamoa, jamoa tanlash, lobbi, savol, joker, SOYA, anti-cheat, bosqich yakuni, ichki duel, tomosha, pauza, ovoz, yakun, chiqish). Oxirgi natija va har bosqich skrinshoti: `docs/xona-m6/`.
