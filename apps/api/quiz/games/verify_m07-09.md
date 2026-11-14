# Tekshiruv: m07, m08, m09 o‘yin banklari (2026-10-05)

Mustaqil tekshiruvchi. Asos: amaldagi JK (`python3 i18n/jk/art.py N uz|ru`) — 25, 26, 58, 27–31, 241, 35–41¹-moddalar to‘liq o‘qildi.
Mezonlar: FORMAT.md, QOIDALAR.md, MANBA.md (manba savol bilan birga ko‘rsatiladi — to‘g‘ri variantni ochmasligi kerak).
Har faylda: 12 kartochka, 3×4 juft, 15 duel — saqlandi. JSON va uzunliklar tekshirildi (FORMAT chegaralari ichida).
`lvl` maydoni qoldirildi (hech narsani buzmaydi).

## Natija

| Fayl | Birliklar | O‘zgarishsiz | Tuzatildi | Almashtirildi |
|---|---|---|---|---|
| m07 | 30 | 26 | 4 | 0 |
| m08 | 30 | 25 | 4 | 1 |
| m09 | 30 | 24 | 6 | 0 |
| Jami | 90 | 75 | 14 | 1 |

## Tuzatishlar (birlik: eski → yangi; sabab)

### m07
1. tasnif 1, kartochka 6: «A. B.ning avtomobilini olib ketib…» → «…avtomobilini **yashirincha** olib ketib…» — qilmishning jinoiy (talon-taroj) ekani aniq bo‘lishi uchun.
2. juft 3 (`JK normasi ↔ mazmuni`): `s` "58" → "58;26" — to‘plamda 26-m. 3-q. jufti ham bor.
3. duel 2 (zaharli ichimlik, shifokorlar qutqardi): `s` "25:2" → "25" — 25-m. 2-q. (suiqasd) to‘g‘ri variantni ochardi.
4. duel 5 (kassani o‘marish, o‘zi qaytdi): stem oxiri «…chiqib ketdi. A.?» → «…olmay ketdi. A. qanday javob beradi?» (tabiiy savol, q ≤ 140); `s` "26" → "" — 26-modda (ixtiyoriy qaytish) to‘g‘ri variant «Javobgarlikka tortilmaydi»ni ochardi.

### m08
1. duel 3: «A., B. va S. oldindan kelishib, uchta o‘g‘rilik qildi; A. faqat bittasida qatnashdi.» → «A., B. va S. kelishib bir o‘g‘rilik qildi; so‘ng B. va S. A.dan bexabar yana ikkitasini qildi.» — bahsli edi: uchala o‘g‘rilikka oldindan til biriktirish ham tayyorgarlikda qatnashish hisoblanadi (JK 30-m. 2-q. «tayyorgarlik ko‘rilishi yoki sodir etilishida»), ya’ni «uchta» ham himoya qilinishi mumkin edi.
2. duel 4: «B. odam o‘ldirgandan keyin tanishi A. oldindan va’da bermagan holda…» → «B. **qasddan** odam o‘ldirgach, **buni bilgan** tanishi A. oldindan va’da bermay…» — ehtiyotsizlikdan o‘ldirish (og‘ir emas) bo‘lsa, JK 241-m. qo‘llanmaydi va «Hech qanday javobgarlik yo‘q» ham to‘g‘ri bo‘lib qolardi; 241-m. «aniq bilgan holda»ni talab qiladi. `s` "31:2" → "" — 31-modda (daxldorlik) yagona mos variantni ochardi.
3. duel 12 (it bilan jarohatlash): `s` "28:2" → "28" — 28-m. 2-q. (bajaruvchi ta’rifi) javobni ochardi.
4. duel 13 (aldangan B.): `s` "27" → "27;28" — faqat 27-modda (ishtirokchilik tushunchasi) «Ishtirokchi hisoblanmaydi» variantiga ishora qilardi.

