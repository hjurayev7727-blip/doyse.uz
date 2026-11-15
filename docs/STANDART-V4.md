# Yagona dizayn standarti v4 (15.11.2026 kech, egasi — 12 poll)

Sabab: Liquid Glass + «ko‘k yo‘q» relizi (945f80a, ce0c1bb) prodda aralash rang berdi. A+ da ko‘k mexanik ravishda kulrangga
almashdi, yashil/pushti/sariq esa qoldi (kodda 280 xil rang). DOYSE Mini App’da 8 ta fayl eski `?v=` da qolib, Telegram keshi
eski zumradni yangi sariq bilan aralashtirdi. Bu hujjat — DOYSE sayt, Mini App, A+ va admin uchun bitta qoida.
`docs/IOS27-TIZIM.md` bilan ziddiyat bo‘lsa — shu hujjat ustun.

## 00. YAKUNIY YO‘NALISH — v6 (15.11 tun, egasi, yana 12 poll). Hamma quyidagi bo‘limlardan USTUN.

**Mantiq.** Mini App — Telegram’da ishlaydigan ASOSIY tizim: real bilimni sinaydi, asosiy kontingentni zeriktirmaydi. Uning
O‘Z uslubi bo‘ladi. Saytning «mukammal» qismlari (fotoreal muqovalar, sahnalar, kurs kartalari) bu yerga KO‘CHIRILMAYDI — ular
saytda qoladi. Sayt va Mini App’larni faqat BREND bog‘laydi (papka logo, Doysecha, brend sarig‘i, shrift). Saytga/tizimga yangi
narsa qo‘shilsa — Mini App’da ham ko‘rinadi. O‘rgangan odam nima qayerdaligini qidirib qolmasligi kerak. v5 dagi «saytdek»
talabi (rasmli sahna, mavzu kartasida muqova, o‘yinga sayt banneri) BEKOR; «tabiiy rang saqlanadi» qoidasi KUCHDA.

1. **Uslub:** o‘yinsimon, jonli — rang-barang, yirik tugmalar, rangli emoji, seriya va mukofotlar ko‘zga tashlanadi; premium hissi,
   lekin sodda va qulay; hamma funksiya saqlanadi.
2. **Tablar:** 5 ta, o‘rni o‘zgarmaydi: Bosh · **Mashq** (avvalgi «Tayyorlov») · DOYSE (markazda) · Dars · Profil.
3. **Bosh:** Bugungi vazifa (asosiy karta: brend sarig‘i + Doysecha o‘z rangida + katta tugma) · Seriya va haftalik o‘rin ·
   Kunlik serial va juft seriya · Yangilik va resurslar lentasi.
4. **Mashq tabi:** uch bo‘lim almashtirgichi — Mavzular · Mashqlar · O‘yinlar. Mavzu kartalari rangli (relizdan oldingi kabi yorqin).
5. **DOYSE tabi (cross-app markaz):** Saytga o‘tish · Boshqa ilovalar (A+, Ilmiy agent…) · Yangiliklar va resurslar · Musobaqa va reyting.
6. **Profil — fan tanlash:** oxirgi ishlatilgan 3 fan + «Hammasi» (29 ta fan ro‘yxati ochiq turmaydi).
7. **Ikonkalar:** rangli emoji, har tur o‘z och rangli yumaloq kvadratida. Kulrang emoji va yaltiroq 3D kvadratlar yo‘q.
8. **A+ Mini App:** tartibi O‘ZGARMAYDI; faqat brend (DOYSE papka logo, Doysecha, rang uslubi).
9. **Tartib:** avval 5 tab rasm-maketi chatda → egasi tasdiqlaydi → kod → sinov → Telegram’da tasdiq → prod.

