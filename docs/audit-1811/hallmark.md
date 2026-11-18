# Hallmark audit — doyse.uz, 18.11.2026

Hallmark `audit` rejimi: faqat baholash va hisobot. Kodga tegilmadi, commit, `build_site.py` va deploy qilinmadi. Dizayn hozir muzlatilgan (egasi qarori: tozalash paytida ko‘rinish pikselma-piksel saqlanadi), shuning uchun quyidagilar keyingi yangi dizayn uchun xomashyo, hozirgi relizga vazifa emas.

Brend qoidalari audit davomida himoyalangan deb olindi va «muammo» sifatida sanalmadi: «doyse» so‘z-belgisi va «Doyse.uz — yuristlar uchun ta’lim platformasi» sarlavhasi (ichidagi tire ham) o‘zgartirilmaydi. Hallmark’ning o‘z «muhri» (gate 20, CSS boshidagi Hallmark izohi) bu loyihaga tegishli emas, hisobga olinmadi.

## Qanday tekshirildi

- Manba: `a647bfc` commit’idagi qurilgan sayt, `apps/web/site` papkasi lokal statik serverda (`127.0.0.1:8692`), API’siz.
- Skrinshotlar: Playwright + o‘rnatilgan Chrome, kengliklar 1440×900, 390×844, 1280×800, 1920×1080, 320×700. Bosh sahifa qo‘shimcha ravishda 1440 va 390 da skroll bilan kadrma-kadr olindi (aks holda IntersectionObserver ochadigan bo‘limlar bo‘sh chiqadi). Fayllar: `$TMPDIR/audit-1811/` va `$TMPDIR/audit-1811/scroll/` (repo ichida emas).
- `sloplint` statik tekshiruvi: `site/index.html`, `site/fan/jh.html`, `site/fan/jh/m01.html`, `site/sayt.css` va `wow17.js` ichidagi `W17CSS` (alohida faylga ko‘chirib). `--render` va `--before` ishlatilmadi: ular repo ichiga `.hallmark/` yozadi.
- Hallmark gate’lari (`gates.md` § 1, § 4, § 5) skrinshotlardan qo‘lda yurildi. Skrinshot avval ko‘rildi, linter natijasi keyin.

---

## 1-sahifa. Mehmon Boshi (`site/index.html` → `mehmon.*.js` → `dizayn/platforma-v6/wow17.js`, Shadow DOM)

### Hukm: **yasalgan, lekin retseptga aylanib qolgan**

Bu sahifa generatsiya qilinganga o‘xshamaydi: unda o‘z g‘oyasi bor (har rolning «shaxsiy varaqasi» chap tomonda yopishib turadi va skroll bilan almashadi, o‘ng tomonda shu rolning haqiqiy mahsulot namunasi: test, kazus, kurslar, seminar doskasi). Qog‘oz, papka, shtamp, skrepka materiali izchil. Lekin bitta usul (bitta so‘zni ajratib ko‘rsatish, maskot, «qo‘lyozma» bezak) har ekranda takrorlangani sababli sahifa yana «shablon»ga yaqinlashadi: 5 ta sarlavhaning 5 tasida bitta so‘z ajratilgan, maskot sahifada 12 marta chiqadi, fonda har bo‘limda ulkan kursiv «arvoh» so‘z bor. Bitta kuchli fokus o‘rniga beshta bezak bir-biri bilan bahslashadi.

### Kuchli tomonlari (saqlash kerak)

