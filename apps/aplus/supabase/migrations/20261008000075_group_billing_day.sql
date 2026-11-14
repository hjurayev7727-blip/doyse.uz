-- Guruh to'lov kuni (08.10): guruhda billing_day bo'lsa, to'lov muddati qat'iy sanaga qo'yiladi (keyingi «N-sana»);
-- tarifda "until" (YYYY-MM-DD) bo'lsa — aynan shu sanagacha. Ikkalasi bo'lmasa — avvalgidek: hozir/joriy muddatdan + oylar.
-- Sana — Toshkent vaqti bilan kun oxiri (23:59:59).

alter table public.groups add column if not exists billing_day smallint check (billing_day between 1 and 28);

create or replace function public.group_next_due(p_group bigint, p_code text, p_current timestamptz, p_months int)
returns timestamptz
language plpgsql stable security definer set search_path = public as $$
declare
  bd smallint;
  until_s text;
  d date;
  c date;
begin
  until_s := public.group_option(p_group, p_code) ->> 'until';
  if until_s ~ '^\d{4}-\d{2}-\d{2}$' then
    return (until_s::date + time '23:59:59') at time zone 'Asia/Tashkent';
  end if;
  select billing_day into bd from groups where id = p_group;
  if bd is null then
    return greatest(now(), coalesce(p_current, now())) + make_interval(months => greatest(p_months, 1));
  end if;
  d := (greatest(now(), coalesce(p_current, now())) at time zone 'Asia/Tashkent')::date;
  c := make_date(extract(year from d)::int, extract(month from d)::int, bd);
  if c <= d then c := (c + interval '1 month')::date; end if;
  c := (c + make_interval(months => greatest(p_months, 1) - 1))::date;
  return (c + time '23:59:59') at time zone 'Asia/Tashkent';
end $$;
revoke all on function public.group_next_due(bigint, text, timestamptz, int) from public, anon, authenticated;

