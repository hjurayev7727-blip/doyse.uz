-- Ustozning maxsus (to'lovsiz) havolasini yangilash
create or replace function public.regenerate_free_code(p_group bigint) returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  code text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
begin
  if not public.can_manage_group(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  update groups set free_code = code where id = p_group;
  return code;
end $$;
revoke execute on function public.regenerate_free_code(bigint) from public, anon;
grant execute on function public.regenerate_free_code(bigint) to authenticated;
