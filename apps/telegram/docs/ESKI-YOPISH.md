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

## 25.11: jonli seminar xonasi → m6 (`src/m6xona.js`)

**Asosiy fakt.** Xonaning butun «dvigateli» `index.html` ichida (1017–1424 qatorlar) va u m6 rejimida ham yuklanadi: aloqa (`RT`, `rtStart/rtConnect/rpc`, WebSocket `/ws` + HTTP zaxira `pollRun`), qo‘shilish (`liveSync` → `join`), javob (`sendAns` → `ans`, 3 urinish), dalillar (`evRefresh` → `roomev`), anti-cheat (`lvx*` → `exit`), savol chizish va tekshirish (`qView`, `qResult`, `markMine`, `pjPaint` — `data.js` dagi `isOk`/`corrText`/`encMulti`). Eski interfeysga bog‘liq qismi faqat **ko‘rinish**: ekran funksiyalari `xt.js`/`v33.js` yordamchilarini chaqiradi (`XL`, `IC`, `xShield`, `xTeamCol`, `xClsHero`, `xConfirm`, `yInv`, `yCB`, `v3ShareSheet`) va eski CSS (`v33.css`, inline `<style>`) — ular m6 da yuklanmaydi/o‘chadi.

**Yo‘l.** Dvigatel tegilmaydi (server amallari va ketma-ketligi aynan bir xil). `m6xona.js` faqat m6 da yuklanadi va **ko‘rinish funksiyalarini** bir xil nom bilan almashtiradi (global funksiya bog‘lanishi — dvigatel ularni nomi bilan chaqiradi). Xona — m6 ichidagi to‘liq ekranli qatlam `#k-xn`, uning ichidagi `#clsLive` ga dvigatel yozadi. Savol tugmalari (`qView` belgilari: `.opt`, `.frag`, `.pj`, `.numin`, `.izb`) — `m6.css` oxirgi blokida m6 uslubida.

### Bosqichlar jadvali (eski → m6 ekran → server amali)