-- Yangi a'zo: guruhda to'lov kuni bo'lsa — oxirgi to'lov sanasi (shu kundan to'lov kutiladi), aks holda qo'shilgan kundan +1 oy
create or replace function public.group_member_default_due() returns trigger
language plpgsql as $$
declare
  bd smallint;
  d date;
  c date;
begin
  if new.paid_until is null then
    select billing_day into bd from public.groups where id = new.group_id;
    if bd is null then
      new.paid_until := coalesce(new.joined_at, now()) + interval '1 month';
    else
      d := (coalesce(new.joined_at, now()) at time zone 'Asia/Tashkent')::date;
      c := make_date(extract(year from d)::int, extract(month from d)::int, bd);
      if c > d then c := (c - interval '1 month')::date; end if;
      new.paid_until := (c + time '23:59:59') at time zone 'Asia/Tashkent';
    end if;
  end if;
  return new;
end $$;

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
  credit int := 0;
begin
  select id into existing from payments where provider = 'stars' and external_id = p_charge;
  if existing is not null then return jsonb_build_object('ok', true, 'already', true, 'payment_id', existing); end if;

  if p_kind = 'group' then
    if not exists (select 1 from groups where id = p_group) then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
    opt := public.group_option(p_group, p_ref);
    if opt is null then return jsonb_build_object('ok', false, 'reason', 'option'); end if;
    amount := public.discounted(p_user, (opt ->> 'price_uzs')::int, 'dars');
    credit := least(public.premium_credit(p_user), amount);
    amount := amount - credit;
    months := (opt ->> 'months')::int;
    select coalesce(nullif(full_name, ''), 'Stars'), coalesce(phone, '+0000000') into p_name, p_phone from profiles where id = p_user;
    insert into group_requests (user_id, group_id, full_name, phone, option_code, status, decided_at)
    values (p_user, p_group, left(p_name, 120), left(p_phone, 20), p_ref, 'joined', now())
    returning id into req_id;
  elsif p_kind = 'plan' then
    select * into pl from plans where code = p_ref;
    if not found then return jsonb_build_object('ok', false, 'reason', 'plan'); end if;
    amount := public.discounted(p_user, pl.price_uzs, 'premium');
    months := pl.months;
    plan_code := pl.code;
  else
    return jsonb_build_object('ok', false, 'reason', 'kind');
  end if;

  insert into payments (user_id, provider, amount_uzs, months, status, external_id, plan_code, group_request_id, paid_at, promo_code, credit_uzs)
  values (p_user, 'stars', amount, months, 'paid', p_charge, plan_code, req_id, now(), public.discount_code_for(p_user, case when p_kind = 'group' then 'dars' else 'premium' end), nullif(credit, 0))
  returning id into pay_id;
  -- Chegirma bir martalik: ishlatildi
  update profiles set discount_code = null, discount_pct = null, discount_scope = null, discount_until = null
   where id = p_user and discount_code is not null and discount_code = (select promo_code from payments where id = pay_id);
  if req_id is not null then
    update group_requests set payment_id = pay_id where id = req_id;
    insert into group_members (group_id, user_id, paid_until) values (p_group, p_user, public.group_next_due(p_group, p_ref, null, months))
    on conflict (group_id, user_id) do update
      set paid_until = public.group_next_due(p_group, p_ref, group_members.paid_until, months), expiry_notified_at = null;
  end if;

  if credit > 0 then perform public.consume_premium_credit(p_user); end if;
  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p_user;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
  values (p_user, coalesce(plan_code, 'guruh'), base, base + make_interval(months => months), 'payment', pay_id);

  return jsonb_build_object('ok', true, 'already', false, 'payment_id', pay_id, 'request_id', req_id, 'stars', p_stars);
end $$;

create or replace function public.approve_payment(p_admin uuid, p_payment bigint)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p payments%rowtype;
  base timestamptz;
  gid bigint;
  opt_code text;
begin
  select * into p from payments where id = p_payment for update;
  if not (public.has_perm(p_admin, 'payments')
          or (p.group_request_id is not null and exists (
                select 1 from group_requests r join groups g on g.id = r.group_id
                where r.id = p.group_request_id and g.teacher_id = p_admin))) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if p.id is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if p.status = 'paid' then return jsonb_build_object('ok', true, 'already', true); end if;
  if p.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', 'status'); end if;

  -- Dars to'lovida Premium qoldig'i hisobga olingan bo'lsa — o'sha Premium shu yerda yakunlanadi (guruh Premium'i davom etadi)
  if p.group_request_id is not null and coalesce(p.credit_uzs, 0) > 0 then perform public.consume_premium_credit(p.user_id); end if;
  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p.user_id;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
  values (p.user_id, coalesce(p.plan_code, case when p.group_request_id is not null then 'guruh' else 'premium' end), base, base + make_interval(months => p.months), 'payment', p.id);

  update payments set status = 'paid', paid_at = now(), reviewed_by = p_admin where id = p_payment;
  -- Chegirma bir martalik: to'lov tasdiqlangach o'chadi
  if p.promo_code is not null then
    update profiles set discount_code = null, discount_pct = null, discount_scope = null, discount_until = null
     where id = p.user_id and discount_code = p.promo_code;
  end if;

  if p.group_request_id is not null then
    update group_requests set status = 'joined', decided_at = now() where id = p.group_request_id returning group_id, option_code into gid, opt_code;
    if gid is not null then
      insert into group_members (group_id, user_id, paid_until) values (gid, p.user_id, public.group_next_due(gid, opt_code, null, p.months))
      on conflict (group_id, user_id) do update
        set paid_until = public.group_next_due(gid, opt_code, group_members.paid_until, p.months),
            expiry_notified_at = null;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'already', false, 'ends_at', base + make_interval(months => p.months), 'group_id', gid);
end $$;
