-- Ommaviy xabar: segmentdagi qabul qiluvchilar soni (broadcast_targets bilan bir xil shart)
create or replace function public.broadcast_count(p_segment text)
returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.broadcast_targets(p_segment, null);
$$;
revoke all on function public.broadcast_count(text) from public, anon, authenticated;
grant execute on function public.broadcast_count(text) to service_role;
