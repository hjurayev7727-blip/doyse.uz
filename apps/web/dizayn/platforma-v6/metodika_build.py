# doyse.uz Metodikalar (24-poll, 13–14-savol) → site/metodika.json
# Metodlar kutubxonasi shu faylda yozilgan; dars ishlanmalari ochiq dars manbasidan (dars.py, data_s2.py) olinadi.
# Javob kalitlari, hukm va yechimlar ataylab KIRITILMAYDI: sayt ochiq, talabalar ham ko'radi.
# Ishga tushirish: python3 dizayn/platforma-v6/metodika_build.py
import json, pathlib, sys
R = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path('/Users/sultan/CLAUDE AI/CSU/CSU O‘QUV 2026'.replace('‘', "'")) / 'JINOYAT HUQUQI 1/OCHIQ DARS ISHTIROKCHILIK/_skript'
sys.path.insert(0, str(SRC))
import dars, data_s2  # noqa: E402

OD, S2 = 'ishtirokchilik-od', 'toda-sudda'
# id, nom, tur, qisqa, vaqt, guruh, tayyorlov, maqsad, bosqichlar, maslahat, doyse (havola, matn), ishlanmalar
M = [
 ('jigsaw', '«Jigsaw» — ekspert guruhlar', 'guruh', 'Har guruh bitta tushunchaning ekspertiga aylanadi va uni boshqalarga o‘rgatadi.', '10–15 daq', '4–6 guruh', 'Ekspert kartalari (har tushunchaga bittadan)',
  'Bir mavzuning bir nechta tushunchasini (masalan, 4 xil ishtirokchi) qisqa vaqtda butun guruhga o‘rgatish; har talabani gapirishga majburlash.',
  ['Mavzuni 4 ta mustaqil qismga bo‘ling va har biriga karta tayyorlang: ta’rif (modda qismi bilan), 2–3 belgi, misol.', 'Har guruhga bitta karta bering; 3 daqiqa tayyorlanish — o‘z misolini tuzadi.', 'Har guruh vakili 1,5 daqiqada o‘z tushunchasini tushuntiradi; karta matni ekranda ochiladi.', 'Qolganlar har tushunchaning «tekshiruv savoli»ni yozib oladi.', 'O‘qituvchi 2 daqiqada umumlashtiradi va tayanch sxemani ekranda qoldiradi.'],
  ['Karta matni qonun ta’rifiga so‘zma-so‘z tayansin — talaba keyin aynan shu bilan asoslaydi.', 'Baholash: ta’rif 4, belgilar va farq 3, o‘z misoli 3 ball.'],
  ('#/kashf', 'Keyin shu tushunchalar bo‘yicha DOYSE mashqi (tasnif yoki juftlash) bilan mustahkamlang.'), [OD]),
 ('dalil-devori', 'Dalil devori — vizual tergov xaritasi', 'kazus', 'Guruh fabula va ishoralar bo‘yicha har shaxsni o‘z harakati va roliga ip bilan bog‘laydi.', '20 daq', '5–6 kishilik guruh', 'Kazus papkasi, devor (2×A4), rol stikerlari, yechim blankasi',
  'Kazusni mantiqiy jumboq sifatida yechish: faktlarni normaga bog‘lash, javobni dalil bilan asoslash.',
  ['Har guruhga o‘z varianti: fabula, gumonlanuvchilar, harakatlar va 9–10 ishora.', 'Guruh devorda har shaxsni harakatiga chiziq bilan bog‘laydi va rol stikerini yopishtiradi.', 'Har bog‘lanish ostiga modda qismini yozadi.', 'Yechim blankasi: shaxs — rol — harakat — modda — ishora raqami.', 'Birinchi tugatgan guruh qayd etiladi (teng ballda ustunlik).'],
  ['Ishoralar yagona yechimga olib kelishini oldindan tekshiring (har variantni o‘zingiz yeching).', 'O‘qituvchi javobni aytmaydi — faqat yo‘naltiruvchi savol beradi.'],
  ('#/kazus', 'DOYSE kazus sahifasidagi «1 daqiqa» qisqachasi — uyga takrorlash uchun.'), [OD]),
 ('soroq', 'So‘roq sahnasi — rolli o‘yin', 'rol', 'Bir guruh «gumonlanuvchi», ikkinchisi «tergovchi»: rol to‘g‘ridan aytilmaydi, savol bilan topiladi.', '12–14 daq', 'Guruh juftliklari (1↔2, 3↔4)', 'Haqiqat kartalari (har aktyorga)',
  'Tushunchaning belgilarini savol shakliga aylantirish; huquqiy nutq va tinglash.',
  ['Juftliklarni e’lon qiling; har guruhdan aktyorlarni tayinlang va haqiqat kartasini bering.', '1-raund (6 daq): bir guruh so‘roq qiladi; 2-raund — almashadi.', '«Gumonlanuvchi» faqat kartadagi fakt bilan javob beradi.', '«Tergovchi»lar har shaxsning rolini va ochgan savolini yozadi.', 'Natija ekrandagi qolip bo‘yicha tekshiriladi.'],
  ['Kartaga faqat faktlarni yozing, rol nomini yozmang.', 'Aktyorlik uchun 0–3 qo‘shimcha ball rag‘bat beradi.'], None, [OD]),
 ('muammoli-ovoz', 'Muammoli vaziyat va ovoz berish', 'ochilish', 'Darsni bitta munozarali savol va «Ha/Yo‘q» ovozi bilan boshlash; javob dars oxirida ochiladi.', '5–6 daq', 'Butun guruh', 'Qisqa video yoki rasm, savol',
  'Motivatsiya: talaba dars boshida o‘z taxminini qayd etadi va oxirida solishtiradi.',
  ['10 soniyalik sahna yoki rasm ko‘rsating.', 'Muammoli savol bering (aniq «Ha/Yo‘q» bilan javob beriladigan).', 'Ovozlarni tabloda qayd eting.', 'Javobni dars yakunida oching va dastlabki ovoz bilan solishtiring.'],
  ['Savolda «tuzoq» bo‘lsin — ko‘pchilik xato tanlaydigan.'], ('#/dars', 'Ovozni DOYSE seminarida telefon orqali ham olish mumkin.'), [OD]),
 ('sud-ishi', 'Real sud ishi tahlili', 'kazus', 'Haqiqiy sud ishining fabulasi; hukm dars oxirida ochiladi.', '3–5 daq + yakunda 2 daq', 'Butun guruh', 'Sud ishi va Plenum qarori bandi (lex.uz, ochiq manbalar)',
  'Nazariyani amaliyot bilan bog‘lash; sud mantiqini ko‘rsatish.',
  ['Ish faktlarini qisqa bayon qiling (shaxslar harf bilan).', 'Talabalar taxminini aytadi.', 'Darsdan keyin hukm va Plenum bandini oching, darsdagi yechim bilan solishtiring.'],
  ['Manbani albatta ko‘rsating: sud, sana, nashr.'], None, [OD]),
 ('blits', 'Blits-so‘rov (telefon orqali)', 'raqamli', '10 savollik individual tezkor test: 5 nazariy + 5 mini-kazus.', '6–8 daq', 'Individual', 'Proyektor, talabalar telefoni, DOYSE xonasi',
  'Har talabaning individual bilim darajasini tez o‘lchash.',
  ['DOYSE’da seminar oching va QR ni ekranga chiqaring.', 'Talabalar telefonda ism va guruh bilan kiradi.', 'Savollarni pultdan boshqaring; har savoldan keyin izoh.', 'Guruh o‘rtachasini umumiy tabloga kiriting.'],
  ['Wi-Fi bo‘lmasa — qog‘oz zaxira varag‘i tayyor tursin.'], ('#/dars', 'DOYSE «Seminar ochish» — doska, pult va jonli natija.'), [OD]),
 ('mini-sud', 'Mini sud — sud o‘yini', 'rol', 'Sudya, prokuror, advokat, sudlanuvchilar va guvoh rollarida 25 daqiqalik jarayon.', '25–30 daq', '10–14 rol + kuzatuvchilar', 'Rol kartalari, faktlar kartasi',
  'Kvalifikatsiyani tortishuvda asoslash; protsessual nutq.',
  ['Faktlarni hammaga bering; rol kartalarini tarqating (har rolga 2–3 yo‘naltiruvchi savol).', 'Prokuror ayblaydi, advokat e’tiroz bildiradi, sudlanuvchilar ko‘rsatma beradi.', 'Kotib har taraf aytgan moddalarni doskaga yozadi.', 'Sudya hukmning kvalifikatsiya qismini e’lon qiladi.', 'O‘qituvchi to‘g‘ri hukmni ochadi va farqni muhokama qiladi.'],
  ['Faktlarda bitta «eksess» yoki «ixtiyoriy qaytish» elementi bo‘lsin — tortishuv kuchayadi.'], None, [S2]),
 ('tort-burchak', '«4 burchak» munozarasi', 'harakat', 'Har burchak — bitta javob; talabalar holatga qarab burchakka boradi va asoslaydi.', '15 daq', 'Butun guruh', '4 burchak yozuvi, 6–8 holat',
  'Yaqin tushunchalar chegarasini (masalan, dalolatchi — yordamchi — daxldor) farqlash.',
  ['Burchaklarga 4 javobni iling.', 'Ekranda holatni o‘qing — talabalar burchakka boradi.', 'Har burchakdan 2–3 kishi asoslaydi.', 'To‘g‘ri javob va modda ochiladi.'],
  ['Holatlar orasida «hech biri emas» javobi ham bo‘lsin.'], None, [S2]),
 ('escape-room', 'Escape room «Sud arxivi»', 'guruh', 'Guruh 5 konvertdagi topshiriqlarni yechib, kodni ekranda tekshiradi.', '15 daq', '4–6 guruh', '5 konvert, ekranda kod tekshiruvchi',
  'Bir nechta tushunchani o‘yin shaklida takrorlash; jamoaviy ish.',
  ['Har konvertda bitta topshiriq; javob — raqamli kod (masalan, modda qismi raqamlari).', 'Kod to‘g‘ri bo‘lsa keyingi konvert ochiladi.', 'Birinchi ochgan guruh qo‘shimcha ball oladi.'],
  ['Kod modda qismlaridan tuzilsa, talaba qonun matniga qaytadi.'], ('#/creator', 'Shunga o‘xshash raqamli variant — DOYSE konstruktorida «Sirli quti».'), [S2]),
 ('juft-kartalar', '«Bitta fakt — boshqa rol» juft kartalar', 'kazus', 'Bir xil vaziyatning ikki varianti: bitta fakt o‘zgaradi — rol ham o‘zgaradi.', '15 daq', '2 kishilik juftlik', '8 juft karta',
  'Kvalifikatsiyani hal qiluvchi bitta faktni ko‘rishni o‘rgatish.',
  ['Har guruhga 2 juft karta (A va B holat).', 'Guruh har holatda rolni yozadi.', 'Farqni hal qilgan faktni va moddani tushuntiradi.'],
  ['Juftlikdagi farq faqat bitta belgi bo‘lsin (vaqt, yosh, va’da…).'], None, [S2]),
 ('chiqish-chiptasi', 'Chiqish chiptasi — refleksiya', 'baholash', 'Dars oxirida 4 savollik qisqa varaqa.', '3 daq', 'Individual', 'Chipta varaqalari',
  'Teskari aloqa: nima tushunildi, nima qiyin bo‘ldi.',
  ['Chiptani tarqating: «Aniq tushunganim», «Eng qiyini», «Muammoli savolga javobim», «Hali savolim bor».', 'Yig‘ib oling va keyingi darsni shu javoblarga qarab boshlang.'],
  [], None, [OD]),
 ('teskari-sinf', 'Teskari sinf — oldindan o‘qish', 'tayyorlov', 'Talaba darslik bobini uyda o‘qiydi, darsda faqat qo‘llaydi.', 'Uyda 30–40 daq', 'Individual', 'O‘qish varag‘i (5 savol)',
  'Dars vaqtini nazariyaga emas, amaliyotga sarflash.',
  ['Darslik bobini va 5 savollik o‘qish varag‘ini bering.', 'Dars boshida varaqni 3–5 daqiqada tekshiring.', 'Darsni to‘g‘ridan-to‘g‘ri kazus va o‘yinlardan boshlang.'],
  ['Varaqdagi savollar darsdagi kazusga to‘g‘ridan kerak bo‘lsin — o‘qimagan talaba buni sezadi.'], ('#/konspekt', 'DOYSE konspekti — o‘qish varag‘i o‘rnida.'), [S2]),
]
K = ['id', 'nom', 'tur', 'qisqa', 'vaqt', 'guruh', 'tayyorlov', 'maqsad', 'bosqich', 'maslahat', 'doyse', 'dars']
metod = [dict(zip(K, x)) for x in M]
for x in metod:
    x['doyse'] = {'u': x['doyse'][0], 't': x['doyse'][1]} if x['doyse'] else None