1. **G‘oya: rolga qarab varaq almashadigan sahna** (`wow17.js:404`, `.scene` + `.dossier`). Bu sahifaning «imzosi»: tashrif buyuruvchi o‘zini to‘rt roldan birida ko‘radi va o‘ng tomonda o‘ziga tegishli mahsulotni ko‘radi.
2. **Mahsulot ko‘rsatiladi, ta’riflanmaydi.** Namuna savol, «ISH № 708» kazus varaqasi, seminar ovoz berish doskasi — bular haqiqiy funksiyaning tirik namunasi. Hallmark’ning «ko‘rsat, gapirma» qoidasiga to‘liq mos.
3. **Material izchil:** papka yorlig‘i (tab), skrepka, qizil muhr, yopishqoq qog‘oz, «Times»dagi hujjat matni — hammasi bitta «yurist papkasi» olamidan. Bu boshqa ta’lim saytlaridan aniq farq qiladi.
4. **Konteyner to‘g‘ri cheklangan:** 1920 da kontent 1200px da qoladi, chetlar o‘sadi (gate 44d o‘tdi). 320–1920 oralig‘ida gorizontal skroll yo‘q (`overflow-x: clip` `.pg` da).
5. **Tipografik ovoz kuchli:** zich qora grotesk (Dg17) + kursiv serif (Ds17) juftligi esda qoladi; sarlavhalar 70px (1440), bo‘lim sarlavhasi kichik emas (gate 78 o‘tdi).
6. **Kirish-chiqish ahamiyati:** `:focus-visible` bor (`wow17.js` CSS boshida), `prefers-reduced-motion` ikki joyda bor, tugmalar 54px balandlikda (gate 39b o‘tdi), ekranda kichik (<13px) matn yo‘q.
7. **Raqamlar haqiqiy:** «29 fan» — `site/fan/` da aynan 29 ta fan sahifasi bor. Soxta mijoz logosi, soxta sharh yo‘q.

### Eng muhim 10 muammo (ta’sir bo‘yicha)

