# Tekshiruv: quiz/games/m10–m12 (mustaqil verifikator, 2026-10-05)

Manba: amaldagi JK (`python3 i18n/jk/art.py N uz`) — 32–34, 42–52, 54–63, 15-moddalar to‘liq o‘qildi. Qoidalar: FORMAT.md, QOIDALAR.md, MANBA.md.

## Natija
- m10: 30 birlik — 14 o‘zgarishsiz, 16 tuzatildi, 0 almashtirildi
- m11: 30 birlik — 19 o‘zgarishsiz, 11 tuzatildi, 0 almashtirildi
- m12: 30 birlik — 13 o‘zgarishsiz, 17 tuzatildi, 0 almashtirildi
- Huquqiy xato (noto‘g‘ri kalit/norma/arifmetika) topilmadi; barcha 90 birlik JK matniga mos. Tuzatishlar: manba ochib qo‘yishi (MANBA.md), «LS/ATI/OC» qisqartmalari (loyihada ishlatilmaydi), JKda yo‘q atama/mutlaq so‘z, yagona javob uchun yetishmagan fakt, variant shakli.
- JSON yaroqli; soni 12 / 3×4 / 15; uzunlik chegaralari (karta ≤160, juft ≤70, q ≤140, variant ≤60, e ≤190) — buzilish yo‘q.

## O‘zgarishlar (birlik · maydon: eski → yangi · sabab)

