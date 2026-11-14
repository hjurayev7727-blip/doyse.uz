# Ustoz sinflari — ochiq platforma modeli (14-poll, 10.11.2026)

Maqsad: istalgan ustoz (ariza bilan yoki Premium bilan) o'z sinflarini ochadi. Mavjud universitet guruhlari (103, 104, 105, DHN va boshqalar) **o'zgarmaydi** — yangi model alohida.

## Qarorlar

| # | Savol | Qaror |
|---|---|---|
| 1 | Sinfni kim yaratadi | Ustozning o'zi: nom va fan → havola va QR |
| 2 | Talaba qanday qo'shiladi | Havola yoki QR bilan darhol; ustoz keraksizni chiqarib yuboradi |
| 3 | Bir nechta sinf | Ha, profilda «Sinflarim» |
| 4 | Eski guruhlar | Hozirgidek qoladi |
| 5 | Sinf ichida | Jonli seminar, vazifa, jurnal, sinf reytingi |
| 6 | Premium'siz talaba | Ustoz bergan vazifa va mashqlar bepul |
| 7 | Limit tugasa | VIP taklifi oynasi |
| 8 | VIP | Bitta VIP, 49 000 so'm/oy: talabaga ustoz bahosi, ustozga cheksiz |
| 9 | Ustoz sahifasi | Ustoz o'zi tanlaydi: sahifa, har sinf va havola ochiq yoki yopiq |
| 10–12 | Daromad | Ustoz havolasi yoki sinfi orqali Premium olgan talaba to'lovidan 20%; kabinetda balans, oyiga bir marta kartaga |
| 13 | Nazorat | Admin istalgan payt bloklaydi; sinflar va talabalar saqlanadi |
| 8-poll | Kim ustoz bo'ladi | Bepul — ariza va admin tasdig'i; Premium — darhol |
| 8-poll | Limitlar | Bepul va Premium ustoz: 2 sinf, 60 talaba, AI oyiga 20; VIP — cheksiz |

## Ma'lumot modeli (kv — yangi D1 jadvali va prod migratsiyasi yo'q; `src/sinf.mjs`)

- `ust_<tg>` — ustoz profili: `ism`, `ish`, `ijt[]`, `ochiq`, `holat` ('ok' | 'blok'), `vip_until`.
- `cls_<id>` — sinf: `tg` (ustoz), `nom`, `fan`, `ochiq`, `kod`, `on`; `clsk_<kod>` → id; `clsu_<tg>` — ustoz sinflari.
- `clsm_<id>` — a'zolar `[{tg, ts}]`; `clsj_<tg>` — talabaning sinflari (ko'p sinf).
- `ref_<tg>` — talabani birinchi olib kelgan ustoz (20% ulush uchun).

1-bosqich bajarildi (10.11, lokal): `web.ust.me/set`, `web.cls.new/set/members/kick/info/join/my/leave`, admin `ust.list/block/vip`; ariza: Premium — darhol `ust_`, bepul — bot yoki Admin panelda ✅ → `ust_` (guruh tanlanmaydi). Test: `node test/sinf.test.mjs` — 27/27.

## Oqimlar

1. **Ustoz bo'lish:** sayt blankasi → `tq_<tg>` (tayyor). Admin ✅ → `ust` yozuvi. Premium bo'lsa → darhol `ust` yozuvi va adminga xabar.
2. **Sinf ochish:** ustoz kabineti → nom, fan → `cls` + havola `doyse.uz/#/s/<kod>` + QR. Limit tekshiruvi: VIP bo'lmasa 2 ta sinf.
3. **Qo'shilish:** talaba havolani bosadi → kirish (Telegram) → `cls_m`. Limit: VIP bo'lmasa sinflar bo'yicha jami 60 talaba.
4. **Seminar:** mavjud seminar dvigateli sinf ID bilan ishlaydi (xona ⟶ `cls`), talabalar ro'yxati — `cls_m`.
5. **Vazifa va jurnal:** mavjud topshiriq (`gt_`) va jurnal mantiqi sinf kaliti bilan.
6. **Ulush:** Premium to'lovi tasdiqlanganda, talaba ustoz havolasi bilan kelgan yoki uning sinfida bo'lsa → `ust_pul` (20%). Oy oxirida adminga «to'lanadigan ulushlar» hisoboti.
7. **Bloklash:** admin `ust.holat = 'blok'` → ustoz vositalari yopiladi, sinflar arxivda.

## Bosqichlar

1. Server: jadvallar (migratsiya), `web.cls.*` amallari, limitlar, testlar.
2. Sayt: Ustoz kabineti (Sinflarim, yangi sinf, havola/QR, a'zolar), talaba «Sinflarim», `#/s/<kod>` qo'shilish.
3. Seminar, vazifa, jurnal, sinf reytingini `cls` ga ulash.
4. Ustoz sahifasi va katalog (ochiq/yopiq tanlovi).
5. VIP sotuvi va ulush hisobi (Payme/qo'lda to'lov oqimiga ulanadi).

4-bosqich bajarildi (11.11, lokal): `ust_<tg>.kod` + `ustk_<kod>`; `web.ust.list` (katalog — ochiq ustoz va ochiq sinflar), `web.ust.page`; sayt `#/ustozlar`, `#/ustozlar/<kod>` (kirishsiz), Talaba menyusida «Ustozlar»; kabinetda sahifa havolasi.
5-bosqich bajarildi (11.11, lokal): `src/ustpul.mjs` — `web.vip.buy` (qo'lda to'lov, pay id «V…», gr 'vip', 49 000, admin ✅ → `vipPaid` → `vip_until` +30 kun); `src/ulush.mjs` — `orderPaid` da `ref_<tg>` ustoziga 20% (`ustpul_<tg>` = {bal, hist}); kabinetda balans va «VIP olish»; Admin panelda «Ochiq platforma ustozlari» (VIP +30, blok) va «To'lanadigan ulushlar» (`ust.pul`, `ust.pul.pay`). Talaba uchun VIP (ustoz bahosi) hali sotilmaydi — faqat ustoz VIP. Testlar: `node test/sinf.test.mjs` 50/50, `node test/ustpul.unit.mjs` 4/4; sayt v83.

Har bosqich: lokal namuna → egasi tasdig'i → prod.
