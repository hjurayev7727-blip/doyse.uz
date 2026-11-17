# doyse.uz kod tahlili (18.11.2026)

## Xulosa
**Sayt fronti (apps/web) — ha, tartibsiz.** Mini App (apps/telegram) va server (apps/api) nisbatan tartibli.

## Sayt fronti — raqamlar
| O'lchov | Qiymat | Ma'nosi |
|---|---|---|
| Qatlam fayllari | 68 JS + 56 CSS (platforma-v3…v6) | Har yangi dizayn eski ustiga «yamoq» bo'lib yozilgan |
| `V.profil` qayta yozilgan | **15 marta** | Profil 15 ta faylda o'rab-o'rab o'zgartiriladi — bittasini o'zgartirsang, boshqasi buziladi |
| `V.home` qayta yozilgan | 10 marta | Bosh sahifa 10 qatlamdan o'tadi |
| `!important` | **1 308 ta** | Uslublar bir-birini kuch bilan bosadi (17.11 shrift xatosi shu sabab) |
| Chizilgandan keyin DOM'ni o'zgartiruvchi kuzatuvchilar | 7 ta (MutationObserver) | Sahifa chiziladi, keyin 7 ta skript uni qayta tuzatadi — miltillash, sekinlik |
| `route()` qayta yozilgan | 4 joyda | Yo'naltirish bir necha qatlamda |
| Bir xil nomli funksiyalar | `svg` ×7, `act` ×4, `ic` ×3 | Qaysi biri ishlayotgani noaniq |
| Yig'ilgan fayl | JS 1,14 MB, CSS 686 KB | Telefonda sekin internetda 3–6 s |
| Blok ichida yopiq qatlamlar | talaba.js va boshqalar | Boshqa qatlam ma'lumotiga yeta olmaydi (17.11 `RK is not defined`) |
| `site/` | 9 alohida HTML + 39 JS, 76 MB | Eski sahifalar (shtab, panel, talaba…) alohida kod bilan |

## Mini App (apps/telegram)
- `m6.js` 126 KB bitta fayl, `m6.css` 63 KB — tartibli, testlari bor (`test.mjs`, kontrast va token tekshiruvi).
- `index.html` 190 KB — ichida eski Mini App kodi ham turibdi (Eski ko'rinish uchun).

## Server (apps/api)
- 138 modul, 121 test fayli, deploy darvozasi (sayt e2e 314 tekshiruv) — yaxshi.
- Manba hajmi 10,5 MB — asosan savol banklari kod ichida (`*_data.mjs`). Worker chegarasiga (3 MiB gzip) yaqinlashadi.

## Xavflar
1. Har yangi o'zgarish eski qatlam bilan urishadi — xato topish va tuzatish vaqti oshib boradi.
2. Sayt va Mini App bir xil narsani (Bosh, profil, reyting) ikki xil kod bilan qiladi — ikki baravar ish, nomuvofiqlik.
3. Yig'ilgan fayllar katta — sekin internetda birinchi ochilish uzoq.
4. Savol banklari worker ichida — hajm chegarasi yaqin.

## Qarorlar (12 poll, 18.11)
1. Sayt noldan qayta yoziladi; eski logika va funksiyalar saqlanadi.
2. Sayt uchun alohida toza kod (SvelteKit, Cloudflare Pages).
3. Avval to'liq funksiya ro'yxati → egasi tasdig'i → yangi kod shu ro'yxat bo'yicha tekshiriladi.
4. yangi.doyse.uz da parallel (prod API, Access bilan), tayyor bo'lgach bir kunda almashtiriladi, eski 2 hafta zaxirada.
5. Doira: mehmon (WOW, SEO), kirgan foydalanuvchi, ustoz. Shtab va panel kirmaydi.
6. Haqiqiy URL (/fanlar/...), eski #/ havolalar yo'naltiriladi.
7. Dizayn — «Yurist daftari», avval 3 ekran namuna.
8. Playwright funksiya + vizual testlar deploy darvozasida.
9. Qayta yozish davomida eski saytga faqat xato tuzatish.
