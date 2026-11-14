-- Elchi (hamkor) bo'lish — hamma uchun ochiq: foydalanuvchi botda o'zi qo'shiladi (docs/KANALLAR.md, polls.json 41–48).
-- Hamkor bo'lgach do'stlari to'lovidan 20% oladi (referral_on_payment); do'stining birinchi to'lovidagi +7 kun o'rniga.
create or replace function public.bot_become_partner(p_telegram bigint) returns boolean
language sql volatile security definer set search_path = public as $$
  update profiles set partner = true where telegram_id = p_telegram returning true;
$$;

revoke all on function public.bot_become_partner(bigint) from public, anon, authenticated;
grant execute on function public.bot_become_partner(bigint) to service_role;
