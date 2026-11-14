# Kontent: kanal kalendari, Reels ssenariylari, reklama matnlari

Strategiya: [`MARKETING.md`](MARKETING.md). Bu fayl — tayyor matnlar (2026-10-01).

## 1. Kanal kalendari (2–15 oktabr) — bazada, bot o'zi chiqaradi

`channel_posts` jadvalida, `@huquq_klubi`, id 4–43. Cron: 08:00 va 20:00 (eslatma), 12:00 va 13:00 (kanal).

| Vaqt | Nima | Manba havolasi |
|---|---|---|
| 08:00 | Kunlik quiz — tasodifiy savol, izoh bilan (14 ta) | `src_kanal_quiz` |
| 13:00 | "Ko'p xato qilinadigan savol" — platforma statistikasi (0–56%), javob spoyler ostida (4–15-okt, 12 ta) | `src_kanal_xato` |
| 20:00 | Maslahat / ishonch / sotuv: 2-okt tanishuv, 3-okt musobaqa, 4-okt chegirma tugashi, 8 va 14-okt "Sertifikatgacha" … (14 ta) | `src_kanal_*`, `premium` |

Egasi qo'ygan postlar (id 1–3: 2-okt 12:55 Premium, 3-okt 11:55 "Shanba oqshomi") saqlangan, 13:00 tahlillar 4-oktabrdan boshlanadi.

Postni o'chirish yoki o'zgartirish: Supabase → `channel_posts` (yuborilmagani `sent_at is null`). Natija: admin → **Manbalar**.

## 2. Reels / Shorts ssenariylari ("10 soniyada javob ber")

Format: 0–2 s savol ekranda + "Javob bera olasizmi?" → 2–12 s taymer → 12–25 s javob + modda → oxiri: "To'liq variant — bepul, profildagi havola". Har biri 25–30 soniya. Havola: `t.me/aplushuquq_bot?start=src_reels` (Instagram), `src_yt` (YouTube).

1. **"Faqat 25% topdi."** Birinchi marta saylangan Konstitutsiyaviy sud sudyasi qasamyodni qayerda qiladi? → *Senatning mazkur sudya saylangan majlisida* (11-modda, 3-qism).
2. **"Ishdan ketish arizasi."** 3-martda ariza berildi — 14 kunlik ogohlantirish qaysi kuni tugaydi? → *17-mart*: muddat ertasidan boshlanadi (MK 160-modda).
3. **"15 yoshda qaysi biri uchun javob beradi?"** Bezorilik (277-m. 1-q.), yengil shikast, o'g'rilik, o'zlashtirish? → *O'g'rilik* — JK 17-moddasi ro'yxatida bor.
4. **"Ishonchnoma muddati."** Muddati yozilmagan ishonchnoma qancha amal qiladi? → *1 yil* (FK 139-modda). Uch yil — eng uzoq muddat.
5. **"Navro'zda ishlagan buxgalter."** Maosh oluvchi 21-martda ishladi, kunbay stavka 300 000 — qo'shimcha qancha? → *kamida 300 000 so'm* (MK 208, 263-moddalar).
6. **"Eks-Prezident pensiyasi."** Umrbod oylik ta'minot qancha? → *amaldagi Prezident maoshining 70 foizi* (Qonun, 4-modda).
7. **"Tungi ish."** Tungi vaqt qaysi soatlar va haq qancha? → *22:00–06:00, kamida 1,5 baravar* (MK).
8. **"Qasamyod / muddat / yosh — 3 ta tuzoq"** — 1, 2, 3-videolarning qisqa jamlanmasi, oxirida "Bepul sinov — havolada".

Har video tagiga matn: *"Imtihongacha N kun. Huquqdan milliy sertifikat formatidagi bepul sinov — profildagi havolada."*

## 3. Reklama matnlari (tematik kanallar uchun)

Har kanalga o'z havolasi: `src_k1`, `src_k2`, … (admin → Manbalar'da qaysi biri sotganini ko'rasiz).

**Abituriyent / milliy sertifikat kanallari:**
```
Huquqdan milliy sertifikat topshirasizmi?
Imtihon formatida bepul sinov: 35 test + 10 yozma, natija 75 ballik shkalada, har javobga qonun moddasi.
Sinovda platforma foydalanuvchilarining atigi 25% i topgan savollar ham bor — siz-chi?
👉 t.me/aplushuquq_bot?start=src_k1
```

**O'qituvchilar kanallari / chatlari:**
```
Hurmatli huquq o'qituvchilari!
Milliy sertifikat formatidagi sinov variantlari va 3 000+ savol — o'quvchilaringizni guruhga qo'shsangiz, kim qaysi mavzuda zaifligini ko'rib turasiz (bepul).
👉 t.me/aplushuquq_bot?start=src_ustoz
```

**Yirik huquq kanallari (fuqarolar auditoriyasi):**
```
Qonunni qanchalik bilasiz? 1 daqiqalik test: 14 yoshli o'smir qaysi jinoyat uchun javob beradi, ishonchnoma necha yil amal qiladi, Navro'zda ishlaganga qancha to'lanadi?
👉 t.me/aplushuquq_bot?start=src_k3
```
