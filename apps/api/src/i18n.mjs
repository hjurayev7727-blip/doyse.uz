// v10: Telegram bot matnlari — o'zbek (lotin), rus, ingliz. {x} — o'rniga qo'yiladigan qiymat.
export const LANGS = ['uz', 'ru', 'en'];

const T = {
  uz: {
    hello: '📁 <b>Doyse.uz</b> — huquqiy ta’lim platformasi.\n\nTilni tanlang:',
    askPhone: '📱 Telefon raqamingizni ulashing (pastdagi tugma). Raqam faqat aloqa va akkauntni tiklash uchun kerak.',
    btnPhone: '📱 Raqamni ulashish',
    notMine: '⚠ Faqat o‘zingizning raqamingizni tugma orqali ulashing.',
    askGroup: '👥 Guruhingizni tanlang:',
    regroup:
      '🔄 O‘qituvchi guruhingizni qayta tanlash imkonini berdi. To‘g‘ri guruhni tanlang — keyin familiya-ism va PIN so‘raladi. Sinov/Premium va natijalaringiz saqlanadi.',
    askName: '✍️ Familiya va ismingizni yozing (masalan: <i>Karimov Aziz</i>).',
    badName: '⚠ Familiya va ismni to‘liq, kamida ikki so‘z bilan yozing.',
    similar: 'Guruhda shunga o‘xshash ism bor. Qaysi biri sizniki?',
    btnNew: '➕ Yangi: {n}',
    askPin: '🔐 «{n}» nomi PIN bilan himoyalangan. 4 xonali PIN ni yuboring.',
    newPin: '🔐 4 xonali PIN o‘ylab toping va yuboring (saytdan kirish uchun kerak bo‘ladi).',
    badPin: '⚠ PIN noto‘g‘ri. Qolgan urinish: {n}.',
    pinLock: '⛔ Juda ko‘p xato urinish. {n} daqiqadan keyin qayta urinib ko‘ring.',
    pinFormat: '⚠ PIN — 4 ta raqam.',
    taken: '⛔ Bu ism boshqa Telegram akkauntga bog‘langan. O‘qituvchingizga murojaat qiling.',
    done2: '✅ Tayyor, {n}! Ilovani pastdagi tugma bilan oching — mashqlar sizni kutmoqda.',
    done: '✅ Tayyor! {n} · {g} guruh.\n\nSeminar boshlanganda shu yerga xabar keladi. Ilovani pastdagi tugma bilan oching.',
    menu: 'Mashqlar, testlar va natijalaringiz — ilovada. Pastdagi tugmani bosing.',
    btnApp: '📱 Doyse ni ochish',
    pay10:
      '⏳ <b>{n}, faqat siz uchun — 24 soat:</b> Premium <s>{f}</s> → <b>{p} so‘m</b> (−10%).\nTo‘lov yarim yo‘lda qolgan edi — savol bo‘lsa, shu yerga yozing.',
    welcomeApp:
      '<b>Doyse — huquqiy ta’lim platformasi.</b>\nFanlar bo‘yicha mashq, testlar, kazuslar va jonli seminarlar.\n\nIlovada familiya va ismingizni yozasiz — 20 soniya.',
    btnStart: '🚀 Doyse ni ochish',
    btnMe: '📊 Natijam',
    btnSet: '⚙️ Sozlamalar',
    btnHelp: 'ℹ️ Yordam',
    help: 'Doyse ilovasida: fanlar bo‘yicha mashq va testlar, jonli seminar, natijalaringiz.\n\n/start — menyu\n/til — tilni o‘zgartirish\n/sozlama — xabarnomalar',
    me: '📊 <b>{n}</b> · {g} guruh\n\nSeminarlar: {s}\nJami ball: {p}\nTo‘g‘ri javoblar: {k}%\nYakka mashq: {x} XP',
    noData: 'hali yo‘q',
    set: '⚙️ Xabarnomalar:',
    optLive: 'Seminar boshlandi',
    optRes: 'Shaxsiy natija',
    optLiga: 'Haftalik liga',
    optMis: 'Yangi missiya',
    optQuiz: 'Ertalabki savol',
    optRem: 'Eslatmalar (streak)',
    optPromo: 'A+ takliflari',
    btnQuiz: '🎯 Savol',
    btnDet: '🕵️ Detektiv',
    duelGo: '⚔️ Sizni duelga chaqirishdi! Tugmani bosing — ikkalangiz bir vaqtda 10 ta savol yechasiz.',
    btnDuel: '⚔️ Duelga kirish',
    on: '🔔',
    off: '🔕',
    langSet: '✅ Til: O‘zbekcha',
    live: '🚨 <b>Seminar boshlandi!</b>\n{g} guruh · {m}\n\nKirish uchun tugmani bosing.',
    btnJoin: '▶️ Seminarga kirish',
    res: '🏁 <b>Seminar yakuni</b> · {m}\n\nSizning ballingiz: <b>{p}</b>\nTo‘g‘ri javoblar: {k} / {q}\nJamoangiz ({t}): {pl}-o‘rin',
    resNo: '🏁 Seminar yakunlandi ({m}). Siz bu seminarda qatnashmadingiz.',
    liga: '🏆 <b>Haftalik liga</b> · {g} guruh\n\n{rows}',
    mission: '🔓 Yangi missiya ochildi: <b>{m}</b>\nSavollar yakka mashqda. Takrorlab oling!',
    need: 'Avval ro‘yxatdan o‘ting: /start',
    tReport:
      '📋 <b>Seminar hisoboti</b>\n{g} guruh · {m} · xona {r}\n\nQatnashdi: {n} ta talaba\nKelmadi (botda bor): {a}\nG‘olib: {w}\nEng qiyin savol: {h}',
    tDaily:
      '🗓 <b>Kunlik holat</b> · {d}\n\nSo‘rovlar (kecha): {req}\nYangi talabalar (botda): {nu}\nJami botda: {tu}\nArxiv: {ar} seminar\nSnapshot: ✅',
    tErr: '⚠️ <b>Server xatosi</b>\n{w}: {m}',
    tAlert: '🔔 <b>Doyse · {w}</b>\n{m}',
    tJreq:
      '🔗 <b>Guruhga qo‘shilish so‘rovi</b> · {g}-guruh\n{n} havola orqali kirdi, lekin jurnalda yo‘q. Guruhga qo‘shasizmi?',
    tPend:
      '🙋 <b>Kirish so‘rovi</b> · {g} guruh · xona {r}\n{n} (jamoa: {t}) jurnalda yo‘q. Bugungi seminarga kiritasizmi yoki guruhga qo‘shasizmi?',
    tStale: '⏰ Yopilmay qolgan xona avtomatik yopildi: {r} ({g} · {m}), {n} talaba. Natija arxiv va ligaga qo‘shildi.',
    tLinked:
      '✅ Siz Doyse shtabiga o‘qituvchi sifatida ulandingiz. Hisobotlar shu yerga keladi.\n\n/holat — server holati\n/zaxira — zaxira fayli',
    tBadCode: '⛔ Kod noto‘g‘ri yoki muddati o‘tgan. Shtab → Server → Telegram bo‘limidan yangi kod oling.',
    chatBound: '✅ Bu chat {g} guruhiga bog‘landi.',
    chatNo: '⛔ Buni faqat o‘qituvchi qila oladi.',
    trial1d:
      '⏳ <b>{n}, Premium sinovingiz ertaga tugaydi.</b>\n\nHozircha cheksiz mashq, xatolar jildi va shaxsiy tahlil ochiq. Davom ettirish uchun — Premium ({d} kun): {pt}.\n\n<b>Premium’da:</b>\n• cheksiz mashq — barcha fanlar va mavzular\n• xatolar jildi — xato savol 1, 3 va 7 kundan keyin qaytadi\n• shaxsiy tahlil — qaysi mavzu bo‘sh\n• imtihon rejimi va sertifikat',
    oldOffer:
      '🎁 <b>{n}, sizga bir martalik taklif.</b>\n\n24 soat ichida Premium birinchi oy <b>{p} so‘m</b> (odatda {f} so‘m).{proof}\n\n<b>Premium’da:</b>\n• cheksiz mashq — barcha fanlar va mavzular\n• xatolar jildi va shaxsiy tahlil\n• imtihon rejimi va sertifikat',
    trialEnd:
      '🔒 <b>{n}, 3 kunlik sinov tugadi.</b>\n\n24 soat ichida birinchi oy <b>{p} so‘m</b> (odatda {f} so‘m).{proof}\n\n<b>Premium’da:</b>\n• cheksiz mashq — barcha fanlar va mavzular\n• xatolar jildi — xato savol 1, 3 va 7 kundan keyin qaytadi\n• shaxsiy tahlil — qaysi mavzu bo‘sh\n• imtihon rejimi va sertifikat',
    rosterPin:
      '📋 <b>{g}-guruh ro‘yxati yangilandi.</b>\nSiz: <b>{n}</b> · jamoa: <b>{team}</b> (jamoa o‘qituvchi tomonidan biriktirildi).\n\n🔑 Saytdan kirish uchun PIN noldan o‘rnatiladi — <b>4 xonali yangi PIN</b> yozing (masalan 4827). Botdan kirish uchun PIN kerak emas.',
    pinNew: '🔑 Yangi 4 xonali PIN yozing (saytdan kirish uchun).',
    pinSet: '✅ PIN o‘rnatildi. Saytda «{n}» ({g}-guruh) va shu PIN bilan kirasiz.',
    movedGr:
      'ℹ️ Siz {g} guruhiga o‘tkazildingiz (guruh ro‘yxatida yo‘qsiz). Natijalaringiz, Premium va to‘lovlaringiz saqlandi. Xato bo‘lsa — o‘qituvchiga yozing.',
    campPay:
      '👋 <b>{n}, Premium tugmasini bosgan edingiz — to‘lovda qiyinchilik bo‘ldimi?</b>\n\nKartaga <b>{p} so‘m</b> o‘tkazing (birinchi oy, 24 soat amal qiladi) va chek rasmini shu chatga yuboring — 10–15 daqiqada Premium ochiladi.\n\nSavolingiz bo‘lsa — «💬 Savolim bor» ni bosing, o‘qituvchi javob beradi.',
    btnCardShow: '💳 Karta raqamini ko‘rsatish',
    btnAsk: '💬 Savolim bor',
    askQ: '💬 Savolingizni bitta xabarda yozing — o‘qituvchiga yuboriladi.',
    askSent: '✅ Savolingiz o‘qituvchiga yuborildi. Javob shu yerga keladi.',
    campLim:
      '🎯 <b>{n}, bugun 3 ta bepul savolni yechib bo‘ldingiz — zo‘r!</b>\n\nDavom etish uchun Premium: cheksiz test, xatolar ustida ishlash va imtihon rejimi.\n\n🔥 Siz uchun birinchi oy <b>{p} so‘m</b> (odatda {f}) — 24 soat amal qiladi.\nKartaga o‘tkazing va chek rasmini shu chatga yuboring — o‘qituvchi tasdiqlashi bilan Premium ochiladi.',
    campMiss:
      '👋 <b>{n}, sizni sog‘indik!</b>\n\nBilimingizni mustahkamlang — bir necha savol bilan boshlang 👇\n\n🏆 Bugun 20:00 da haftalik musobaqa: 20 savol, 20 daqiqa, g‘oliblarga Premium sovg‘a.',
    btnSolve: '🎯 Savol yechish',
    btnContest: '🏆 Musobaqa (20:00)',
    campCard:
      '💳 <b>{n}, Premium uchun to‘lovingiz oxiriga yetmay qolgan edi.</b>\n\nTelegram Stars noqulay ekanini bildik — endi to‘lov oddiy kartaga.\n\n🔥 Siz uchun birinchi oy <b>{p} so‘m</b> (odatda {f}) — 48 soat amal qiladi.\n\nKartaga o‘tkazing va chek rasmini shu chatga yuboring — o‘qituvchi tasdiqlashi bilan Premium 30 kunga ochiladi.',
    offerEnd:
      '⏰ <b>{n}, {p} so‘mlik taklif {h} soatdan keyin tugaydi.</b>\n\nKeyin birinchi oy ham {f} so‘m bo‘ladi.{proof}\n\n🎓 Oraliq nazoratdan oldin: <b>Imtihon rejimi</b> — 30 savol, 40 daqiqa, baho va qaysi mavzu bo‘shligi.\n🔁 Xatolar jildi va 🎯 barcha bosqichlarda yakka mashq.\n\nKartaga {p} so‘m o‘tkazing va chekni shu yerga yuboring — o‘qituvchi tasdiqlashi bilan Premium ochiladi.',
    proof: '\n\n👥 Bu hafta <b>{k} talaba</b> Premium oldi.',
    starsNudge:
      '💳 Telegram Stars bilan to‘lash qiyin bo‘ldimi? Karta orqali ham to‘lash mumkin — {pt}. Pastdagi tugmani bosing.',
    btnPayCard: '💳 Karta orqali to‘lash — {p} so‘m',
    btnPremApp: '⭐ Premium imkoniyatlari',
    btnPaid: '✅ To‘lov qildim',
    payCard: '💳 <b>Doyse Premium · {d} kun</b>\n{pt}\n\n{m}',
    payOfferTill: '🔥 Taklif narxi 24 soat amal qiladi.',
    payWait: '⏳ So‘rovingiz o‘qituvchiga yuborildi. Tasdiqlangach Premium ochiladi va bot sizga xabar beradi.',
    payPend: '⏳ So‘rovingiz o‘qituvchida — tasdiqlanishini kuting.',
    payNoReg: 'Avval ro‘yxatdan o‘ting: /start',
    payOff: 'Karta orqali to‘lov hozircha yopiq.',
    paySendReceipt:
      '📸 To‘lagach, <b>chek rasmini (skrinshot) shu chatga yuboring</b> — o‘qituvchi tasdiqlagach Premium ochiladi.',
    payMore: '📎 Chek qo‘shildi. So‘rovingiz o‘qituvchida — tasdiqlanishini kuting.',
    payRejected: '❌ To‘lov tasdiqlanmadi. Chek yoki summani tekshirib, qaytadan yuboring yoki o‘qituvchiga yozing.',
    premFree: '✅ Guruhingiz uchun Premium bepul — hammasi ochiq.',
    premTill: '✅ Premium faol: {d} gacha. To‘lasangiz, muddat uzaytiriladi.',
    btnPrem: '⭐ Premium',
    // v13: haftalik reyting, chek, ilova havolasi
    ligaHead: '🏆 <b>Haftalik reyting</b> · {g} guruh',
    ligaPers: '👤 <b>Shaxsiy top-5</b>',
    ligaMe: '{n}. Siz — {p}',
    ligaNone: 'Siz o‘tgan hafta javob bermadingiz — bu hafta qo‘shiling! 🎯',
    photoNo:
      '📷 Rasm qabul qilinmadi. To‘lov cheki yubormoqchi bo‘lsangiz, avval «⭐ Premium» tugmasini bosing, keyin chekni yuboring.',
    rcLimit: '📎 Bu so‘rovga 3 ta chek yuborildi — yetarli. O‘qituvchi tasdiqlashini kuting.',
    hubGo: '👇 Davom etish uchun ilovani oching:',
  },
  ru: {
    hello: '📁 <b>Doyse.uz</b> — платформа юридического образования.\n\nВыберите язык:',
    askPhone: '📱 Поделитесь номером телефона (кнопка внизу). Номер нужен только для связи и восстановления аккаунта.',
    btnPhone: '📱 Поделиться номером',
    notMine: '⚠ Поделитесь, пожалуйста, своим номером через кнопку.',
    askGroup: '👥 Выберите группу:',
    regroup:
      '🔄 Преподаватель разрешил выбрать группу заново. Выберите правильную группу — затем фамилию-имя и PIN. Пробный период/Premium и результаты сохранятся.',
    askName: '✍️ Напишите фамилию и имя (например: <i>Karimov Aziz</i>).',
    badName: '⚠ Напишите фамилию и имя полностью, минимум два слова.',
    similar: 'В группе есть похожее имя. Какое из них ваше?',
    btnNew: '➕ Новое: {n}',
    askPin: '🔐 Имя «{n}» защищено PIN-кодом. Отправьте 4-значный PIN.',
    newPin: '🔐 Придумайте и отправьте 4-значный PIN (нужен для входа через сайт).',
    badPin: '⚠ Неверный PIN. Осталось попыток: {n}.',
    pinLock: '⛔ Слишком много попыток. Попробуйте через {n} мин.',
    pinFormat: '⚠ PIN — 4 цифры.',
    taken: '⛔ Это имя привязано к другому аккаунту Telegram. Обратитесь к преподавателю.',
    done2: '✅ Готово, {n}! Откройте приложение кнопкой ниже — задания ждут вас.',
    done: '✅ Готово! {n} · группа {g}.\n\nКогда начнётся семинар, сюда придёт сообщение. Откройте приложение кнопкой ниже.',
    menu: 'Практика, тесты и ваши результаты — в приложении. Нажмите кнопку ниже.',
    btnApp: '📱 Открыть Doyse',
    pay10:
      '⏳ <b>{n}, только для вас — 24 часа:</b> Premium <s>{f}</s> → <b>{p} сум</b> (−10%).\nОплата осталась незавершённой — если есть вопросы, напишите сюда.',
    welcomeApp:
      '<b>Doyse — платформа юридического образования.</b>\nПрактика по предметам, тесты, казусы и живые семинары.\n\nВ приложении укажете фамилию и имя — 20 секунд.',
    btnStart: '🚀 Открыть Doyse',
    btnMe: '📊 Мои результаты',
    btnSet: '⚙️ Настройки',
    btnHelp: 'ℹ️ Помощь',
    help: 'В приложении Doyse: практика и тесты по предметам, живой семинар, ваши результаты.\n\n/start — меню\n/til — сменить язык\n/sozlama — уведомления',
    me: '📊 <b>{n}</b> · группа {g}\n\nСеминары: {s}\nВсего баллов: {p}\nПравильные ответы: {k}%\nПрактика: {x} XP',
    noData: 'пока нет',
    set: '⚙️ Уведомления:',
    optLive: 'Начало семинара',
    optRes: 'Личный результат',
    optLiga: 'Недельная лига',
    optMis: 'Новая миссия',
    optQuiz: 'Утренний вопрос',
    optRem: 'Напоминания (серия)',
    optPromo: 'Предложения A+',
    btnQuiz: '🎯 Вопрос',
    btnDet: '🕵️ Детектив',
    duelGo: '⚔️ Вас вызвали на дуэль! Нажмите кнопку — вы оба одновременно решите 10 вопросов.',
    btnDuel: '⚔️ На дуэль',
    on: '🔔',
    off: '🔕',
    langSet: '✅ Язык: Русский',
    live: '🚨 <b>Семинар начался!</b>\nГруппа {g} · {m}\n\nНажмите кнопку, чтобы войти.',
    btnJoin: '▶️ Войти в семинар',
    res: '🏁 <b>Итог семинара</b> · {m}\n\nВаш балл: <b>{p}</b>\nПравильных ответов: {k} / {q}\nВаша команда ({t}): {pl}-е место',
    resNo: '🏁 Семинар завершён ({m}). Вы не участвовали в этом семинаре.',
    liga: '🏆 <b>Недельная лига</b> · группа {g}\n\n{rows}',
    mission: '🔓 Открыта новая миссия: <b>{m}</b>\nВопросы доступны в практике.',
    need: 'Сначала зарегистрируйтесь: /start',
    tReport:
      '📋 <b>Отчёт о семинаре</b>\nГруппа {g} · {m} · комната {r}\n\nУчаствовали: {n}\nНе пришли (есть в боте): {a}\nПобедитель: {w}\nСамый трудный вопрос: {h}',
    tDaily:
      '🗓 <b>Ежедневный статус</b> · {d}\n\nЗапросы (вчера): {req}\nНовые студенты (в боте): {nu}\nВсего в боте: {tu}\nАрхив: {ar} семинаров\nСнимок: ✅',
    tErr: '⚠️ <b>Ошибка сервера</b>\n{w}: {m}',
    tAlert: '🔔 <b>Doyse · {w}</b>\n{m}',
    tJreq: '🔗 <b>Запрос в группу</b> · {g}\n{n} перешёл по ссылке, но его нет в журнале. Добавить в группу?',
    tPend:
      '🙋 <b>Запрос на вход</b> · группа {g} · комната {r}\n{n} (команда: {t}) нет в списке — подтвердите или отклоните в штабе.',
    tStale:
      '⏰ Незакрытая комната закрыта автоматически: {r} ({g} · {m}), {n} студентов. Результат добавлен в архив и лигу.',
    tLinked:
      '✅ Вы подключены к штабу Doyse как преподаватель. Отчёты будут приходить сюда.\n\n/holat — статус сервера\n/zaxira — файл резервной копии',
    tBadCode: '⛔ Код неверный или устарел. Получите новый: Штаб → Сервер → Telegram.',
    chatBound: '✅ Этот чат привязан к группе {g}.',
    chatNo: '⛔ Это может сделать только преподаватель.',
    trial1d:
      '⏳ <b>{n}, ваш пробный Premium заканчивается завтра.</b>\n\nПока открыты безлимитная практика, папка ошибок и личный анализ. Чтобы продолжить — Premium ({d} дн.): {pt}.\n\n<b>В Premium:</b>\n• безлимитная практика — все предметы и темы\n• папка ошибок — вопрос с ошибкой вернётся через 1, 3 и 7 дней\n• личный анализ — какая тема слабая\n• режим экзамена и сертификат',
    oldOffer:
      '🎁 <b>{n}, разовое предложение для вас.</b>\n\nВ течение 24 часов первый месяц Premium — <b>{p} сум</b> (обычно {f} сум).{proof}\n\n<b>В Premium:</b>\n• безлимитная практика по всем предметам\n• папка ошибок и личный анализ\n• режим экзамена и сертификат',
    trialEnd:
      '🔒 <b>{n}, 3-дневный пробный период закончился.</b>\n\nВ течение 24 часов первый месяц — <b>{p} сум</b> (обычно {f} сум).{proof}\n\n<b>В Premium:</b>\n• безлимитная практика — все предметы и темы\n• папка ошибок — вопрос с ошибкой вернётся через 1, 3 и 7 дней\n• личный анализ — какая тема слабая\n• режим экзамена и сертификат',
    rosterPin:
      '📋 <b>Список группы {g} обновлён.</b>\nВы: <b>{n}</b> · команда: <b>{team}</b> (назначена преподавателем).\n\n🔑 PIN для входа на сайт устанавливается заново — напишите <b>новый PIN из 4 цифр</b> (например 4827). Для входа через бота PIN не нужен.',
    pinNew: '🔑 Напишите новый PIN из 4 цифр (для входа на сайт).',
    pinSet: '✅ PIN установлен. На сайте входите как «{n}» (группа {g}) с этим PIN.',
    movedGr:
      'ℹ️ Вы переведены в группу {g} (вас нет в списке группы). Результаты, Premium и оплаты сохранены. Если это ошибка — напишите преподавателю.',
    campPay:
      '👋 <b>{n}, вы нажали кнопку Premium — возникли сложности с оплатой?</b>\n\nПереведите на карту <b>{p} сум</b> (первый месяц, предложение 24 часа) и отправьте фото чека в этот чат — Premium откроется через 10–15 минут.\n\nЕсть вопрос — нажмите «💬 У меня вопрос», преподаватель ответит.',
    btnCardShow: '💳 Показать номер карты',
    btnAsk: '💬 У меня вопрос',
    askQ: '💬 Напишите вопрос одним сообщением — он будет отправлен преподавателю.',
    askSent: '✅ Вопрос отправлен преподавателю. Ответ придёт сюда.',
    campLim:
      '🎯 <b>{n}, вы уже решили 3 бесплатных вопроса сегодня — отлично!</b>\n\nЧтобы продолжить — Premium: безлимитные тесты, работа над ошибками и режим экзамена.\n\n🔥 Для вас первый месяц <b>{p} сум</b> (обычно {f}) — действует 24 часа.\nПереведите на карту и отправьте фото чека в этот чат — Premium откроется после подтверждения преподавателем.',
    campMiss:
      '👋 <b>{n}, мы скучали!</b>\n\nУкрепите знания — начните с нескольких вопросов 👇\n\n🏆 Сегодня в 20:00 еженедельный турнир: 20 вопросов, 20 минут, победителям — Premium в подарок.',
    btnSolve: '🎯 Решать вопросы',
    btnContest: '🏆 Турнир (20:00)',
    campCard:
      '💳 <b>{n}, ваша оплата Premium не завершилась.</b>\n\nМы поняли, что Telegram Stars неудобны — теперь оплата обычной картой.\n\n🔥 Для вас первый месяц <b>{p} сум</b> (обычно {f}) — предложение действует 48 часов.\n\nПереведите на карту и отправьте фото чека в этот чат — Premium откроется на 30 дней после подтверждения преподавателем.',
    offerEnd:
      '⏰ <b>{n}, предложение за {p} сум закончится через {h} ч.</b>\n\nПотом первый месяц будет стоить {f} сум.{proof}\n\n🎓 Перед промежуточным контролем: <b>режим экзамена</b> — 30 вопросов, 40 минут, оценка и слабые темы.\n🔁 Папка ошибок и 🎯 самостоятельная практика всех этапов.\n\nПереведите {p} сум на карту и отправьте чек сюда — Premium откроется после подтверждения преподавателем.',
    proof: '\n\n👥 На этой неделе Premium взяли <b>{k} студентов</b>.',
    starsNudge: '💳 Не получилось оплатить Telegram Stars? Можно оплатить картой — {pt}. Нажмите кнопку ниже.',
    btnPayCard: '💳 Оплатить картой — {p} сум',
    btnPremApp: '⭐ Возможности Premium',
    btnPaid: '✅ Я оплатил(а)',
    payCard: '💳 <b>Doyse Premium · {d} дней</b>\n{pt}\n\n{m}',
    payOfferTill: '🔥 Цена предложения действует 24 часа.',
    payWait: '⏳ Запрос отправлен преподавателю. После подтверждения Premium откроется, бот сообщит вам.',
    payPend: '⏳ Ваш запрос у преподавателя — дождитесь подтверждения.',
    payNoReg: 'Сначала зарегистрируйтесь: /start',
    payOff: 'Оплата картой сейчас недоступна.',
    paySendReceipt:
      '📸 После оплаты <b>отправьте фото чека (скриншот) в этот чат</b> — после подтверждения преподавателем Premium откроется.',
    payMore: '📎 Чек добавлен. Ваш запрос у преподавателя — дождитесь подтверждения.',
    payRejected: '❌ Оплата не подтверждена. Проверьте чек или сумму и отправьте снова, либо напишите преподавателю.',
    premFree: '✅ Для вашей группы Premium бесплатный — всё открыто.',
    premTill: '✅ Premium активен до {d}. При оплате срок продлится.',
    btnPrem: '⭐ Premium',
    // v13: недельный рейтинг, чек, ссылка на приложение
    ligaHead: '🏆 <b>Недельный рейтинг</b> · группа {g}',
    ligaPers: '👤 <b>Личный топ-5</b>',
    ligaMe: '{n}. Вы — {p}',
    ligaNone: 'На прошлой неделе вы не отвечали — присоединяйтесь на этой! 🎯',
    photoNo: '📷 Фото не принято. Чтобы отправить чек об оплате, сначала нажмите «⭐ Premium», затем пришлите чек.',
    rcLimit: '📎 К этому запросу уже отправлено 3 чека — этого достаточно. Дождитесь подтверждения преподавателя.',
    hubGo: '👇 Откройте приложение, чтобы продолжить:',
  },
  en: {
    hello: '📁 <b>Doyse.uz</b> — a legal education platform.\n\nChoose your language:',
    askPhone: '📱 Share your phone number (button below). It is used only for contact and account recovery.',
    btnPhone: '📱 Share my number',
    notMine: '⚠ Please share your own number using the button.',
    askGroup: '👥 Choose your group:',
    regroup:
      '🔄 Your teacher let you choose your group again. Pick the correct group — then your surname-name and PIN. Your trial/Premium and results are kept.',
    askName: '✍️ Type your surname and name (e.g. <i>Karimov Aziz</i>).',
    badName: '⚠ Please type your full surname and name (at least two words).',
    similar: 'There is a similar name in your group. Which one is yours?',
    btnNew: '➕ New: {n}',
    askPin: '🔐 The name «{n}» is protected by a PIN. Send your 4-digit PIN.',
    newPin: '🔐 Choose and send a 4-digit PIN (needed to sign in on the website).',
    badPin: '⚠ Wrong PIN. Attempts left: {n}.',
    pinLock: '⛔ Too many attempts. Try again in {n} min.',
    pinFormat: '⚠ The PIN must be 4 digits.',
    taken: '⛔ This name is linked to another Telegram account. Please contact your teacher.',
    done2: '✅ Done, {n}! Open the app with the button below — your practice is waiting.',
    done: '✅ Done! {n} · group {g}.\n\nYou will get a message here when a seminar starts. Open the app with the button below.',
    menu: 'Practice, tests and your results are in the app. Tap the button below.',
    btnApp: '📱 Open Doyse',
    pay10: '⏳ <b>{n}, just for you — 24 hours:</b> Premium <s>{f}</s> → <b>{p} UZS</b> (−10%).',
    welcomeApp:
      '<b>Doyse — a legal education platform.</b>\nPractice by subject, tests, case studies and live seminars.\n\nEnter your surname and name in the app — 20 seconds.',
    btnStart: '🚀 Open Doyse',
    btnMe: '📊 My results',
    btnSet: '⚙️ Settings',
    btnHelp: 'ℹ️ Help',
    help: 'In the Doyse app: practice and tests by subject, live seminars and your results.\n\n/start — menu\n/til — change language\n/sozlama — notifications',
    me: '📊 <b>{n}</b> · group {g}\n\nSeminars: {s}\nTotal points: {p}\nCorrect answers: {k}%\nPractice: {x} XP',
    noData: 'none yet',
    set: '⚙️ Notifications:',
    optLive: 'Seminar started',
    optRes: 'Personal result',
    optLiga: 'Weekly league',
    optMis: 'New mission',
    optQuiz: 'Morning question',
    optRem: 'Reminders (streak)',
    optPromo: 'A+ offers',
    btnQuiz: '🎯 Question',
    btnDet: '🕵️ Detective',
    duelGo: '⚔️ You’ve been challenged to a duel! Tap the button — you both answer 10 questions at the same time.',
    btnDuel: '⚔️ Join the duel',
    on: '🔔',
    off: '🔕',
    langSet: '✅ Language: English',
    live: '🚨 <b>The seminar has started!</b>\nGroup {g} · {m}\n\nTap the button to join.',
    btnJoin: '▶️ Join the seminar',
    res: '🏁 <b>Seminar result</b> · {m}\n\nYour points: <b>{p}</b>\nCorrect answers: {k} / {q}\nYour team ({t}): place {pl}',
    resNo: '🏁 The seminar has ended ({m}). You did not take part in it.',
    liga: '🏆 <b>Weekly league</b> · group {g}\n\n{rows}',
    mission: '🔓 New mission unlocked: <b>{m}</b>\nIts questions are now in practice mode.',
    need: 'Please register first: /start',
    tReport:
      '📋 <b>Seminar report</b>\nGroup {g} · {m} · room {r}\n\nAttended: {n}\nAbsent (in bot): {a}\nWinner: {w}\nHardest question: {h}',
    tDaily:
      '🗓 <b>Daily status</b> · {d}\n\nRequests (yesterday): {req}\nNew students (bot): {nu}\nTotal in bot: {tu}\nArchive: {ar} seminars\nSnapshot: ✅',
    tErr: '⚠️ <b>Server error</b>\n{w}: {m}',
    tJreq: '🔗 <b>Group join request</b> · {g}\n{n} opened the link but is not in the register. Add to the group?',
    tPend:
      '🙋 <b>Join request</b> · group {g} · room {r}\n{n} (team: {t}) is not on the roster — approve or reject it in the shtab.',
    tStale:
      '⏰ An unclosed room was closed automatically: {r} ({g} · {m}), {n} students. The result was added to the archive and league.',
    tLinked:
      '✅ You are connected to the Doyse HQ as the teacher. Reports will arrive here.\n\n/holat — server status\n/zaxira — backup file',
    tBadCode: '⛔ Wrong or expired code. Get a new one: HQ → Server → Telegram.',
    chatBound: '✅ This chat is now linked to group {g}.',
    chatNo: '⛔ Only the teacher can do this.',
    trial1d:
      '⏳ <b>{n}, your Premium trial ends tomorrow.</b>\n\nUnlimited practice, the mistakes folder and personal analysis are open until then. To keep them — Premium ({d} days): {pt}.\n\n<b>Premium includes:</b>\n• unlimited practice — all subjects and topics\n• mistakes folder — missed questions return after 1, 3 and 7 days\n• personal analysis — which topic is weak\n• exam mode and certificate',
    oldOffer:
      '🎁 <b>{n}, a one-time offer for you.</b>\n\nFor the next 24 hours your first Premium month is <b>{p} UZS</b> (usually {f} UZS).{proof}\n\n<b>Premium includes:</b>\n• unlimited practice in every subject\n• mistakes folder and personal analysis\n• exam mode and certificate',
    trialEnd:
      '🔒 <b>{n}, your 3-day trial has ended.</b>\n\nFor the next 24 hours your first month is <b>{p} UZS</b> (normally {f} UZS).{proof}\n\n<b>Premium includes:</b>\n• unlimited practice — all subjects and topics\n• mistakes folder — missed questions return after 1, 3 and 7 days\n• personal analysis — which topic is weak\n• exam mode and certificate',
    rosterPin:
      '📋 <b>The group {g} list has been updated.</b>\nYou: <b>{n}</b> · team: <b>{team}</b> (assigned by the teacher).\n\n🔑 Your website PIN is being reset — type a <b>new 4-digit PIN</b> (e.g. 4827). No PIN is needed when entering via the bot.',
    pinNew: '🔑 Type a new 4-digit PIN (for the website).',
    pinSet: '✅ PIN set. On the website sign in as «{n}» (group {g}) with this PIN.',
    movedGr:
      'ℹ️ You have been moved to group {g} (you are not on the group list). Your results, Premium and payments are kept. If this is a mistake — message the teacher.',
    campPay:
      '👋 <b>{n}, you tapped Premium — any trouble with the payment?</b>\n\nTransfer <b>{p} UZS</b> to the card (first month, offer valid 24 hours) and send a photo of the receipt to this chat — Premium opens within 10–15 minutes.\n\nGot a question? Tap «💬 I have a question» and the teacher will reply.',
    btnCardShow: '💳 Show card number',
    btnAsk: '💬 I have a question',
    askQ: '💬 Write your question in one message — it will be sent to the teacher.',
    askSent: '✅ Your question was sent to the teacher. The reply will come here.',
    campLim:
      '🎯 <b>{n}, you have used today’s 3 free questions — great job!</b>\n\nTo continue — Premium: unlimited tests, mistake review and exam mode.\n\n🔥 For you the first month is <b>{p} UZS</b> (normally {f}) — valid for 24 hours.\nTransfer to the card and send a photo of the receipt to this chat — Premium opens once the teacher confirms.',
    campMiss:
      '👋 <b>{n}, we missed you!</b>\n\nStrengthen your knowledge — start with a few questions 👇\n\n🏆 Today at 20:00: the weekly contest — 20 questions, 20 minutes, Premium for the winners.',
    btnSolve: '🎯 Solve questions',
    btnContest: '🏆 Contest (20:00)',
    campCard:
      '💳 <b>{n}, your Premium payment was not completed.</b>\n\nWe learned Telegram Stars is inconvenient — payment is now by regular card.\n\n🔥 For you the first month is <b>{p} UZS</b> (normally {f}) — valid for 48 hours.\n\nTransfer to the card and send a photo of the receipt to this chat — Premium opens for 30 days once the teacher confirms.',
    offerEnd:
      '⏰ <b>{n}, the {p} UZS offer ends in {h} h.</b>\n\nAfter that the first month is {f} UZS.{proof}\n\n🎓 Before the midterm: <b>exam mode</b> — 30 questions, 40 minutes, a grade and your weak topics.\n🔁 Mistakes folder and 🎯 solo practice of all stages.\n\nTransfer {p} UZS to the card and send the receipt here — Premium opens once the teacher confirms.',
    proof: '\n\n👥 <b>{k} students</b> got Premium this week.',
    starsNudge: '💳 Trouble paying with Telegram Stars? You can pay by card — {pt}. Tap the button below.',
    btnPayCard: '💳 Pay by card — {p} UZS',
    btnPremApp: '⭐ Premium features',
    btnPaid: '✅ I have paid',
    payCard: '💳 <b>Doyse Premium · {d} days</b>\n{pt}\n\n{m}',
    payOfferTill: '🔥 The offer price is valid for 24 hours.',
    payWait: '⏳ Your request was sent to the teacher. Once confirmed, Premium opens and the bot will notify you.',
    payPend: '⏳ Your request is with the teacher — please wait for confirmation.',
    payNoReg: 'Please register first: /start',
    payOff: 'Card payment is not available right now.',
    paySendReceipt:
      '📸 After paying, <b>send a photo of the receipt (screenshot) to this chat</b> — Premium opens once the teacher confirms.',
    payMore: '📎 Receipt added. Your request is with the teacher — please wait.',
    payRejected: '❌ Payment was not confirmed. Check the receipt or amount and send again, or message the teacher.',
    premFree: '✅ Premium is free for your group — everything is open.',
    premTill: '✅ Premium is active until {d}. Paying extends it.',
    btnPrem: '⭐ Premium',
    // v13: weekly ranking, receipt, app link
    ligaHead: '🏆 <b>Weekly ranking</b> · group {g}',
    ligaPers: '👤 <b>Personal top-5</b>',
    ligaMe: '{n}. You — {p}',
    ligaNone: 'You didn’t answer last week — join in this week! 🎯',
    photoNo: '📷 Photo not accepted. To send a payment receipt, tap «⭐ Premium» first, then send the receipt.',
    rcLimit:
      '📎 3 receipts were already sent for this request — that’s enough. Please wait for the teacher to confirm.',
    hubGo: '👇 Open the app to continue:',
  },
};

