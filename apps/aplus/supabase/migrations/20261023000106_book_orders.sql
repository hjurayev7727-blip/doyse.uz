-- Kitob buyurtmasi (23.10): Payme orqali kanal kitoblari. Buyurtma turi 'book' (qt | dha | ikki; rangli | oddiy | pdf).
-- Narx serverda (src/lib/book-catalog.ts) hisoblanadi va buyurtmada qotiriladi; Payme summani shu bilan solishtiradi.
-- PerformTransaction (kitob): faqat buyurtma 'paid' — PDF yuborish / manzil so'rash serverda (book_order javobi orqali).
-- Fiskal chek: o'sha «Ta'lim xizmati» IKPU (foydalanuvchi qarori, 23.10).

alter table public.payme_orders
  alter column months drop not null,
  add column book_code text check (book_code in ('qt', 'dha', 'ikki')),
  add column book_variant text check (book_variant in ('rangli', 'oddiy', 'pdf')),
  add column ship_info text,
  add column notified_at timestamptz; -- to'lovdan keyingi qadam bajarildi (PDF yuborildi / manzil so'raldi): Payme takrorlasa ikki marta emas
alter table public.payme_orders drop constraint payme_orders_kind_check;
alter table public.payme_orders add constraint payme_orders_kind_check check (kind in ('plan', 'group', 'book'));
alter table public.payme_orders drop constraint payme_orders_kind_ref;
alter table public.payme_orders add constraint payme_orders_kind_ref check (
  (kind = 'plan' and plan_code is not null and months is not null)
  or (kind = 'group' and group_id is not null and option_code is not null and months is not null)
  or (kind = 'book' and book_code is not null and book_variant is not null));

create or replace function public.create_payme_book_order(p_user uuid, p_book text, p_variant text, p_amount int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  c text;
  abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if p_amount < 1000 then return jsonb_build_object('ok', false, 'reason', 'amount'); end if;
  select o.code into c from payme_orders o
  where o.user_id = p_user and o.kind = 'book' and o.book_code = p_book and o.book_variant = p_variant
    and o.status = 'new' and o.amount_uzs = p_amount and o.created_at > now() - interval '12 hours'
    and not exists (select 1 from payme_transactions t where t.order_code = o.code)
  order by o.created_at desc limit 1;
  if c is null then
    loop
      c := 'A' || (select string_agg(substr(abc, 1 + floor(random() * length(abc))::int, 1), '') from generate_series(1, 9));
      exit when not exists (select 1 from payme_orders where code = c);
    end loop;
    insert into payme_orders (code, user_id, kind, book_code, book_variant, amount_uzs) values (c, p_user, 'book', p_book, p_variant, p_amount);
  end if;
  return jsonb_build_object('ok', true, 'code', c, 'amount_uzs', p_amount);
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
  -- Guruh va kitob buyurtmasini bajarish (faol, muddati o'tmagan tranzaksiya) — shu yerda; qolgan hamma holat — asosiy funksiyada
  if p_method = 'PerformTransaction' then
    select * into t from payme_transactions where id = tx_id for update;
    if found and t.state = 1 and ts - t.payme_time <= timeout then
      select * into o from payme_orders where code = t.order_code for update;
      if o.kind = 'book' then
        update payme_orders set status = 'paid' where code = o.code;
        update payme_transactions set state = 2, perform_time = ts where id = t.id;
        return jsonb_build_object('result', jsonb_build_object('transaction', t.id, 'perform_time', ts, 'state', 2), 'book_order', o.code);
      end if;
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

revoke all on function public.payme_rpc(text, jsonb), public.create_payme_book_order(uuid, text, text, int) from public, anon, authenticated;
grant execute on function public.payme_rpc(text, jsonb), public.create_payme_book_order(uuid, text, text, int) to service_role;
