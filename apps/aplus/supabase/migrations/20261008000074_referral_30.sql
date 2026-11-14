-- Do'st taklifi (08.10 qarori): kelgan do'stga darhol −30% (7 kun), taklif qilganga — do'sti to'laganda −30% (7 kun).
-- Eski mukofotlar (+7 kun ikkalasiga) saqlanadi.

create or replace function public.referral_on_payment() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r uuid;
  ref profiles%rowtype;
  commission int;
  day_price numeric;
  d int;
begin
  if new.status = 'refunded' and tg_op = 'UPDATE' and old.status = 'paid' then
    update referral_rewards set status = 'void' where payment_id = new.id and status = 'accrued';
    return new;
  end if;
  if new.status <> 'paid' or (tg_op = 'UPDATE' and old.status = 'paid') then return new; end if;
  r := referrer_of(new.user_id);
  if r is null then return new; end if;
  select * into ref from profiles where id = r;

  if ref.partner or ref.role = 'teacher' then
    commission := round(new.amount_uzs * 0.20);
    if commission <= 0 then return new; end if;
    if ref.partner_payout = 'cash' then
      insert into referral_rewards (referrer, referee, kind, payment_id, amount_uzs, status)
      values (r, new.user_id, 'commission', new.id, commission, 'accrued') on conflict do nothing;
    else
      -- Shu summaga Premium: eng arzon 1 oylik tarif narxi / 30 kun (tarif bo'lmasa 49 000)
      select coalesce(min(price_uzs), 49000) / 30.0 into day_price from plans where months = 1 and is_active and offer_until is null;
      d := greatest(1, round(commission / day_price));
      insert into referral_rewards (referrer, referee, kind, payment_id, amount_uzs, days)
      values (r, new.user_id, 'commission', new.id, commission, d) on conflict do nothing;
      if found then perform add_premium_days(r, d, 'referral'); end if;
    end if;
  else
    insert into referral_rewards (referrer, referee, kind, payment_id, days) values (r, new.user_id, 'paid', new.id, 7)
    on conflict do nothing;
    if found then
      perform add_premium_days(r, 7, 'referral');
      perform add_premium_days(new.user_id, 7, 'referral');
      -- 08.10: taklif qilganga ham −30% (7 kun, Premium) — faol chegirmasi bo'lmasa
      update profiles set discount_code = 'DOST30', discount_pct = 30, discount_scope = 'premium', discount_until = now() + interval '7 days'
       where id = r and (discount_until is null or discount_until < now());
    end if;
  end if;
  return new;
end $$;

-- Kelgan do'st: Telegram hisobi profilga birinchi bog'langanda (bot_starts.referrer bor bo'lsa) — −30% 7 kun
create or replace function public.referee_welcome_discount() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.telegram_id is not null and (tg_op = 'INSERT' or old.telegram_id is null)
     and new.discount_code is null
     and exists (select 1 from bot_starts b where b.telegram_id = new.telegram_id and b.referrer is not null and b.referrer <> new.id) then
    new.discount_code := 'DOST30';
    new.discount_pct := 30;
    new.discount_scope := 'premium';
    new.discount_until := now() + interval '7 days';
  end if;
  return new;
end $$;
drop trigger if exists referee_welcome_discount on public.profiles;
create trigger referee_welcome_discount before insert or update of telegram_id on public.profiles
  for each row execute function public.referee_welcome_discount();
