#!/bin/sh
# Deploy darvozasi (11.11): bittasi yiqilsa — 1 bilan chiqadi va deploy.sh to'xtaydi. Yurgizish: sh test/gate.sh
# 1) serversiz testlar (Payme routeri, ustoz ulushi, Swiss hisobi)
# 2) sayt e2e (kirish, rollar, admin faqat SAYT_ADMINS, to'lov yo'llari) — o'z workeri (8847 yoki keyingi bo'sh port) va ALOHIDA bazasi
#    (.wrangler/gate): ishlab turgan lokal worker bazasiga tegmaydi, SQLITE_BUSY bo'lmaydi.
# 16.11: sanaga bog'liq e2e to'plamlarning (premium, v21, grow, v22) to'lov qismi — test/pay.unit.mjs (soxta vaqt, serversiz) darvozada.
#        E2e fayllarning o'zi (bot, panel, grow xabarlari) hamon darvozadan tashqarida.
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$PWD/node_modules/.bin:$PWD/../../node_modules/.bin:$PATH"   # monorepo: wrangler, playwright ildizda
bad=0
run() { printf '== %s: ' "$1"; shift; if "$@" > test/_gate_last.log 2>&1; then tail -1 test/_gate_last.log; else bad=1; echo "YIQILDI"; cat test/_gate_last.log; fi; }

