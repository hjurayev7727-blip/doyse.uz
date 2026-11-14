-- Payme — Dars (guruh) to'lovi ham. Buyurtma turi: 'plan' (Premium, eski) yoki 'group' (guruh darsi).
-- Narx Stars'dagi kabi hisoblanadi (chegirma + Premium qoldig'i) va buyurtmada qotiriladi.
-- PerformTransaction (guruh): record_stars_payment dagi guruh qismi — so'rov 'joined', a'zolik +N oy, Premium, kredit.
-- Bekor qilinsa (to'langandan keyin): payme_rpc_core to'lov/obunani qaytaradi, bu qobiq a'zolik muddatini ham qisqartiradi.

alter table public.payme_orders
  alter column plan_code drop not null,
  add column kind text not null default 'plan' check (kind in ('plan', 'group')),
  add column group_id bigint references public.groups (id) on delete set null,
  add column option_code text,
  add column credit_uzs int not null default 0,
  add column promo_code text;
alter table public.payme_orders add constraint payme_orders_kind_ref check (
  (kind = 'plan' and plan_code is not null) or (kind = 'group' and group_id is not null and option_code is not null));

create or replace function public.create_payme_group_order(p_user uuid, p_group bigint, p_option text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  opt jsonb;
  amount int;
  credit int;
  c text;
  abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if not exists (select 1 from groups where id = p_group) then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
  opt := public.group_option(p_group, p_option);
  if opt is null then return jsonb_build_object('ok', false, 'reason', 'option'); end if;
  amount := public.discounted(p_user, (opt ->> 'price_uzs')::int, 'dars');
  credit := least(public.premium_credit(p_user), amount);
  amount := amount - credit;
  if amount < 1000 then return jsonb_build_object('ok', false, 'reason', 'amount'); end if;

  select o.code into c from payme_orders o
  where o.user_id = p_user and o.kind = 'group' and o.group_id = p_group and o.option_code = p_option
    and o.status = 'new' and o.amount_uzs = amount and o.created_at > now() - interval '12 hours'
    and not exists (select 1 from payme_transactions t where t.order_code = o.code)
  order by o.created_at desc limit 1;

  if c is null then
    loop
      c := 'A' || (select string_agg(substr(abc, 1 + floor(random() * length(abc))::int, 1), '') from generate_series(1, 9));
      exit when not exists (select 1 from payme_orders where code = c);
    end loop;
    insert into payme_orders (code, user_id, kind, group_id, option_code, months, amount_uzs, credit_uzs, promo_code)
    values (c, p_user, 'group', p_group, p_option, (opt ->> 'months')::int, amount, credit, public.discount_code_for(p_user, 'dars'));
  end if;
  return jsonb_build_object('ok', true, 'code', c, 'amount_uzs', amount);
end $$;

create or replace function public.payme_rpc(p_method text, p_params jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  timeout constant bigint := 12 * 3600 * 1000;
  ts bigint := payme_now();
  tx_id text := p_params ->> 'id';
  r jsonb;
  o payme_orders%rowtype;
  t payme_transactions%rowtype;
  p_name text;
  p_phone text;
  req_id bigint;
  pay_id bigint;
  base timestamptz;
begin
  -- Guruh buyurtmasini bajarish (faol, muddati o'tmagan tranzaksiya) — shu yerda; qolgan hamma holat — asosiy funksiyada
  if p_method = 'PerformTransaction' then
    select * into t from payme_transactions where id = tx_id for update;
    if found and t.state = 1 and ts - t.payme_time <= timeout then
      select * into o from payme_orders where code = t.order_code for update;
      if o.kind = 'group' then
        select coalesce(nullif(full_name, ''), 'Payme'), coalesce(phone, '+0000000') into p_name, p_phone from profiles where id = o.user_id;
        insert into group_requests (user_id, group_id, full_name, phone, option_code, status, decided_at)
        values (o.user_id, o.group_id, left(p_name, 120), left(p_phone, 20), o.option_code, 'joined', now())
        returning id into req_id;
        insert into payments (user_id, provider, amount_uzs, months, status, external_id, group_request_id, paid_at, promo_code, credit_uzs)
        values (o.user_id, 'payme', o.amount_uzs, o.months, 'paid', t.id, req_id, now(), o.promo_code, nullif(o.credit_uzs, 0))
        returning id into pay_id;
        update profiles set discount_code = null, discount_pct = null, discount_scope = null, discount_until = null
         where id = o.user_id and o.promo_code is not null and discount_code = o.promo_code;
        update group_requests set payment_id = pay_id where id = req_id;
        insert into group_members (group_id, user_id, paid_until) values (o.group_id, o.user_id, now() + make_interval(months => o.months))
        on conflict (group_id, user_id) do update
          set paid_until = greatest(now(), coalesce(group_members.paid_until, now())) + make_interval(months => o.months), expiry_notified_at = null;
        if o.credit_uzs > 0 then perform public.consume_premium_credit(o.user_id); end if;
        select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = o.user_id;
        insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
        values (o.user_id, 'guruh', base, base + make_interval(months => o.months), 'payment', pay_id);
        update payme_orders set status = 'paid', payment_id = pay_id where code = o.code;
        update payme_transactions set state = 2, perform_time = ts where id = t.id;
        return jsonb_build_object('result', jsonb_build_object('transaction', t.id, 'perform_time', ts, 'state', 2), 'group_payment_id', pay_id);
      end if;
    end if;
  end if;

  r := payme_rpc_core(p_method, p_params);

  -- To'langan guruh to'lovi bekor qilindi: a'zolik muddati ham qaytariladi
  if p_method = 'CancelTransaction' and (r -> 'result' ->> 'state') = '-2' then
    select o2.* into o from payme_orders o2 join payme_transactions t2 on t2.order_code = o2.code where t2.id = tx_id;
    if o.kind = 'group' and o.status = 'refunded' then
      update group_members set paid_until = paid_until - make_interval(months => o.months)
       where group_id = o.group_id and user_id = o.user_id and paid_until is not null;
    end if;
  end if;

  if p_method <> 'CheckPerformTransaction' or not (r ? 'result') then return r; end if;
  return jsonb_build_object('result', (r -> 'result') || jsonb_build_object('detail', jsonb_build_object(
    'receipt_type', 0,
    'items', jsonb_build_array(jsonb_build_object(
      'title', 'Ta''lim xizmati',
      'price', (select amount_uzs from payme_orders where code = p_params -> 'account' ->> 'order_id')::bigint * 100,
      'count', 1,
      'code', '10899001001000000',
      'package_code', '1236092',
      'vat_percent', 0
    ))
  )));
end $$;

revoke all on function public.payme_rpc(text, jsonb), public.create_payme_group_order(uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.payme_rpc(text, jsonb), public.create_payme_group_order(uuid, bigint, text) to service_role;
