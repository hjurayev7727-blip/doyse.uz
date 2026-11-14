-- DOYSE 16-poll (7–8): doyse.uz «Abituriyent» bo'limi uchun auth.uid() ga bog'liq RPC larning server-server o'ramalari.
-- Faqat service_role (A+ /api/doyse, DOYSE_SSO_SECRET bilan) chaqiradi. Ichida JWT claim tranzaksiya doirasida (is_local = true) qo'yiladi,
-- shuning uchun asl funksiyalar o'zgarmaydi va boshqa so'rovlarga ta'sir qilmaydi.

create or replace function public.doyse_as(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user is null then raise exception 'user'; end if;
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
end $$;

create or replace function public.doyse_topic_progress(p_user uuid)
returns table (topic_id int, answered bigint, correct bigint)
language plpgsql security definer set search_path = public as $$
begin perform public.doyse_as(p_user); return query select * from public.my_topic_progress(); end $$;

create or replace function public.doyse_review_due(p_user uuid) returns int
language plpgsql security definer set search_path = public as $$
begin perform public.doyse_as(p_user); return public.my_review_due(); end $$;

create or replace function public.doyse_leaderboard(p_user uuid, p_period text)
returns table(rank integer, name text, region text, answered integer, accuracy numeric, score numeric, is_me boolean, is_premium boolean)
language plpgsql security definer set search_path = public as $$
begin perform public.doyse_as(p_user); return query select * from public.leaderboard(p_period, null, 50); end $$;

create or replace function public.doyse_league(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin perform public.doyse_as(p_user); return public.my_league(); end $$;

revoke all on function public.doyse_as(uuid) from public, anon, authenticated;
revoke all on function public.doyse_topic_progress(uuid) from public, anon, authenticated;
revoke all on function public.doyse_review_due(uuid) from public, anon, authenticated;
revoke all on function public.doyse_leaderboard(uuid, text) from public, anon, authenticated;
revoke all on function public.doyse_league(uuid) from public, anon, authenticated;
grant execute on function public.doyse_topic_progress(uuid), public.doyse_review_due(uuid), public.doyse_leaderboard(uuid, text), public.doyse_league(uuid) to service_role;