**Maketdan keyingi tuzatish (16.11, yana 8 poll) — takrorlar olinadi; 4- va 6-bandlardan ustun:**
- **Fan almashtirgich bitta joyda:** faqat Mashq tabi tepasida. Profilda fan ro‘yxati yo‘q.
- **Mashq tabi — bitta ketma-ket sahifa, tepada bo‘lim almashtirgichisiz:** Mavzular → Butun fan bo‘yicha → O‘yinlar.
- **Mashq turlari bir joyda:** bitta mavzuga tegishlisi faqat mavzu ichida; butun fan bo‘yichasi Mashq sahifasida bir marta.
- **Mavzu kartasi bosilganda:** pastdan bitta SODDA oyna — talaba savol sonini tanlaydi va mustaqil ishlaydi (bilimni mustahkamlash).
  Savol turi: sukut bo‘yicha bankdagi 7 tur ARALASH (test, to‘g‘ri/noto‘g‘ri, xato bo‘lak, bir nechta to‘g‘ri, son, saralash, dalil);
  talaba xohlasa «Savol turi» qatoridan bir yoki bir nechta turni tanlaydi (egasi 16.11).
  Savol soni chegarasi (egasi 16.11): 👑 VIP — CHEKLOVSIZ (mavzudagi hamma savol; foydalanuvchiga son yozilmaydi — egasi 16.11), sessiyalar soni cheksiz;
  ⭐ Premium — 20 tagacha, cheksiz (egasi tasdiqladi 16.11); Bepul — 10 tagacha, kuniga 3 ta.
  Cheklov tarifga qarab: bepul — bepulga ruxsat berilgan songacha, Premium — Premiumga ruxsat berilgan songacha. Boshqa tugma yo‘q. **«Qaysi o‘yinlar?» zanjir yig‘gichi** (Avto/Klassik/Qiziqarli/Tezkor, har o‘yinga savol soni,
  «Yakka o‘ynash / Sinf bilan jonli») Mini App talaba qismidan OLINADI — egasi (16.11): «bepul foydalanuvchi ham Studiyamizdan
  foydalanib teryapti; sodda emas, bardak». U Studiya (sayt) ishi. Mashq sahifasidagi «O‘yinlar» bo‘limida faqat mavzuga bog‘lanmagan
  Duel va Blits qoladi.
- **Saytda yo‘q yoki nomi o‘zgargan o‘yin/mashq:** yo‘g‘i Mini App’dan olinadi (kod o‘chirilmaydi, yashiriladi), nomi o‘zgargani saytdagi nomni oladi.
  Inventar (kod bo‘yicha, 16.11): olinadi — Atamalar yomg‘iri, Malakalash/Tushuncha zanjiri, Bo‘ron, «Tez kunda» (Kunning moddasi, Seyf,
  Tarkibni yig‘, Tergovchi stoli, E’tiroz!), arena fanlarining alohida o‘yinlari (`games.js fg.*`), eski o‘yin karuseli (v33.js:381);
  birlashadi — Xato kitobi → Aqlli mashq ichida, Imtihon variantlari → Fan imtihoni ichida; nom — Kartochka → Kartochkalar.
  «Butun fan bo‘yicha» bo‘limida faqat 2 ta: Aqlli mashq va Diagnostika (egasi 16.11 — Fan imtihoni va Kartochkalar Mini App’dan olinadi).
  Qoladi — Aqlli mashq, Diagnostika, Kun testi; Duel, Blits, Juftlash, Tasnif va O‘yinlar v3 mexanikalari.
  Mavzu ichidagi Moslashtirish va 5 bosqich (Blits/Brifing/Ekspertiza/Kartoteka/Verdikt) — OLINADI (egasi 16.11, prototipni ko‘rib:
  avval «qolsin» degan edi, keyin «olib tashla»). Mavzu oynasida faqat savol soni tanlash va «Boshlash».
- **Profil:** ism/liga/medal/statistika · Premium · Sozlamalar · Ko‘rish rejimi (faqat admin).
- **Takror qoidasi:** har narsa bitta joyda; Bosh sahifa — istisno (vazifa, seriya, serial u yerda takrorlanishi mumkin).