| # | Muammo | Gate / daraja | Qayerda | Nima qilish kerak (yangi dizaynda) |
|---|---|---|---|---|
| 1 | **Hero’da asosiy harakat yo‘q.** Sarlavha, ikki jumla, «Qaysi biri sizsiz?» stikeri va 4 ta rol yorlig‘i bor, lekin «boshlash» tugmasi faqat yuqori menyudagi kichik «Kirish». Rol yorliqlari tugma ekanligi ko‘rinmaydi (yorliq + maskot, ostida hech qanday fe’l yo‘q). Mehmonga faqat Bosh ochiq ekan, bu birinchi ekranning yagona vazifasi — ro‘yxatdan o‘tkazish. | 44b (Floor), anatomy | `wow17.js` hero bloki (~`:300–315`), `.roles` | Hero’ga bitta aniq birlamchi harakat («Telegram bilan boshlash» kabi), rol yorliqlarini esa aniq tanlov sifatida (hover/aktiv holat, fe’l) chizish. |
| 2 | **Kurslar bo‘limida rasm to‘plami sarlavhani yopib qo‘yadi.** 1440 da «Amaliyot uchun 29 kurs» sarlavhasining ko‘p qismi `.deck` kartalari ostida qoladi (skrinshotda faqat «A…urs» ko‘rinadi). Animatsiya oralig‘ida bo‘lishi mumkin, lekin kadr skrolldan 1,8 s keyin olingan. | 73 (Floor) | `wow17.js:338–339`, `.deck` `:148` | Kartalar sarlavha qatlamidan pastda tursin yoki sarlavhaga o‘z joyi berilsin; animatsiya sarlavha ustidan o‘tmasin. |
| 3 | **Har sarlavhada «ajratilgan so‘z» retsepti:** h1 da sariq marker, «kunlik reja» marker, «kazus» qizil chiziq, «29 kurs» kursiv, «sehrli» marker, «ochiq» sariq kursiv — 6 ta sarlavhadan 6 tasida. Bitta joyda (hero’da) imzo bo‘lardi; hamma joyda — avtomat usul. | 38iii (Reflex) | `wow17.js:39` (`h1 em`), `:90–92`, `:206` | Ajratishni faqat hero sarlavhasida qoldirish; bo‘lim sarlavhalari bir og‘irlik, bir rangda. |
| 4 | **Bo‘limlar orasida bo‘sh «o‘lik zona»lar.** Har sahna ~900px balandlikda, kontent esa o‘ng ustunda 600px atrofida; 1440 da har bo‘lim ostida 200–300px bo‘sh joy, chap varaq yopishib turgani uchun ekranning yarmi ko‘pincha bo‘sh. Skrollsiz to‘liq sahifa skrinshotida bo‘limlar butunlay bo‘sh ko‘rinadi (pastdagi 6-band). | 79, 77 (Reflex) | `.scene` balandligi, `wow17.js` sahna CSS | Sahna balandligini kontentga moslash yoki bo‘sh joyni vizual bilan to‘ldirish; «bo‘sh zona» 160px dan oshmasin. |
| 5 | **Ranglar tokenlardan tashqarida.** `W17CSS` da 60 dan ortiq to‘g‘ridan-to‘g‘ri rang (`#FFE680`, `#141414`, `#F6F2E7`, `#6b6659`, `#a39b88`, `#fff`, ko‘plab `rgba(...)`), toza `#fff` matn 5 joyda. Natija: qorong‘i doska (`.board`), footer va stikerlar o‘z palitrasida yashaydi, tizim yo‘q. | 48, 7a (Floor) | `wow17.js` CSS `:21–216` (sloplint ro‘yxati) | Yangi dizaynda hamma rang `:host` tokenlarida; qorong‘i yuzalar uchun alohida juft token (`--ink-on-dark` va h.k.). |
| 6 | **Kontent skriptsiz ko‘rinmaydi va skrollsiz bo‘sh.** `.dossier`, `.card`, `.gen li`, `.ghost span` dastlab `opacity:0`; IntersectionObserver ishlamasa (skrinshot xizmatlari, ijtimoiy tarmoq preview, sekin qurilma) bo‘limlar bo‘sh qog‘oz bo‘lib qoladi — to‘liq sahifa skrinshotida kurs kartalari oq to‘rtburchak bo‘lib chiqdi. Sahifa baribir JS bilan chiziladi, lekin animatsiya «ko‘rinishdan boshlash» kerak. | 62 (Floor) | `wow17.js` CSS `:59`, `:70`, `:148`, `:188`; observer `:404–406` | Elementlar sukut bo‘yicha ko‘rinsin; yashirish faqat `.js`/observer ulanganidan keyin. |
| 7 | **Shriftlar soni ko‘p:** Dg17, Ds17, Dh17 (qo‘lyozma), «Times New Roman» (hujjat), tizim shrifti — ekranda 5 oila. Qo‘lyozma (`--hand`) stiker, varaq va doska yorliqlarida uch xil rolni bajaradi. | 37 (Reflex), F13 | `wow17.js:7` (`--doc`, `--hand`) | Display + matn + bitta «qo‘lyozma» aksent; «Times» o‘rniga hujjat uchun Ds17 yoki matn shriftining o‘zi. |
| 8 | **Bezak matni:** har sahna fonida ulkan och kursiv so‘z («Sertifikat», «Fanlar», «Kurslar», «Studiya»). Hech qanday fakt bermaydi, 1440 da chap varaq bilan ustma-ust tushadi, telefonda maskot ortida qoladi. Shu bilan birga «DOYSE.UZ ★ HUQUQIY TA’LIM PLATFORMASI ★» muhr matni har varaqda takrorlanadi. | 66 (Reflex) | `wow17.js:61` `.ghost`, `:314` | Arvoh so‘zni olib tashlash yoki bitta joyda haqiqiy navigatsiya sarlavhasi qilish. |
| 9 | **Maskot haddan tashqari ko‘p:** hero’da 4, varaqlarda 4, footer’da 4, telefonda yana 4 ta `mob-head` — jami 12+ marta. Doysecha brend qahramoni, lekin har bo‘limda takrorlansa, kuchi pasayadi va sahifa bolalar ilovasiga o‘xshab qoladi (auditoriya — yuristlar). | 83/32 (Reflex, judged) | hero, `.dossier`, `.foot` | Maskot hero’da va bitta-ikki joyda; qolgan joyda mahsulotning o‘zi. |
| 10 | **Harakat sifati:** `width` animatsiyasi (doska yorlig‘i chizig‘i va natija ustunlari, `:165`, `:178`), tugma va javob variantlarida «sakrovchi» `cubic-bezier(.3,1.6,.5,1)` (`--spring`, 10 dan ortiq joyda). Telefonda pastki yarim shaffof menyu ostidan sarlavhalar ko‘rinib turadi; cookie banneri 1280–1920 da birinchi bo‘lim sarlavhasini yopadi. | 10a (Floor), 12 (Reflex), 73 | `wow17.js:8`, `:165`, `:178`; `tlf.js`/pastki menyu; cookie banneri | `transform: scaleX` bilan; easing — eksponensial ease-out; pastki menyu va banner kontentni yopmaydigan yuzada. |

