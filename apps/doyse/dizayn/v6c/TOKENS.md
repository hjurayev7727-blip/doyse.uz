# DOYSE v6c «Sariq papka» — tokenlar

Namuna: `namuna.html` (`:root`). Asos: TADQIQOT.md. Ishlab chiqarish kodi emas.

## G‘oya
Bitta imzo rang — DOYSE logotipidagi **sariq papka** — urg‘u emas, asosiy sirt: jonli seminar, lobbi, natija, Premium, proyektor sariq fonda. Matn doim qora siyohda (sariq ustida oq matn yo‘q — Kahoot saboqi). 8 ta huquq fani = 8 ta yorqin rang. Jonli o‘yin: shakl + rang + katta tugma.
A+ dan farqi: A+ — qirollik ko‘k + oltin, 3D Duolingo tugmalar, sertifikat maskot. DOYSE — sariq/siyoh, tekis tugmalar (yumshoq soya), qalin konturli papka maskot, Dela Gothic sarlavha.

## Ranglar
| Token | Qiymat | Vazifa | Kontrast |
|---|---|---|---|
| --y | #FFC81E | imzo sirt, sariq tugma | siyoh matn 11:1 |
| --y2 / --y3 / --yd | #FFE27A / #FFF4C7 / #E0A800 | bezak, och fon, soya | — |
| --ink | #1A1238 | matn, asosiy tugma (sariq yozuv) | oqda 17:1 |
| --ink2 / --ink3 | #4B4466 / #6E6888 | ikkinchi matn / meta | oqda 9:1 / 5.3:1 |
| --bg / --sf / --sf2 / --line | #FFFFFF / #F5F3FA / #ECE8F5 / #E2DDEE | fon, karta, trek, chiziq | — |
| --red | #FF3D57 | JONLI, streak, nishon | faqat belgi/qalin yirik |
| --ok / --bad | #16A34A / #E11D48 | to‘g‘ri / xato | — |

Fanlar (src/fan.mjs FAN_DEF id): jh #E63946 · dhn #0EA5A4 · xoh #1D9BF0 · kh #8B5CF6 · fh #D9468F · mol #22A559 · mul #6FA312 · mh #F7781E. Fan kartasida oq nom ≥18 px qalin (yirik matn 3:1), holat — oq yorliqda siyoh matn.
Jamoalar: BAYT #FF3D57 · LOGOS #1D9BF0 · SIGMA #8B5CF6 · QALQON #22A559 · AMID #F7781E (doim qalqon + harf).
Javob shakllari: uchburchak #E63946 · romb #1D9BF0 · doira #FFC81E (siyoh matn + siyoh kontur) · kvadrat #16A34A.

## Shrift (lotin + kirill, Google Fonts)
- **Dela Gothic One** — logo, ekran sarlavhasi (30), raqamlar (taymer, ball, xona kodi), proyektor savoli (46).
- **Manrope 500–800** — hamma matn: savol 22/800, matn 15–16, meta 13.5, tugma 17/800.
Prod: self-host woff2, latin + latin-ext + cyrillic subset.

## Shakl
Radius: tugma 16, karta 20–24, fan kartasi 22, chip 99. Tugma balandligi 58 (asosiy), 48 (ikkinchi). Soya — yumshoq, ofsetli; qattiq «3D» pastki soya YO‘Q.
Qoida: **har ekranda bitta asosiy tugma** (pastda, qora yoki sariq), qolgani — ro‘yxat qatori yoki matnli havola.

## Logo
1. **Papka-D** (tavsiya): sariq papka siluetining o‘zi «D», ichida siyoh «D» teshigi, 4 px siyoh kontur. Avatar — siyoh doirada sariq belgi.
2. **Jonli tablo**: siyoh yumaloq kvadratda sariq «D» + qizil JONLI nuqta.
3. **Doysecha yuzi**: ko‘zli papka.
Yozuv: «DOYSE» Dela Gothic One, siyoh, ostida sariq marker chizig‘i. Shior: «Barcha huquq fanlari — bitta dosyeda».

## Doysecha
Sariq papka tanasi, 3.6 px siyoh kontur, oq varaq, katta ko‘zlar; pozalar: asosiy, To‘g‘ri!, Hechqisi yo‘q, Boshlovchi (mikrofon). Fan ekranlarida fan rangini oladi (tana = fan rangi, orqa = 22% to‘q).

## Harakat
Faqat transform/opacity; ≤2 cheksiz animatsiya (Bosh: JONLI nuqta + Doysecha tebranishi; Lobbi: JONLI + Doysecha; qolganlarida 0). IntersectionObserver `.off`, `visibilitychange` `.paused`, `.lite` (reduced-motion yoki Telegram-Android LOW). Ball sanog‘i 900 ms `textContent`; podium ustunlari `scaleY` bilan o‘sadi; jonli hisoblagich — faqat raqam.
Haptika: tanlash — impact light; javob yuborildi — impact medium; to‘g‘ri — success; xato — error; xavfli tasdiq — warning.

## Premium (src/premium.mjs)
Oylik 19 000 / 30 kun (100 Stars, Stars hozir o‘chiq), semestr 49 000 / 120 kun (oyiga 12 250), sinov 3 kun, jamoa −25% (4 kishidan), taklif OFFER_PRICE 9 900 (24 soat). To‘lov: Payme (PAYME_LIVE=1) + karta cheki. Admin KV tarifi bo‘lsa — u ustun.
