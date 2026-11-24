# Mini App: eski interfeysni yopish (24.11.2026)

Maqsad: `?room=`, `?duel=`, `?cert=` va noma'lum `?hub=` havolalari eski interfeysga (`eski=1`) o'tmasin — m6 o'zi ochsin.

## Bugun qanday ishlaydi (o'qib chiqildi)

| Oqim | Eski kod | Server amallari (`apps/api/src`) |
|---|---|---|
| Sertifikat `?cert=ID` | `web/site/center.js` — `certOpen` (oyna), `certPage` (`&print=1` — chop etiladigan sahifa), `certHtml` | `cert.get` (ochiq, profilsiz) |
| Jonli duel `?duel=ID` | `center.js` — `duelJoin`, `duelLoop` (har 1–1,5 s `duel.state`), `duelAns`, `duelCancel`; anti-cheat `acStart` → `cheat` | `duel.join`, `duel.state`, `duel.ans`, `duel.cancel`, `cheat {kind:'duel'}` (`center.mjs` 714–860) |
| Jonli seminar `?room=KOD` | `index.html` 1020–1530 (WebSocket `/ws`, `room`, `join`, `st`, `roomev`, `ses.help`, jamoa/ism shakllari, bosqichlar, dalillar, ichki duel/yarim final, SOYA maslahati, anti-cheat `lvx`) + `xt.js`/`v33.js` yordamchilari (`XL`, `XD`, `IC`, `xShield`, `xConfirm`), `data.js` (bosqichlar), `doyse.js` (dalillar) | `room`, `join`, `st`, `roomev`, `ses.help`, `tg.team`, WebSocket |
| `?hub=hw/goal/var/modes/…` | `center.js` `centerBoot` (uyga vazifa, maqsad), `modes.js` | — |

## Reja

1. **Sertifikat → m6.** `certOpen(id)` — m6 oynasi (haqiqiy/topilmadi, ism, guruh, natija, sana, «Chop etish / PDF»). `certPage(id)` (`&print=1`) — butun sahifa A4 sertifikat, uslubi `m6.css` dagi `.k-cert` (ranglar token blokida). `index.html` M6 regexidan `cert`/`print` olinadi.
2. **Jonli duel → m6.** `liveDuel(id)` — m6 overlay: kutish (havola + bekor qilish), 3-2-1, savol (12 s taymer, A–D), raqib hisobi, natija. Polling eski bilan bir xil (`duel.state` 1–1,5 s), javob `duel.ans`. Ilovadan chiqish: `cheat {kind:'duel'}` — 2-chiqishda joriy savol 0 ball, 3-chiqishda qolgan savollar javobsiz (server qoidasi o'zgarmaydi). «Do'stni chaqirish» va `duel_` QR ham shu ekranga.
3. **Noma'lum `hub`** → eski oqim o'rniga: `hw`, `goal` → Bosh; `var`, `modes` → Mashq; qolgani → Bosh.
4. **Jonli seminar xonasi — ko'chirilmaydi (bu bosqichda).** Sabab: ~500 qator jonli kod (WebSocket, 6 xil bosqich, dalil hujjatlari, jamoa sardori, ichki yarim final/final, SOYA, anti-cheat) eski qatlamlar (`xt.js`, `v33.js`, o'yin dvigatellari) ustiga qurilgan; proyektor bilan sinab bo'lmaydi — qayta yozish real seminarni buzish xavfi. Shuning uchun `?room=` hozircha `eski=1` bilan ochiladi va eski fayllar faqat shu holatda yuklanadi. Alohida ish: xonani m6 da qayta yozish + o'qituvchi proyektori bilan sinov.
5. Testlar (`test.mjs` 7 va 9-bo'limlar) yangi marshrutga moslanadi; `docs/mock.js` ga `cert.get`, `duel.*` javoblari va `?shot=` qo'shiladi.

## Natija

- Duel, sertifikat, `hub` — eski interfeyssiz.
- `?room=` — eski interfeys qoladi (yuqoridagi 4-band).