Qo‘shimcha (10 talikka kirmadi): telefonda yuqori panelda so‘z-belgi yo‘q, faqat papka belgisi; «Doyse» (menyu), «doyse» (footer sarlavhasi) va «DOYSE» (© qatori, SEO sahifalar) — so‘z-belgi uch xil yoziladi (brend qoidasini o‘zgartirish emas, bir xil ishlatish masalasi); footer’dagi «Telegram bilan kirish» tugmasi sarlavhaga yopishib turadi (gate 71); `index.html` dagi `<svg>` belgilar to‘plami va `<canvas id="cf">` da `aria-hidden` yo‘q (gate 33, `site/index.html:24,45`).

### Tekshirib bo‘lmagan narsalar

- **API bilan ishlaydigan holat.** Lokal serverda API yo‘q (`POST` 501, ikkita 404). Kirish oynasi (`#login`), Telegram login, kurs ro‘yxati serverdan kelsa nima o‘zgarishini ko‘rmadim.
- **«29 kurs» raqami.** Sahifada 6 ta kurs kartasi bor; 29 ta kurs haqiqatda mavjudligini tekshirmadim.
- **Rol yorlig‘ini bosish, kazus javobini tanlash, doska tablarini almashtirish** — interaktiv holatlar (hover, active, disabled) skrinshotda bosib ko‘rilmadi; faqat CSS orqali baholandi.
- **Kontrast o‘lchovi** (gate 40/41) render darajasida o‘lchanmadi; ko‘z bilan qaralganda arvoh so‘zlar va doska ustidagi xira matn shubhali.
- **Haqiqiy telefon va Telegram Mini App ichida ko‘rinish** — faqat brauzer emulyatsiyasi.
- Hallmark’ning mustaqil «finish review» (alohida subagent) ishga tushirilmadi.

---

## 2-sahifa. Google (SEO) sahifalari (`site/fan/jh.html`, `site/fan/jh/m01.html`; generator `apps/api/scripts/seo_sahifalar.mjs`; uslub `site/sayt.css` + sahifa ichidagi `<style>`)

### Hukm: **generatsiya qilingan ko‘rinadi (shablon), va Bosh bilan bir oila emas**

Bu sahifalar toza va o‘qiladigan, lekin dizayn qilinmagan: markazdagi ustun, sariq «pill» yorliq, sarlavha, ro‘yxat. Hech qanday Doyse materiali (papka, varaq, kazus kartasi) yo‘q. Ular huquqiy hujjatlar (maxfiylik, shartlar) uchun yozilgan `sayt.css` ni qayta ishlatadi, sahifa ichidagi qo‘shimcha CSS esa eski qorong‘i tema uchun yozilgan — shuning uchun ro‘yxat va savol kartalarining chegaralari (`rgba(255,255,255,.12)`) krem fonda umuman ko‘rinmaydi. Google’dan kelgan odam bu sahifadan Bosh sahifaga o‘tsa, boshqa saytga tushgandek his qiladi.