### m09
1. tasnif 1, kartochka 3: «Piyodani urib qochmoqchi bo‘lgan haydovchi…» → «Piyodani urib yuborib, qochmoqchi bo‘lgan haydovchi…» — «urib qochmoqchi bo‘lgan» ikki xil o‘qilardi (urmoqchi bo‘lgan / urib, qochmoqchi bo‘lgan).
2. tasnif 1, kartochka 4: «…bemor tuzalmadi.» → «…bemorning ahvoli og‘irlashdi.» — tuzalmaslik zarar emas; JK 41-m. zarar yetkazishni nazarda tutadi.
3. tasnif 2, kartochka 2: «Qurolli B. A.ni o‘ldirish bilan qo‘rqitdi; A. … bank seyfini ochib berdi.» → «B. A.ni kaltaklash bilan qo‘rqitdi; A. o‘z harakatini boshqara olgan holda B.ga ishxona omboridan mol chiqarib berdi.» — eski faktlarda 38-m. qoidalari qo‘llansa natija aniq «Jinoyat emas» (hayot > mulk) bo‘lib chiqardi, ya’ni kartochka 2 toifaga to‘g‘ri kelardi. Yangi faktlarda zararlarni solishtirib bo‘lmaydi — yagona aniq javob: JK 41¹-m. 2-q. (38-m. qoidalari inobatga olinadi).
4. duel 1 (o‘tkinchi pichoqni tushirdi): `s` "37:1" → "" — variantlar 37/38/39/41-moddalar; 37 javobni ochardi.
5. duel 5 (sud ijrochisi xatlov): `s` "40:1" → "" — 40-modda (buyruq/vazifa ijrosi) to‘g‘ri variantni ochardi, qismsiz ham ochadi.
6. duel 6 (portlatish, odamlar halok bo‘lishi xavfi): `s` "41:4" → "41" — 41-m. 4-q. aynan «asosli deb topilmaydi» variantini ko‘rsatardi.

## Almashtirilgan birliklar

- **m08 duel 6** (eski): «Jinoiy uyushma qonunga ko‘ra kamida necha kishidan iborat bo‘ladi?» → «4 nafar». Sabab: «4» JK matnida yo‘q, xulosa (2 guruh × 2 kishi) doktrinaga tayanadi va bahsli (bir shaxs ikki guruhda bo‘lishi, rahbarni hisoblash). QOIDALAR §1 ga zid.
  **Yangi**: «Jinoiy uyushma tuzilishi uchun kamida nechta uyushgan guruh oldindan birlashishi kerak?» — «2 ta» / 3 ta / 4 ta / 5 ta; e: JK 29-m. 5-q. (to‘g‘ridan-to‘g‘ri qonun matni); s "29"; lvl 2.

## Olib tashlangan birliklar
Yo‘q.

## Tekshirilib, o‘zgarishsiz qoldirilganlar (izoh)
- m07: 58-m. qismlar raqamlanishi loyiha konvensiyasiga mos (1-q. sud hisobga oladi, 2-q. 3/4, 3-q. umrbod yo‘q, 4-q. ishtirokchilik). 3/4 hisob-kitoblari (5 yil → 3 yil 9 oy; 300 BHM → 225; 24 oy → 18 oy; juft 4/8/10/20 → 3/6/7,5/15) to‘g‘ri. 58-m. 2-q. «a», «b» istisnolari (2023-yil tahriri) bilan duel 11–12 mos.
- m08: 28–31, 241-moddalar bilan barcha kartochka/juftlar yagona toifaga mos; juft 3 dagi 241-m. 2-q. (og‘ir yoki o‘ta og‘ir jinoyatni va’dasiz yashirish) to‘g‘ri.
- m09: 35-m. 2-q. yetti holat = 36–41¹-moddalar; 38-m. 5-q. o‘z kuchini yo‘qotgan — ishlatilmagan; 40-m. qismlari «Qarang» satrisiz sanalgan (2-q. jinoiy buyruq).
- Oson duel ulushi: m07 5/15, m08 5/15, m09 6/15 (30–45% oralig‘ida).
