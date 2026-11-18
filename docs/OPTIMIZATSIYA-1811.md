# doyse.uz optimizatsiya (18.11.2026) — reja va qarorlar

Noldan yozish bekor qilindi (docs/KOD-TAHLIL-1811.md), mavjud sayt joyida tozalanadi. Hammasi **bitta katta reliz**: vizual darvoza + e2e → sinov.doyse.uz → egasi → prod.

## Qarorlar (10 poll, 18.11 kech)
| # | Savol | Qaror |
|---|---|---|
| 1 | Mehmon boshqa bo'limni ochsa | Bosh ochiq qoladi, ustida kirish oynasi; kirgach o'sha bo'limga o'tadi |
| 2 | Kirgan foydalanuvchi Boshi | Ichki Bosh o'chiriladi; mehmon Boshi, faqat tugmalar «Davom etish», sarlavhada profil |
| 3 | SEO doirasi | Hamma sahifa, eng mayda bo'limchalar ham |
| 4 | URL | Haqiqiy manzil (`/fanlar/...`) hozir; eski `#/` havolalar yo'naltiriladi |
| 5 | SEO va kirish | HTML to'liq + JSON-LD `isAccessibleForFree:false` (Google registration-wall usuli), mehmonga kirish oynasi. Botga boshqa HTML berish (cloaking) — yo'q |
| 6 | Ulkan fayl | Kichik yadro (Bosh, kirish, menyu) + har bo'lim o'z bo'lagi |
| 7 | Admin kodi | Saytdan olib tashlanadi; `#/admin` → admin.doyse.uz |
| 8 | CSS tozalash | Ko'rinish piksel-piksel o'zgarmaydi |
| 9 | Kod ichidagi ma'lumot | Statik JSON fayllar, kerak bo'lganda yuklanadi |
| 10 | Reliz | Bitta katta reliz |

## Tartib
**A. Ko'rinish o'zgarmaydigan ishlar** — har qadamdan keyin vizual darvoza (296 surat, 6 rol) farq 0 bo'lishi shart:
1. ✅ O'lik kod (`apps/web/test/olik-kod.mjs`): bosilgan `V.*` ta'riflari va ishlatilmagan o'ramlar zanjiri, eski Simulyatsiya, ~60 ta chaqirilmaydigan funksiya/konstanta, build'ga kirmaydigan `v11.js/css`. Yamoqlar: `V.home` 11 → 1, `V.profil` 14 → 10; jami chegara 38 (`qatlam-chegara.json`, faqat kamayadi).
2. ✅ Admin saytdan chiqarildi (7): `admin.js`, `admin2.js`, `st6/st7` admin qismlari; AI oynasi va «Xato bor» → `ai.js`; `/admin` va `#/admin` → admin.doyse.uz.
3. Kod ichidagi ma'lumot → JSON (9).
4. ⏳ Fayl bo'lish (6): 1-qadam ✅ — mehmonga alohida `mehmon.<hash>.js` (gzip 176 KB, to'liq 346 KB; tezkor tekshiruv: `node apps/web/test/mehmon-tez.mjs "$PWD/apps/web/site"`); `yukla.<hash>.js` sessiyaga qarab tanlaydi; kirgach sahifa to'liq bundle bilan qayta yuklanadi. Qoldi: ≤100 KB gacha qisqartirish, kirgan foydalanuvchi uchun bo'limlarga bo'lish.
5. CSS: ishlatilmagan qoidalar o'chiriladi (coverage), qolgani `@layer`, `!important` kamayadi (8).
6. Yamoq zanjirlari: har `V.x` o'ramlari bitta funksiyaga yig'iladi.

**B. Ataylab o'zgaradigan ishlar** — egasi sinovda ko'radi, keyin bazaviy suratlar yangilanadi:
7. ✅ Ichki Bosh o'chdi, mehmon Boshi yagona (2): kirganda «Davom etish», o'yinlar → O'yinlar; A+ birinchi kirish → Abituriyent saqlandi.
8. ✅ Mehmonga faqat Bosh (1): boshqa manzil → Bosh + kirish oynasi, manzil eslab qolinadi (`dy_keyin`), kirgach ochiladi (`qoida.js`).
9. Haqiqiy URL + eski `#/` yo'naltirish (4).
10. ⏳ SEO (3, 5): 232 mavzu sahifasida endi hamma tushuncha va savollar (ochiq qism + `.yopiq` devor, JSON-LD `isAccessibleForFree:false`). Qoldi: kazus, o'yin, kurs, video sahifalari.

**To'siq:** `build_site.py` ga yangi qatlam fayli qo'shish va `olik-kod.mjs --tekshir` yiqilishi darvozada build'ni to'xtatadi.

## O'lchov
| | Oldin (prod a7a9ba7) | Hozir |
|---|---|---|
| platforma.js | 1 143 KB (gzip 381 KB) | 1 028 KB (gzip 346 KB) |
| Mehmon yuklaydigan JS | 1 143 KB (gzip 381 KB) | ~530 KB (gzip 176 KB) |
| Manba | — | −658 qator |

## Vizual darvoza (`apps/web/test/vizual`)
290 surat (6 rol × sahifalar, 2 rol telefonda), 4 worker, har test o'z Chrome'i, ~10–12 daqiqa. Tartib: urug' → vizual → e2e. Qo'riqchi: 4 daqiqa natija bo'lmasa to'xtaydi (Chrome xotira tugab o'lsa). Bazaviy suratlar gitda emas (shu Mac'da), ko'rinish ataylab o'zgarganda `VIZ_YANGILA=1`.
Refaktor isboti: `eski-yangi.sh` — eski build'dan baza, yangi build bilan solishtirish.