### Kuchli tomonlari (saqlash kerak)

1. **Kontent haqiqiy va foydali:** 15 mavzu ro‘yxati, har mavzuda tushunchalar va javobi izohli namuna savollar (JK moddasi bilan). Bu SEO uchun ham, o‘quvchi uchun ham qimmatli.
2. **Ro‘yxatdan o‘tish devori to‘g‘ri g‘oya:** kontent DOMda turadi (Google ko‘radi), ko‘zga esa xiralashib, «Davomi ro‘yxatdan o‘tganlar uchun» devori bilan to‘xtaydi; devorda aniq son bor («Yana 7 ta tushuncha va 18 ta savol»).
3. **Yengil va tez:** sahifa 6–14 KB HTML, bitta CSS, bitta kichik JS, konsolda xato yo‘q.
4. **Navigatsiya izi:** non bo‘lagi (Fanlar / Jinoyat huquqi), keyingi mavzuga havola, JSON-LD (`BreadcrumbList`, `Course`).
5. **Matn o‘lchami va qator uzunligi yaxshi:** tana matni 17px, ustun 880px ichida, 320 da ham gorizontal skroll yo‘q.

### Eng muhim 10 muammo (ta’sir bo‘yicha)

| # | Muammo | Gate / daraja | Qayerda | Nima qilish kerak (yangi dizaynda) |
|---|---|---|---|---|
| 1 | **Brend tizimi yo‘q, Bosh bilan aloqa uzilgan.** Shrift (Bricolage + tizim shrifti), menyu bandlari (Narxlar/Ustozlar/Talabalar/Fanlar/Savollar ↔ Bosh’dagi Bosh/Sertifikat/Fanlar/Kurslar/Studiya), so‘z-belgi («DOYSE» bosh harfda) va material — hammasi Boshdan farq qiladi. | 8 (Reflex, judged), anatomy | `sayt.css:1–30`, `seo_sahifalar.mjs` sarlavha shabloni | SEO sahifalar Bosh tokenlari, shriftlari va bir xil yuqori panel bilan qurilsin; ular Boshning «ichki sahifasi» bo‘lishi kerak. |
| 2 | **Ko‘rinmas chegaralar:** `.tl a`, `.kc li`, `.qz article`, `.devor` chegarasi `rgba(255,255,255,.12/.18)` — krem fonda ko‘rinmaydi. Natijada mavzu qatorlari, tushuncha kartalari va savollar orasida hech qanday chegara yo‘q, ro‘yxat bosiladigan qatorlar ekanligi bilinmaydi. | 48 (Floor), 40 | `fan/jh.html:13–16` (generator ichidagi `<style>`) | Rang tokenlardan (`--line`) olinsin; qatorlarga aniq hover/focus holati. |
| 3 | **Mavzu sahifasida tartib buziladi:** «Asosiy tushunchalar» ostida 3 ta tushuncha, keyin «Namuna savollar» ostida 2 ta savol, so‘ng devor ortida yana **tushunchalar** («Yuridik metod», «Nullum crimen…») — ular «Namuna savollar» sarlavhasi ostida ko‘rinadi. O‘quvchi tushunchani savol deb o‘ylaydi. | 69/judged (struktura) | `fan/jh/m01.html` `<main>`; `seo_sahifalar.mjs` (`.yopiq` bloki yig‘ilishi) | Yopiq qism o‘z sarlavhalari bilan tartibni saqlasin: avval tushunchalar to‘liq, keyin savollar; yoki ko‘rinadigan qismdan keyin darhol devor. |
| 4 | **Sarlavha va tugmalar siqilgan:** h1 ostidan tugmalar 8px da boshlanadi; «Mashqni boshlash» va «Telegram ilovasi» tugmalari orasida bo‘shliq yo‘q (bir-biriga tegib turadi); «Asosiy tushunchalar» tugmalarga yopishgan. | 71, 72 (Reflex), F15 | `m01.html` `.ctas` (inline `style`), `sayt.css` `.ph` | Tugmalar orasida `gap`, sarlavha bloki va kontent orasida aniq ritm. |
| 5 | **Ikkinchi tugma inline uslub bilan yasalgan** (`style="background:transparent;border:1px solid currentColor"`) — bitta sahifada ikki xil tugma retsepti, `:hover`/`:active` holati yo‘q. Umuman saytda `:active` holat yo‘q. | F4, 26b (Reflex), 48 | `m01.html` `.ctas`; `sayt.css:23` `.pill` | Ikkinchi darajali tugma uchun o‘z klassi va 8 holat. |
| 6 | **Tracked-caps yorliq:** «FAN», «1-MAVZU» sariq pill — 12px, bosh harf, 0.12em harf oralig‘i. Bu Hallmark’ning eng aniq «mashina yasagan» belgisi (eyebrow). Bundan tashqari u hech qanday yangi fakt bermaydi: non bo‘lagi allaqachon «Fanlar / Jinoyat huquqi» deydi. | 67, 54 (Floor) | `sayt.css:28` `.k` | Yorliqni olib tashlash yoki «1-mavzu / 15» kabi haqiqiy faktni oddiy matn sifatida berish. |
| 7 | **Sahifa juda bo‘sh va «shablon»:** fan sahifasi — sarlavha + 15 qatorli ro‘yxat + bitta tugma. Fan haqida hech narsa yo‘q (nechta savol jami, qaysi imtihonga kerak, namuna kazus, rasm). 1440 da o‘ng tomondagi 40% bo‘sh. Bosh’dagi kazus kartasi kabi «mahsulot namunasi» bu yerda eng kerakli joyda yo‘q. | 77 (Reflex), anatomy | `fan/jh.html` `<main>`, generator | Fan sahifasiga bitta tirik namuna (kazus/savol kartasi), fan bo‘yicha qisqa haqiqiy faktlar, va mavzular ro‘yxati jadval sifatida. |
| 8 | **Asosiy harakat noaniq:** yuqorida «Ochish» (nimani?), pastda «Bepul daraja testi», mavzuda «Mashqni boshlash», devorda «Ro‘yxatdan o‘tib davom etish» — bitta sahifada to‘rt xil fe’l. Menyu bandlari (`/ustozlar`, `/talabalar`, `/savollar`) mehmon uchun yopiq bo‘limlarga olib boradi. | anatomy (judged), 19 | `seo_sahifalar.mjs` sarlavha/footer shabloni | Bitta asosiy fe’l (ro‘yxatdan o‘tish), qolganlari ikkinchi darajali; mehmonga yopiq bandlar menyuda bo‘lmasin yoki qulf belgisi bilan. |
| 9 | **Shablon tinish belgilari:** keyingi mavzu havolasi «…amal… →» (yopishgan strelka), footer’da «© 2026 DOYSE · huquqiy ta’lim platformasi» (o‘rta nuqta), «Javob» brauzerning standart ▶ belgisi bilan. | 63 (Floor), F | `m01.html` `.nx`, footer; `.qz summary` | Strelkasiz «Keyingi mavzu: …» yorlig‘i; o‘rta nuqta o‘rniga vergul/qator; `summary` uchun o‘z belgisi. |
| 10 | **Mobil tafsilotlar:** 390 da «20 savol» ikki qatorga bo‘linadi; raqam ustuni hizalanmagan (1–9 va 10–15 da matn har xil joydan boshlanadi); yuqori panelda menyu yo‘qoladi, faqat «Ochish» qoladi; uzun sarlavha so‘zlarida `overflow-wrap` yo‘q (`qonunchiligining`, gate 50). | 49b, 50 (Floor), F12 | `fan/jh.html` `.tl`, `sayt.css` `@media (max-width:760px)` | `white-space: nowrap` soni uchun, raqam ustuniga belgilangan kenglik va `tabular-nums`, sarlavhaga `overflow-wrap: break-word`. |

