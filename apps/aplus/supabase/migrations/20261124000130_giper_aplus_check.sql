-- GIPER (24.11.2026, APL-0008): @sultonjuraev_bot A+ talabasini Telegram ID bo'yicha tekshiradi.
-- Javob faqat hukm (ism, to'lov summasi yo'q), shuning uchun anon ga ochiq:
--   'ok'     — A+ Telegram guruhida a'zo VA platformada to'lovi amalda (paid_until >= hozir)
--   'review' — faqat bittasi bor (guruhda, lekin profil bog'lanmagan/to'lov yo'q yoki aksincha) — egasi hal qiladi
--   'no'     — hech qaysi A+ guruhida topilmadi
-- Guruhlar: arxivlanmagan va Premium beradigan (Faqat A+ 1-GROUP, MAGIC, SUPER, LEADER) + eski A+ kurs guruhi.
create or replace function public.sj_giper_aplus(p_tg bigint)
returns text
language sql stable security definer set search_path = public as $$
  with g as (
    select id, tg_chat_id from groups where archived_at is null and grants_premium and tg_chat_id is not null
  ),
  chats as (
    select tg_chat_id as chat_id from g union select -5597674331 union select -1005597674331
  ),
  in_tg as (
    select exists (select 1 from tg_group_members t join chats c on c.chat_id = t.chat_id
                   where t.tg_user_id = p_tg and t.status in ('member', 'admin')) as v
  ),
  paid as (
    select exists (select 1 from group_members m join g on g.id = m.group_id join profiles p on p.id = m.user_id
                   where p.telegram_id = p_tg and m.paid_until >= now()) as v
  )
  select case when in_tg.v and paid.v then 'ok' when in_tg.v or paid.v then 'review' else 'no' end
  from in_tg, paid;
$$;
revoke all on function public.sj_giper_aplus(bigint) from public;
grant execute on function public.sj_giper_aplus(bigint) to anon, authenticated, service_role;
