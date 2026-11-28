# Design review: DOYSE Mini App (m6) — Apple HIG, `apple-design` skill

Sana: 28.11.2026 · branch `tanga-2811` · Telegram Mini App (iOS web view, vanilla JS/CSS) · o'lchov: 390×844, yorug' va tungi tema, matn 100% va 125%, 5 tab + oynalar.

## Summary
Baho: **Good** (tuzatishlardan keyin). Ekran vazifasi — talabani har kuni bitta qisqa mashqqa olib kirish. Esda qoladigan narsa — Doysecha maskoti va sariq 3D ikonkalar. Critical topilmalar tuzatildi, ikki High — egasi qarori bilan qoldirildi (pastda).

## Critical — tuzatildi
- **Mayda matn.** Profil'da 12 px li 50 ta, Mashq'da 14 px li 28 ta yozuv → yordamchi matn 15 px, belgilar 13 px, 12 px yo'q (9d74742, ea3fefa). `typography.md`: mobil eng kami 11 pt, odatiy 17 pt.
- **Kontrast.** Tilla ism 2.9:1, «Oddiy» 3.3:1, «−30%» 3.7:1, qo'ng'iroq belgisi 3.7:1, tungi temada do'kon narxi 2.1:1 → hammasi ≥ 4.5:1 (`--k-nc-gold` #8F6200, `--k-r-o` #636366, belgilar `--k-red-d`, tungi narx `--k-brand`). `accessibility.md` › Color and effects: "Up to 17 pts | All | 4.5:1".
- **Bosish maydoni.** Rol kaliti 36 px, chiplar 36–40 px, kamera 36×36, «+» 40 px → 44 px. `accessibility.md`: "iOS, iPadOS | 44x44 pt | 28x28 pt".
- **Harakatni kamaytirish.** 32 ta animatsiyadan faqat bezaklar bo'ysunardi → butun ilova (`prefers-reduced-motion`). `accessibility.md`: "ensure your app or game responds by reducing automatic and repetitive animations".
- **Katta matn.** Telefon sozlamasi ta'sir qilmasdi → Profil › «Matn o'lchami» 100/112,5/125%; katta matnda kontent sarlavha ostidan (ResizeObserver). `accessibility.md`: "Your interface can support font size enlargement either through custom UI, or by adopting Dynamic Type."

## Improvements
- **High — tuzatildi.** Faollik xaritasi faqat rang bilan → katakcha bosilsa sana va javoblar soni. `accessibility.md`: "Convey information with more than color alone."
- **High — tuzatildi.** Jonli ramka va kamalak ism ro'yxatlarda doimiy harakatlanardi → faqat profil va duelda.
- **Medium — tuzatildi.** Bezak emojilari (toj, ko'zoynak) VoiceOver'da o'qilardi → `content:"👑"/""`.
- **Medium — egasi qarori bilan qoladi.** Ilova ichidagi tema kaliti. `dark-mode.md`: "Avoid offering an app-specific appearance setting." Telegram temasidan farqli xohlovchilar uchun egasi qoldirdi; «Avto» standart.
- **Medium — egasi qarori bilan qoladi (v14).** Markazdagi ko'tarilgan DOYSE maskoti tab bar'da. `tab-bars.md`: "Prefer filled symbols or icons for consistency with the platform." Boshqa 4 ta tab to'ldirilgan ikonkaga o'tkazildi; maskot — brend belgisi.
- **Low.** Skrinshotlarda shrift `file://` sababli zaxira shriftda; Telegram'da Nunito — telefonda ko'rib tasdiqlash kerak.

## What works
Bitta sariq urg'u va qora Today kartalari; 4×2 3D o'yin panjarasi; tab bar 5 ta, yorliqli; rol kaliti segmentli; bo'sh holatlar keyingi qadamga chaqiradi.

## Platform notes
Telegram web view: tizimning Dynamic Type va «Increase Contrast» sozlamalari CSS ga to'liq yetmaydi — shuning uchun ilova ichidagi «Matn o'lchami». Tekshiruv takrori: `docs/_shot` + `_audit.js` (shrift < 15 px, kontrast < 4.5:1, bosish < 44 px).