| # | Holat (`st`) | Eski (index.html) | m6 ekran (`m6xona.js`) | Server amali (o‘zgarmaydi) |
|---|---|---|---|---|
| 0 | Kirish havolasi `?room=KOD`, `r_KOD` QR, Dars tabidagi kod/«Qo‘shilish» | `renderCls` (kod kiritish) → `joinRoom` | `m6route` → `{k:'room'}` → `m6Room(KOD)`; Dars tabidagi kod formasi va QR ham shu yerga (sahifa qayta yuklanmaydi) | `room` (HTTP) |
| 1 | Xona tekshiruvi xatolari | `roomErr` matni | toast + Dars tabi (`room` → «Bunday xona yo‘q…») | `room` |
| 2 | Ulanish | `renderCls` → `#clsLive` «Ulanmoqda…», `rtStart` | `#k-xn` qatlam: sarlavha «JONLI · KOD», Dalillar, Chiqish; `rtStart` | WebSocket `/ws?room&sid&lang`, `ping` |
| 3 | Qo‘shilish | `liveSync` → `join` | o‘sha `liveSync` | `join` (+`progId`, `idp`, `re:1`) |
| 4 | Ism kerak (`err:'name'` yoki `nameOk` emas) | `nameForm` | `nameForm` — m6 karta + input | qayta `join` |
| 5 | Jamoa kerak (`err:'team'`) / akademik guruh (`ag`) | `teamForm` (pill) | `teamForm` — m6 jamoa tugmalari | `room` (jamoalar), `tg.team` (Telegram), qayta `join` |
| 6 | Tasdiq kutilmoqda / rad etildi (`pend`/`rej`) | `clsMsg` + «Qayta so‘rash» | `clsMsg` — m6 bo‘sh holat (Doysecha) + tugma | `join` `re:1` |
| 7 | Xona yo‘q, chetlatilgan, Telegram/Premium kerak, tarmoq | `clsMsg` | `clsMsg` m6 (Premium → `paySheet`) | — |
| 8 | Lobbi (`ph:'lobby'`) | `introScreen` (kod, ulanganlar soni, jamoalar, reja, o‘tgan safar, vazifa, 1-dalil) | `introScreen` m6: kod + soni kartasi, jamoa ro‘yxati (o‘zingiz belgilangan), reja chiplari, o‘tgan safar/vazifa, 1-dalil (qog‘oz), qoida | WS `st` |
| 9 | Bosqich ochilishi (1-savol, `qi:0`) | `stageIntro` (`#lvIntro` 3-2-1) | `stageIntro` m6 qatlami: bosqich nomi, qoida, o‘rin, sardor, oldingi bosqich, 3-2-1 | (server 1-savolga 6 s qo‘shadi) |
| 10 | Savol (`ph:'q'`) | `liveRender` savol kartasi: jamoa·ball, bosqich chipi, taymer, `qView` | `liveRender` m6: jamoa·ball, bosqich chipi `n/N`, taymer chizig‘i, savol «qog‘oz»da, variantlar m6 `.opt` | `ans` (q, v + `idp`) |
| 11 | Javobdan keyin kutish | `xWaitHtml` (jamoalar jadvali, keyingi savol) | `xWaitHtml` m6: «Javob qabul qilindi», jamoalar chiziqlari, qolgan vaqt | WS `st` |
| 12 | Javob ochildi (`reveal`) | `qResult` (+BONUS ×2), xato → `pushMist` | o‘sha `qResult`, m6 uslubida | — |
| 13 | Jamoa sardori + SOYA maslahati | `lvSoya` (`soya`, jamoa −2 ball) | `lvSoya` m6: sardor qatori + tugma, tasdiq `lvxConfirm` | `soya` |
| 14 | 50/50 va 💡 maslahat (do‘kon jokerlari) | `lvHelp` (`yInv`) | `lvHelp` m6: inventar — `v33.home.inv` (m6 `S.H`), do‘kon havolasisiz | `ses.help` |
| 15 | Ichki duel / Swiss / yarim final / final banneri | `duelBanner`, `swBanner` | m6 qizil «⚔ RAUND/FINAL» chipi + raqib | WS `st.duel` |
| 16 | Yarim final/final — tomoshabin (TOP-4 emas) | `duelWatch` | `duelWatch` m6: juftliklar + joriy savol matni | — |
| 17 | Pauza / ekran qulfi (`pz`/`lk`) | `clsMsg` | `clsMsg` m6 | — |
| 18 | Bosqich yakuni (`ph:'se'`) | `stageEndScreen` (foiz, chegara, jamoalar, DUEL chempioni, MVP, dalil ochildi/yopiq, shaxsiy ball, umumiy hisob) | `stageEndScreen` m6: katta foiz + chegara chizig‘i, jamoalar, chempion/MVP, yangi dalil qog‘ozi yoki qulf, shaxsiy ball, umumiy hisob | WS `st.res`, `roomev` (yangi dalil matni) |
| 19 | Dalillar papkasi | `go('jild')` | `#k-xn` dagi «Dalillar» → m6 sheet (ochilgan dalillar ro‘yxati, qog‘oz) | `roomev` |
| 20 | Gumon ovozi (`ph:'vote'`/`'ve'`) | `voteScreen` + `xConfirm` | `voteScreen` m6: gumonlanuvchilar kartalari, m6 tasdiq oynasi | `ans` (ovoz) |
| 21 | Yakun (`ph:'end'`, `fin`) | `endScreen` (podium, MVP, shaxsiy hissa, xatolar, ulashish) | `endScreen` m6: podium (m6 ustunlari), eng yaxshilar, hissa + savollar qatori, «Mashqqa»/«Dalillar», ulashish (Telegram share) | WS `st.fin` |
| 22 | Anti-cheat | `lvx*` (`#lvxWm` suv belgisi, `#lvxOv` ogohlantirish, `body.lvxHid` xiralash, 3-chiqishda qulf) | o‘sha mantiq; `lvxWm` faqat `#k-xn` ochiq bo‘lsa; `#lvxOv`, `#lvxWm`, xiralash — `m6.css` | `exit` |
| 23 | Kechikib kirgan (`lj_KOD`) | `lateRules` (modal) | `lateRules` m6 sheet | — |
| 24 | «👀 Ustoz kuzatyapti» (WS `watch`) | `yToast`/`xToast` | `window.yToast` → m6 toast | WS `watch` |
| 25 | Chiqish | `leaveRoom` (`xConfirm`) | m6 tasdiq oynasi; Telegram «Orqaga» ham shu; `leftRoom`, `?room` o‘chadi, Dars tabi | — (WS yopiladi) |

**Zaxira yo‘l (real seminar uchun).** `?room=KOD&eski=1` — eski interfeys (index.html M6 regexi `dk|eski`), hech narsa o‘chirilmagan. Ustoz talabaga shu havolani yuborishi mumkin.

**Bitta real seminardan keyin o‘chirish mumkin** (shu xona m6 da muammosiz o‘tsa): `index.html` dagi eski ko‘rinish funksiyalari (`renderCls`, `introScreen`, `stageEndScreen`, `voteScreen`, `endScreen`, `xWaitHtml`, `duelWatch`, `duelBanner`, `swBanner`, `stageIntro`, `lateRules`, `clsMsg`, `nameForm`, `teamForm`, `lvSoya`, `lvHelp`, `podium`, `docHTML`/`openDoc`) va `!M6` bilan yuklanadigan fayllar: `xt.js`, `v33.js`, `x.js`, `center.js`, `modes.js`, `v30.js`, `games.js`, `g31.js`, `dhn.js`, `oyin3core.js`/`oyin3.css`, `o3mini.js`, `glass.js`/`glass.css`, `arena.css`, `x.css`, `v33.css` (Mini App’dan; sayt `talaba.html` ularni hali ishlatadi — `apps/web/site` dan o‘chirilmaydi), inline eski `<style>` bloklari va `eski=1` yo‘li. Dvigatel (`RT`, `liveSync`, `liveRender` mantiqi, `lvx*`, `qView`) qoladi — u `m6xona.js` ga ko‘chiriladi.
