# A+ Mini App v4 dizayni — 20-poll (2026-10-06 kech)

Asos: D · «Tarozi» (24 platforma tahlili: dizayn/miniapp-v4/namunalar.html).
- Fon: to'q ko'k (navy) + oq kartalar, **rangliroq** — har topshiriq o'z rangida: test ko'k, vazifa yashil, sinov binafsha, quiz to'q sariq; oltin — brend urg'usi.
- O'yin: o'rtacha — 🔥 seriya, ⚡ ball, guruh reytingi, podium.
- Bosh sahifa: Bugungi reja (o'qish → kunlik test → vazifa → jonli quiz) + ostida Mashq va Sinov kartalari.
- Savol ekrani: oq qog'oz karta, Source Serif matn, 3D variantlar, pastki yashil/qizil oyna + qisqa izoh; 5 ta ketma-ket to'g'rida kichik konfetti.
- Natija: katta baho + mavzular foizi + "xatolar ustida ishlash".
- Animatsiya: yumshoq. Ikonkalar: rangli chiziqli.
- **Menyu (yangi logika):** Bosh · Dars · [markazda oltin A+] · Profil.
  - Dars: bugungi dars lentasi (material, topshiriqlar, ustoz e'lonlari — chat kabi), jonli quiz xonasi (21:00), guruh reytingi va davomat, ustozga savol-javob.
  - A+ tugmasi = "A+ lahza": vaziyatga qarab eng foydali bitta harakat (dars vaqti → jonli quiz; vazifa qolgan → vazifa; bo'sh → blits). Atrofida kunlik maqsad halqasi, to'lganda oltin porlaydi.
  - Blits: 10 savol, 30 soniya.
  - Profil: hozir ≡ menyuda yashirilgan barcha funksiyalar ochiq; statistika (tayyorlik %, mavzular, tarix), daraja C → B → B+ → A → A+, Premium, do'st taklifi, sozlamalar, sertifikat kartochkasi.
- Tartib: yangi namuna (4 ekran) → tasdiq → saytga. Tasdiqsiz qo'yilmaydi.

## 2-raund (20-poll, 2026-10-06): "kamchiliklar ko'p" — avvalgi logika va imtihon formati qaytariladi
- Menyu 5 ta, hammasi teng o'lchamda: **Bosh · Tayyorlov · A+ · Dars · Profil** (A+ — boshqalar bilan bir xil, faqat oltin).
- Tayyorlov = Mashq + Sinov, kartalar to'ri (2 ustun): Mashq — Aqlli mashq, Mavzuni tanlash, Takrorlash (Leitner), Xatolar, Kunlik test, Blits (10 savol/30 s), Diagnostika (20); Sinov — 10 sertifikat varianti (1-bepul), Tasodifiy to'liq sinov, Sinovlar tarixi.
- A+ = A+ lahza (hozir eng foydalisi, blits, kunlik maqsad) + AI ustoz (modda iqtibosi bilan javob + 3 savol) + musobaqa va uning reytingi.
- Musobaqa: Boshda yaqinlashganda banner + A+ ichida.
- Sinov ekrani: tepada ixcham xarita chizig'i, bosilsa to'liq xarita (1–32 A–D, 33–35 A–F, 36–45 yozma a/b; javob berilgan/belgilangan/bo'sh). 33–35: 6 variant, kvadrat belgilar, "bir nechta javob tanlang". 36–45: bitta savol, a) b) maydonlar, belgi soni, natijada AI bahosi + namuna javob.
- Sinov natijasi: baho + 75 ballik ball + bo'limlar (1–32/33–35/36–45) + mavzular + xatolar.
- Bosh: imtihongacha kun + baho → bugungi reja (guruh yoki shaxsiy aqlli reja) → musobaqa banneri → tezkor kartalar.
- Premium: yopiq kartada kichik oltin qulf. Zichlik o'rtacha. Ranglar **yanada yorqinroq**.
- Natijalar/daraja — Profilda; reyting — Dars (guruh) + A+ (musobaqa).
- Dars: ustozga qo'shimcha tugmalar — post yozish, quiz boshlash, jurnal.
- Namuna: 8 ekran (yangi2.html).

## 3-raund (20-poll, 2026-10-07): o'ziga xos uslub — «Hujjat»
"Matn ko'p, takror, ranglar bachkana, fon oqroq bo'lsin, o'zimizga xos stil."
- Fon: fil suyagi qog'oz #FAF7F0; kartalar oq + ingichka chiziq, soyasiz.
- Siyoh: #0E2340 (matn, tugma). Urg'u: bronza-oltin #B08A3A; bordo #8A1C2B — faqat muhim joyda (muddat, xato, muhr).
- Bo'limlar rangsiz — farq ikonka va sarlavhada; rang faqat holatda. To'g'ri #2F6B4F, xato #8A1C2B.
- Motiv: § belgisi va modda raqamlari sarlavhalar oldida.
- Shrift: Source Serif 4 (sarlavha + savol), Inter (matn, raqamlar tabular).
- Ikonkalar: ingichka chiziqli, siyoh rangida. A+ — bronza monogramma, boshqalar o'lchamida.
- Matn: kartada sarlavha + bitta raqam/holat. Takrorlar olinadi: Boshda tezkor kartalar yo'q; mavzular foizi faqat Profilda; 🔥 ⚡ faqat Profilda.
- Bugungi reja — ingichka vertikal chiziqli ro'yxat (✓ / ● / ○), har qadam bir qator.
- Savol: "javoblar varaqasi" — doiracha A–D, belgilanganda siyoh bilan to'ladi; 33–35 kvadrat.
- Natija: bordo dumaloq muhr ichida baho + 58/75.
- Animatsiya minimal; 5 ta ketma-ket to'g'rida kichik muhr. Tungi rejim — Telegram mavzusiga moslashadi.
- Namuna: yangi3.html (8 ekran + tungi rejim).

## 4-raund (12-poll, 2026-10-07): "arzon ko'rinadi, premium hissi yo'q; tizim hamma uchun, maqsad — sotuv"
- Har sahifa tepasi chuqur navy "sarlavha bloki", ostida qog'oz/oq kontent. Pastki menyu navy, tanlangan — oltin.
- Oltin — metall "folga" gradient (tugma, muhr, Premium). Kartalar yumshoq qatlamli soya bilan.
- Ilm belgilari: A+ gerbi (tarozi + dafna + A+) — muhr va suv belgisi; modda iqtiboslari «…» serif, chap oltin chiziq; § qoladi; "3 500+ tekshirilgan savol · 52 hujjat".
- Sotuv: Boshda oltin "A+ Premium" a'zolik kartasi; yopiq kontent xira + qulf bilan ko'rinadi; natijadan keyin "zaif mavzularni Premium bilan yoping"; kunlik limit tugaganda chiroyli oyna; tepada nozik oltin chiziq "Premium sinov: 2 kun 4 soat".
- Profilda qora-oltin a'zolik kartasi (ism, gerb, muddat).
- Shrift: Playfair (sarlavha) + Source Serif (savol) + Inter.
- Bosh hero: salom + 78 kun + kutilayotgan baho + oltin "Davom etish". Savol ekrani: qog'oz + navy sarlavha chizig'i.
- Namuna: yangi4.html — Bosh (bepul/Premium), Tayyorlov, Savol + izoh, Natija, Profil (karta), Premium sahifasi, Limit oynasi.

## 5-raund (20-poll, 2026-10-07): "logika yaxshi emas, Ilmiy agent Mini App chiroyliroq"
Ilmiy agentdan olinadi: yorug' fon #F5F7FA, oq header (logo + lotin/kirill + bildirishnoma), och oltin kvadratda oltin chiziqli ikonka, ro'yxat-kartalar (ikonka + nom + 1 qator izoh + →), ko'tarilgan markaziy tugma, suzuvchi chat (AI ustoz), holatga qarab o'zgaruvchi bosh sahifa, do'st taklifi progressi.
- Bosh: holatga qarab bitta asosiy (navy) karta — Yangi → Diagnostika; Guruh a'zosi → bugungi kurs; Mustaqil → aqlli reja; Taklif → jonli sanoq "23:41:10 · 29 000"; Premium → keyingi sinov. Ostida tezkor 4 kvadrat: Aqlli mashq · Kunlik test · Sinov · Xatolar; kunlik maqsad halqasi (20 savol, bajarilsa seriya +1); do'st taklifi kartasi (1/3 — +3 kun).
- Onboarding: 3 slayd → sinf va maqsad baho → 20 savollik diagnostika → shaxsiy reja; diagnostikadan keyin 3 kunlik Premium sovg'a sifatida AVTOMATIK yoqiladi.
- Har mashqdan keyin: qisqa natija + "Keyingi qadam".
- Tayyorlov: ro'yxat-kartalar. Dars guruhsizlarda — "Ochiq dars" (kanal lentasi, chempionat, guruhga qo'shilish).
- Premium sahifasi: Bepul vs Premium jadvali + 2 tarif. Bepul: diagnostika + 1-variant + kuniga 20 savol + kunlik test.
- Menyu: Bosh · Tayyorlov · [A+ ko'tarilgan doira, o'rtacha] · Dars · Profil. Skelet yuklanish; oltin konfetti — Premium xarid va A bahoda.
- Namuna: yangi6.html (9 ekran).

## 6-raund (20-poll, 2026-10-07): to'liq test va ochiq savollar
- Kunlik maqsad: bepulda 15, Premiumda 30 savol (bepul limit 20 bilan to'qnashmasin).
- "3 kun Premium sovg'a" — Premium beradigan guruh a'zosiga ko'rinmaydi.
- Tezkor "Sinov" — keyingi ishlanmagan variant darhol ochiladi. Guruh a'zosida tezkor qatorda "Kunlik test" o'rniga "Takrorlash".
- Namunaga qo'shiladi: kirish (3 slayd → sinf/maqsad → diagnostika), mashq savoli + izoh, sinov varaqasi + xarita, 33–35, yozma a/b, natija, Dars (o'quvchi va ustoz), bildirishnomalar.
- Bildirishnomalar: vazifa/muddat, sinov natijasi va AI bahosi, ustoz postlari/javoblari, chegirma va Premium muddati.
- AI chat tugmasi — iPhone uslubida shaffof (shisha), faqat Bosh va Tayyorlovda, ro'yxat oxirida joy.
- Orqaga — Telegram BackButton, pastki menyu ko'rinib turadi. "Salom, …" kichikroq + ostida "78 kun · B+". Lot/Кир headerda.
- Chegirma kartasi: faqat 1 oy 29 000. Bepul izoh: to'g'ri javob + iqtibos ochiq, "nega boshqalar xato" — Premium. Bepul 1-variant natijasi: baho, ball, bo'limlar ochiq; savol izohlari — Premium.
- Premium tugashiga 3 kun qolganda Boshda uzaytirish kartasi + bot.
- Daraja = oxirgi 3 sinov o'rtachasi; Tayyorlik % = mavzular qamrovi × to'g'ri foiz (imtihon vazni bilan); Ochiq dars lentasi = kanal postlari.
- Namuna: yangi7.html → tasdiq → saytga bosqichma-bosqich.

## 7-raund (8-poll, 2026-10-07)
- Kirish 3 slayd: 1) "Milliy sertifikatdan A+ oling" + "15 daqiqada darajangizni bilib oling — bepul"; 2) qanday ishlaydi: diagnostika → reja → mashq; 3) bepul boshlash + 3 kun Premium sovg'a. Fonda yangi logo + kichik ilova skrinshoti.
- Sarlavha shrifti: Playfair o'rniga Inter Bold (№ belgisi tekis); savol matni Source Serif qoladi.
- Daraja: O'quvchi / Talaba / Havaskor; O'quvchi tanlansa 8–11-sinf tugmalari chiqadi.
- Logo: ChatGPT'ga platforma, maqsad va ishlarimiz aytiladi — konsepsiya va uslubni o'zi tanlaydi (4 variant).