# 18.11: GATE_SAYT=1 — serversiz testlar o'tkazib yuboriladi (vizual darvozani tez takrorlash uchun; deploy to'liq darvozani yurgizadi)
if [ -z "$GATE_SAYT" ]; then
run kanal.unit.mjs node --import ./test/_cfstub.mjs test/kanal.unit.mjs   # 29.11 (DOY-0039): kanal coini 7 kundan keyin, kesh 1 soat
for t in payme_router.test.mjs ustpul.unit.mjs swiss.unit.mjs akextra.unit.mjs o3mini.unit.mjs shoh.unit.mjs jonli.unit.mjs zanjir.unit.mjs qoida.unit.mjs mini.unit.mjs sozfiltr.unit.mjs; do run "$t" node "test/$t"; done
run xato.unit.mjs node --import ./test/_cfstub.mjs test/xato.unit.mjs
run xatoxabar.unit.mjs node --import ./test/_cfstub.mjs test/xatoxabar.unit.mjs   # 16.12 (P4): «Xato topdingizmi?»
run mavzubog.unit.mjs node --import ./test/_cfstub.mjs test/mavzubog.unit.mjs   # 16.12 (P6): mavzu → bob va moddalar
run kb.unit.mjs node --import ./test/_cfstub.mjs test/kb.unit.mjs
run kanalpost.unit.mjs node test/kanalpost.unit.mjs   # Q35 (12.12): kanal postlari
run eslatma.unit.mjs node --import ./test/_cfstub.mjs test/eslatma.unit.mjs   # S53 (13.12): vazifa muddati eslatmasi
run payeslat.unit.mjs node --import ./test/_cfstub.mjs test/payeslat.unit.mjs   # 21.12: tashlab ketilgan Payme to'loviga 30 daqiqalik eslatma
run baza.unit.mjs node --import ./test/_cfstub.mjs test/baza.unit.mjs   # 17.12: yangi savol bazasi (src/baza.mjs) — o'yinlar va Studiya
run pet.unit.mjs node --import ./test/_cfstub.mjs test/pet.unit.mjs   # 17.12: Doysecha yashirin savol va taymer
run savolbank.unit.mjs node --import ./test/_cfstub.mjs test/savolbank.unit.mjs   # S37 (12.12): savol banki avtotekshiruvi
run raqam.unit.mjs node test/raqam.unit.mjs   # 15.12: savollarda son raqam bilan
run kirishcookie.unit.mjs node --import ./test/_cfstub.mjs test/kirishcookie.unit.mjs   # 20.12: kirish tokeni HttpOnly cookie'da ham (localStorage o'chsa tiklanadi)
run bazajavob.unit.mjs node --import ./test/_cfstub.mjs test/bazajavob.unit.mjs   # 09.12 (DOY-0043): AI javob bermasa — bazadagi modda yoki savol
run sertplus.unit.mjs node --import ./test/_cfstub.mjs test/sertplus.unit.mjs   # 01.12 (DOY-0041): kun savoli, seriya, variant xatolari
run dars.unit.mjs node --import ./test/_cfstub.mjs test/dars.unit.mjs   # 14.11: Ustoz studiyasi — ssenariy tozalash, sinf xonasi, signallar
run darsulash.unit.mjs node --import ./test/_cfstub.mjs test/darsulash.unit.mjs   # 15.12: darsni ulashish va nusxalash
run toplam.unit.mjs node --import ./test/_cfstub.mjs test/toplam.unit.mjs   # 16.12: savollar to'plami — egalik, tekshiruv, nusxa, jonli xona
run natija.unit.mjs node --import ./test/_cfstub.mjs test/natija.unit.mjs   # 16.12: talaba × savol, xatolar, vazifa manbalari, nazorat ishi
run seminar.unit.mjs node --import ./test/_cfstub.mjs test/seminar.unit.mjs   # 15.12: bitta PIN seminar — jami natija, ovozlar, sinf Wi-Fi, doska o'yini savollari
run raqamlar.unit.mjs node --import ./test/_cfstub.mjs test/raqamlar.unit.mjs   # 16.12 (P3): bosh sahifa sonlari bazadan
run chemphimoya.unit.mjs node --import ./test/_cfstub.mjs test/chemphimoya.unit.mjs   # 20.12: chempionat himoyasi
run chempzal.unit.mjs node --import ./test/_cfstub.mjs test/chempzal.unit.mjs   # 18.12: chempionat sahifasi — keyingi vaqt, Doyse chempioni, tarix
run aisavol.unit.mjs node --import ./test/_cfstub.mjs test/aisavol.unit.mjs   # 16.12: AI savol — oylik bepul limit, lex.uz moddasi, SSRF
run kutubxona.unit.mjs node --import ./test/_cfstub.mjs test/kutubxona.unit.mjs   # 16.12: ochiq kutubxona va talabalar savoli
run mexanika.unit.mjs node --import ./test/_cfstub.mjs test/mexanika.unit.mjs   # 16.12: sur'at, jamoalar, ball tarkibi, kuchaytirgich, ism va laqab
run taqdim.unit.mjs node --import ./test/_cfstub.mjs test/taqdim.unit.mjs   # 15.11: interaktiv taqdimot va yangi javob turlari
run musiqa.unit.mjs node --import ./test/_cfstub.mjs test/musiqa.unit.mjs   # 15.12: admin yuklagan qo'shiqlar (jonli doska)
run musiqam.unit.mjs node --import ./test/_cfstub.mjs test/musiqam.unit.mjs   # 16.12: Studiya konstruktori — YouTube havola, o'z musiqam (har kim o'ziniki), darsga sozlama o, reyting 2/5
run jamoa.unit.mjs node --import ./test/_cfstub.mjs test/jamoa.unit.mjs
run ovoz.unit.mjs node --import ./test/_cfstub.mjs test/ovoz.unit.mjs
run yengil.unit.mjs node --import ./test/_cfstub.mjs test/yengil.unit.mjs   # 15.11: yengilliklar va video savollar
run narx16.unit.mjs node test/narx16.unit.mjs   # 16.11: «Bugungi narx» taymeri va chizilgan narx (sayt)
run pay.unit.mjs node --import ./test/_cfstub.mjs test/pay.unit.mjs   # 16.11 audit: to'lov — Payme/Click/Stars/qo'lda, atomarlik, grace, taklif, VIP
run stripe.unit.mjs node --import ./test/_cfstub.mjs test/stripe.unit.mjs   # 12.12 (S1-S11): Stripe obunasi — Checkout, imzo, sinov, yangilanish, bekor, VIP
run kitobsot.unit.mjs node --import ./test/_cfstub.mjs test/kitobsot.unit.mjs   # 12.12: kitob sotuvi (elektron to'lov -> ochiladi, bosma forma)
run aplusinit.unit.mjs node --import ./test/_cfstub.mjs test/aplusinit.unit.mjs   # 13.12: A+ bot Mini App kirishi A+ worker orqali
run ijtimoiy.unit.mjs node --import ./test/_cfstub.mjs test/ijtimoiy.unit.mjs   # 12.12 (Z12–Z16): onlayn holat, lenta, tavsiya, hammaga yozish, blok
run aplusko.unit.mjs node --import ./test/_cfstub.mjs test/aplusko.unit.mjs   # 12.12: A+ → Doyse 2-bosqich ko'prigi
run audit.unit.mjs node --import ./test/_cfstub.mjs test/audit.unit.mjs   # 16.11 audit: safeEq, kvUpdate poygasi, kv muddatlari, sessiya xeshi, snapshot
run xavf2811.unit.mjs node --import ./test/_cfstub.mjs test/xavf2811.unit.mjs   # 28.11 audit (DOY-0030): PBKDF2 parol xeshi, eski xeshdan yangilanish
run apbridge.unit.mjs node --import ./test/_cfstub.mjs test/apbridge.unit.mjs   # 16.11: A+ → DOYSE hamyon ko'prigi
run apsync.unit.mjs node --import ./test/_cfstub.mjs test/apsync.unit.mjs   # 16.11: DOYSE Premium/VIP/sinov → A+ ko'prigi (imzo, navbat, cron, backfill)
run aplusown.unit.mjs node --import ./test/_cfstub.mjs test/aplusown.unit.mjs   # 26.11: bitta Premium — A+ obunasi shu bazadan DOYSE Premium ochadi
run bchamma.unit.mjs node --import ./test/_cfstub.mjs test/bchamma.unit.mjs   # 26.11: «Hammaga (DOYSE + A+)» — A+ ga bitta rejalashtirilgan xabar
run dosye.unit.mjs node --import ./test/_cfstub.mjs test/dosye.unit.mjs   # 14.11: Talaba dosye stoli — o'z qatori, shohsupa, bosqich ko'rinishi
run javob.unit.mjs node --import ./test/_cfstub.mjs test/javob.unit.mjs   # 14.11: to'g'ri javob bitta o'ringa yopishmasin
run google.unit.mjs node --import ./test/_cfstub.mjs test/google.unit.mjs   # 14.11: Google ID token imzosi, aud, iss, muddat
run i18n_admin.unit.mjs node --import ./test/_cfstub.mjs test/i18n_admin.unit.mjs   # 15.11: bot matnlari tahriri — zaxira, validatsiya, kesh
run admingw.unit.mjs node --import ./test/_cfstub.mjs test/admingw.unit.mjs   # 15.11: admin.doyse.uz — Access JWT, SAYT_ADMINS, jurnal
run store.unit.mjs node --import ./test/_cfstub.mjs test/store.unit.mjs   # 15.11: kv load — 100 parametr cheklovi
run xabarcap.unit.mjs node --import ./test/_cfstub.mjs test/xabarcap.unit.mjs   # 16.11: bot xabarlari me'yori (kuniga 3, 22:00–08:00 jim)
run bot16.unit.mjs node --import ./test/_cfstub.mjs test/bot16.unit.mjs   # 16.11: server-B bot o'zgarishlari
run duel.unit.mjs node --import ./test/_cfstub.mjs test/duel.unit.mjs   # 16.11: duel.new {to} — do'stga chaqiruv, top «me»
run hamyon.unit.mjs node test/hamyon.unit.mjs   # 28.11: tanga qoidasi (10 javob = 1, kuniga ≤ 30, 28.11 dan), akkaunt hamyoni
run coin.unit.mjs node test/coin.unit.mjs   # 29.11 (DOY-0037): kunlik tavan, sekinlashuv, o'tkazma topilgan emas
run mini6.unit.mjs node --import ./test/_cfstub.mjs test/mini6.unit.mjs   # 16.11: Mini App v6 — tarif chegarasi, bepul kunlik limit, tq.done tekshiruvi, jokerlar, VIP
run kirish0912.unit.mjs node --import ./test/_cfstub.mjs test/kirish0912.unit.mjs   # 09.12 (DOY-0043): bir martalik kirish havolasi, tanish odam formasiz
run kirish1712.unit.mjs node --import ./test/_cfstub.mjs test/kirish1712.unit.mjs   # 17.12 (Sultan): faqat Telegram, muddatsiz eslash, ism-familiya hammadan bir marta
run y8.unit.mjs node --import ./test/_cfstub.mjs test/y8.unit.mjs   # 25.11: 8 ta yangi imkoniyat
run auksion.unit.mjs node --import ./test/_cfstub.mjs test/auksion.unit.mjs   # 29.11 (DOY-0035): coin auksioni — stavka, qaytarish, anti-snipe, yakun, poyga
run sert.unit.mjs node --import ./test/_cfstub.mjs test/sert.unit.mjs   # 24.11 APL-0010: huquq sertifikati — import, o'yin to'plami, test va baholash
run takror.unit.mjs node --import ./test/_cfstub.mjs test/takror.unit.mjs   # 16.12 P5: 1-3-7-14 takrorlash navbati, guruh ligasi (a'zolik)
run sert_import.unit.mjs node --import ./test/_cfstub.mjs test/sert_import.unit.mjs   # 25.11 DOY-0025: GIPER va eski A+ banki → sert_savol (iqtibos tekshiruvi)
run rejimlar.unit.mjs node --import ./test/_cfstub.mjs test/rejimlar.unit.mjs   # 16.12: jonli o'yinning har rejimi, 30 soxta o'yinchi
run doskaoyin.unit.mjs node --import ./test/_cfstub.mjs test/doskaoyin.unit.mjs   # 16.12: 11 doska o'yini holati va balli, 30 soxta o'yinchi
# 13.11: qator oxiridagi «+» izoh ichida qolsa, keyingi qator chaqiruvga aylanadi (Ustoz sahifasi shunday yiqilgan)
run "izohdagi +" sh -c '! grep -nE "[[:space:]]//[^\"]*[+][[:space:]]*$" ../web/dizayn/platforma-v6/*.js'
# 15.11: har bir sayt/Mini App JS fayli sintaksisdan o'tadi — v33.js da izoh `}catch(e){}` ni yutib, fayl 3 kun prodda butunlay ishlamagan
# 18.11 (optimizatsiya): o'lik V.* ta'rif yoki yangi yamoq (V.* qayta yozish soni chegaradan oshsa) — build to'xtaydi
run "o'lik kod va yamoqlar" node ../web/test/olik-kod.mjs --tekshir
run "JS sintaksis" sh -c 'for f in ../web/site/*.js ../web/dizayn/platforma-v6/*.js; do node --check "$f" || exit 1; done; echo "hamma JS fayl sintaksisdan o'\''tdi"'
fi

