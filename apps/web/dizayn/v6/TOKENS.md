# DOYSE «Tungi Dosye» v6 — tokenlar

Namuna: `namuna.html` (`:root` dagi qiymatlar shu fayl bilan bir xil). Ishlab chiqarish kodi emas — tasdiqdan keyin `site/` ga ko‘chiriladi.

## Obraz
Qorong‘i navy + oltin; ish papkasi (manila), «MAXFIY» muhri, tergov taxtasidagi qizil ip. A+ dan farqi: oq fon yo‘q, 3D (pastki qattiq soya) tugmalar yo‘q, serif sarlavha, maskot — it «Iz» (sertifikat/hujjat emas).

## Ranglar
| Token | Qiymat | Vazifa |
|---|---|---|
| --ink-0 | #070B14 | tab bar, eng chuqur qatlam |
| --ink-1 | #0C1222 | sahifa foni |
| --ink-2 | #131B2E | karta |
| --ink-3 | #1B2540 | ko‘tarilgan element, pill |
| --ink-4 | #26314F | trek, bo‘sh holat |
| --line / --line-2 | rgba(214,224,255,.08 / .14) | chegaralar |
| --tx / --tx-2 / --tx-3 | #EEF1F7 / #A9B3C9 / #7F8AA3 | matn: asosiy / ikkinchi / meta (ink-1 da ≥4.5:1) |
| --gold / --gold-2 / --gold-d | #F2B941 / #FFD77A / #B9861F | yagona urg‘u, raqamlar, asosiy tugma |
| --gold-ink | #241800 | oltin ustidagi matn |
| --manila / --manila-ink | #E8DCBC / #2B2416 | «Kunning ishi» papkasi, mavzu muqovalari |
| --seal / --thread | #E5484D / #D9434A | muhr, JONLI nuqta, yangi belgisi, qizil ip |
| --ok / --bad / --info | #2FD07F / #FF6B78 / #6CC6E8 | to‘g‘ri / xato / havola |

Jamoalar (src/game.mjs DEFAULT_TEAMS): BAYT #FF7A59 · LOGOS #5AB8F0 · SIGMA #A77BF3 · QALQON #2EC4B6 · AMID #F06BA8 — doim qalqon-emblema + harf bilan (faqat rangga tayanmaydi).
Seminar variantlari: uchburchak #E5484D · romb #3B82F6 · doira #F2B941 · kvadrat #2FD07F — telefon va proyektorda bir xil.
Fan ranglari (`V3D` dagi) faqat fan ikonkasining rangi sifatida qoladi.

## Shrift
| Rol | Shrift | Qayerda |
|---|---|---|
| Sarlavha | Fraunces 700 (opsz) | ekran sarlavhalari, papka nomlari, proyektor savoli |
| Matn | IBM Plex Sans 400–700 | hamma matn, tugmalar, savol matni |
| Raqam/kod | IBM Plex Mono 500–700, tabular | taymer, ball, xona kodi, ISH №, teglar |
Prod: shriftlar self-host (woff2, `font-display:swap`, faqat latin + latin-ext), 3 oila ≈ 120 KB.

O‘lchamlar: 27 (h1) · 19 (h2) · 20 (savol) · 15/14 (matn) · 12.5 (meta) · 11 (teg, mono, harf oralig‘i .06–.09em). Taymer 30–36, ball 84, proyektor savoli 38, taymer 72.

## Shakl va bo‘shliq
Radius: 6 (teg) · 10 · 14 (tugma) · 18 (karta) · 24 (sheet/katta karta); papka: `4px 16px 16px 16px` + tepada yorliq.
Bo‘shliq: 4/8 qadam; ekran chetlari 16; bloklar orasi 12–14.
Soya: `--sh-1` (karta), `--sh-2` (ko‘tarilgan); oltin tugma — yumshoq oltin nur, qattiq ofset soya YO‘Q.
Tegish nishoni ≥ 44 px (tugmalar 46–72).

## Komponentlar
- **Tugma**: `.btn` oltin (bitta ekranda bitta), `.sec` navy, `.ghost`, `.danger` (chegarali, ikkinchi o‘rinda), `.xl` 72 px (pult).
- **Papka** `.dos`: manila, ISH № (mono), MAXFIY muhri, dalillar (qora chiziq bilan yopilgan), taymer, «Tergovni boshlash».
- **Halqa** `.ring`: SVG, foiz markazda; 100% — yashil + belgi; qulf — kulrang.
- **Jamoa qatori** `.st`: o‘rin, qalqon, nom, bar (`transform:scaleX(var(--v))`), ball, +delta.
- **Sheet**: pastdan, tutqich, ikonka, sarlavha, matn, asosiy + xavfli tugma; fon/Esc/pastga surish — yopish.
- **Toast**: tepada, 2 s, pastki chiziq qolgan vaqtni ko‘rsatadi; bir vaqtda 1 ta (yangisi eskisini almashtiradi).
- **Skelet** `.sk`: aynan sahifa shaklida; keshda ma’lumot bo‘lsa ko‘rsatilmaydi.

## Harakat
- Faqat `transform` va `opacity` (kutubxonasiz CSS). Easing `cubic-bezier(.16,1,.3,1)`; 120 ms (bosish), 220 ms (sheet/toast kirish), 360 ms (ekran); chiqish kirishdan tezroq.
- Bir ekranda ≤ 2 ta cheksiz animatsiya. Namunadagi ro‘yxat: Bosh — Iz ko‘z qisishi; Lobbi — JONLI nuqta + kutish nuqtalari; Kutish — JONLI nuqta; Proyektor — JONLI nuqta + Iz; Skelet — shimmer. Qolgan ekranlarda — 0.
- To‘xtatish: `IntersectionObserver` → `.off` (ekrandan tashqarida `animation-play-state:paused`), `visibilitychange` → `html.paused`.
- `.lite`: `prefers-reduced-motion` yoki UA da `Telegram-Android … LOW` → hamma animatsiya o‘chadi, oxirgi holat ko‘rinadi.
- Ball sanog‘i: 900 ms, ease-out-quart, `textContent` (layout yo‘q); karusel 4,5 s, faqat ko‘rinib tursa.
- Jonli yangilash: faqat raqam (`#lobN`, `#ansN`) va `--v` o‘zgaradi; ro‘yxat/pult innerHTML bilan qayta chizilmaydi.

## Haptika (Telegram.WebApp.HapticFeedback → navigator.vibrate)
| Hodisa | Chaqiruv |
|---|---|
| Tugma, tab, sheet ochilishi | impactOccurred('light') |
| Javob tanlandi | impactOccurred('medium') |
| To‘g‘ri / muvaffaqiyat toast | notificationOccurred('success') |
| Xato / tarmoq xatosi | notificationOccurred('error') |
| Xavfli tasdiq (Chiqish) | notificationOccurred('warning') |

## Premium narxlari (koddan, uydirilmagan)
`src/premium.mjs` PLAN_DEF: oylik 19 000 so‘m / 30 kun (100 Stars), semestr 49 000 so‘m / 120 kun, sinov 3 kun, jamoa −25% (4 kishidan). OFFER_PRICE 9 900 (24 soat). To‘lov: Payme (wrangler.toml PAYME_LIVE=1) + karta cheki; Stars kodda bor, STARS_ON yo‘q — yashirin. Diqqat: admin paneldan tarif o‘zgartirilgan bo‘lsa, KV dagi qiymat ustun.

## Ma’lum kamchiliklar
Qizil nishon (`.dot`) ustidagi oq 10 px raqam 3.5:1 — prod’da 11 px bold yoki to‘qroq qizil (#C9363B).
