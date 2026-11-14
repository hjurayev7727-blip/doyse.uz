# Rejim (individual / jamoaviy) va Duel — qarorlar (12-poll, 22.10.2026)

## 0. Doska xatosi (22.10, ma'ruza 101+102+103)
Sabab: ma'ruza xonasining guruhi `101-102-103`.
- `auth.canRoom` buni ustoz guruhi deb tanimadi → doska/shtab WebSocket'i `auth` xatosi (doska «otkaz»).
- `dk.live` faqat `or_<guruh>` ni qidirdi, ma'ruza esa `orl_<guruh>` da → doska jonli xonani ko'rmadi.

Tuzatish (branch `doskafix`): `canRoom` ma'ruzada guruhlaridan birining ustoziga ruxsat beradi (scope.mineR bilan bir xil); `dk.live` `orl_` ni ham ko'radi; doskada «101 · 102 · 103 · ma’ruza» yoziladi; `test/maruza.test.mjs` ga regressiya qo'shildi.
Chiqarish: test → foydalanuvchidan «deploy» buyrug'i (poll 12).

## 1. Rejim tanlovi
| # | Savol | Qaror |
|---|---|---|
| 1 | Qayerda tanlanadi | Har xona ochishda: «👤 Har kim o'zi / 👥 Jamoa». Oxirgi tanlov guruh bo'yicha eslab qolinadi |
| 2 | Ma'ruzada jamoa | Jamoa = guruh (101 vs 102 vs 103) |
| 3 | Individual natija | Oddiy seminarda shaxsiy liga + jurnal + prestij; jamoa ligasi o'zgarmaydi. Ma'ruzada — faqat ma'ruza hisoboti (avvalgidek) |
| 4 | Doska (individual) | Jonli TOP-10; ma'ruzada qo'shimcha guruhlar o'rtacha balli; har kim o'z o'rnini telefonda ko'radi |

Mexanizm: xonada `solo: 1`. `who()` da jamoa = talabaning o'zi (masofaviydagi `r.masof` yo'li bilan bir xil); ma'ruzada talabaning guruhi alohida `lg` maydonida saqlanadi (guruhlar kesimi va hisobot uchun). `ses.end`: `solo` — jamoa ligasi yozilmaydi, shaxsiy liga/jurnal yoziladi.

## 2. Duel (individual va 4 dan ko'p jamoa)
| # | Savol | Qaror |
|---|---|---|
| 5 | Format | Swiss: 3 raund, hamma o'ynaydi, hech kim chiqmaydi → TOP-4 yarim final → final |
| 6 | Juftlash | 1-raund tasodifiy; keyin g'alabasi teng bo'lganlar o'zaro (yaqin ball), bir raqib qaytarilmaydi |
| 7 | Toq son | «Soya» raqib = o'sha raundning o'rtacha natijasi; bye har raundda boshqa odamga |
| 8 | Raund | 3 savol; ko'p to'g'ri yutadi, teng bo'lsa umumiy tezlik |
| 9 | Final paytida qolganlar | Faqat tomosha (doska va telefonda final jonli) |
| 10 | Jamoaviy Duel | Jamoa > 4 bo'lsa — xuddi shu Swiss + TOP-4 final; ≤ 4 — hozirgi 1–2, 3–4, final |
| 11 | Doska | Barcha juftliklar (ko'p bo'lsa sahifalab aylanadi) |
| 12 | Chiqarish | Doska tuzatishi alohida, deploy oldidan so'raladi |

Savollar soni: Swiss 3 × 3 + yarim final 3 + final 3 = 15 (hozir 9). Konstruktorda Duel soni 3 ga karrali qoladi; 15 dan kam bo'lsa Swiss raundlari qisqaradi (9 → 1 raund + yarim final + final).

Hisoblash (server, `r.duel`):
- `seed` — bosqich boshidagi ishtirokchilar (javob bergan, chiqarilmagan).
- Raund k (k = 0..2): `pairs[k]` — juftlar ro'yxati `[a, b]` yoki `[a, '~']` (soya). Juftlash raund boshida (idx % 3 === 0) hisoblanadi va saqlanadi — keyin o'zgarmaydi.
- Raund g'olibi: 3 savoldagi to'g'ri javoblar yig'indisi, teng bo'lsa ms yig'indisi kichigi. Soya: shu raunddagi barcha javoblar o'rtachasi (to'g'ri soni va ms).
- TOP-4: g'alabalar → to'g'ri javoblar → tezlik. Yarim final 1–4, 2–3; final — g'oliblar.
- Telefon: «Raund 2/3 · Raqibingiz: Ali V. · 1:0»; yarim final/finalda ishtirok etmaganlarga «👀 Final — tomosha» (javob tugmalari yo'q).
- Bo'ldi duel balli: g'alaba +3, durang yo'q; finalchilarga bonus — eski DUEL ballari bilan moslashtiriladi (alohida tekshiriladi).

Keyingi qadam: avval namuna (telefon + doska ekranlari HTML) → tasdiq → kod → test → deploy buyrug'i.
