-- 09.10: shaxsiy chegirma faqat ma'lum narxdan qimmat tariflarga (masalan, faqat «imtihongacha»): profiles.discount_min_uzs
alter table public.profiles add column if not exists discount_min_uzs int;
create or replace function public.discounted(p_user uuid, p_price int, p_scope text) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((
    select (round(p_price * (100 - discount_pct) / 100.0 / 1000) * 1000)::int from profiles
    where id = p_user and discount_code is not null and discount_until > now() and discount_scope in ('all', p_scope)
      and p_price >= coalesce(discount_min_uzs, 0)
  ), p_price);
$$;
