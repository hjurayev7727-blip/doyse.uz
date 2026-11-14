# DOYSE tarjima qo'llanmasi (uz → ru, en)

DOYSE — O'zbekiston jinoyat huquqi (Umumiy qism) bo'yicha seminar-tergov o'yini. Talabalar — yuridik fakultet 2-kurs.
Manba: `i18n/src/mXX.json`. Natija: `i18n/out/mXX.ru.json` va `i18n/out/mXX.en.json` — AYNAN shu tuzilma, shu kalitlar.

## Qat'iy qoidalar (tekshiruvchi skript buzilishni topadi)
1. Tuzilma o'zgarmaydi: `q` dagi barcha id lar, `ev` dagi barcha id lar, `case.oldin` (massiv uzunligi), `case.vazifa`.
   `typ` va `c` maydonlarini chiqishga YOZMANG (faqat tarjima qilinadigan maydonlar: t, o, iz, u, ttl; ev: tur, sarlavha, matn).
2. `o` (variantlar) — soni va TARTIBI aynan manbadagidek (to'g'ri javob indeks bilan belgilangan).
   `tf` turida: ru `["Верно","Неверно"]`, en `["True","False"]`.
3. `err` turi: `t` dagi `[[...]]` bo'laklar soni va TARTIBI saqlanadi. Manbadagi `c` — xato bo'lakning indeksi (0 dan);
   tarjimada ham aynan shu indeksdagi bo'lak xato bo'lib qolishi kerak, qolganlari to'g'ri. `iz` dagi izoh shu bo'lakni nomlaydi.
   Bo'laklar ichida qavs `[[ ]]` dan boshqa belgi qo'shmang.
4. Barcha raqamlar, sanalar, summalar, modda/qism raqamlari (masalan 17-m. 2-q., 18¹), foizlar o'zgarmaydi.
   `num` turidagi savol javobi (son) tarjimaga bog'liq bo'lmasin.
5. Shaxslar qisqartmasi (A.K., L.N., D.R., B.S., P.O., R.X., J.E., F.T., Sh.A., U.Q., T.R., S.B., A.X. va boshqalar) — lotincha, o'zgarmaydi.
   To'liq ismlar (Aziz Karimov) lotincha qoladi. «SOYA» laqabi: ru «ТЕНЬ (SOYA)» emas — shunchaki `SOYA`, en `SOYA`. «NurPay», «KriptoMarkaz», «NurLoader» — o'zgarmaydi.
   Dalil kodlari «DOYSE 01·2», dalil id lari (m01e3) — o'zgarmaydi.
6. HTML yo'q, Markdown yo'q. Qo'shtirnoq: ru «…», en "…". Uzunlik manbaga yaqin (telefonda o'qiladi).
7. Ma'noni o'zgartirmang, soddalashtirmang, izoh qo'shmang. Noaniq joyda manbaga sodiq qoling.

