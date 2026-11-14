-- Sinov tugagach 24 soatlik shaxsiy taklif: "sinov tugadi" xabari yuborilganda profiles.trial_offer_until = now() + 24h;
-- plans.offer_trial = true tariflar faqat shu muddat ichida ko'rinadi va sotiladi.
alter table public.plans add column offer_trial boolean not null default false;
alter table public.profiles add column trial_offer_until timestamptz;

create or replace function public.plan_available(p_plan text, p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from plans pl
    where pl.code = p_plan and pl.is_active
      and (pl.ends_on is null or now() < pl.ends_on)
      and (pl.offer_until is null or (
        now() < pl.offer_until and p_user is not null and (
          (pl.offer_contest is not null and exists (select 1 from contest_entries e where e.contest_id = pl.offer_contest and e.user_id = p_user))
          or (pl.offer_group is not null and exists (select 1 from group_members m where m.group_id = pl.offer_group and m.user_id = p_user))
          or (pl.offer_trial and exists (select 1 from profiles p where p.id = p_user and p.trial_offer_until > now()))
        )))
  );
$$;

-- Taklif tariflari o'chiq holda qo'shiladi — narx tasdiqlangach is_active = true qilinadi
insert into public.plans (code, title, months, price_uzs, list_price_uzs, is_active, sort, offer_until, offer_trial)
values
  ('sinov1', '1 oy · sinovdan keyingi taklif', 1, 29000, 49000, false, -4, '2026-12-31 18:59:59+00', true),
  ('sinov3', '3 oy · sinovdan keyingi taklif', 3, 59000, 129000, false, -3, '2026-12-31 18:59:59+00', true)
on conflict (code) do nothing;
