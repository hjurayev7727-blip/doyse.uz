# v33 serial — 2-agent tekshiruvi (2026-10-11)

Fayl: `src/serial_data.mjs` (JH «Jinoyat ishi» 14 qism + DHN «Davlat qurish» 14 qism, 84 savol).
Manbalar: JK — `python3 i18n/jk/art.py N uz` (12, 13, 15, 17–23, 25, 28–30, 32–34, 36–39, 43, 55, 56, 64, 66, 72, 78, 81, 169);
Konstitutsiya 2023 — lex.uz/docs/6445145 (1-m., 7-m., 106-m.).

Yozuv: barcha matnlarda o‘/g‘ — ‘ (U+2018), tutuq — ’; ASCII yoki ʻ/ʼ topilmadi.
Kalitlar: 84 savolning hammasida to‘g‘ri javob o[0] amaldagi matnga mos — kalit almashtirilmadi.

## Tuzatishlar: 37 ta (24 savolda + 4 hikoya gapida)

### Huquqiy aniqlik (6)
| Qism | Nima edi | Tuzatish |
|---|---|---|
| JH 1 | Bekzod «ko‘chada qo‘riqchi» — yordamchimi yoki birgalikda bajaruvchimi, bahsli (JK matnida aniq yo‘q) | Hikoya + savol: Bekzod asbob bergan va o‘ljani yashirishga oldindan va’da qilgan (JK 28-m. 5-q. so‘zma-so‘z asosi) |
| JH 9 | «Bola» ruchka oldi — yoshi tufayli ham javobgar emas, ikki asos | Voyaga yetgan qo‘shni; savol JK 36-m. |
| JH 11 | Og‘irlashtiruvchi «guruh, oldindan til biriktirib» — bu o‘g‘irlikning (169-m.) zaruriy belgisi, 56-m. oxirgi qismiga ko‘ra hisobga olinmaydi | Holat — favqulodda holat vaqtida o‘g‘irlik (JK 56-m. 1-q. «i»; 169-m. da bunday belgi yo‘q) |
| JH 12 | Lola «Sardordan olgan pulni» qaytardi — suiqasdda zarar yo‘q edi | Buzilgan eshik uchun tovon (66-m. «zararni bartaraf qilish» mantiqli) |
| DHN 9 | «Mazmunini o‘zgartirmasdan to‘plamga» — konsolidatsiyaga ham to‘g‘ri keladi | Stem: «yangi hujjat qabul qilinmay, xronologik to‘plamga»; izoh konsolidatsiyani ajratadi |
| DHN 14 | Konstitutsiya manbalarida modda raqami yo‘q | 7-m. («Xalq davlat hokimiyatining birdan-bir manbaidir»), 106-m. (Prezident — 7 yil), s maydonida ham |

### Javob savolda ko‘rinardi (ta’rif so‘zlari) (11)
JH 2 (tashkilotchi «boshqargan», dalolatchi «qiziqtirib»), JH 4 (o‘z-o‘ziga ishonish, beparvolik ta’riflari), JH 5 (egri qasd «ongli ravishda yo‘l qo‘ygan», to‘g‘ri qasd «istagan»), JH 9-3 («ijtimoiy xavfli bo‘lmagan»), DHN 10 (huquq/muomala layoqati ta’rifi + «nima deb ataladi?»), DHN 12-1 (huquqiy nigilizm ta’rifi) — vaziyat orqali qayta yozildi.

### Variant uzunligi / ko‘rinishi (10)
JH 2-3, 3-3, 5-3, 6-2, 6-3, 8-2 (bema’ni «Faqat erkaklar…»), 8-3, 9-2, 11-3 (to‘g‘ri javob eng uzun edi), JH 3-3 izohida qism raqamlari.

### Tahrir belgisi (2)
JK 19-m. va 56-m. 1-q. «o» — «(2026-yil tahriri)» (ЎРҚ-1151, 11.06.2026).

## Tekshiruv
- `node -e "import('./src/serial_data.mjs')…"` → `[ 'SERIAL' ]`; q ≤ 250, e ≤ 190, variant ≤ 90 — hammasi chegarada.
- `PORT=8806 sh test/run.sh v33` → 303/304. Yagona xato — «muzlatish sarflandi» (cron): test `__scheduled` ni qattiq `127.0.0.1:8787` ga yuboradi, 8806 dagi serverga yetmaydi — serial ma'lumotiga aloqasi yo‘q.

## Ochiq
- «Militsiya» so‘zi hikoyada qoldi (rasmiy atama — ichki ishlar organlari); xohlansa almashtiriladi.
- DHN savollari darslik ta’riflariga tayanadi (Konstitutsiyadan tashqari) — bob raqamlari darslik nashri bilan solishtirilmadi.