**Kreativ qatlam (16.11, poll):** Bosh «Bugungi vazifa» — kunlik yo‘l (10 tosh, Doysecha har javobda oldinga, oxirida sandiq);
Mashq mavzulari — xarita-yo‘l (ilonsimon tugunlar, 1–3 yulduz, «hozir» belgisi va Doysecha); «Butun fan bo‘yicha» — faqat Aqlli mashq
va Diagnostika; savol ekrani — combo, 3 jon (faqat Blits va Duel), Doysecha har javobga gapiradi, to‘g‘rida konfetti va «+1 🪙»,
xatoda silkinish; natija — 1–3 yulduz va ochiladigan sandiq; Profil — liga zinapoyasi va nishonlar javoni (olinmagani soya).
DOYSE tabi: tepada yangiliklar — hikoyalar (stories, o‘qilmagani halqali, 5 soniyada o‘tadi); Sud zali — jonli oltin hisoblagich,
ishtirokchilar avatarlari, o‘tgan hafta g‘oliblari, «Eslatma» va «Qatnashaman»; reyting — TOP-3 shohsupa va siz atrofidagi 4 kishi,
TOP-50 gacha progress; «O‘tish» — ekotizim orbitasi (markazda DOYSE, atrofida sayt, A+, Ilmiy agent, Studiya).
Dars tabi: seminar chiptasi (chapda keyingi seminar, o‘ngda skaner va 6 xonali kod); guruh kartasi (ustoz, kursdoshlar, haftalik
jadval, guruhdagi o‘rin); seminar boshlanganda qizil «● JONLI» karta va kutish xonasi; guruhi yo‘qlarga Doysecha bilan 3 qadam.
«O‘zingiz uchun dars» (faqat ⭐ Premium; bepulga Premium oynasi): Mini App ichida 3 qadamli sodda yaratgich — mavzular, 1–4 o‘yin
(Viktorina, Juftlash, Tasnif, Xotira, Millioner, To‘g‘ri/noto‘g‘ri), savol soni slayderi → «Darsni boshlash»; saqlangan darslar ro‘yxati;
ostida «Ko‘proq sozlamalar — Studiyada ↗» (egasi 16.11: «ikkalasi»). Bu Studiyaning sinf/jonli rejimini qaytarmaydi.
Seminarga qo‘shilish (egasi so‘radi, 16.11): QR yoki 6 xonali kod bilan ustoz Studiyadan ochgan ISTALGAN darsga hamma talaba kiradi;
bunday dars guruh ochmaydi. Doimiy guruh kartasi faqat 103/104/105 a’zolariga.
Profil tabi: talaba guvohnomasi (bosilsa aylanadi, orqasida ma’lumotlar; Premium’da oltin hoshiya; Profil ID va QR); faollik kalendari
(12 hafta) va 4 raqam; Premium; liga zinapoyasi; nishonlar javoni; do‘stlar (⚔️ Duel); tanga do‘koni (seriya muzlatgichi, oltin ramka,
Doysecha shlyapasi, guvohnoma foni); sozlamalar — rangli plitkalar.
Bosh tabi: kun vaqtiga qarab salom sahnasi (tong/kun/kech/tun foni) va «Kun fakti» (JK moddasi, ↻ — boshqasi); kunlik yo‘l kartasi;
juft seriya va haftalik o‘rin — yonma-yon plitkalar; kunlik serial — seriya muqovasi (qismlar chizig‘i, «Davom etish»);
yangiliklar — bitta aylanuvchi banner (DOYSE tabidagi hikoyalar bilan bir manba).
Mashq tabi: tepada fan progress halqasi (N/15 mavzu, yulduzlar, «▶ Keyingi: XX-mavzu»); xarita-yo‘l; Aqlli mashq — xatolar soni va
mavzular holati nuqtalari; Diagnostika — daraja o‘lchagichi (oxirgi natija, «Qayta tekshirish»); O‘yinlar — arena afishalari (Duel: VS,
kutayotganlar soni; Blits: shaxsiy rekord); fan tugmasi — «Fanlar javoni» (rangli kitoblar, o‘qilgan qism lentasi, qidiruv).
Savol ekrani: tepada nuqtali yo‘l (har savol — nuqta: yashil/qizil/joriy sariq, oxirida 🏁); savol — «ish varag‘i» (📁 Ish №, tur muhri,
qog‘oz fon); variantlar — BIR XIL rangdagi plitkalar (oq, qora hoshiya, sariq harf belgisi). Egasi 16.11: «rang bir xil bo‘lsin,
yo‘qsa yashil to‘g‘rimikan deb chalg‘itadi» — yashil va qizil FAQAT javobdan keyin; jokerlar tangaga: «50/50» (10 🪙, 2 noto‘g‘ri
variant yo‘qoladi) va «📚 Modda» (15 🪙, javobdan oldin manba ko‘rinadi), har savolda bir martadan.
Mavzu oynasidagi «Savol turi» — nomli rangli kartochkalar (4 ustun, emoji + nom, tanlangani ko‘tarilib ✓ belgili; «Aralash — 7 tur» keng karta).
Natija ekrani: «HUKM» varag‘i (DOYSE talabalar sudi, ball va aniqlik matnda, «QAROR QILINDI», yulduzlar, «QABUL QILINDI» yoki
«QAYTA KO‘RIB CHIQILSIN» muhri bosiladi, Doysecha — sudya); savollar lentasi (bosilsa savol, javobingiz, to‘g‘ri javob, izoh);
sandiq; «Do‘stga yuborish» kartasi.

