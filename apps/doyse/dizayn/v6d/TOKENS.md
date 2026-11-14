# DOYSE v6d «Zumrad + Marjon» — tokenlar

Namuna: `namuna.html` (`.p1` = tavsiya, `.ph.dk` = Telegram tungi). Tuzilma va sifat — A+ v6g (tab bar, bitta hero + maskot pufagi, havola plitalari, 3D tugmalar, mashq varaqlari, yo‘l xaritasi, yangiliklar + HAMKOR, skelet, .lite). Kimlik — DOYSE ning o‘zi. Kodga ko‘chirish — tasdiqdan keyin.

## A+ dan bir qarashda farq
| | A+ v6g | DOYSE v6d |
|---|---|---|
| Asosiy yuza | qirollik ko‘k #1F5BFF | zumrad #00A389 |
| Asosiy tugma | oltin #FFC94D | marjon #FF6B4A (to‘q matn #3A0E00) |
| Shrift | Unbounded + Onest | Rubik + Golos Text |
| Logo | «Huquq» + sertifikat | «doyse» (marjon «o») + Bolg‘a-D |
| Maskot | A’lobek (sertifikat varaq) | Doysecha (jonli papka, yorlig‘i fan rangida) |
| Markaziy tab | «A+» | Bolg‘a-D belgisi «DOYSE» |

## Palitralar
| Token | p1 Zumrad+Marjon (tavsiya) | p2 Binafsha+Laym | p3 Malina+Moviy |
|---|---|---|---|
| --pri / --pri2 / --pri3 | #00A389 / #008A74 / #006352 | #6C3BFF / #5728E6 / #3E17B0 | #E0245E / #C21A4F / #8E0F37 |
| --acc (hero progress, bezak) | #9FF5E0 | #D7F96B | #9BE6FF |
| --on-pri | #E6FFF8 | #F0EAFF | #FFE9F0 |
| --soft / --soft-line | #E3F7F1 / #A8E6D7 | #EFE9FF / #CBB8FF | #FFE7EE / #FFB8CB |
| --link | #00806B | #5A2BE8 | #C21A4F |
| --btn / --btn-edge / --btn-ink | #FF6B4A / #D2462A / #3A0E00 | #B8F03C / #86B81B / #1E2A00 | #2EC5FF / #1596C9 / #00303F |
Nega p1: A+ ko‘k/oltin va Ilmiy agent indigosidan eng uzoq; p2 binafsha Ilmiy agentga yaqin; p3 malina «xato» qizilga yaqin.

## Umumiy (yorug‘ / tungi)
--bg #FFFFFF / #17212B · --card #FFFFFF / #1E2A36 · --ink #0B2A26 / #F2F6FB · --mute #4D6662 / #9AAFC0 · --hint #6A7F7B / #8093A8 · --line #E2ECEA / #2A3A4B · --line2 #C9D8D5 / #0F171F · --sf #F4F8F7 / #1E2A36 · --tg #1F8FE5 / #6AB3F3.
Mashq: ok-fill #19C37D, ok-edge #0E9460, ok-sheet #D7F5E5, ok-ink #145A3C, ok-btn #0E9460; no-fill #FF5A6A, no-edge #D23A4A, no-sheet #FFE3E6, no-ink #7A1B27, no-btn #E5394B; fire #C2410C (seriya). Tungi qiymatlar namunada `.ph.dk`.
Fanlar (src/fan.mjs FAN_DEF, o‘zgarmaydi): jh #F5B83D · dhn #0E9F9A · xoh #06B6D4 · kh #A855F7 · fh #3B82F6 · mol #10B981 · mul #84CC16 · mh #F97316.
Jamoalar: BAYT #E5394B · LOGOS #1D9BF0 · SIGMA #7C3AED · QALQON #0E9F6E · AMID #F97316 (qalqon + harf).
Javob shakllari: uchburchak #E5394B · romb #1D9BF0 · doira #FFC94D (to‘q matn #3A2600) · kvadrat #16A34A; har biri 6 px 3D qirra.

## Shrift
Rubik 700–900 — sarlavha (26), raqam, tugma (16/800, KATTA HARF, .06em), logo yozuvi. Golos Text 400–800 — matn (14.5–15.5), meta (12.5–13.5). Ikkalasi ham lotin + kirill. Prod: self-host woff2.

## Shakl
Radius: tugma 16, karta 20, hero 26, plita 20, chip 14. 3D: tugma `0 5px 0 edge`, karta `0 4px 0 line`, javob plitasi `0 6px 0 edge`. Hoshiya 2 px.
Tab bar: Bosh · Tayyorlov · [DOYSE] · Dars · Profil; faol tab — yumshoq zumrad fon + hoshiya.
Vazifalar: Bosh — bugungi qadam, seriya, 3 havola (seminar, duel, kunning ishi). Tayyorlov — 8 fan, bo‘lim banneri, yo‘l xaritasi, mashq. DOYSE — yangiliklar, karusel, HAMKOR (A+ Huquq, Ilmiy agent), TOP-10. Dars — jonli seminar (lobbi → savol → kutish → podium). Profil — statistika, nishonlar, sozlamalar, Premium holati.

## Logo
1. **Bolg‘a-D** (tavsiya): zumrad «D» ichida oq bolg‘a kesimi + marjon taglik. Avatar: zumrad doira, oq «D», zumrad bolg‘a.
2. **8 qatlam**: «D» 8 ta fan rangidagi qatlamdan.
3. **Dosye + belgi**: zumrad dosye yorlig‘i + marjon/oq «to‘g‘ri» belgisi.
Yozuv: «doyse» Rubik 800, siyoh, «o» marjon.

## Doysecha
Jonli papka: zumrad tana (#2BC7AE, soya #13A891, orqa #0E8C78), 3 px siyoh kontur, oq varaq, yorliq — fan rangi. 6 kayfiyat: Salom, To‘g‘ri!, Hechqisi yo‘q, O‘ylayapti, Hayratda, G‘olib. Podiumda jamoa rangida.

## Harakat va unumdorlik
Faqat transform/opacity. Doysecha: nafas `scaleY 1→1.025` (3.2 s) + ko‘z qisish `scaleY` (5 s). Har ekranda faqat birinchi maskot jonli (`.still` qolganlarida); JONLI nuqta bor ekranda maskot jim — ≤ 2 cheksiz animatsiya. IntersectionObserver `.off`, `visibilitychange` `.paused`, `.lite` (reduced-motion yoki Telegram-Android LOW). Jonli hisoblagichlar faqat raqamni yangilaydi. Skelet ranglari: --skel #EDF3F2 / #223040.

## Premium (src/premium.mjs)
Oylik 19 000 / 30 kun, semestr 49 000 / 120 kun (oyiga 12 250), sinov 3 kun, jamoa −25% (4 kishidan), taklif 9 900 (24 soat). To‘lov: Payme + karta cheki; Stars kodda bor, o‘chiq. Admin KV tarifi bo‘lsa — u ustun.