m = dars.META
od = dict(id=OD, nom=m['oyin'], fan=m['fan'], mavzu=m['mavzu'], kurs=m['kurs'], vaqt=m['vaqt'], shakl=m['shakl'], talaba=m['talaba'], maqsad=m['maqsad'],
          reja=m['reja'], usullar=m['usullar'], vositalar=m['vositalar'], metod=['muammoli-ovoz', 'sud-ishi', 'jigsaw', 'dalil-devori', 'soroq', 'blits', 'chiqish-chiptasi'],
          vazifa=[list(v) for v in dars.VAZIFALAR], kompetensiya=[list(v) for v in dars.KOMPETENSIYA],
          bosqich=[dict(nom=b['nom'], daq=b['daq'], vaqt=b['vaqt'], oq=b['oqituvchi'], tal=b['talaba'], usul=b['usul'], vosita=b['vosita'], natija=b['natija']) for b in dars.BOSQICHLAR],
          ball=[[a, b, d] for a, b, _, d in dars.BALL], material=[[b, c] for _, b, c, _ in dars.MATERIAL], adabiyot=dars.ADABIYOT,
          namuna=dict(nom='Jigsaw ekspert kartalari', kartalar=[dict(rol=r, modda=v['modda'], tarif=v['tarif'], belgilar=v['belgilar']) for r, v in dars.JIGSAW.items()]))
