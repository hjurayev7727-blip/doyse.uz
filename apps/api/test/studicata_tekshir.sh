#!/bin/sh
# studicata branchi — prodga chiqishdan oldingi tekshiruv. Sandbox 127.0.0.1 ni bloklaydi — ilova terminalida yurgiziladi.
# Talab: Claude preview'da «doyse-studicata-worker» (8877) va «doyse-studicata-aplus-mock» (8829) ishlab tursin.
cd "$(dirname "$0")/.." || exit 1
echo "== Port talab qilmaydigan to'plamlar"
for t in payme_router payme_bot tezlik dhn_kick dhn_purge; do node "test/$t.test.mjs" 2>&1 | grep -v "trust settings" | tail -2; done
echo "== Sayt e2e (worker 8877)"
W=http://127.0.0.1:8877 sh test/sayt_e2e.sh 2>&1 | tail -20
echo "== Tugadi"
