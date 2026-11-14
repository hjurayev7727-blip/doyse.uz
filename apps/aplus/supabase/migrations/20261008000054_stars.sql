-- Telegram Stars to'lovi (darhol avtomatik) va telefonni profilda saqlash
alter type public.payment_provider add value if not exists 'stars';

alter table public.profiles add column if not exists phone text check (phone is null or length(phone) between 7 and 20);

-- Stars to'lovi muvaffaqiyatli bo'lganda (bot webhook'idan): to'lov "paid", Premium muddati,
-- guruh tarifi bo'lsa — so'rov "joined" va guruhga a'zo. Bir xil charge_id qayta kelsa — takrorlanmaydi.
create or replace function public.record_stars_payment(
  p_user uuid, p_kind text, p_ref text, p_group bigint, p_charge text, p_stars int
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  existing bigint;
  opt jsonb;
  pl plans%rowtype;
  amount int;
  months int;
  plan_code text;
  req_id bigint;
  pay_id bigint;
  base timestamptz;
  p_name text;
  p_phone text;
begin
  select id into existing from payments where provider = 'stars' and external_id = p_charge;
  if existing is not null then return jsonb_build_object('ok', true, 'already', true, 'payment_id', existing); end if;

  if p_kind = 'group' then
    select o into opt from app_settings s, jsonb_array_elements(s.value -> 'options') o
     where s.key = 'group_course' and o ->> 'code' = p_ref;
    if opt is null then return jsonb_build_object('ok', false, 'reason', 'option'); end if;
    if not exists (select 1 from groups where id = p_group) then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
    amount := (opt ->> 'price_uzs')::int;
    months := (opt ->> 'months')::int;
    select coalesce(nullif(full_name, ''), 'Stars'), coalesce(phone, '+0000000') into p_name, p_phone from profiles where id = p_user;
    insert into group_requests (user_id, group_id, full_name, phone, option_code, status, decided_at)
    values (p_user, p_group, left(p_name, 120), left(p_phone, 20), p_ref, 'joined', now())
    returning id into req_id;
  elsif p_kind = 'plan' then
    select * into pl from plans where code = p_ref;
    if not found then return jsonb_build_object('ok', false, 'reason', 'plan'); end if;
    amount := pl.price_uzs;
    months := pl.months;
    plan_code := pl.code;
  else
    return jsonb_build_object('ok', false, 'reason', 'kind');
  end if;

  insert into payments (user_id, provider, amount_uzs, months, status, external_id, plan_code, group_request_id, paid_at)
  values (p_user, 'stars', amount, months, 'paid', p_charge, plan_code, req_id, now())
  returning id into pay_id;
  if req_id is not null then
    update group_requests set payment_id = pay_id where id = req_id;
    insert into group_members (group_id, user_id) values (p_group, p_user) on conflict do nothing;
  end if;

  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p_user;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source)
  values (p_user, coalesce(plan_code, 'guruh'), base, base + make_interval(months => months), 'payment');

  return jsonb_build_object('ok', true, 'already', false, 'payment_id', pay_id, 'request_id', req_id, 'stars', p_stars);
end $$;
revoke all on function public.record_stars_payment(uuid, text, text, bigint, text, int) from public, anon, authenticated;
grant execute on function public.record_stars_payment(uuid, text, text, bigint, text, int) to service_role;