**Prototip qarorlari (16.11, 8 poll):** to‘liq bosiladigan HTML prototip (Figma emas) — hamma ekran va oqim; 3 uslub almashtirgich
bilan (o‘yinsimon · sokin premium · avvalgiga yaqin), egasi tanlaydi; haqiqiy JH mavzulari va bankdagi haqiqiy savollar (namuna);
savol ekrani — darhol javob, to‘g‘ri yashil / xato qizil, izoh va «📚 Manba: JK …» qatori, «Keyingi»; natija — ball, aniqlik,
Doysecha kayfiyati va keyingi qadam (mukofot va xatolar ro‘yxati natija ekranida yo‘q); tashqarida Bepul/Premium almashtirgich;
avval havola, keyin xohlasa sinov Mini App manzilida Telegram ichida. Fayl: `docs/maket/mini-app-prototip.html`.
A+ Mini App prototipi alohida sessiyada (`docs/maket/aplus-prototip.html`).

**A+ Mini App qarorlari (16.11, 12 poll; prototip egasi tomonidan TASDIQLANGAN):** fayl `docs/maket/aplus-prototip.html`.
- **Tartib qoladi:** Bosh · Tayyorlov · DOYSE · Dars · Profil (2-tab nomi «Tayyorlov» qoladi). Logo — DOYSE papkasi, maskot — Doysecha,
  uslub — DOYSE Mini App v6 (o‘yinsimon, tabiiy ranglar). «A+» — mahsulot nomi va sertifikat darajasi.
- **Bosh:** tarkib o‘zgarmaydi — «Bugungi qadam» sariq asosiy karta + Doysecha, Premium kartasi (bepulda — taklif qatori), seriya haftaligi,
  3 eshik (Takrorlash · Liga · Dars), «Yangi:» qatori. Diagnostikasiz talabaga — Doysecha bilan bo‘sh holat va qulflar.
- **Tayyorlov:** xaritali yo‘l OLINADI, o‘rniga modul filtrli rangli mavzu kartalari. Tepada «Bugun shu 3 mavzuni takrorlang», mashq turlari
  (Aqlli mashq, Kunlik test, Xatolar ustida, Blits, Diagnostika), sinov variantlari (DOYSE tabidan shu yerga ko‘chadi; bepulda 2/10).
- **Mavzu kartasi bosilsa:** DOYSE kabi sodda oyna — savol soni 10/20/30 (bepul — 10), «Boshlash».
- **Savol ekrani:** mashqda darhol javob — rang, izoh, «📚 Manba: qonun, N-m.», «Keyingi». Sinov variantida taymer, savollar orasida o‘tish,
  javoblar faqat yakunlangach ochiladi.
- **Natija:** ball, foiz va Doysecha reaksiyasi (sinovda — «Javoblarni ko‘rish»).
- **DOYSE tabi:** DOYSE Mini App markazidek — Saytga o‘tish · Musobaqa va reyting (yakshanba musobaqasi, haftalik liga) · Boshqa ilovalar ·
  Yangiliklar va resurslar.
