# Yagona dizayn standarti v4 (15.11.2026 kech, egasi — 12 poll)

Sabab: Liquid Glass + «ko‘k yo‘q» relizi (945f80a, ce0c1bb) prodda aralash rang berdi. A+ da ko‘k mexanik ravishda kulrangga
almashdi, yashil/pushti/sariq esa qoldi (kodda 280 xil rang). DOYSE Mini App’da 8 ta fayl eski `?v=` da qolib, Telegram keshi
eski zumradni yangi sariq bilan aralashtirdi. Bu hujjat — DOYSE sayt, Mini App, A+ va admin uchun bitta qoida.
`docs/IOS27-TIZIM.md` bilan ziddiyat bo‘lsa — shu hujjat ustun.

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