Qo‘shimcha: ichki `<style>` bloki generator ichida qattiq yozilgan (`seo_sahifalar.mjs`) — 29 fan × 15 mavzu ≈ 450 sahifada takrorlanadi, bitta CSS faylga chiqarilmagan; `sayt.css` yuqori paneli `backdrop-filter` shishasi (gate 29 WARN) Bosh’dagi qattiq paneldan farq qiladi.

### Tekshirib bo‘lmagan narsalar

- Faqat bitta fan (`jh`) va bitta mavzu (`m01`) ko‘rildi; boshqa fanlarda savol yoki tushuncha soni boshqacha bo‘lsa, devor va tartib boshqacha ko‘rinishi mumkin.
- **Redirect’lar:** `_redirects` Cloudflare’da ishlaydi; lokal serverda `/fan/jh` (kengaytmasiz) va `/ustozlar` kabi havolalar tekshirilmadi, faqat `.html` fayllar ochildi.
- **Google ko‘rinishi:** devor ortidagi kontent Google uchun `isAccessibleForFree:false` bilan belgilanganini o‘qidim, lekin qidiruvda qanday chiqishini (snippet, rich result) tekshirmadim.
- `sayt.js` ning xulq-atvori (agar u devor yoki sarlavhani o‘zgartirsa) alohida ko‘rilmadi.
- Kontrast va fokus halqasi render darajasida o‘lchanmadi.

