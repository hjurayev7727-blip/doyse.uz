-- "Sertifikatgacha" tarifi: Premium imtihon kunigacha (femidaedu docs/MARKETING.md, 7-bo'lim). Narx barqaror, chegirmasiz.
-- plans.ends_on bo'lsa: to'lovdan keyingi obuna shu sanagacha (oy soni emas); sana o'tgach tarif ko'rinmaydi va sotilmaydi.
alter table public.plans add column ends_on timestamptz;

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
        )))
  );
$$;

-- Qo'lda tasdiqlash ham, Payme ham obunani months bo'yicha yozadi — sanagacha tariflar uchun tugash sanasi shu yerda almashtiriladi
create or replace function public.subscription_plan_end() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  until timestamptz;
begin
  if new.source <> 'payment' then return new; end if;
  select ends_on into until from plans where code = new.plan;
  if until is not null then new.ends_at := greatest(new.starts_at, until); end if;
  return new;
end $$;
revoke all on function public.subscription_plan_end() from public, anon, authenticated;
create trigger subscriptions_plan_end before insert on public.subscriptions
  for each row execute function public.subscription_plan_end();

-- Imtihon kuni oxirigacha (Toshkent vaqti); sanani admin paneldan o'zgartirish mumkin
insert into public.plans (code, title, months, price_uzs, sort, ends_on)
values ('sertifikat', 'Sertifikatgacha (imtihon kunigacha)', 3, 99000, 0, '2026-12-24 23:59:59+05')
on conflict (code) do nothing;
