# Apple iOS 27 dizayn tizimi → DOYSE (15.11.2026)

Manbalar: Apple HIG «Materials» (developer.apple.com/design/human-interface-guidelines/materials), «What's new — Design» (8.06.2026: «Refined guidance for Liquid Glass»), WWDC25 «Meet Liquid Glass» (219), «Get to know the new design system» (356), WWDC26 «What's new in SwiftUI» (269); iOS 27 o'zgarishlari bo'yicha MacRumors (8 va 10.06.2026), designfornative.com. Xotiradan emas.

## 1. Liquid Glass asoslari (iOS 26 dan qolgan)
- Shisha — **navigatsiya qatlami**: tab-bar, sarlavha/toolbar, yon panel, menyu, oyna (sheet/alert), tugma va boshqaruvlar. **Kontent qatlamida shisha yo'q** — kartalar, ro'yxatlar oddiy sirt. Shisha ustida shisha yo'q.
- Ikki variant: **Regular** (fonni xiralashtiradi, yorug'likni moslaydi — matnli elementlar, menyu, oyna) va **Clear** (juda shaffof, faqat media ustida; yorqin fonda 35% qoraytiruvchi qatlam). Aralashtirilmaydi.
- **Lensing**: chetda fon egiladi va yorug'lik jamlanadi; katta element — qalinroq shisha, chuqurroq soya va egilish.
- **Tint**: faqat asosiy amalga (bitta asosiy tugma); hamma narsani bo'yash — xato.
- Bosilganda «ichidan yonadi», cho'ziladi; sheet o'zini chaqirgan tugmadan o'sib chiqadi.
- **Scroll edge effect**: qattiq ajratuvchi chiziq o'rniga kontent yuqori chekkada xiralashib yo'qoladi.
- Burchaklar konsentrik (ichki radius = tashqi − oraliq); tab-bar va tugmalar — kapsula.

## 2. iOS 27 da nima o'zgardi (WWDC 2026)
1. **Ko'proq yoyish (diffusion)** — murakkab fon shisha ostida kuchliroq xiralashadi, matn o'qilishi yaxshilandi.
2. **Qoraytirilgan chet** — har shisha element atrofida ingichka to'q chegara; **yaltirash (specular) yorqinroq**.
3. **Soya o'rniga aniq chegara** — ayniqsa oq sirtda shisha fondan chegara bilan ajraladi.
4. **Shaffoflik slayderi** (Sozlamalar): «ultra aniq»dan «to'liq tint»gacha; tizim komponentlari avtomatik moslashadi.
5. **Bir xil toolbar** — o'qilishi qiyin holatlarda tepada yaxlit toolbar paydo bo'ladi.
6. Qorong'i shisha yorug'roq; ikonkalar aniqroq, tanlab egilish (refraction) beriladi.
7. Reduce Transparency / Increase Contrast avtomatik qo'llanadi.

## 3. Tipografiya (SF Pro, Dynamic Type — iOS standart o'lchamlari, pt)
Large Title 34 bold · Title 1 28 · Title 2 22 · Title 3 20 · Headline 17 semibold · Body 17 · Callout 16 · Subheadline 15 · Footnote 13 · Caption 12 / 11. Shrift: `-apple-system, "SF Pro Text", "SF Pro Display"`, boshqa qurilmada o'xshash zaxira.

## 4. Bo'shliq va shakl
8 pt to'r; ekran cheti 16–20; guruhlar orasi 24–32. Kartalar 22–26 radius, tugmalar kapsula, oynalar 28+.

## 5. DOYSE da tatbiq (egasi 4-savol, 15.11)
- Shisha faqat navigatsiyada: sarlavha kapsulasi, tab-bar, admin yon paneli, menyu/oynalar, tugmalar. Kontent kartalari — oq, ingichka chegara, shishasiz.
- Fon — bir tekis iliq oq `#F6F5F2`, rangli nur yo'q. Sariq faqat tugma va urg'u; qizil faqat matn/urg'u (xato, jonli, Premium); ko'k yo'q.
- iOS 27 shishasi: kuchliroq diffuziya, qoraytirilgan ingichka chet, yorqin yaltirash, kichik soya.
- Shaffoflik 3 darajada (profil): **Aniq / Standart / Tint**; kuchsiz qurilma va reduced-motion — avtomatik Tint.
- Shrift: SF Pro (Apple) + zaxira; kod/raqam monoshrifti o'zgarmaydi.
- Fayllar: `packages/ui/tokens.css` (rang/shrift), `packages/ui/glass.css` + `glass.js` (material, darajalar), `apps/web/dizayn/platforma-v6/ios26.css` (sayt tuzilmasi).