---

## Ikki sahifa, bitta jadvalda

| | Mehmon Boshi | SEO sahifalari (fan, mavzu) |
|---|---|---|
| Hallmark hukmi | Yasalgan; o‘z g‘oyasi bor, lekin bezak retsepti har ekranda takrorlanadi | Generatsiya qilingan ko‘rinadi; toza, lekin shablon va Boshdan ajralgan |
| Eng kuchli tomoni | Rolga qarab almashadigan «shaxsiy varaq» sahnasi; mahsulot namunalari (test, kazus, doska) | Haqiqiy, foydali kontent; to‘g‘ri o‘ylangan ro‘yxatdan o‘tish devori |
| Eng og‘ir muammo | Hero’da asosiy harakat yo‘q; kurs bo‘limida sarlavha yopiladi | Krem fonda ko‘rinmas chegaralar; tushunchalar «Namuna savollar» ostiga tushib qoladi |
| Floor (bloklovchi) topilmalar, taxminan | 48/7a (60+ rang literal), 10a, 62, 73, 44b, 33 | 48, 67/54, 63, 50, 26a (`m01` ichki uslubda) |
| Reflex topilmalar | 38iii (6/6 sarlavha), 79/77, 37, 66, 12 | 71/72, F4, 26b, 77, 24b |
| Brend izchilligi | «Doyse» / «doyse» / «DOYSE» aralash | «DOYSE» bosh harfda, boshqa shrift va menyu |
| Telefon (390) | Ishlaydi; pastki menyu va banner kontentni yopadi, panelda so‘z-belgi yo‘q | Ishlaydi; «20 savol» bo‘linadi, raqamlar hizalanmagan |
| Eng yengil yechim chuqurligi | **polish** yetmaydi: 1, 3, 4, 9 kompozitsiya masalasi — **restyle + qisman full** | **full**: sahifalar Bosh tizimida qayta qurilishi kerak; polish faqat 2, 4, 9, 10 ni yopadi |
| Keyingi dizaynga asosiy xulosa | Imzoni (varaq sahnasi) saqlab, bezakni bitta joyga yig‘ish va hero’ga bitta harakat berish | SEO sahifalarni Boshning ichki sahifasiga aylantirish: bir xil tokenlar, panel, material va har fanda bitta tirik namuna |
