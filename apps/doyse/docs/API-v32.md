# DOYSE v32 — API kelishuvi (server ↔ talaba ilovasi ↔ panel)

## O'yinlar (faqat Premium; birinchi 2 ochiq, qolganlari «Tez kunda» + ochilish sanasi)
- `g31.list` {stok} → {ok, prem:0|1, games:[{id, n, ic, d, c:[rang1, rang2], st:'open'|'soon', at:'YYYY-MM-DD'|''}]}
  - id: 'yomgir' (☄️ Atamalar yomg'iri), 'zanjir' (🔗 Malakalash zanjiri), keyin 'boron','seyf','modda','tarkib','stol','liga','doska','etiroz'… (soon)
- `g31.start` {stok, id} → Premium bo'lmasa {err:'premium'}; yopiq bo'lsa {err:'soon'}
  - yomgir: {ok, id, sec:60, lives:3, cards:[{id, d (ta'rif, ≤220 belgi), o:[4 atama], c (to'g'ri indeks), t (mavzu)}] (25 ta)}
  - zanjir: {ok, id, cases:[{id, t (holat matni), steps:[{q, o:[4], c, e (izoh), s (manba «JK 25-m. 2-q.»)}] (3 qadam)}] (5 ta)}
- `g31.finish` {stok, id, n (jami javob), ok (to'g'ri)} → {ok, xp, best} (act ga yoziladi, haftalik reytingga kiradi)

## Yangiliklar
- Talaba: mavjud `news.list` {fan, prem} → {ok, list:[{id, tag, t, d, ic, c, b, go, ts, ...}]} (o'zgarmaydi)
- Admin (panel, tok bilan): `news.get` / `news.add` / `news.del` (mavjud); YANGI:
  - `news.drafts` {} → {ok, list:[{id, tag, t, d, ic, kind:'win'|'game'|'group', ts}]} — tizim avtomatik tayyorlagan qoralamalar (haftaning g'oliblari, yangi o'yin, guruh ligasi)
  - `news.pub` {id} → qoralamani e'lon qiladi (news ga qo'shadi) → {ok}
  - `news.drop` {id} → qoralamani o'chiradi → {ok}

## O'yinlar boshqaruvi (admin)
- `g31.adm` {} → {ok, games:[{id, n, ic, st, at, plays7}]}
- `g31.set` {id, st:'open'|'soon', at?} → {ok} (ochilganda yangilik qoralamasi avtomatik)

## Fanlar (mavjud): `fan.st` (ro'yxat), `fan.open` {fan, on:1|0}