## Atamalar (majburiy)
| uz | ru | en |
|---|---|---|
| JK (Jinoyat kodeksi) | УК (Уголовный кодекс) | CC (Criminal Code) |
| 17-m. 2-q. | ст. 17 ч. 2 | Art. 17(2) |
| JPK | УПК | CPC |
| prinsip: qonuniylik / fuqarolarning qonun oldida tengligi / demokratizm / insonparvarlik / odillik / aybga javobgarlik / javobgarlikning muqarrarligi | законность / равенство граждан перед законом / демократизм / гуманизм / справедливость / ответственность за вину / неотвратимость ответственности | legality / equality before the law / democracy / humanism / justice / liability for guilt / inevitability of liability |
| ijtimoiy xavfli qilmish | общественно опасное деяние | socially dangerous act |
| jinoyat tarkibi | состав преступления | elements of the crime |
| obyekt, obyektiv tomon, subyekt, subyektiv tomon | объект, объективная сторона, субъект, субъективная сторона | object, actus reus (objective side), subject, mens rea (subjective side) |
| jinoyat predmeti | предмет преступления | subject matter of the crime |
| sababiy bog'lanish | причинная связь | causation |
| jinoyatlar toifasi: ijtimoiy xavfi katta bo'lmagan / uncha og'ir bo'lmagan / og'ir / o'ta og'ir | не представляющие большой общественной опасности / менее тяжкие / тяжкие / особо тяжкие | not posing a great public danger / less grave / grave / especially grave |
| qasd: to'g'ri (bevosita) / egri (bilvosita) | умысел: прямой / косвенный | intent: direct / indirect |
| ehtiyotsizlik: o'z-o'ziga ishonish / beparvolik | неосторожность: самонадеянность / небрежность | negligence: recklessness / carelessness |
| ikki xil ayb (murakkab ayb) | двойная (сложная) форма вины | mixed (double) form of guilt |
| aybsiz zarar yetkazish | невиновное причинение вреда | innocent infliction of harm |
| aqli rasolik / aqli norasolik | вменяемость / невменяемость | sanity / insanity |
| 18¹-m. (aqli rasolik cheklangan) | ст. 18¹ (ограниченная вменяемость) | Art. 18¹ (diminished responsibility) |
| mastlik holati | состояние опьянения | intoxication |
| javobgarlik yoshi | возраст уголовной ответственности | age of criminal responsibility |
| tamom bo'lmagan jinoyat: tayyorgarlik / suiqasd | неоконченное преступление: приготовление / покушение | inchoate crime: preparation / attempt |
| tamom bo'lgan jinoyat | оконченное преступление | completed crime |
| ixtiyoriy qaytish | добровольный отказ | voluntary renunciation |
| ishtirokchilik: bajaruvchi / tashkilotchi / dalolatchi / yordamchi | соучастие: исполнитель / организатор / подстрекатель / пособник | complicity: perpetrator / organizer / instigator / accessory |
| oldindan til biriktirgan guruh / uyushgan guruh / jinoiy uyushma | группа лиц по предварительному сговору / организованная группа / преступное сообщество | group by prior conspiracy / organized group / criminal association |
| jinoyatlar takrorligi / majmui / retsidiv / xavfli retsidiv / o'ta xavfli retsidiv | повторность / совокупность преступлений / рецидив / опасный рецидив / особо опасный рецидив | repetition / aggregate of crimes / recidivism / dangerous recidivism / especially dangerous recidivism |
| davomli jinoyat / davom etuvchi jinoyat | продолжаемое преступление / длящееся преступление | continued crime / continuing crime |
| zaruriy mudofaa / uning chegarasidan chiqish | необходимая оборона / превышение её пределов | necessary defence / exceeding its limits |
| oxirgi zarurat | крайняя необходимость | extreme necessity |
| jinoyat sodir etgan shaxsni ushlash | задержание лица, совершившего преступление | apprehension of the offender |
| buyruq yoki boshqa vazifani bajarish | исполнение приказа или иного служебного обязанности | execution of an order or other duty |
| kasbiy yoki xo'jalik tavakkalchiligi | профессиональный или хозяйственный риск | professional or economic risk |
| jismoniy yoki ruhiy majburlash | физическое или психическое принуждение | physical or mental coercion |
| jazo: jarima / muayyan huquqdan mahrum qilish / axloq tuzatish ishlari / majburiy jamoat ishlari / ozodlikni cheklash / ozodlikdan mahrum qilish / umrbod | штраф / лишение определённого права / исправительные работы / обязательные общественные работы / ограничение свободы / лишение свободы / пожизненное | fine / deprivation of a certain right / correctional labour / compulsory community service / restriction of liberty / imprisonment / life imprisonment |
| asosiy / qo'shimcha jazo | основное / дополнительное наказание | principal / additional punishment |
| yengillashtiruvchi / og'irlashtiruvchi holatlar | смягчающие / отягчающие обстоятельства | mitigating / aggravating circumstances |
| jinoiy javobgarlikdan ozod qilish | освобождение от уголовной ответственности | release from criminal liability |
| jazodan ozod qilish | освобождение от наказания | release from punishment |
| pushaymonlik / yarashuv / vaziyatning o'zgarishi / muddat o'tishi | деятельное раскаяние / примирение / изменение обстановки / истечение сроков давности | active repentance / reconciliation / change of circumstances / expiry of the limitation period |
| shartli hukm | условное осуждение | suspended sentence |
| muddatidan ilgari shartli ozod qilish | условно-досрочное освобождение | parole (conditional early release) |
| jazoni yengilrog'i bilan almashtirish | замена наказания более мягким | commutation to a milder punishment |
| amnistiya / afv | амнистия / помилование | amnesty / pardon |
| sudlanganlik / uning tugashi / olib tashlanishi | судимость / погашение / снятие | criminal record / expungement (expiry) / removal |
| voyaga yetmaganlar | несовершеннолетние | minors |
| tergovchi, prokuror, sud, hukm | следователь, прокурор, суд, приговор | investigator, prosecutor, court, judgment (sentence) |
| IIB | УВД | police department (IIB) |
| so'm | сум | UZS |
| dalil (o'yindagi hujjat) | улика | evidence |
| missiya, bosqich | миссия, этап | mission, stage |

Tekshirish: `node i18n/check.mjs mXX` (xatolar ro'yxati bo'sh bo'lishi kerak).
