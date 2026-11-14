-- Bot tahlili bo'yicha tuzatishlar (docs/MARKETING.md, 2026-10-01):
-- 1) Telegram orqali kirganlar botdan xabar oladi (vidjet "write" ruxsatini so'raydi; bloklaganlar cron'da o'chadi).
-- 2) Chegirma muddati: plans.sale_until o'tgach narx asosiy narxga (list_price_uzs) qaytadi.
-- 3) Vaqti tugab tashlab ketilgan sinov imtihonlari — cron yakunlaydi va natijani botga yuboradi.
-- 4) Yangi foydalanuvchiga /start'da bitta namuna savol (Telegram quiz).

-- 1) Shu kungacha Telegram orqali kirgan, lekin /start bosmagan foydalanuvchilar
update public.profiles set bot_enabled = true where telegram_id is not null and not bot_enabled;

-- 2) Chegirma muddati
alter table public.plans add column sale_until timestamptz;
comment on column public.plans.sale_until is 'Chegirma tugash vaqti: o''tgach price_uzs := list_price_uzs (end_expired_sales)';
update public.plans set sale_until = '2026-10-04 23:59:59+05'
where code in ('oy1', 'oy3') and list_price_uzs is not null and list_price_uzs > price_uzs;

create or replace function public.end_expired_sales() returns int
language sql volatile security definer set search_path = public as $$
  with u as (
    update plans set price_uzs = list_price_uzs, sale_until = null
    where sale_until is not null and sale_until <= now() and list_price_uzs is not null
    returning 1
  )
  select count(*)::int from u;
$$;

-- 3) Referal "+3 kun" faqat haqiqatan ishlangan sinov uchun (kamida 10 ta javob) — avtomatik yakunlangan bo'sh sinov hisoblanmaydi
create or replace function public.referral_on_mock() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r uuid;
begin
  if new.mode <> 'mock' or new.finished_at is null or old.finished_at is not null then return new; end if;
  if (select count(*) from attempt_answers where attempt_id = new.id) < 10 then return new; end if;
  r := referrer_of(new.user_id);
  if r is null then return new; end if;
  insert into referral_rewards (referrer, referee, kind, days) values (r, new.user_id, 'mock', 3)
  on conflict do nothing;
  if found then perform add_premium_days(r, 3, 'referral'); end if;
  return new;
end $$;

create or replace function public.expired_mocks(p_limit int default 100) returns table (attempt_id uuid, user_id uuid, answers int)
language sql stable security definer set search_path = public as $$
  select a.id, a.user_id, (select count(*)::int from attempt_answers aa where aa.attempt_id = a.id)
  from attempts a
  where a.mode = 'mock' and a.finished_at is null and a.deadline_at < now() and a.deadline_at > now() - interval '14 days'
  order by a.deadline_at
  limit p_limit;
$$;

-- 4) Telegram quiz'ga sig'adigan tasodifiy savol (savol ≤ 300, variant ≤ 100, izoh ≤ 200 belgi)
create or replace function public.bot_sample_question() returns jsonb
language sql volatile security definer set search_path = public as $$
  select jsonb_build_object('stem', q.stem, 'options', q.payload -> 'options', 'correct', (q.answer ->> 'index')::int,
    'explanation', left(coalesce(q.explanation, ''), 200))
  from questions q
  where q.status = 'published' and q.type = 'single' and q.context is null
    and length(q.stem) <= 280
    and jsonb_array_length(q.payload -> 'options') between 2 and 10
    and (q.answer ->> 'index') is not null
    and not exists (select 1 from jsonb_array_elements_text(q.payload -> 'options') o where length(o) > 100)
  order by random()
  limit 1;
$$;

revoke all on function public.end_expired_sales(), public.expired_mocks(int), public.bot_sample_question() from public, anon, authenticated;
grant execute on function public.end_expired_sales(), public.expired_mocks(int), public.bot_sample_question() to service_role;
