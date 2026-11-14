# v6g — kodda o‘lchov (haqiqiy Next.js sahifalari)

**Sharoit:** `next build` + `next start` (production, `DEV_PREVIEW=1`), `playwright-core` + o‘rnatilgan Chrome (headless), 390×844 (DPR 2), CDP `Emulation.setCPUThrottlingRate {rate: 4}`. Ekranlar — `/dev/v6/<ekran>`: haqiqiy view komponentlari, sun’iy ma’lumot (login va prod bazasiz). Sana: 10.10.2026.

Ustunlar `OLCHOV.md` bilan bir xil. «Tinchlanish» — birinchi chizilishdan barcha bir martalik CSS animatsiyalar tugaguncha; kutishdagi 2–3 martalik takrorlar (ko‘z qisish `v6-wink`, qo‘l silkitish `v6-wave2`, halqa `v6-ring`, qo‘ng‘iroq `v6-ring2`) hisobga olinmaydi. Raqam sanog‘i (rAF, 1,2 s) CSS animatsiya emas — tinchlanishga kirmaydi.

| Ekran | Birinchi chizilish | Tinchlanish | Yuklanish FPS / tushgan | Tinch FPS | Tushgan (3 s) | Eng uzun kadr | Cheksiz | Uzun vazifalar | lite: tinchlanish / cheksiz |
|---|---|---|---|---|---|---|---|---|---|
| Bosh | 236 | 1303 | 60 / 0 | 60 | 0 | 17 | 2 | 1 (66 ms) | 82 / 0 |
| Tayyorlov | 104 | 691 | 60 / 0 | 60 | 0 | 17 | 2 | 1 (60 ms) | 75 / 0 |
| Mashq · to‘g‘ri | 100 | 1342 | 60 / 0 | 60 | 0 | 17 | 1 | 1 (60 ms) | 77 / 0 |
| Natija | 104 | 4319 | 60 / 0 | 60 | 0 | 17 | 1 | 1 (63 ms) | 72 / 0 |
| A+ | 136 | 778 | 60 / 0 | 60 | 0 | 17 | 0 | 1 (62 ms) | 76 / 0 |
| Haftalik liga | 88 | 76 | 59,9 / 0 | 60 | 0 | 17 | 0 | 1 (59 ms) | 71 / 0 |

## Xulosa

- Uchala asosiy ekranda (Bosh, Mashq, A+) va qolganlarida ham tinch holatda **60 FPS, 3 soniyada 0 ta tushgan kadr**, eng uzun kadr 17 ms; yuklanishda ham tushgan kadr yo‘q.
- Cheksiz animatsiyalar **≤ 2**: Bosh — A’lobek nafas + pirpirash; Tayyorlov — joriy tugun pulsi + pirpirash (A’lobek nafas olmaydi); Mashq — varaqdagi A’lobek nafasi (quvonch yuzida pirpirash yo‘q); A+ va liga — 0 (karusel CSS emas, 4 s da bir o‘tish).
- Natija 4,3 s — konfetti bir marta yog‘adi (namunadagi 4,4 s bilan bir xil).
- `lite` (`?lite`, reduced-motion, Telegram Android LOW) da hamma ekranda cheksizlar 0, tinchlanish ≤ 0,1 s.
- Har ekranda 1 ta uzun vazifa (~60 ms) — `lite` da ham bor, demak animatsiyadan emas: React gidratatsiyasi (4× sekin CPU’da). Namunadagi 50–80 ms bilan bir xil darajada.
- Birinchi chizilish 88–236 ms (namunada ~470 ms — u 143 KB bitta HTML edi).
- Cheklov: dev namunalarda Supabase so‘rovlari yo‘q; haqiqiy sahifalarda server javobi (Suspense/staleTimes bilan) qo‘shiladi. Past sinfli Android — real qurilmada tekshirilsin (`.lite` o‘zi yoqiladi).