- **m10 tasnif[0].cards[0]** `s`: «32» → «32;33» — manba ochmasin: 32 = takrorlik, 33 = majmui moddasi; har ikkala modda bilan toifa ochilmaydi (MANBA.md)
- **m10 tasnif[0].cards[1]** `s`: «33» → «32;33» — manba ochmasin: 32 = takrorlik, 33 = majmui moddasi; har ikkala modda bilan toifa ochilmaydi (MANBA.md)
- **m10 tasnif[0].cards[2]** `s`: «33» → «32;33» — manba ochmasin: 32 = takrorlik, 33 = majmui moddasi; har ikkala modda bilan toifa ochilmaydi (MANBA.md)
- **m10 tasnif[0].cards[3]** `s`: «32» → «32;33» — manba ochmasin: 32 = takrorlik, 33 = majmui moddasi; har ikkala modda bilan toifa ochilmaydi (MANBA.md)
- **m10 tasnif[0].cards[4]** `s`: «32» → «32;33» — manba ochmasin: 32 = takrorlik, 33 = majmui moddasi; har ikkala modda bilan toifa ochilmaydi (MANBA.md)
- **m10 tasnif[0].cards[5]** `s`: «33» → «32;33» — manba ochmasin: 32 = takrorlik, 33 = majmui moddasi; har ikkala modda bilan toifa ochilmaydi (MANBA.md)
- **m10 tasnif[1].cards[3]** `e`: «JK 34-m. 3-q. «a»: o‘ta og‘ir jinoyati uchun kamida 5 yil LS olgan shaxsning yangi o‘ta og‘ir jinoyati — o‘ta xavfli retsidiv.» → «JK 34-m. 3-q. «a»: o‘ta og‘ir jinoyati uchun kamida 5 yil ozodlikdan mahrum qilingan shaxsning yangi o‘ta og‘ir jinoyati — o‘ta xavfli retsidiv.» — «LS» qisqartmasi loyihada ishlatilmaydi
- **m10 juft[1].pairs[2][0]** `chap`: «O‘ta og‘iri uchun 5+ yil LS olgan, yana o‘ta og‘ir jinoyat» → «O‘ta og‘iri uchun 5+ yil ozodlikdan mahrum, yana o‘ta og‘ir» — «LS» qisqartmasi o‘rniga to‘liq atama
- **m10 duel[1]** `s`: «32:2» → «32» — qism (32:2) faqat to‘g‘ri javobga mos; qismsiz modda yetarli
- **m10 duel[2]** `s`: «32:1» → «32» — qism 32:1 to‘g‘ri javob «Takroran»ni ochadi; qismsiz 32 (davomli ham shu moddada)
- **m10 duel[3]** `o`: «["Uzoqqa cho‘zilgan jinoyat", "Suiqasd bosqichidagi ikkinchi qilmish", "Ishtirokchilikdagi ikkinchi qilmish", "Jazoga sazovor tayyorgarlikdagi qilmish"]» → «["Uzoqqa cho‘zilgan jinoyat", "Suiqasd bosqichidagi jinoyat", "Ishtirokchilikda qilingan jinoyat", "Jazoga sazovor tayyorgarlik"]» — variantlar bir xil grammatik shaklda bo‘lsin (to‘g‘ri javob «…ikkinchi qilmish» qatoridan ajralib turardi)
- **m10 duel[4]** `s`: «32:3» → «32» — 32:3 faqat to‘g‘ri javobga mos; qismsiz 32 (takroran varianti ham shu moddada)
- **m10 duel[5]** `s`: «33:1» → «» — 33 = majmui moddasi — to‘g‘ri javobni ochadi (MANBA.md: s="")
- **m10 duel[7]** `s`: «34:1» → «» — 34 = retsidiv moddasi — variantlar ichida faqat to‘g‘ri javobga mos (s="")
- **m10 duel[8]** `q`: «Qaysi holatda retsidiv YO‘Q?» → «A. qasddan jinoyati uchun sudlangan; sudlanganligi bor holda yangi jinoyat qildi. Qaysi holatda retsidiv YO‘Q?» — avvalgi jinoyat qasddan ekanligi aniq bo‘lmasa «jarima»/«uncha og‘ir» variantlari ham retsidivsiz bo‘lishi mumkin edi — yagona javob uchun fakt qo‘shildi
- **m10 duel[9]** `s`: «34:2» → «34» — 34:2 faqat to‘g‘ri javobga mos; qismsiz 34 (oddiy retsidiv varianti ham shu moddada)
- **m11 tasnif[1].cards[0]** `e`: «JK 50-m. 7-q. «a»: ehtiyotsizlik jinoyati uchun LSga hukm qilinayotgan erkaklar jazoni manzil-koloniyada o‘taydi.» → «JK 50-m. 7-q. «a»: ehtiyotsizlik jinoyati uchun ozodlikdan mahrum qilinayotgan erkaklar jazoni manzil-koloniyada o‘taydi.» — «LS» qisqartmasi
- **m11 tasnif[1].cards[2]** `t`: «A. (erkak) avval qasddan jinoyati uchun LSni o‘tab chiqqan; endi qasddan og‘ir jinoyati uchun hukm qilinmoqda.» → «A. (erkak) avval qasddan jinoyati uchun ozodlikdan mahrum qilish jazosini o‘tab chiqqan; endi qasddan og‘ir jinoyati uchun hukm qilinmoqda.» — «LS» qisqartmasi
- **m11 tasnif[1].cards[2]** `e`: «JK 50-m. 7-q. «v»: ilgari qasddan jinoyat uchun LSni o‘tab chiqqan erkak qasddan yangi jinoyat uchun — qattiq tartibli koloniya.» → «JK 50-m. 7-q. «v»: ilgari qasddan jinoyati uchun ozodlikdan mahrum qilishni o‘tab chiqqan erkak qasddan yangi jinoyati uchun — qattiq tartibli koloniya.» — «LS» qisqartmasi
- **m11 tasnif[1].cards[4]** `e`: «JK 50-m. 7-q. «g»: umrbod LSga hukm etilganlar jazoni maxsus tartibli koloniyada o‘taydi (51-m. 1-q. ham).» → «JK 50-m. 7-q. «g»: umrbod ozodlikdan mahrum qilinganlar jazoni maxsus tartibli koloniyada o‘taydi (51-m. 1-q. ham).» — «LS» qisqartmasi
- **m11 juft[1].pairs[3][0]** `chap`: «To‘lanmagan jarima o‘rniga LS yoki ATI, ko‘pi bilan» → «To‘lanmagan jarima o‘rniga axloq tuzatish ishlari, ko‘pi bilan» — «LS yoki ATI» qisqartmalari
- **m11 duel[3]** `e`: «JK 44-m. 3-q.: ATIning har bir oyi 16 BHM jarimaga tenglashtiriladi: 64 : 16 = 4 oy.» → «JK 44-m. 3-q.: axloq tuzatish ishlarining har bir oyi 16 BHM jarimaga tenglashtiriladi: 64 : 16 = 4 oy.» — «ATI» qisqartmasi
- **m11 duel[5]** `q`: «A.ga 3 yil ATI va qo‘shimcha 2 yil lavozim egallash taqiqi tayinlandi. Taqiq muddati qachondan hisoblanadi?» → «A.ga 3 yil axloq tuzatish ishlari va qo‘shimcha 2 yil lavozim egallash taqiqi tayinlandi. Taqiq muddati qachondan hisoblanadi?» — «ATI» qisqartmasi
- **m11 duel[5]** `o`: «["Hukm qonuniy kuchga kirgan kundan", "ATI to‘liq o‘talgan kundan", "Hukm e’lon qilingan kundan", "ATIning yarmi o‘talgan kundan"]» → «["Hukm qonuniy kuchga kirgan kundan", "Asosiy jazo to‘liq o‘talgan kundan", "Hukm e’lon qilingan kundan", "Asosiy jazoning yarmi o‘talgan kundan"]» — «ATI» qisqartmasi
- **m11 duel[5]** `e`: «JK 45-m. 4-q.: LS va intizomiy qismdan boshqa asosiy jazoga qo‘shimcha bo‘lsa, muddat hukm qonuniy kuchga kirgan vaqtdan hisoblanadi.» → «JK 45-m. 4-q.: ozodlikdan mahrum qilish va intizomiy qismdan boshqa asosiy jazoga qo‘shimcha bo‘lsa, muddat hukm qonuniy kuchga kirgan vaqtdan hisoblanadi.» — «LS» qisqartmasi
- **m11 duel[8]** `q`: «A. ATIdan jami 35 kun uzrsiz bo‘yin tovladi; 8 oyi o‘talmagan. Sud qancha muddatli ozodlikni cheklashga almashtiradi?» → «A. axloq tuzatish ishlarini jami 35 kun uzrsiz o‘tamadi; 8 oyi o‘talmagan. Sud uni qancha muddatli ozodlikni cheklashga almashtiradi?» — «ATI» qisqartmasi
- **m11 duel[8]** `e`: «JK 46-m. 4-q. (2024-yil tahriri): 30 kundan ko‘p bo‘yin tovlansa, o‘talmagan muddat xuddi shu muddatga OC yoki LS bilan almashtiriladi.» → «JK 46-m. 4-q. (2024-yil tahriri): 30 kundan ko‘p bo‘yin tovlansa, o‘talmagan muddat xuddi shu muddatga ozodlikni cheklash yoki ozodlikdan mahrum qilish bilan almashtiriladi.» — «OC/LS» qisqartmalari
- **m11 duel[9]** `e`: «JK 46-m. 3-q.: ATI chet elliklarga taqiqlanmagan; 48¹-m. 7-q., 45¹-m. 4-q.: OC va MJI tayinlanmaydi; intizomiy qism — faqat harbiylarga.» → «JK 46-m. 3-q.: axloq tuzatish ishlari chet elliklarga taqiqlanmagan; 48¹-m. 7-q., 45¹-m. 4-q.: ozodlikni cheklash va MJI tayinlanmaydi; intizomiy qism — faqat harbiylarga.» — qisqartmalar
- **m11 duel[11]** `q`: «A. — 63 yoshli erkak; qilmish uchun 9 yilgacha LS nazarda tutilgan. Unga ko‘pi bilan qancha LS tayinlanadi?» → «A. — 63 yoshli erkak; qilmish uchun 9 yilgacha ozodlikdan mahrum qilish nazarda tutilgan. Unga ko‘pi bilan necha yil tayinlanadi?» — «LS» qisqartmasi
- **m11 duel[11]** `e`: «JK 50-m. 6-q.: ayollar va 60 yoshdan oshgan erkaklarga LS moddadagi eng ko‘p muddatning 2/3 qismidan oshmaydi: 9 × 2/3 = 6.» → «JK 50-m. 6-q.: ayollar va 60 yoshdan oshgan erkaklarga ozodlikdan mahrum qilish moddadagi eng ko‘p muddatning 2/3 qismidan oshmaydi: 9 × 2/3 = 6.» — «LS» qisqartmasi
- **m11 duel[12]** `q`: «Og‘irlashtiruvchi holatlarda qasddan odam o‘ldirganlardan qaysi biriga umrbod LS tayinlanishi mumkin?» → «Og‘irlashtiruvchi holatlarda qasddan odam o‘ldirganlardan qaysi biriga umrbod ozodlikdan mahrum qilish tayinlanishi mumkin?» — «LS» qisqartmasi
- **m11 duel[12]** `e`: «JK 51-m. 3-q.: umrbod LS ayolga, 18 yoshga to‘lmasdan jinoyat qilganga va 60 yoshdan oshgan erkakka tayinlanmaydi.» → «JK 51-m. 3-q.: umrbod ozodlikdan mahrum qilish ayolga, 18 yoshga to‘lmasdan jinoyat qilganga va 60 yoshdan oshgan erkakka tayinlanmaydi.» — «LS» qisqartmasi
- **m11 duel[13]** `q`: «Jazoning bir qismini turmada o‘tash kimga tayinlanishi mumkin?» → «Ozodlikdan mahrum qilishning bir qismini turmada o‘tash kimga tayinlanishi mumkin?» — «LS» qisqartmasi variantlardan olib tashlandi, kontekst stemga o‘tdi
- **m11 duel[13]** `o`: «["Og‘ir jinoyat uchun 6 yil LS olganga", "Og‘ir jinoyat uchun 4 yil LS olganga", "Uncha og‘ir bo‘lmagani uchun 5 yil olganga", "Ehtiyotsizlik jinoyati uchun 7 yil olganga"]» → «["Og‘ir jinoyati uchun 6 yilga hukm qilinganga", "Og‘ir jinoyati uchun 4 yilga hukm qilinganga", "Uncha og‘ir jinoyati uchun 5 yilga hukm qilinganga", "Ehtiyotsiz jinoyati uchun 7 yilga hukm qilinganga"]» — «LS» qisqartmasi; variantlar teng shaklda
- **m11 duel[13]** `e`: «JK 50-m. 9-q.: turma o‘ta xavfli retsidivistlarga yoki og‘ir/o‘ta og‘ir jinoyati uchun 5 yildan ortiq LS olganlarga, 5 yilgacha.» → «JK 50-m. 9-q.: turma o‘ta xavfli retsidivistlarga yoki og‘ir/o‘ta og‘ir jinoyati uchun 5 yildan ortiq ozodlikdan mahrum qilinganlarga, 5 yilgacha.» — «LS» qisqartmasi
- **m12 tasnif[0].cards[0]** `s`: «55» → «55;56» — manba ochmasin: 55 = yengillashtiruvchi, 56 = og‘irlashtiruvchi moddasi (MANBA.md)
- **m12 tasnif[0].cards[1]** `s`: «55» → «55;56» — manba ochmasin: 55 = yengillashtiruvchi, 56 = og‘irlashtiruvchi moddasi (MANBA.md)
- **m12 tasnif[0].cards[2]** `s`: «56» → «55;56» — manba ochmasin: 55 = yengillashtiruvchi, 56 = og‘irlashtiruvchi moddasi (MANBA.md)
- **m12 tasnif[0].cards[3]** `s`: «56» → «55;56» — manba ochmasin: 55 = yengillashtiruvchi, 56 = og‘irlashtiruvchi moddasi (MANBA.md)
- **m12 tasnif[0].cards[4]** `s`: «56» → «55;56» — manba ochmasin: 55 = yengillashtiruvchi, 56 = og‘irlashtiruvchi moddasi (MANBA.md)
- **m12 tasnif[0].cards[5]** `s`: «55» → «55;56» — manba ochmasin: 55 = yengillashtiruvchi, 56 = og‘irlashtiruvchi moddasi (MANBA.md)
- **m12 tasnif[1].cards[3]** `e`: «JK 50-m. 6-q.: ayollarga LS muddati moddadagi eng ko‘p muddatning 2/3 qismidan oshmaydi.» → «JK 50-m. 6-q.: ayollarga ozodlikdan mahrum qilish muddati moddadagi eng ko‘p muddatning 2/3 qismidan oshmaydi.» — «LS» qisqartmasi
- **m12 tasnif[1].cards[3]** `s`: «50:6» → «50» — 50:6 faqat «2/3» toifasiga mos — qismsiz modda
- **m12 juft[0]** `e`: «JK 62-m. 1-q.: qamoqning 1 kuni = LS, OC, intizomiy qismning 1 kuni, ATI yoki XBChning 3 kuni, MJIning 4 soati; 2-q.: jarimada — 1/2 BHM.» → «JK 62-m. 1-q.: qamoqning 1 kuni = ozodlikdan mahrum qilish, ozodlikni cheklashning 1 kuni, axloq tuzatish ishlarining 3 kuni, MJIning 4 soati; 2-q.: jarimada — 1/2 BHM.» — qisqartmalar (LS, OC, ATI, XBCh)
- **m12 juft[2].pairs** `pairs`: «[["Majmui faqat kichik va uncha og‘ir bo‘lmagan jinoyatlardan", "Qoplash yoki qo‘shish, eng og‘iri maksimumigacha"], ["Majmuida kamida bitta og‘ir jinoyat bor", "Faqat to‘la yoki qisman qo‘shish"], ["Majmuidagi jinoyatlardan biriga umrbod LS", "Faqat umrbod LS bilan qoplash"], ["Jazo o‘talmay turib yangi jinoyat qilingan", "O‘talmagan qismni yangi jazoga qo‘shish"]]» → «[["Majmuida faqat xavfi katta bo‘lmagan va uncha og‘ir bo‘lmaganlar", "Qoplash yoki qo‘shish, eng og‘iri maksimumigacha"], ["Majmuida kamida bitta og‘ir jinoyat bor", "To‘la yoki qisman qo‘shish"], ["Jinoyatlardan biri uchun umrbod ozodlikdan mahrum qilish", "Umrbod ozodlikdan mahrum qilish bilan qoplash"], ["Jazo o‘talmay turib yangi jinoyat qilingan", "O‘talmagan qismni yangi jazoga qo‘shish"]]» — «kichik» — JK atamasi emas (ijtimoiy xavfi katta bo‘lmagan); «Faqat» so‘zi 59-m. 3-,4-q. matnida yo‘q; «LS» qisqartmasi
- **m12 juft[2]** `e`: «JK 59-m. 2-q.: qoplash yoki qo‘shish, eng og‘ir sanksiyadan oshmay; 3-q.: qo‘shish; 4-q.: umrbod bilan qoplash; 60-m. 1-q.: o‘talmagan qismni qo‘shish.» → «JK 59-m. 2-q.: qoplash yoki qo‘shish, eng og‘ir jinoyat maksimumidan oshmay; 3-q.: qo‘shish; 4-q.: umrbod bilan qoplash; 60-m. 1-q.: o‘talmagan qismni qo‘shish.» — (izoh moslashtirildi)
- **m12 duel[1]** `s`: «56:1» → «» — 56 = og‘irlashtiruvchi holatlar moddasi — to‘g‘ri javobni ochadi
- **m12 duel[2]** `s`: «55:1» → «» — 55 = yengillashtiruvchi holatlar moddasi — to‘g‘ri javobni ochadi
- **m12 duel[3]** `s`: «56:1» → «» — 56 = og‘irlashtiruvchi holatlar moddasi — to‘g‘ri javobni ochadi
- **m12 duel[6]** `q`: «A. aybini bo‘yniga olib arz qildi, zararni ixtiyoriy qopladi; og‘irlashtiruvchi holat yo‘q. Moddada 6 yilgacha LS. Ko‘pi bilan?» → «A. aybini bo‘yniga olib arz qildi, zararni o‘zi qopladi; og‘irlashtiruvchi holat yo‘q. Moddada 6 yilgacha ozodlikdan mahrum. Ko‘pi bilan?» — «LS» qisqartmasi
- **m12 duel[7]** `q`: «A. aybini bo‘yniga olib, zararni qopladi, ammo sud mastlikni og‘irlashtiruvchi deb topdi. Moddada 6 yilgacha LS. Ko‘pi bilan?» → «A. aybini bo‘yniga olib, zararni qopladi, ammo sud mastlikni og‘irlashtiruvchi deb topdi. Moddada 6 yilgacha ozodlikdan mahrum. Ko‘pi bilan?» — «LS» qisqartmasi
- **m12 duel[8]** `q`: «A. mulkka qarshi jinoyatga suiqasd qildi; tegishli qismda 12 yilgacha LS. U guruh a’zosi emas. Ko‘pi bilan qancha?» → «A. mulkka qarshi jinoyatga suiqasd qildi; tegishli qismda 12 yilgacha ozodlikdan mahrum qilish. U guruh a’zosi emas. Ko‘pi bilan qancha?» — «LS» qisqartmasi
- **m12 duel[10]** `q`: «A. ikki qasddan jinoyat qildi: biriga 2 yilgacha, ikkinchisiga 5 yilgacha LS. Sud 2 va 4 yil tayinladi. Yakuniy jazo ko‘pi bilan?» → «A. ikki qasddan jinoyat qildi: moddalarda 2 va 5 yilgacha ozodlikdan mahrum qilish. Sud 2 va 4 yil tayinladi. Yakuniy jazo ko‘pi bilan?» — «LS» qisqartmasi
- **m12 duel[12]** `q`: «Jazolar qo‘shilmoqda: LS va 240 soat majburiy jamoat ishlari. 240 soat LSning necha kuniga teng?» → «Ozodlikdan mahrum qilish va 240 soat majburiy jamoat ishlari qo‘shilmoqda. 240 soat ozodlikdan mahrum qilishning necha kuniga teng?» — «LS» qisqartmasi
- **m12 duel[12]** `e`: «JK 61-m. 1-q. «v»: LSning 1 kuni majburiy jamoat ishlarining 4 soatiga to‘g‘ri keladi: 240 : 4 = 60 kun.» → «JK 61-m. 1-q. «v»: Ozodlikdan mahrum qilishning 1 kuni majburiy jamoat ishlarining 4 soatiga to‘g‘ri keladi: 240 : 4 = 60 kun.» — «LS» qisqartmasi

## Almashtirilgan birliklar
- Yo‘q (bahsli va tuzatib bo‘lmaydigan birlik topilmadi).

## Izoh (o‘zgartirilmadi)
- m10 juft[2] o‘ng ustuni bir toifadan emas (qoida iboralari) — juftlar baribir 1:1 yagona; qoldirildi.
- m12 duel[5] `s`=57:2 — modda nomi («Yengilroq jazo») «Ha» javobiga ishora qilishi mumkin, lekin stem o‘zi shu kontekstni beradi; qoldirildi.
- m11 duel[9] `s`=45¹:4;48¹:7 — ikki noto‘g‘ri variantni rad etuvchi normalar; to‘g‘ri javobni bevosita ochmaydi.