- **Dars / Profil:** tarkib qoladi; tepadagi Talaba/Ustoz/Admin kaliti OLINADI — faqat admin Profilida «Ko‘rish rejimi».
- **Ko‘rinish:** ikki tema — yorug‘ va tungi (Profil → Sozlamalar). Ligada anonim rejim bor.
- **Kreativ qatlam (16.11, yana 16 poll; prototip v6 TASDIQLANGAN) — yuqoridagi bandlardan ustun:** A+ ustiga DOYSE Mini App
  prototipining elementlari bittalab qo‘shildi (DOYSE faylining nusxasi emas).
  - Uslub: DOYSE kabi 3 uslub (O‘yinsimon · Sokin premium · Avvalgiga yaqin); tungi tema olindi.
  - Tarif: Bepul · Premium · VIP. Mavzuda bir martada: Bepul 10, Premium 20, VIP — «cheklovsiz» (son yozilmaydi, qavsda ham).
    **Narx faqat DOYSE ichida (egasi, 16.11):** A+ — sertifikat nomi, alohida A+ tarif/narx yo‘q; tarif va narx DOYSE ichida — Premium 19 000 so‘m/oy yoki 99 000/yil (3 kun sinov; `apps/api/src/premium.mjs` PLAN_DEF), VIP 49 000 so‘m / 30 kun (`ulush.mjs`). A+ ning 49 000 / 129 000 narxlari olinadi. «A+» yozuvlari (sarlavha «Huquq A+», «A+ LEADER», guvohnoma) QOLADI — bu sertifikat nomi. Bepulda 1 sinov varianti.
  - Sarlavhada 🪙 tanga; do‘kon: seriya muzlatgichi, oltin ramka (guvohnomaga), Doysecha qalpog‘i, bepulga sinov varianti (200 🪙).
  - Bosh: kun vaqtiga qarab salom + «Kun fakti» (A+ bankidan), «Bugungi qadam» tosh yo‘l bilan (Doysecha yuradi, oxirida sandiq),
    imtihongacha jonli kalendar, juft seriya va haftalik o‘rin plitkalari, 3 eshik, almashadigan yangiliklar banneri. Kunlik serial YO‘Q.
  - Tayyorlov: progress halqasi; mavzular 5 modul bo‘yicha XARITA-YO‘L (3 yulduz, «hozir», Doysecha) — kartalar o‘rniga;
    Aqlli mashq xatolar nuqtalari, Diagnostika o‘lchagichi, sinov variantlari, O‘yinlar — Duel va Blits afishalari.
  - Mavzu oynasi: faqat savol soni slayderi (savol turi tanlanmaydi), jonli hisob — vaqt, tanga, Doysecha kayfiyati.
  - Savol: nuqtali yo‘l, «Ish varag‘i», variantlar bir rangda, jokerlar 50/50 va «📖 Modda».
  - Natija: mashqda «O‘TDI / YANA MASHQ» muhrli baholash varaqasi, sinovda sertifikat varag‘i; ikkalasida savollar lentasi, tanga, ulashish.
  - DOYSE tabi: hikoyalar, musobaqa zali (jonli hisoblagich), reyting shohsupasi, ekotizim orbitasi.
  - Dars: virtual sinf xonasi (doska, taymer, partalarda kursdoshlar; jonli darsda doska yonadi), uy vazifasi konvertlari («QABUL» muhri),
    guruh poygasi, davomat pasporti (10 shtamp → nishon), dars yozuvlari kinotekasi, ustozga savol qutisi (anonim, 👍).
    Guruhsiz: kurs afishasi (qolgan joylar), bepul sinov darsi, 3 qadam.
  - Profil: aylanadigan talaba guvohnomasi, 12 haftalik faollik, daraja o‘lchagichi, liga zinapoyasi, nishonlar javoni, do‘stlar (Duel),
    sozlamalar — rangli plitkalar.
