# studicata → prod: tayyorgarlik va deploy tartibi (10.11.2026)

Branch `studicata` (8 commit, `main` = `prod` = `78485a1` dan to'g'ridan-to'g'ri davom etadi — konflikt yo'q).
Qarorlar: xotira `doyse-studicata-klon-28poll`, `doyse-4-rol-24poll`.

## Nima chiqadi
| Qism | Sayt | Server (Worker) |
|---|---|---|
| Studicata UI: mega-menyu = 4 rol tanlagich, bosh sahifa, narxlar (4 karta), kazus, konspekt, video, simulyatsiya, yozma kazus, onboarding, metodikalar | `dizayn/platforma-v6/st3*.js|css` → `site/platforma.*` (v76), `site/metodika.json` | — |
| Premium holati saytda (`web.fans` → `prem`, `ob`) | — | `src/sayt.mjs` |
| Yozma kazus AI bahosi | — | `src/kazus.mjs` (`web.kz.baho`), `src/sayt4.mjs` eksportlari |
| Onboarding | — | `src/onboard.mjs` (`web.ob.set`, kv `ob_<tg>`) |
| Bitta Premium A+ ↔ DOYSE | `aplus.js` havolalari | `src/sayt.mjs` (`web.aplus`: `doyse_premium`, kv `apr_<tg>`), `src/sayt3.mjs` (`ugPremium`) |
| Akademiya sotuvi | `st3e.js` | `src/akkurs.mjs`, `src/akademiya.mjs` (qulf), `src/premium.mjs` (`orderPaid` → `akGrant`), `src/grow.mjs` (xabarlar) |

Baza sxemasi o'zgarmaydi (yangi jadval yo'q; faqat kv kalitlari: `ob_`, `apr_`, `akp_`, `kzb_`).

**11.11 qo'shimcha:** bitta yangi D1 jadval — `ustpul` (ustoz ulushi daftari, har buyurtma bitta qator). Birinchi so'rovda o'zi yaratiladi (`src/ulush.mjs`, `CREATE TABLE IF NOT EXISTS`), `schema.sql` da ham bor; qo'lda migratsiya shart emas. Sayt: yangi fayllar `site/tema.js`, `site/himoya.js`, `site/platforma.js.map`.

## 1. Tekshiruv (ilova terminalida)
Claude preview'da `doyse-studicata-worker` (8877) va `doyse-studicata-aplus-mock` (8829) ishlab tursin:
```
sh test/studicata_tekshir.sh
```
To'liq A/B regressiya (11.11): `sh test/_regress_ab.sh` — joriy kod va 8b1ca61 alohida nusxa papkalarda (`.wrangler/_ab`), preview bazasiga tegmaydi; natija `test/_ab_old.log`, `test/_ab_new.log`. Sinf va ulush: `node test/sinf.test.mjs` (58), `node test/ustpul.unit.mjs` (11).
Sandbox ichida o'tganlari (10.11): payme_router 30/30, payme_bot 18/18, tezlik 8/8, dhn_kick, dhn_purge.

## 2. main ga qo'shish va deploy (egasi tasdig'i bilan)
```
cd "AI STARTUPS/DOYSE/AKTIV/_doyse_prod19"
git merge --ff-only studicata
sh deploy.sh            # 1/2: Worker + Pages; 2/2: GitHub snapshot
```

## 3. Deploydan keyin — alohida tasdiq bilan
1. **Akademiya kontenti prod bazaga** (aks holda Ekspert sahifalari «tayyorlanmoqda»):
   `node scripts/akademiya_import.mjs "<…>/DOYSE/AKADEMIYA" > $TMPDIR/ak.sql && npx wrangler d1 execute doyse --remote --file $TMPDIR/ak.sql`
2. **Qo'lda to'lov rekviziti** (`plan.manual`) prodda bo'lishi kerak — kurs sotuvi shuni ko'rsatadi (Premium bilan bir xil).
3. **A+ (Abituriyent)**: (a) bitta tasodifiy kalit → DOYSE `APLUS_SSO_SECRET` (wrangler secret) va A+ `DOYSE_SSO_SECRET`; (b) A+ `aplus-doyse` `doyse-bolim` (71634aa) ni A+ prodiga; (c) `APLUS_URL` wrangler.toml da bor. Bu bo'lmaguncha `#/aplus` «Bo'lim ulanmoqda» ko'rsatadi.
4. **Video**: `site/video/` gitignore'da — prodga chiqmaydi; `#/video/jh-m08` pleyeri bo'sh qoladi. Joy hal qilinsin (Pages ≤25 MB yoki R2) va bepul 3 daqiqa uchun alohida preview fayl.

## Kod tekshiruvi (10.11, mustaqil reviewer) — tuzatildi
- Yakuniy test javoblari (`ak_c_*.yakuniy_test`) ochiq GET da berilardi → endi faqat sotib olganga (`web.ak.dars`, dars='').
- Bepul dars dars id si bo'yicha emas, dars obyektidagi `modul === 1` bo'yicha.
- Kurs huquqi har kurs alohida kalitda (`akp_<tg>_<kod>`) — bir vaqtdagi tasdiqlar bir-birini o'chirmaydi; pastroq daraja yuqorisini tushirmaydi.
- Boshqa daraja so'ralsa eski kutilayotgan buyurtma bekor qilinadi.
- `orderPaid`: kurs buyurtmasi `gr='ak'` + note bo'yicha aniqlanadi; avval kurs ochiladi, keyin buyurtma yopiladi (takror chaqiruvda xavfsiz).
- Premium tushumi hisoblari (`plan.get`, panel `revDay/revMon`, `grow` ijtimoiy dalil) kurs pulini qo'shmaydi.
- `web.aplus`: A+ dan `own_premium` kelmasa — DOYSE huquqi keshlanmaydi.
- `web.kz.baho`: talaba matnidagi `<` `>` olib tashlanadi (prompt ramkasi); `web.ob.set` ga soatiga 10 limit.
- Qoldi (ma'lum): AI byudjeti tekshiruvi va yozuvi orasida parallel so'rovlar biroz oshirib yuborishi mumkin (kuniga 5 ta limit bor); `web.fans` har kirishda +2–3 D1 o'qish.

## Ma'lum cheklovlar
- Simulyatsiya natijasi faqat brauzerda (XP/mahoratga yozilmaydi).
- Bitta Premium faqat saytda; Mini App `premiumOf` va A+ boti bilmaydi.
- Akademiya: faqat `ai-yurist` to'liq; yakuniy test sotib olmaganga ham ko'rinadi; kursga Payme/Click yo'q.
- Kazus va metodika matnlari huquqiy tekshiruvdan o'tishi kerak; Plenum bo'limi bo'sh.
- Google/email kirish — «tez orada».
