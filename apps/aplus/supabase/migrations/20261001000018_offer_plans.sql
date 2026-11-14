-- Maxsus (chegirmali) tariflar: faqat ma'lum musobaqa ishtirokchilari / guruh a'zolariga, muddat tugaguncha ko'rinadi va sotiladi.
alter table public.plans
  add column offer_until timestamptz,
  add column offer_contest bigint references public.contests (id) on delete set null,
  add column offer_group bigint references public.groups (id) on delete set null;

create or replace function public.plan_available(p_plan text, p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from plans pl
    where pl.code = p_plan and pl.is_active
      and (pl.offer_until is null or (
        now() < pl.offer_until and p_user is not null and (
          (pl.offer_contest is not null and exists (select 1 from contest_entries e where e.contest_id = pl.offer_contest and e.user_id = p_user))
          or (pl.offer_group is not null and exists (select 1 from group_members m where m.group_id = pl.offer_group and m.user_id = p_user))
        )))
  );
$$;
revoke all on function public.plan_available(text, uuid) from public, anon;
grant execute on function public.plan_available(text, uuid) to authenticated, service_role;

drop policy plans_read on public.plans;
create policy plans_read on public.plans for select using (is_active and (offer_until is null or public.plan_available(code, auth.uid())));

create or replace function public.create_manual_payment(p_user uuid, p_plan text, p_receipt text, p_sha256 text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pl plans%rowtype;
  new_id bigint;
begin
  select * into pl from plans where code = p_plan and is_active;
  if not found or not public.plan_available(p_plan, p_user) then return jsonb_build_object('ok', false, 'reason', 'plan'); end if;
  if exists (select 1 from payments where user_id = p_user and status = 'pending' and provider = 'manual') then
    return jsonb_build_object('ok', false, 'reason', 'pending');
  end if;
  if exists (select 1 from payments where receipt_sha256 = p_sha256 and status in ('pending', 'paid')) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate_receipt');
  end if;
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, plan_code, receipt_sha256)
  values (p_user, 'manual', pl.price_uzs, pl.months, 'pending', p_receipt, pl.code, p_sha256)
  returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;

create or replace function public.create_payme_order(p_user uuid, p_plan text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pl plans%rowtype;
  c text;
  abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  select * into pl from plans where code = p_plan and is_active;
  if not found or not public.plan_available(p_plan, p_user) then return jsonb_build_object('ok', false, 'reason', 'plan'); end if;
  select o.code into c from payme_orders o
  where o.user_id = p_user and o.plan_code = pl.code and o.status = 'new' and o.amount_uzs = pl.price_uzs
    and o.created_at > now() - interval '12 hours'
    and not exists (select 1 from payme_transactions t where t.order_code = o.code)
  order by o.created_at desc limit 1;
  if c is null then
    loop
      c := 'A' || (select string_agg(substr(abc, 1 + floor(random() * length(abc))::int, 1), '') from generate_series(1, 9));
      exit when not exists (select 1 from payme_orders where code = c);
    end loop;
    insert into payme_orders (code, user_id, plan_code, months, amount_uzs) values (c, p_user, pl.code, pl.months, pl.price_uzs);
  end if;
  return jsonb_build_object('ok', true, 'code', c, 'amount_uzs', pl.price_uzs);
end $$;