- **Kod, 1-bosqich (16.11, main):** `apps/aplus` da v8 — 3 uslub (`html[data-s]`, `src/app/v8.css`), Bosh, Tayyorlov (xarita-yo‘l, slayder:
  Bepul 10 / Premium 20, serverda ham), savol (ish varag‘i, nuqtali yo‘l, 50/50 va Modda jokerlari), natija (muhr, lenta), DOYSE tabi, Dars, Profil;
  bepul kunlik limit 20. Bazasi yo‘q bloklar «tez kunda». **2-bosqich (baza kerak):** tanga va do‘kon, seriya muzlatish, do‘stlar/juft seriya/Duel,
  davomat, dars yozuvlari, dars kodi, ustozga savol, sinov varianti natijasida sertifikat varag‘i; Premium kunlik 40 va VIP — narx DOYSE ichiga ulangach.
- **Kod, 2-bosqich (16.11, 4 poll):** tanga — DOYSE hamyoni bilan umumiy (A+ server → `doyse.uz/api` `ap.*`, `apps/api/src/apbridge.mjs`;
  A+ env: `DOYSE_SSO_SECRET` (bor), ixtiyoriy `DOYSE_API_URL`); to‘g‘ri javob — 1 tanga, duel g‘alabasi — 10; do‘kon (muzlatgich, ramka, qalpoq, fon)
  va bepulga sinov varianti (200); jokerlar — urinishda birinchisi bepul, keyingisi tangaga (10/15); do‘stlar (taklif havolasi), juft seriya
  (ikkalasi ≥ 10 savol), asinxron duel (do‘st havolasi yoki ochiq duelga tasodifiy); Dars — avtomatik: davomat jonli quizdan, materiallar
  o‘tgan kunlardan, ustozga savol `care_questions` ga (haftalik ovozli javob); sinov natijasida sertifikat varag‘i. Migratsiya `20261116000114_v8_ijtimoiy.sql`.
  Qolgan: Doysecha qalpog‘ini rasmda ko‘rsatish, Premium kunlik 40 va VIP (narx DOYSE ichiga ulangach).
- Keyingi qadam: sinov (aplus-sinov + DOYSE API sinov) → Telegram’da egasi tasdig‘i → prod.

Rad etilgan namunalar main’dan qaytarilgan (48f7be2, f69db78); A+ brendi (6963750) va avtomatik `?v=` (7347453) qolgan.

**Liquid Glass panellar va kontrast (16.11, egasi, 4+1 poll; promo video bilan birga):**
- Sarlavha va tab-bar — Apple Liquid Glass: suzuvchi shisha kapsula (chetdan 10px, radius 22/30), kontent ostidan o‘tadi;
  `blur(14px) saturate(190%)` + ichki oq qirra + yuqori-chap yaltirash. Faol tab — sariq shisha tabletka. Kartalar shishaga O‘TMAYDI
  (15.11 «kasha rang» qarori kuchda). Telegram WebView (WebKit) da ham ishlaydigan usul: SVG sinish filtri ishlatilmaydi.
