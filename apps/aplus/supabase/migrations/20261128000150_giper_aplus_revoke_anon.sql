-- 28.11.2026 xavfsizlik auditi (DOY-0030, egasi pollda tanladi): sj_giper_aplus anon/authenticated ga ochiq edi —
-- istalgan Telegram ID bo'yicha A+ guruh a'zoligi va to'lov holatini (ok/review/no) tashqaridan bilish mumkin edi.
-- Endi faqat service_role. QO'LLASHDAN OLDIN: SULTONJURAEV.UZ/sayt/api/_giper.js dagi BOT_DB_KEY maxfiy (sb_secret_…)
-- kalit ekanini tasdiqlang — publishable kalit bo'lsa, GIPER boti har talabani «review» ga yuboradi.
revoke execute on function public.sj_giper_aplus(bigint) from anon, authenticated;
grant execute on function public.sj_giper_aplus(bigint) to service_role;
