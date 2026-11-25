#!/bin/sh
# 25.11 (egasi): main ga tushgan har commit o'zi GitHub'ga push bo'ladi → .github/workflows/deploy.yml prodga chiqaradi.
# git hook sifatida ulanadi (post-commit, post-merge): sh scripts/avto-push.sh o'rnat
# Boshqa branchlarda hech narsa qilmaydi. Push yiqilsa commit saqlanib qoladi — keyingi commitda yoki qo'lda: git push origin main
if [ "$1" = "o'rnat" ]; then
  H="$(git rev-parse --git-common-dir)/hooks"
  for h in post-commit post-merge; do
    printf '#!/bin/sh\nexec sh "$(git rev-parse --show-toplevel)/scripts/avto-push.sh"\n' > "$H/$h" && chmod +x "$H/$h" || { echo "❌ $H/$h yozilmadi"; exit 1; }
  done
  echo "✅ Ulandi: main ga commit → avtomatik push → prod"; exit 0
fi
[ "$(git symbolic-ref --short -q HEAD)" = main ] || exit 0
[ -z "$AVTO_PUSH_YOQ" ] || exit 0   # bir martalik o'chirish: AVTO_PUSH_YOQ=1 git commit ...
echo "↗ avto-push: main → GitHub (prod deploy boshlanadi)"
git push -q origin main || echo "⚠️  avto-push yiqildi — commit lokal saqlandi. Qo'lda: git push origin main"
