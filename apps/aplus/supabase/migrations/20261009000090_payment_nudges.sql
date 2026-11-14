-- 09.10 qarori: tugallanmagan to'lov eslatmalari va faol chegirma sanog'i.
-- 1) Tarif tanlab / to'lovni boshlab (bot karta, sayt karta, Payme, Stars; Premium yoki Dars) to'lamaganlarga:
--    1 soatdan keyin eslatma, 24 soatdan keyin yana bitta — boshqa faol chegirmasi bo'lmasa, 24 soatlik shaxsiy −10% (QAYT10,
--    har kishiga bir marta; bir faol chegirma qoidasi — ustiga qo'shilmaydi). Har qadam bir marta; bloklanganlarga va
--    to'laganlarga yuborilmaydi. Eski «1 soatda chek eslatmasi» (bot_pay_reminded_at, eslatma cron'i) shu bilan birlashdi.
-- 2) Faol chegirma tugashiga 3 soat qolganda — bitta bot eslatmasi (har chegirma muddatiga bir marta).
-- Yuborish: /api/cron/tick (har daqiqa) → src/lib/payment-nudges.ts; jim soatlar (22:00–08:00) TS'da.
-- Idempotent: qayta ishga tushirilsa ham xato bermaydi.

alter table public.profiles
  add column if not exists checkout_at timestamptz,            -- oxirgi marta to'lovni boshlagan payt
  add column if not exists checkout_kind text,                 -- premium | dars
  add column if not exists checkout_ref text,                  -- premium: tarif kodi; dars: "<guruh>:<tarif>"
  add column if not exists checkout_via text,                  -- bot | card | payme | stars
  add column if not exists pay_nudge_1h_at timestamptz,        -- 1 soatlik eslatma yuborilgan payt
  add column if not exists pay_nudge_24h_at timestamptz,       -- 24 soatlik eslatma yuborilgan payt
  add column if not exists comeback_offer_at timestamptz,      -- QAYT10 berilgan payt (bir marta)
  add column if not exists discount_reminded_until timestamptz; -- «3 soat qoldi» eslatmasi qaysi muddat uchun yuborilgan

