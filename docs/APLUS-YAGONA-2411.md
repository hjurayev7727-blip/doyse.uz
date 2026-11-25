# A+ — yagona domen va asos (24.11.2026, DOY-0021, 4-poll)

## Holat (24.11 tekshirildi)

- A+ prod: Cloudflare Worker `aplus`, kod `apps/aplus` (monorepo), teg `aplus-prod`. Manzil `https://huquq.doyse.uz` ishlaydi.
- Eski `aplus.hjurayev7727.workers.dev`: sahifalar 301 bilan huquq.doyse.uz ga, `/api/*` (webhook, Payme, DOYSE ko'prigi) shu yerda ham ishlaydi. `aplushuquq.vercel.app` o'lik (404).
- @aplushuquq_bot: webhook va menyu tugmasi hali eski workers.dev manzilida; kutayotgan xabar 0, oxirgi xato yo'q.
- DOY-0020 (`fail:bot update`, 23.11 20:19): 30 kunda yagona xato — `answerInlineQuery: query is too old`. Foydalanuvchi «Do'stlarga yuborish» oynasida yozishda davom etsa yoki javob kechiksa, Telegram eski so'rovni rad etadi. Bu buzilish emas.

## Qarorlar (egasi, 24.11)

1. Tartib: bosqichma-bosqich, har bosqichdan keyin egasi ko'radi.
2. Bot: webhook ham, menyu/Mini App tugmasi ham `huquq.doyse.uz`. Eski manzil zaxira bo'lib qoladi.
3. Baza: A+ Supabase `aplushuquq` qoladi. «Yagona» = bitta repo, bitta domen, DOYSE bilan API orqali.
4. Eski joylar: eski deploy yo'li yopiladi; `aplus-yagona` papkasi ARXIV ro'yxatiga (avval ro'yxat → tasdiq); workers.dev yo'naltirishi qoladi.

## 1-bosqich — tayyor (branch `aplus-kochir-2411`)

- `BotApiError.isStale`: eskirgan inline/callback so'rov endi ops ogohlantirishi bermaydi (faqat log). Test qo'shildi; A+ testlari 668/668.
- `dev/admin/crud.tsx`: o'lik vercel havolasi → huquq.doyse.uz.
- Eski yo'l yopildi (repodan tashqarida, `EKOTIZIM/migratsiya`): `prod-deploy-kod.sh aplus` va `prod-deploy.sh aplus` endi to'xtaydi (favqulodda `QAYTARISH=1`); `preview-deploy.sh` dan A+ olib tashlandi. Tekshirildi: ikkala skript `aplus` bilan exit 3; Ilmiy yo'li o'zgarmagan.

Sinovga chiqarish (faqat reliz sessiyasi, egasi terminalida):

```bash
sh scripts/deploy-aplus.sh sinov
```

## 2-bosqich — bot huquq.doyse.uz ga (egasi «ulash» deganda)

1. A+ prod yangi kod bilan chiqqan bo'lsin (1-bosqich).
2. `apps/aplus` ichida (sirlar eski `.env.local` dan o'qiladi, manzil yangisi):

```bash
NEXT_PUBLIC_SITE_URL=https://huquq.doyse.uz npx tsx --env-file="/Users/sultan/CLAUDE AI/AI STARTUPS/APLUS HUQUQ/AKTIV/aplus-yagona/.env.local" scripts/bot-setup.ts
```

3. BotFather → @aplushuquq_bot → Bot Settings → Configure Mini App → `https://huquq.doyse.uz/tg`; `/setdomain` → `huquq.doyse.uz`.
4. Tekshirish: `npx tsx --env-file=… scripts/bot-setup.ts info` → url `https://huquq.doyse.uz/api/bot`, pending 0; botda /start, menyu tugmasi, «Do'stlarga yuborish».
5. Qaytarish: shu buyruq `NEXT_PUBLIC_SITE_URL=https://aplus.hjurayev7727.workers.dev` bilan.

## 3-bosqich — tozalash

- `APLUS HUQUQ/AKTIV/aplus-yagona` (2,1 GB): `.env.local` sirlari monorepoga (`scripts/.env.aplus`/Cloudflare) o'tganini tekshirib, ARXIV ro'yxatiga — egasi tasdig'idan keyin ko'chiriladi.
- Vercel `aplushuquq` loyihasi: o'chirish egasi qarori bilan (7 kun barqarorlik shartli: [[yagona-tizim-decisions]]).
