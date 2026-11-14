# DOYSE v33 — qayta dizayn va savol tozalash (20-poll, 11.10.2026)

Egasi tanqidi: dizayn/animatsiya oddiy; Admin·Ustoz·Talaba aralashgan, tushunish qiyin; savollar chalkash, muhokamali xatolar ko'p.
Tartib: **avval HTML namuna → egasi tasdig'i → keyin publish.** Ungacha prodga hech narsa chiqmaydi.

## Dizayn
1. Uslub: **A+ tartibi, undan ham boy** — ixcham kartalar, aniq tab-bar + DOYSE o'z rangi, chuqur gradient, 3D ikonkalar, jonli animatsiya.
2. Animatsiya: **boy, lekin tez** — sahifa o'tishi, karta paydo bo'lishi, to'g'ri javobda konfetti/silkinish, raqamlar sanalib chiqadi; har biri ≤ 300 ms.
3. Rang: **hozirgi DOYSE logo ranglari + chuqurlashtirish**.
4. Tema: **Telegram temasiga ergashadi** (yorug'/qorong'i).
19. Lite: bir xil dizayn, animatsiya/soya/blur yo'q; avtomatik + Profilda almashtirish.

## Rollar va tuzilma
5. **Bitta ilova, A+ dek rol almashtirgich** «Talaba · Ustoz · Admin» (har rolning o'z rangi va tablari); oddiy talaba almashtirgichni ko'rmaydi.
6. Talaba tablari — **hozirgidek: Bosh · Mashq · DOYSE · Dars · Profil**.
7. Bosh: tepada **bitta katta «Bugungi vazifa»** (1 bosishda kunlik 10 savol); ostida seriya, reyting o'rni, 2–3 karta.
8. Ustoz: Seminarni boshlash (QR, lobbi, pult) · Guruhim (ro'yxat, jamoa, so'rovlar) · Jurnal (davomat, baho) · Vazifa (berish, nazorat).
9. Admin: **Bugun · Pul · Odamlar · Kontent · Yana** (A+ bilan bir xil).
10. «Yana»: kerakli 5 tasi (Seminar/pult, Ommaviy xabar, Shikoyatlar, Doska, Sozlama); texnik qismlar (Lidlar, Amallar jurnali, Server) «Texnik» ichida.
11. DOYSE tabi: **yangiliklar + o'yinlar + haftalik musobaqa** (duel, reyting).
12. Dars tabi guruhsizga: **«Seminarga QR orqali kiring»** katta tugma + ustoz havolasi izohi.

## Savollar
13. JH va DHN dagi **barcha savollar 2 agent bilan tekshiriladi**; o'zgarishlar ro'yxati egasiga hisobot sifatida — tasdiqdan keyin bazaga.
14. Muhokamali savol → **qayta yoziladi, bitta aniq javob** (shart aniqlashtiriladi).
15. Manba: **amaldagi JK (lex.uz) oxirgi tahrir** (`i18n/jk/jk_uz.txt`, `i18n/jk/art.py`); DHN — o'quv dasturi/darslik ta'riflari, bahsli doktrina yo'q.
16. Format: qisqa kazus/stem + 4 variant + tagida manba; **aralash turlar ham qoladi, faqat xatosiz bo'lsa**. Qoidalar: quiz/QOIDALAR.md.

## Namuna
17. Ekranlar: Talaba (Bosh, Mashq, DOYSE, Dars, Profil) + savol yechish/natija + Ustoz (Bugun, Seminar, Guruhim) + Admin (Bugun, Odamlar, Kontent).
18. **Bitta jonli HTML** — telefon ramkasida, tablar va rollar bosiladi, animatsiyalar ishlaydi: `dizayn/v33/namuna.html`.
20. Namuna va savol tekshiruvi **parallel**.

## Qo'shimcha 8-poll (11.10 kech)
- DOYSE tabi: **sub-tablar yo'q** — bitta lenta: tepada haftalik musobaqa, ostida yangiliklar.
- Reyting: alohida tab yo'q — Bosh sahifadagi «#7 haftalik o'rin» kartasi bosilsa to'liq reyting.
- O'yinlar **Mashq ichida**: tepada gorizontal «O'yinlar» karuseli (Yomg'ir, Zanjir, Duel, Blits…), ostida mavzular.
- **Seminar konstruktori** (ustoz): bosqichlar tartibi (sudrab joylash) + har bosqichda savollar soni; «Avto» + 3 shablon (Klassik, O'yinli, Tezkor 15 daq) + «Mening rejalarim».
- JH sxemasi DHN da ham: DHN bosqichlari — ⚡ Blits, 📂 Vaziyat, 🔗 Juftlash (kartochkalar), ⚔️ Duel, 🗂 Tasnif, ☄️ Atamalar yomg'iri (jamoaviy). DHN da yakuniy bosqich **yo'q** (Verdikt faqat JH).
- Tartib: namunaga qo'shish → tasdiq → kod.

## Doska + yangi g'oyalar — 20-poll (11.10 kech)
Doska (sinfxona elektron doskasi, HDMI):
1. Ochish: egasining kompyuteri **Mac**. Asosiy — PWA (Chrome «Install» / Safari «Add to Dock»), ikonkadan to'liq ekran. Telegram Desktop'da Mini App kengaymagan (egasi sinagan) — `requestFullscreen` (Bot API 8.0) ni Claude o'zi sinab ko'radi; ishlasa ikkinchi yo'l.
2. Ulash: doskadagi **katta QR → ustoz Mini App'da «Doskani ulash» skaneri** (kod yozilmaydi).
3. Doska eslab qolinadi («2-xona doskasi»); seminar boshlansa o'sha doskaga o'zi chiqadi.
4. Ekran o'chmasin: **Wake Lock** + zaxira ko'rinmas video sikli.
5. Xavfsizlik: **doska faqat ko'rsatadi, hech narsani boshqarmaydi** — boshqaruv faqat ustoz telefonida.
6. Pult: katta tugmalar, bir qo'lda (Keyingi ▶, Pauza ⏸, Javobni ochish, Reyting) + necha talaba javob bergani jonli.
7. Pult nazorati: javob bermaganlar ism-ism; ilovadan chiqqanlar (qizil); talabaga ovozsiz «👀 Ustoz kuzatyapti».
8. Doska ekrani: savol + taymer + javob berganlar soni; jamoalar poygasi (jonli grafik); har savoldan keyin to'g'ri javob + izoh + manba; bosqich oxirida TOP-5 va MVP.
9. Doska ulanmasa ham seminar ketadi — savollar talaba telefonida to'liq.
10. Ovoz: qisqa effektlar + fon musiqasi; pultdan o'chiriladi.

Talaba g'oyalari:
11. Kunlik serial (JH «Jinoyat ishi», DHN «Davlat qurish»), unvonlar, haftalik «Sud zali» jonli efiri (yakshanba 20:00), do'st bilan juft seriya.
12. «Xato kitobi» + 1-3-7 kunlik takror; Story natija kartasi; AI ovozli izoh; imtihon simulyatori (50 savol, baho prognozi).
14. «Bugungi vazifa» — aqlli aralash: 5 yangi + 3 xato takrori + 2 seminarga tayyorgarlik.
15. Mukofotlar: seriyani muzlatish, profil ramka/mavzular, seminarda yordam (50/50, maslahat), Premium kunlari.
16. Jon: haptik har javobda, fan rangidagi fon animatsiyasi, unvon ko'tarilganda to'liq ekran tantana, ikonkalarda mikro-animatsiya.
17. Unvonlar: **Bronza → Kumush → Oltin → Olmos**.
18. Serial: JH va DHN ikkalasida.

Ustoz g'oyalari:
13. 1 bosishda seminar (oxirgi reja), dars tugagach Telegram'ga avtomatik hisobot, zaif mavzular xaritasi, talabaga 1 bosishda shaxsiy maqtov/eslatma.

19. Namuna v3: doska ekrani, ustoz pulti (aylanib yurish), talaba yangi g'oyalari, ustoz hisoboti + zaif mavzular xaritasi.
20. Kodga: **hammasi bitta relizda** (namuna tasdig'idan keyin).

## Tuzatish — 6-poll (11.10 kech, reliz keyin)
- Namunadan farq: Talaba (Bosh, Mashq, DOYSE, Dars, Profil), savol/natija ekrani, Ustoz/Admin paneli — hammasi namunaga moslanadi.
- Har fan o'z savollari bilan: Yomg'ir — DHN da DHN atamalari; Zanjir — DHN uchun «Tushuncha zanjiri».
- «Atamalar yomg'iri» — haqiqiy yomg'ir: atamalar tepadan tushadi, ta'rif pastda, yerga tushmasdan to'g'risini bosish; tezlik oshadi, 3 jon, kombo.
- Fan aralashuvi tekshiriladi: Bugungi vazifa, Xato kitobi, Simulyator, Kartochka, Blits, Duel, serial, reyting, seminar, doska.
- Zaxira: Trash'dagi doyse_v10/zaxira → DOYSE_ZAXIRA (26 fayl tiklandi).
- Tekshiruv: har ekran namuna va haqiqiy ilova yonma-yon rasm → egasiga → tasdiqdan keyin prod.

## Musobaqa sovrini va DOYSE SHOP — 8-poll (11.10 kech)
- 11.10 musobaqasi o'z holicha (Premium 30/14/7 + tanga 500/300/200/100 — qaytarilmaydi).
- 18.10 dan: Premium yo'q; har fanda alohida TOP-10 ga tanga — 100, 90, 80 … 10; kamida 10/20 ball.
- Xabarlarda: faqat «TOP-10 ga tanga».
- «Do'kon» → hamma joyda «DOYSE SHOP».
- SHOP qimmat, mehnat bilan yetishiladigan: muzlatish, 50/50, maslahat, ramka/mavzu, Premium kunlari (tangaga), maxsus nishon, sertifikat.

## Premium birinchi o'rinda — 8-poll (11.10 kech)
- Bosh: eng tepada katta Premium kartasi (salomlashuvdan keyin, «Bugungi vazifa»dan oldin). Bepul: narx + chegirma taymeri (faqat haqiqiy taklif bo'lsa) + «Olish».
- Premiumli: «⭐ Premium · N kun qoldi» + uzaytirish; ≤3 kun — katta eslatma.
- Premium funksiyalar hamma joyda ⭐ qulf bilan ko'rinadi.
- Taklif lahzalari: kunlik limit tugaganda, yaxshi natijadan keyin, musobaqa oldidan, 3-kirishda bir marta. SEMINAR OLDIDAN — YO'Q.
- Premium sahifasi: 15 s avtomatik slayd-animatsiya (cheksiz mashq, o'yinlar, xato kitobi+simulyator, kartochkalar+reklamasiz) → narx → «Premium olish».

## Premium Aurora uslubi — 8-poll (11.10 kech)
- Hozirgi sarg'ish-qora Premium kartasi rad etildi («oddiy, zerikarli»).
- Uslub: AURORA — tungi fon + binafsha-ko'k-zumrad oqim.
- Animatsiyalar: fon oqimi, shimmer nur, uchqunlar, 3D egilish (barmoq/giroskop).
- Emblema: toj + DOYSE logosi, porlovchi nur halqasi.
- Bosh: katta hero (~45%): sarlavha, 3 afzallik, narx, tugma; chegirma bo'lsa bepul sinov tugmasi YO'Q.
- Premium talaba: ism yonida aurora toj, Profil sarlavhasi aurora, tab-bar ustida aurora chiziq, reytingda ramka.
- Premium sahifasi: to'liq ekran aurora + 3D ikonalar (4 slayd).
- Oddiy rejim: statik aurora rasm.
- Namuna: 3 variant yonma-yon jonli HTML (dizayn/v33/premium-aurora/namuna.html) → tanlov → ilovaga.
- Premium uslubi: B «Kristall» tanlandi (11.10).
