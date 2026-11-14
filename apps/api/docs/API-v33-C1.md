# DOYSE v33 — C1: talaba ilovasi (hisobot)

Yangi endpoint yo'q — S1 (`docs/API-v33-S1.md`) va S2 (`docs/API-v33-S2.md`) dagi amallar ishlatiladi.

## Fayllar
- `site/v33.css` (yangi) — namuna tokenlari (yorug'/qorong'i, Telegram temasi `html.dk`), DHN — ko'k fan rangi (`html.f-dhn`), «Tungi sud» mavzusi (`html.th-tungi`), shisha tab-bar, 3D plitkalar, hero, karusel, savol/natija qatlami, tantana, lite va reduced-motion.
- `site/v33.js` (yangi, oxirgi qatlam) — 5 tab ekranlari (Bosh · Mashq · DOYSE · Dars · Profil), savol ekrani, Story kartasi, rol almashtirgich, QR skaner, Xato kitobiga avtomatik yozish.
- `site/talaba.html` — v33 fayllari ulandi; `dk_` start_param → `/panel?dk=…` (bir marta, sikl yo'q); WebSocket `{t:'watch'}` → «👀 Ustoz kuzatyapti» (toast + haptik); `g:'Y'`/`'J'` savol yorlig'i; `// v33-S2:` — 50/50 / maslahat joyi.
- `site/dhn.js` — arena seminar rejasi (o'rin → tur: Blits, Vaziyat, Juftlash, Duel, Tasnif, Atamalar yomg'iri) bosqich nomi, chizig'i va lobbi rejasi.
- `site/center.js` — `// v33-S2:` izohi.

## Ishlatilgan amallar
`v33.home` (ochilishda 1 marta + 5 daqiqada, keshdan darhol chiziladi `dy_v33h`), `dt.get`/`dt.ans` (har javob), `xk.due`/`xk.ans` (Xato kitobi va mijozda baholanadigan mashqlar: bosqich `answer`, `modeAns`, `dhAns` — 6 s to'plab, ≤ 80), `ser.get`/`ser.done`, `pair.invite`/`pair.join` (start_param `pair_…`)/`pair.leave`, `sim.start`/`sim.finish`, `shop.buy`/`shop.equip`, `g31.list` (karusel, keshlanadi), `top` (reyting sahifasi), `tg.join` (QR `j_…`), `whoami` (faqat qurilmada ustoz kaliti `dyT_tok` bo'lsa — rol almashtirgich).

## Qarorlar / cheklovlar
- Shrift: Bricolage Grotesque + Manrope (namunadagidek; o'zimizda, `site/fonts`: @fontsource-variable/manrope 5.3.0, SIL OFL 1.1), Google Fonts so'rovisiz (tezlik-v6 qarori). CSP o'zgarmadi.
- Namuna bilan yonma-yon rasmlar: `dizayn/v33/parity/` (chap — namuna, o'ng — haqiqiy ilova).
- Rol almashtirgich faqat qurilmada amaldagi ustoz/admin kaliti bo'lsa (panel orqali kirgan yoki «Talaba ko'zi»); Ustoz/Admin → `/panel` (`dyT_pnView` = 't'/'a').
- Olib tashlandi (ko'rinmaydi): eski Bosh (#center, v3Top), Tayyorlov katakchalari, «Xatolar jildi» qatori (→ Xato kitobi), eski «Imtihon» (→ simulyator), v21 «DOYSE yangilandi» oynasi, DOYSE karuseli/TOP-10 (→ reyting sahifasi).
- AI ovoz — `speechSynthesis`; tugma faqat qurilmada ovoz bo'lsa (uz → tr → ru → istalgan).
- Story: 1080×1920 canvas → `shr.put` → `shareToStory`; Telegram tashqarisida — `navigator.share` yoki yuklab olish.
- Yangi matnlar i18n lug'atida yo'q (rus/ingliz tilida o'zbekcha ko'rinadi).

Skrinshotlar: `dizayn/v33/c1/`.