const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);

// 15.11 (8-poll): admin tahrir qilgan matnlar — kv `txt_bot` = { uz: { kalit: matn }, ru: {…}, en: {…} }.
// game.mjs loadGroups bilan BIR so'rovda o'qiladi (isolate keshi, GROUPS_TTL) — har xabarda qo'shimcha D1 o'qish yo'q.
// Koddagi T doim zaxira: kv bo'sh, buzuq yoki kalit noma'lum bo'lsa — asl matn.
let OV = {};
export function setBotTexts(v) {
  const o = {};
  if (v && typeof v === 'object')
    for (const L of LANGS)
      for (const [k, x] of Object.entries(v[L] || {}))
        if (typeof x === 'string' && x && T[L]?.[k] !== undefined && !botTextError(L, k, x)) (o[L] ||= {})[k] = x;
  OV = o;
}
export const botDefaults = () => T;
export const botOverrides = () => OV;

// Tahrir tekshiruvi: {o'rinbosarlar} asl matndagi bilan bir xil, HTML faqat Telegram teglari va juft yopilgan, uzunlik ≤ 3500.
const TAGS = new Set(['b', 'i', 'u', 's', 'code', 'pre', 'a', 'blockquote', 'tg-spoiler']);
const ph = s => [...new Set([...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join(',');
export function botTextError(lang, key, v) {
  const d = T[lang]?.[key];
  if (d === undefined) return 'kalit';
  if (typeof v !== 'string' || !v.trim()) return 'bosh';
  if (v.length > 3500) return 'uzun';
  if (ph(v) !== ph(d)) return `o'rinbosarlar: kerak {${ph(d) || '—'}}, bor {${ph(v) || '—'}}`;
  const st = [];
  for (const m of v.matchAll(/<(\/?)([a-z-]+)(\s[^<>]*)?>|<|>/g)) {
    if (!m[2]) return "HTML: yolg'iz < yoki > (matnda &lt; &gt; yozing)";
    if (!TAGS.has(m[2])) return `HTML: <${m[2]}> ruxsat etilmagan`;
    if (!m[1]) st.push(m[2]);
    else if (st.pop() !== m[2]) return `HTML: <${m[2]}> yopilishi noto'g'ri`;
  }
  return st.length ? `HTML: <${st.at(-1)}> yopilmagan` : null;
}

// t('uz', 'done', {n, g}) — qiymatlar HTML uchun ekranlanadi
export function t(lang, key, v = {}) {
  const s = OV[lang]?.[key] ?? (T[lang] || T.uz)[key] ?? OV.uz?.[key] ?? T.uz[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) =>
    v[k] === undefined ? '' : k === 'rows' || k === 'proof' || k === 'pt' ? String(v[k]) : esc(v[k]),
  ); // pt — premium.mjs priceTag (tayyor HTML, raqamlar)
}
export { esc as escHtml };
