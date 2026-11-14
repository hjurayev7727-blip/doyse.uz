-- 28.10 (4-poll): hamkor reklamasi orqali @huquq_juraev kanaliga kelganlar — qaysi havola orqali kirgan va sovg'a yetganmi.
-- invite_name — birinchi kirgan havola nomi (scripts/kanal-havola.ts yaratadi; nomsiz — Telegram yashirgan URL, @username orqali — «ochiq»).
alter table public.tg_group_members add column if not exists invite_name text, add column if not exists gift_sent_at timestamptz;

-- Kanal voronkasi: havola → kirdi → hali a'zo → sovg'a DM → A+ ni ochdi → +3 kun oldi → to'ladi → tushum
create or replace function public.admin_channel_links(p_admin uuid, p_chat bigint, p_days int default null) returns table (
  invite_name text, joined bigint, still bigint, gift bigint, opened bigint, bonus bigint, paid bigint, revenue_uzs bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then return; end if;
  return query
  select m.invite_name, count(*)::bigint,
    count(*) filter (where m.status <> 'left' and m.status <> 'kicked')::bigint,
    count(*) filter (where m.gift_sent_at is not null)::bigint,
    count(p.id)::bigint,
    count(p.id) filter (where p.channel_bonus_at is not null)::bigint,
    count(p.id) filter (where exists (select 1 from payments y where y.user_id = p.id and y.status = 'paid' and not coalesce(y.fake, false)))::bigint,
    coalesce(sum((select sum(y.amount_uzs) from payments y where y.user_id = p.id and y.status = 'paid' and not coalesce(y.fake, false))), 0)::bigint
  from tg_group_members m left join profiles p on p.telegram_id = m.tg_user_id
  where m.chat_id = p_chat and m.invite_name is not null
    and (p_days is null or m.first_seen >= now() - make_interval(days => p_days))
  group by m.invite_name
  order by count(*) desc;
end $$;

revoke execute on function public.admin_channel_links(uuid, bigint, int) from public, anon, authenticated;
grant execute on function public.admin_channel_links(uuid, bigint, int) to service_role;