# monorepo CI: GATE_UNIT=1 — faqat serversiz testlar (port ochilmaydi)
[ -z "$GATE_UNIT" ] || { [ "$bad" = 0 ] && echo "✅ Serversiz testlar o'tdi."; exit $bad; }

up() { for i in $(seq 1 60); do curl -s -o /dev/null "$1" && return 0; sleep 1; done; return 1; }
# Port band bo'lsa — begona worker (boshqa sessiya darvozasi yoki qoldiq): unga tegmaymiz, keyingi bo'sh juftni olamiz (8847/9289, 8857/9299, ...)
port() { { lsof -ti tcp:$GP -sTCP:LISTEN; lsof -ti tcp:$GI -sTCP:LISTEN; } 2>/dev/null | sort -u; }   # GI — inspektor porti: u band bo'lsa ham worker ko'tarilmaydi
for GP in ${GATE_PORT:-8847 8857 8867 8877}; do GI=$((GP + 442)); MP=$((GP - 18)); [ -z "$(port)" ] && break; done
[ -z "$(port)" ] || { echo "❌ $GP yoki $GI-port band (pid $(port | tr '\n' ' ')) — boshqa darvozalar tugashini kuting"; exit 1; }
GD=.wrangler/gate-$GP; rm -rf "$GD"   # 16.11: har yurish toza bazadan — aks holda bir soat ichidagi 2-yurishda wres: cheklovi (200/soat) to'lib, 21-qaror testi yiqiladi
FOK=$(sed -n "s/.*FO_KEY = '\(.*\)'.*/\1/p" src/fo_key.mjs); wrangler r2 object put "doyse-video/data/$FOK" --file data/fanoyin.json --local --persist-to "$GD" > /dev/null 2>&1 || { echo "❌ FO (data/fanoyin.json) lokal R2 ga qo'yilmadi"; exit 1; }   # 19.11: XOH/KH/FH o'yin kontenti R2 dan (src/fo.mjs)
BZK=$(sed -n "s/.*BAZA_KEY = '\(.*\)'.*/\1/p" src/baza_key.mjs); wrangler r2 object put "doyse-video/data/$BZK" --file data/baza.json --local --persist-to "$GD" > /dev/null 2>&1 || { echo "❌ BAZA (data/baza.json) lokal R2 ga qo'yilmadi"; exit 1; }   # 17.12: yangi savol bazasi (src/baza.mjs)
M=""; curl -s -o /dev/null http://127.0.0.1:$MP/ || { PORT=$MP node test/aplus_mock.mjs > test/_gate_mock.log 2>&1 & M=$!; }
wrangler dev --local --test-scheduled --persist-to "$GD" --var MUTE:1 --var JONLI_MEHMON:1 --var TG_SECRET:loctest --var APLUS_URL:http://127.0.0.1:$MP --var APLUS_SSO_SECRET:lokal-sinov-kaliti-0123456789abcdef0123 --var AI_ON:1 --var AI_MOCK:1 --var BOT_TOKEN:123456:lokal-sinov --var BOT_USERNAME:doyse_uz_bot --var TG_API:http://127.0.0.1:9 --var ADM_DEV:1 --var DEV_ROLES:1 --var SAYT_ADMINS:9103,3 --var APP_URL:http://localhost:8828 --port $GP --inspector-port $GI > test/_gate_worker.log 2>&1 &
W=$!
# kill $W faqat o'ramni o'ldiradi: wrangler'ning asl node jarayoni yetim qolib, workerd'ni qayta-qayta ko'taradi — nomi bo'yicha ham to'xtatamiz
stop() { kill $W $M 2>/dev/null; pkill -f "persist-to $GD.*--port $GP " 2>/dev/null; sleep 1; kill -9 $(port) 2>/dev/null; }   # $(port): wrangler o'lganda workerd bolasi yetim qolib, portni ushlab turardi
if up http://127.0.0.1:$GP/; then
  curl -s -o /dev/null -X POST -d '{"a":"init"}' http://127.0.0.1:$GP/api   # D1 fayli yaratilsin
  DB=$(ls "$GD"/v3/d1/miniflare-D1DatabaseObject/*.sqlite 2>/dev/null | grep -v metadata | head -1)
  if [ -z "$DB" ]; then bad=1; echo "== sayt e2e: YIQILDI (lokal baza topilmadi)"; else
    if ! sqlite3 "$DB" "select 1 from kv limit 1" > /dev/null 2>&1; then
      sqlite3 "$DB" < schema.sql
      for m in migrate_v9.sql migrate_v10.sql migrate_v10b.sql migrate_v11.sql migrate_v12.sql migrate_v13.sql migrate_v20.sql migrate_v31.sql migrate_v34_tgmsg.sql migrate_v35_audit.sql; do sqlite3 "$DB" < "$m" 2>/dev/null; done
    fi
    # 18.11 (optimizatsiya 0-bosqich): vizual darvoza — har sahifa × rol surati bazaviy surat bilan (apps/web/test/vizual).
    # Bazaviy suratlar gitda emas (hajm), shu Mac'da: apps/web/test/vizual/suratlar. Yo'q bo'lsa yoki ko'rinish ataylab o'zgargan bo'lsa: VIZ_YANGILA=1
    if [ -z "$VIZ_YOQ" ]; then
      DB="$DB" W=http://127.0.0.1:$GP FAQAT_URUG=1 sh test/sayt_e2e.sh > /dev/null 2>&1   # 18.11: vizual — e2e dan OLDIN, faqat urug'langan bazada (e2e izlari har yurishda boshqacha)
      VD=../web/test/vizual
      if [ -z "$VIZ_YANGILA" ] && [ -z "$(ls "$VD/suratlar" 2>/dev/null)" ]; then bad=1; echo "== vizual: YIQILDI (bazaviy suratlar yo'q — VIZ_YANGILA=1 bilan bir marta yurgizing)"
      else VP=$((GP - 9)) W=http://127.0.0.1:$GP run "vizual" node "$VD/yurgiz.mjs" $VIZ_ARGS; fi   # VIZ_ARGS: masalan "--grep mehmon" (faqat bir rol bazasini yangilash)   # yurgiz.mjs: Playwright tugashda osilib qolsa ham natija qaytadi
    fi
    DB="$DB" W=http://127.0.0.1:$GP run "sayt e2e" sh test/sayt_e2e.sh
  fi
else bad=1; echo "== sayt e2e: YIQILDI (worker $GP ko'tarilmadi)"; tail -20 test/_gate_worker.log; fi
stop
[ "$bad" = 0 ] && echo "✅ Darvoza o'tdi." || echo "❌ Darvoza yiqildi."
exit $bad