do $$ begin
  alter table public.profiles add constraint profiles_checkout_kind_check check (checkout_kind is null or checkout_kind in ('premium', 'dars'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.profiles add constraint profiles_checkout_via_check check (checkout_via is null or checkout_via in ('bot', 'card', 'payme', 'stars'));
exception when duplicate_object then null; end $$;

create index if not exists profiles_checkout_at_idx on public.profiles (checkout_at) where checkout_at is not null;
create index if not exists profiles_discount_until_idx on public.profiles (discount_until) where discount_code is not null;

-- Bot orqali tarif tanlab, hali chek yubormaganlar — yangi tizimga ko'chiriladi (eski eslatma yuborilgan bo'lsa — 1 soatlik qadam bajarilgan)
update public.profiles
   set checkout_at = bot_pay_at, checkout_kind = 'premium', checkout_ref = bot_pay_plan, checkout_via = 'bot',
       pay_nudge_1h_at = case when bot_pay_reminded_at >= bot_pay_at then bot_pay_reminded_at end
 where bot_pay_plan is not null and bot_pay_at is not null and checkout_at is null;

-- To'lov boshlandi (server chaqiradi: bot tarif tanlovi, Payme buyurtmasi, Stars havolasi, sayt/Dars «Qo'lda to'lov»)
create or replace function public.mark_checkout(p_user uuid, p_kind text, p_ref text, p_via text) returns void
language sql volatile security definer set search_path = public as $$
  update profiles set checkout_at = now(), checkout_kind = p_kind, checkout_ref = left(p_ref, 64), checkout_via = p_via
   where id = p_user and p_kind in ('premium', 'dars') and p_via in ('bot', 'card', 'payme', 'stars');
$$;

-- Boshlangan to'lov hali ochiqmi: keyin to'lov (kutilayotgan chek ham) yo'q, Dars bo'lsa — shu guruh a'zosi emas
create or replace function public.checkout_open(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p
     where p.id = p_user and p.checkout_at is not null
       and not exists (select 1 from payments y where y.user_id = p.id and y.status in ('pending', 'paid') and y.created_at >= p.checkout_at)
       and not (p.checkout_kind = 'dars' and exists (
             select 1 from group_members m where m.user_id = p.id and m.group_id::text = split_part(p.checkout_ref, ':', 1)))
  );
$$;

-- Eslatma kerak bo'lganlar: 1h — 1–24 soat oralig'ida; 24h — 24–72 soat oralig'ida (1h dan kamida 6 soat keyin).
-- Har qadam shu to'lov urinishi uchun bir marta; yangi urinish bo'lsa ham bir qadam 3 kunda ko'pi bilan bir marta.
create or replace function public.pay_nudge_due(p_limit int default 50)
returns table (user_id uuid, telegram_id bigint, full_name text, step text, kind text, ref text, via text, title text, price_uzs int, offer boolean)
language sql stable security definer set search_path = public as $$
  with c as (
    select p.*, case when p.checkout_at <= now() - interval '24 hours' then '24h' else '1h' end as st
      from profiles p
     where p.checkout_at is not null
       and p.checkout_at <= now() - interval '1 hour'
       and p.checkout_at > now() - interval '72 hours'
       and p.telegram_id is not null and p.bot_enabled and p.blocked_at is null and coalesce(p.fake_receipts, 0) = 0
       and public.checkout_open(p.id)
  )
  select c.id, c.telegram_id, c.full_name, c.st, c.checkout_kind, c.checkout_ref, c.checkout_via,
         case when c.checkout_kind = 'premium' then (select pl.title from plans pl where pl.code = c.checkout_ref)
              else (select g.name from groups g where g.id::text = split_part(c.checkout_ref, ':', 1)) end,
         case when c.checkout_kind = 'premium' then (select public.discounted(c.id, pl.price_uzs, 'premium') from plans pl where pl.code = c.checkout_ref) end,
         c.st = '24h' and c.comeback_offer_at is null and (c.discount_until is null or c.discount_until <= now() or c.discount_code is null)
    from c
   where (c.st = '1h'
          and (c.pay_nudge_1h_at is null or (c.pay_nudge_1h_at < c.checkout_at and c.pay_nudge_1h_at < now() - interval '3 days')))
      or (c.st = '24h'
          and (c.pay_nudge_24h_at is null or (c.pay_nudge_24h_at < c.checkout_at and c.pay_nudge_24h_at < now() - interval '3 days'))
          and (c.pay_nudge_1h_at is null or c.pay_nudge_1h_at < c.checkout_at or c.pay_nudge_1h_at <= now() - interval '6 hours'))
   order by c.checkout_at
   limit greatest(1, least(p_limit, 200));
$$;

-- Qadamni band qilish (atomar; ikki parallel cron bitta xabar yuboradi). 24h da: QAYT10 — boshqa faol chegirma bo'lmasa, bir marta.
create or replace function public.claim_pay_nudge(p_user uuid, p_step text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p profiles%rowtype;
  until timestamptz;
begin
  select * into p from profiles where id = p_user for update;
  if not found or p.checkout_at is null or p_step not in ('1h', '24h') or not public.checkout_open(p_user) then
    return jsonb_build_object('ok', false);
  end if;
  if p_step = '1h' then
    if p.pay_nudge_1h_at is not null and p.pay_nudge_1h_at >= p.checkout_at then return jsonb_build_object('ok', false); end if;
    update profiles set pay_nudge_1h_at = now() where id = p_user;
    return jsonb_build_object('ok', true, 'offer', false);
  end if;
  if p.pay_nudge_24h_at is not null and p.pay_nudge_24h_at >= p.checkout_at then return jsonb_build_object('ok', false); end if;
  update profiles set pay_nudge_24h_at = now() where id = p_user;
  if p.comeback_offer_at is null and (p.discount_code is null or p.discount_until is null or p.discount_until <= now()) then
    until := now() + interval '24 hours';
    update profiles set discount_code = 'QAYT10', discount_pct = 10, discount_scope = p.checkout_kind, discount_until = until,
                        comeback_offer_at = now()
     where id = p_user;
    return jsonb_build_object('ok', true, 'offer', true, 'pct', 10, 'until', until);
  end if;
  return jsonb_build_object('ok', true, 'offer', false);
end $$;

-- Faol chegirma tugashiga ≤ 3 soat qolganlar (har muddatga bir marta). Premium guruh orqali bo'lsa — Premium chegirmasi eslatilmaydi.
create or replace function public.discount_ending_due(p_limit int default 50)
returns table (user_id uuid, telegram_id bigint, full_name text, code text, pct int, scope text, until timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.telegram_id, p.full_name, p.discount_code, p.discount_pct, p.discount_scope, p.discount_until
    from profiles p
   where p.discount_code is not null and p.discount_pct > 0
     and p.discount_until > now() and p.discount_until <= now() + interval '3 hours'
     and p.discount_reminded_until is distinct from p.discount_until
     and p.telegram_id is not null and p.bot_enabled and p.blocked_at is null and coalesce(p.fake_receipts, 0) = 0
     and not (coalesce(p.discount_scope, 'all') = 'premium' and exists (
           select 1 from group_members m join groups g on g.id = m.group_id where m.user_id = p.id and g.grants_premium))
   order by p.discount_until
   limit greatest(1, least(p_limit, 200));
$$;

create or replace function public.claim_discount_reminder(p_user uuid) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  update profiles set discount_reminded_until = discount_until
   where id = p_user and discount_code is not null and discount_until > now() and discount_until <= now() + interval '3 hours'
     and discount_reminded_until is distinct from discount_until;
  return found;
end $$;

revoke all on function public.mark_checkout(uuid, text, text, text), public.checkout_open(uuid), public.pay_nudge_due(int),
  public.claim_pay_nudge(uuid, text), public.discount_ending_due(int), public.claim_discount_reminder(uuid) from public, anon, authenticated;
grant execute on function public.mark_checkout(uuid, text, text, text), public.checkout_open(uuid), public.pay_nudge_due(int),
  public.claim_pay_nudge(uuid, text), public.discount_ending_due(int), public.claim_discount_reminder(uuid) to service_role;