REJA2 = [('0–5', 'Kirish', 'Ochiq darsdagi 4 ish sudga keldi; uy vazifasi — o‘qish varag‘i tekshiriladi.'),
         ('5–20', '«Bitta fakt — boshqa rol»', 'Har guruhga 2 juftlik (8 juft, 16 karta): A va B holatda rolni yozadi va farqni tushuntiradi.'),
         ('20–35', '«4 burchak»', 'Ekranda 8 holat; talabalar burchakka boradi, 2–3 kishi asoslaydi, so‘ng javob ochiladi.'),
         ('35–50', 'Escape room «Sud arxivi»', '5 konvert; kodlar ekranda tekshiriladi; birinchi ochgan guruh +3.'),
         ('50–75', 'Mini sud «To‘da sudda»', 'Rol kartalari bo‘yicha 25 daqiqalik jarayon; sudya hukm e’lon qiladi.'),
         ('75–80', 'Yakun', 'Krossvord uyga; to‘g‘ri hukm ekranda ochiladi, xulosa.')]
s2 = dict(id=S2, nom='«To‘da sudda»', fan=m['fan'], mavzu='Jinoyatda ishtirokchilik (2-seminar)', kurs=m['kurs'], vaqt='80 daqiqa (1 juftlik)', shakl='Seminar — o‘yin va sud jarayoni', talaba='20–24 nafar, 4 guruh',
          maqsad='Darslik X bobining murakkab masalalari: dalolatchi va yordamchi chegarasi, eksess turlari, birgalikdagi bajaruvchilik, faol ixtiyoriy qaytish, daxldorlik va uning javobgarlik chegaralari.',
          metod=['teskari-sinf', 'juft-kartalar', 'tort-burchak', 'escape-room', 'mini-sud'],
          bosqich=[dict(nom=n, vaqt=v, oq=[t]) for v, n, t in REJA2],
          namuna=dict(nom='Mini sud: faktlar va rollar', faktlar=data_s2.SUD_FAKTLAR, rollar=[dict(rol=a, vazifa=b, savol=c) for a, b, c in data_s2.SUD_ROLLAR]),
          adabiyot=['O‘zbekiston Respublikasining Jinoyat kodeksi — 15, 17, 27–31, 127, 164, 167–169, 173, 241-moddalar. — lex.uz.', 'Rustambayev M.X. Jinoyat huquqi. Umumiy qism. — 2026. — X bob §1–6.'])

out = R / 'site' / 'metodika.json'
out.write_text(json.dumps({'v': 1, 'metod': metod, 'dars': [od, s2]}, ensure_ascii=False, separators=(',', ':')))
assert all(i in {x['id'] for x in metod} for d in (od, s2) for i in d['metod'])
print('ok', out, out.stat().st_size, len(metod), 'metod')