- Kontrast — WCAG AA hamma matnga (kichik 4.5:1, katta 3:1). Ildiz xato tuzatildi: `.ph button{background:none;color:inherit}`
  `:where(.ph) button` ga o‘tdi — tugma-kartalar (`.ser` Kunlik serial, `.post` Duel, `.dk2` Premium) o‘z qora/rangli fonini qaytardi.
  To‘qlashtirildi: natija raqam chiplari (to‘g‘ri #178048, xato #C9302A), `--ok` #17763F, do‘kon narxi #7A5600, Premium yorliq foni
  och oltin, «Ish №» #5C4F2E, Duel kartasi #D23A2E→#9E1226, Bosh banneri boshi rangi 65%+qora.
- Logo — sariq tabli papka + «DOYSE», ichida «D» harfi YO‘Q (favicon bilan bir xil).

## 0. TUZATISH — v5 (15.11 tun, egasi, yana 8 poll). Quyidagi bilan zid joyda SHU BO‘LIM ustun.

Qora-sariq namunalar (40157e1, 07ae95c) rad etildi: «premium emas, qabriston». «Yagona palitra» degani — Mini App va A+ ham
**saytdek** (doyse.uz) ko‘rinishi; hamma narsani qora-sariqqa bo‘yash EMAS. Palitra (1-bo‘lim) faqat interfeys **yuzalari, matn
va tugmalariga** tegishli. O‘z tabiiy rangi bor narsalarga tegilmaydi.

1. **Tabiiy rang saqlanadi:** medal (bronza/kumush/oltin/olmos), yulduz, olov, tanga, kubok, toj, emoji, chizmalar, fotosuratlar,
   maskot — o‘z rangida. Ularni kulrang, qora yoki sariqqa o‘tkazish (filter: grayscale, fill almashtirish) taqiqlanadi.
2. **Asosiy karta (Bosh):** rasmli sahna — saytning Fanlar sahifasidagi kabi och sariq-krem karta, ichida rangli chizma
   (xona + Doysecha; manba: `apps/web/dizayn/platforma-v6/talaba.js` `room()`), sarlavha va sariq tugma. Qora karta EMAS.
3. **Ikonkalar:** rangli emoji / rangli chizma, bir xil o‘lchamda, och fonli yumaloq kvadratda. Yaltiroq 3D qizil/qora kvadratlar yo‘q;
   kulrangga o‘tkazilgan emoji ham yo‘q.
4. **Mavzu kartasi:** tepada shu fanning fotoreal muqovasi (`apps/web/site/sayt/muqova/<fan-kodi>.jpg`), ustida raqam;
   pastda oq qismda nom va sariq progress.
5. **O‘yin kartasi:** har o‘yin o‘z rasmi/rangli chizmasi bilan (sayt bannerlari: `b-duel.jpg`, `b-seminar.jpg`…; rasmi yo‘g‘iga o‘z rangli chizmasi).
   Bir xil qora kartalar yo‘q.
6. **Qora/to‘q yuza:** faqat sayt ishlatadigan turdagi joylarda (fotosurat ustidagi to‘q qatlam, kurs/banner kartasi, «Sud zali», Premium).
   Oddiy kartalar och: oq, krem, rasmli.
7. **Premium:** to‘q karta + HAQIQIY oltin (oltin gradiyentli toj va chiziq, yengil nur). Tekis sariq emas, effektsiz qora ham emas.
8. **Namunalardan saqlanadi:** chiziqli tab-bar (faol — sariq kapsula), rol almashtirgich Profilda (faqat admin), takror ro‘yxat
   kartalarga birlashgani, shisha faqat sarlavha va tab-barda, A+ ning DOYSE logosi va Doysechaga o‘tgani, avtomatik `?v=`.

Shunga ko‘ra 1-bo‘limdagi «boshqa rang yo‘q» va 2-bo‘limdagi «Asosiy karta — qora», «Mavzu/o‘yin kartasi — qora», «Emoji yo‘q»,
«Premium — effektsiz» qoidalari BEKOR. Kulrang-jigarrang (ko‘kdan mexanik hosil bo‘lgan) yuzalar taqiqi kuchda qoladi.

## 1. Palitra (boshqa rang yo‘q)

| Vazifa | Rang | Qayerda |
|---|---|---|
| Sariq | `#F5B400` | Faqat urg‘u: asosiy tugma, faol tab, raqam, progress, Premium toji. Ustidagi matn — qora. |
| Qora | `#111111` | Matn; asosiy karta, mavzu/o‘yin kartasi, Premium kartasi foni. |
| Oq | `#FFFFFF`, fon `#F6F5F2` | Sahifa foni, oddiy kartalar. |
| Qizil | to‘ldirish `#E0001B` (ustida oq matn), matn `#B00017` | Ikkinchi brend rang: seriya olovi, xato, zaif mavzu, xavfli amal, yangi belgisi. |
| Neytral | `#F1F0EC`, `#E8E7E2`, matn `#3A3A38` | Ikkinchi darajali fon va matn, chiziqlar. |
| Yashil | `#17663A`, fon `#E6F4EA` | FAQAT to‘g‘ri javob / bajarildi belgisi. Banner, karta, tugma yashil bo‘lmaydi. |

Kulrang-jigarrang (`#706C62`, `#99948A`, `#A5A198`…), zumrad, pushti, binafsha, ko‘k, to‘q sariq gradiyent — yo‘q.
Gradiyent faqat bitta rang ichida (qora → to‘q kulrang) yoki umuman yo‘q. Kamalak yo‘q.

## 2. Komponentlar (A+ va DOYSE da aynan bir xil)

**Yagona brend (egasi, 15.11 kech, polldan keyin):** A+ ham DOYSE brendi ostida. Logo — DOYSE sariq papkasi, maskot — Doysecha.
A’lobek va eski «A+Huquq» qiyshiq logosi olinadi: sarlavha, kirish/landing, favicon va manifest, o‘tish (yuklanish) ekranlari,
Telegram botlar (xabar rasmlari; bot nomi va avatari — BotFather’da). A+ ning markaziy tabi «A+» → «DOYSE».
«A+» faqat mahsulot/kurs nomi va sertifikat darajasi sifatida qoladi (tarif, guruh, baho); yo‘llar va baza qiymatlari o‘zgarmaydi.
A+ «premium» ko‘rinishda: sayt muqovalari, ikonkalari va g‘oyalaridan foydalanish mumkin.

- **Asosiy karta** (Bosh: «Bugungi qadam» / «Bugungi vazifa»): qora fon, oq matn, ikkinchi matn oq 72%, bitta katta sariq tugma (qora matn). Naqsh, yaltiroq dog‘ yo‘q.
- **Tugma**: birlamchi — sariq + qora matn; ikkilamchi — oq + ingichka chiziq + qora matn; xavfli — qizil + oq matn. To‘liq, shaffofmas rang.
- **Shisha (Liquid Glass)**: FAQAT yuqori sarlavha va pastki tab-barda. Tugma va kartalarda shisha yo‘q.
- **Tab-bar**: chiziqli qora ikonkalar; faol tab — sariq kapsula ichida qora ikonka va yozuv. Rangli kvadrat ikonkalar yo‘q.
- **Mavzu / o‘yin kartasi**: qora fon, katta sariq raqam, oq nom. Holat faqat sariq progress chizig‘ida. Emoji va 3D ikonka yo‘q.
- **Premium**: qora karta, sariq toj va chiziq, effektsiz. Belgisi — sariq fon, qora matn.
- **Oddiy karta**: oq, yumshoq soya, 20–24px radius. Ichidagi ikonka — qora chiziqli, sariq yoki neytral kvadratda.
- **Ma’no ranglari**: to‘g‘ri — yashil belgi; xato va zaif mavzu — qizil; qolgan hamma narsa sariq/qora/oq.

## 3. DOYSE Mini App’dan olinadigan eski qismlar

1. «Talaba / Ustoz / Admin» va «Bepul / Premium» almashtirgichlari — Bosh sahifadan olinadi, Profil ichiga (faqat admin ko‘radi).
2. Tayyorlov tepasidagi rangli o‘yin kartalari qatori — bitta «O‘yinlar» bo‘limi, yagona qora kartalar.
3. Mavzular ro‘yxatidagi yaltiroq emoji ikonkalar — raqam.
4. Takror ro‘yxat (kartalar + «Mavzular 15/15») — bittasi qoladi.

## 4. Deploy to‘siqlari

1. `?v=` — fayl mazmunidan avtomatik (Mini App: `apps/telegram/build.mjs` → `stampHtml`, 7347453). Qo‘lda raqam yozilmaydi.
2. Test: palitradan tashqari rang bo‘lsa — deploy to‘xtaydi.
3. Test: matn/fon kontrasti 4.5:1 dan past bo‘lsa — deploy to‘xtaydi.
4. Prod oldidan egasi Telegram ichida ochib tasdiqlaydi (Claude faqat Chrome’ni ko‘radi; Telegram keshi boshqa).

## 5. Tartib

Avval sinovda har ilovadan 3 ekran namuna: Bosh, Tayyorlov, Profil. Egasi tasdiqlagach — qolgan ekranlar va prod.
Prod tuzatish tugaguncha qaytarilmaydi (abf8f86 / ce0c1bb), ustidan chiqadi.
