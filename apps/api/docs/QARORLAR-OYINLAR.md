# DOYSE — har fanning o'z dunyosi va o'yinlari (10.10.2026, 8-poll)
Sabab: foydalanuvchi «hamma fan bir xil bo'lsa zerikarli» — DHN = Kahoot uslubi, JH = DOYSE 5 bosqichli seminar; qolgan fanlarga Blitsdan tashqari kamida 3 tadan o'yin.

| # | Savol | Qaror |
|---|---|---|
| 1 | Uslub | Har fan — o'z kasbi dunyosi: XOH 🌐 Diplomat, KH 🇺🇿 Parlament, FH 📜 Notarius, MH 👷 Kadrlar bo'limi, Moliya 💰 Birja, Mulk 🏠 Kadastr / Kim oshdi |
| 2 | O'yinlar | Har fanda 1 imzo o'yini + 2 ta: XOH 📅 Xronologiya · 🤝 Juftlash · ✋ Veto; KH ⚖ Hokimiyat taqsimoti · 👆 Huquqmi-burchmi · 💰 Tikish; FH ✍ Shartnoma tuz · 👆 Haqiqiy/haqiqiy emas · ⏳ Muddatni hisobla; MH 🗂 Kadrlar bo'limi (3 qadamli kazus) · 🧮 Hisob-kitob · 👆 Qonuniy/noqonuniy; Moliya 📊 Budjet tuz · 📈 Birja · 🤝 Juftlash; Mulk 🔨 Kim oshdi savdo · 🏛 Ashyoviy huquqlar · 🤝 Juftlash |
| 3 | Kontent | Qonun moddasi + 2 mustaqil tekshiruv (savollardagidek) |
| 4 | Kamchiliklar | Aqlli tanlov (ko'rilmagan avval, xatolar 1·3·7 kun); bepul Blits kuniga 1 ta UMUMIY (barcha fanlar); yangi fanlarda musobaqa sovrini faqat 1-o'ringa (30 kun), JH da TOP-3 qoladi; duelda fan tanlash |
| 5 | Narx | Yangi o'yinlar — hammasi Premium |
| 6 | Joyi | «O'yinlar» sarlavhasi shart emas — Tayyorlov tepasida o'yin nomlari bilan kartalar |
| 7 | Unvonlar | Har fanda 5 bosqichli kasb unvoni, XP shu fanda; Profil kartasida joriy fan unvoni |
| 8 | Mukofot | XP va seriya, har o'yinning haftalik TOP-10, o'yin nishonlari, 1–3 ⭐ yulduz |
Tartib: namuna (dizayn/fanlar/oyinlar.html) → tasdiq → joriy qilish → testlar → deploy.

## Joriy qilish (10.10, lokal — prod emas)
- Server: src/games.mjs (fg.home/start/done/top; 9 dvigatel; kalit serverda; ⭐, XP→act, haftalik TOP-10 fgw_, eng yaxshi ⭐ va nishon fgb_), kontent quiz/games/*.json → `node quiz/games/build_fan.mjs` → src/fgames_data.mjs.
- Ilova: site/games.js — kasb dunyosi foni va emblema, Tayyorlov tepasida unvon kartasi + 3 o'yin kartasi, o'yin oynasi #fgOv (klasslar fg_ prefiksli — arena.css .opt bilan to'qnashmasin), arena Profili v30 uslubida (avval hamma arena fanida «DAVLAT VA HUQUQ NAZARIYASI» chiqardi — tuzatildi).
- DHN ham (foydalanuvchi so'radi): 🏛 Davlat quruvchi · ⚖ Norma tuzilishi · 🎓 Olimlar; unvonlar Kotib → … → Davlat arbobi.
- Kamchiliklar: bepul Blits kuniga 1 ta UMUMIY (kv fub_<kun>_<tg>); yangi fanlarda musobaqa sovrini faqat 1-o'ringa; duelda «qaysi fandan?»; arena Blits/mavzu mashqi — avval ko'rilmagan savollar (kv dhsn_<pk>).
- TOPILDI va tuzatildi: ustozsiz fanlarda faqat 1–3-mavzu ochiq edi (Blits 30 savoldan) → hamma mavzu ochiq (DHN — ustoz ochadi).
- Testlar: test/games.test.mjs (146 ✓), test/v30b.test.mjs (7 ✓).
