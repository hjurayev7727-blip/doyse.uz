# A+ Huquq — o'sish rejasi v2 (09.10.2026, imtihongacha 75 kun)

Asos: Supabase ma'lumotlari (09.10, 01:00) + `docs/MARKETING.md` (01.10). Avvalgi reja o'zgarmaydi — bu uning ma'lumotga asoslangan yangilanishi.

## 1. Hozirgi holat — raqamlarda

| Ko'rsatkich | Qiymat |
|---|---|
| Jami foydalanuvchi | 709 |
| 7 kunda faol | 369 (52%) — **ushlab qolish yaxshi** |
| Yangi ro'yxat / kun | 219 (04.10) → 151 → 51 → 44 → **32 (08.10)** |
| Botga kirgan → ro'yxatdan o'tgan | ~65% |
| Diagnostika topshirgan | 163 / 709 (**23%**) |
| Sinov olgan → pullik | 234 → 9 (**3,8%**) |
| Hech qachon sinov olmagan | 448 |
| Pullik faol obuna | 13 (jami tushum 927 000 so'm) |

## 2. Qayerdan keldi va kim to'ladi (manbalar, butun davr)

| Manba | /start | Ro'yxat | 7 kunda faol | To'lagan | Xulosa |
|---|---|---|---|---|---|
| `milliysert` (hamkor post) | 316 | 191 | 108 | 1 | Eng katta oqim, bir martalik — **takrorlash kerak** |
| `ads1` + `ads1t` (Telegram Ads) | 336 | 226 | 128 | 0 | Arzon va sifatli auditoriya, **lekin to'xtagan** (ads1t: 3 kunda 0) |
| `ref` (do'st taklifi) | 75 | 54 | 37 (69%) | 2 | Eng yaxshi ushlanish; atigi **17 kishi** taklif qilgan |
| `musobaqa` | 65 | 53 | 26 | 0 | Haftalik musobaqa havolasi ishlaydi |
| `organic` | 64 | 45 | 20 | **5** | Eng yaxshi konversiya (11%) |
| `kanal_format` | 36 | 30 | 10 | 0 | **3 kunda 36** — yangi format kuchli |
| `sinov`, `kanal_kech`, `premium` | 47 | 41 | 28 | 6 | Kichik, lekin to'laydi |

**Asosiy xulosa:** oqim pasaygani — mahsulot yomonlashgani emas. Ikki katta manba (hamkor post va Telegram Ads) to'xtagan.
Kelganlar qolyapti (52–69%), lekin **pulga aylanish zaif** (sinovdan 3,8%) va **448 kishi sinovni umuman boshlamagan**.

## 3. Ustuvorliklar

1. **Oqimni qayta yoqish** (1-hafta) — eng tez ta'sir.
2. **Do'st taklifini kuchaytirish** — eng arzon va eng sifatli manba.
3. **Faollashtirish** — diagnostika 23% → 50%: diagnostika natijasi pulga olib boradi (zaif mavzular → Premium).
4. **Pulga aylantirish** — sinovni hamma boshlasin, sinov → pullik 3,8% → 8%.
5. **75 kunlik marafon** — imtihon sanasi (23.12) atrofida yagona hikoya.

## 4. Reja — 4 hafta

### 1-hafta (09–15.10): oqimni tiklash
- **Telegram Ads:** ads1 qayta + ads2/ads3 (A/B: «necha ball olasiz?», «75 kun qoldi», «10 variant bepul»). Kuniga ≤ 1 /start narxi chegarasi (MARKETING.md 6.3). *[sizdan: budjet]*
- **Hamkor kanallar:** `milliysert` kabi sertifikat kanallarida haftasiga 2 ta post (har biriga o'z `src_` havolasi). *[sizdan: kanallar va narx kelishuvi]*
- **Kanal:** `kanal_format` formatini kuniga 1 marta (3 kunda 36 /start bergan).
- **Kod:** admin «Manbalar» hisobotiga 7 kunlik va «/start → ro'yxat → sinov → to'lov» ustunlari (hozir qo'lda SQL).

### 2-hafta (16–22.10): do'st taklifi
- Taklif tugmasini **muvaffaqiyat lahzalariga** qo'yish: diagnostika natijasi, sinov imtihoni bali, musobaqa o'rni («Do'stingni chaqir — ikkalangizga −30%»).
- **Haftalik «eng ko'p taklif qilgan» reytingi** — 1-o'ringa 1 oy Premium (A+ kanalida e'lon).
- Musobaqa natijasini ulashish kartasi (rasm + `?startapp=musobaqa` havola).

### 3-hafta (23–29.10): faollashtirish va sinov
- Yangi foydalanuvchi: tanishtiruvdan keyin **diagnostika yagona tugma** bo'lib turadi; 24 soatda topshirmasa — bot eslatmasi (bir marta).
- **Sinovni avtomatik boshlash:** birinchi marta limitga yetganda yoki diagnostikadan keyin «3 kun bepul Premium boshlandi» (448 kishi sinovsiz).
- Sinov oxirida shaxsiy hisobot: «3 kunda N ta savol, zaif mavzu X, A+ gacha Y ball» + −30% taklif (mavjud).

### 4-hafta (30.10–05.11): 75→60 kunlik marafon
- «Imtihongacha 60 kun» kampaniyasi: kunlik reja, haftalik sinov imtihoni, kanal + bot + Mini App bir xil hikoya.
- Natija postlari (anonim): «o'tgan hafta o'rtacha ball +N».

## 5. Maqsadlar (KPI, har dushanba tekshiriladi)

| Ko'rsatkich | Hozir | 2 hafta | 4 hafta |
|---|---|---|---|
| Yangi ro'yxat / kun | 32 | 80 | 120 |
| /start → ro'yxat | 65% | 70% | 75% |
| Diagnostika | 23% | 35% | 50% |
| Sinov olganlar | 33% | 50% | 70% |
| Sinov → pullik | 3,8% | 6% | 8% |
| Pullik faol obuna | 13 | 30 | 60 |
| Taklif qilganlar | 17 | 40 | 80 |

## 6. Kim nima qiladi

| Ish | Kim |
|---|---|
| Ads matnlari, rasmlari, havolalar; Manbalar hisoboti; taklif tugmalari; avto-sinov; diagnostika eslatmasi | Claude (kod va matn — namuna → tasdiq → deploy) |
| Ads budjeti, hamkor kanallar bilan kelishuv va to'lov, haftalik sovg'a qarori | Siz |
| Kanal postlari | Claude matn tayyorlaydi → siz tasdiqlaysiz (yuborish faqat ruxsat bilan) |

## 7. Xavflar
- Reklama oqimi to'lovga aylanmasa — budjet yonadi: **bir to'lov 99 000 so'mdan qimmat bo'lsa manba to'xtatiladi** (MARKETING.md).
- Avto-sinov tushumni kamaytirmasligi uchun: faqat hech qachon sinov olmaganlarga, bir marta.
- Bot xabarlari ko'paysa bloklash oshadi — kuniga ko'pi bilan 1 ta sotuv xabari.

## 8. Qarorlar (8-poll, 09.10)
1. Telegram Ads: haftasiga ~10 TON, 3–4 matn A/B; bir to'lov 99 000 so'mdan qimmat — to'xtatiladi.
2. Hamkor kanallar: egasi kelishadi, Claude har kanalga post matni + `src_` havola tayyorlaydi.
3. Haftalik «eng ko'p taklif qilgan»: 1-o'ringa 1 oy Premium.
4. Avto-sinov: hech qachon sinov olmaganlarga — diagnostikadan keyin, bir marta.
5. Taklif tugmasi: diagnostika natijasi, sinov imtihoni bali, musobaqa natijasi, Profil (doim).
6. Diagnostika eslatmasi: 24 soatdan keyin 1 marta (bot, Mini App tugmasi).
7. Ads matnlari: «Necha ball olasiz?», «Imtihongacha 75 kun», «10 ta variant bepul», «Zaif mavzuingni top».
8. Namuna → tasdiq → deploy.
