-- v6g «Yangiliklar» (docs/QARORLAR-TEZLIK-v6.md #38): A+ tabidagi karusel va lenta, admin «E'lonlar» bo'limidan boshqariladi.
-- Ko'rish/bosish hisoblagichlari — har foydalanuvchiga bir marta (announcement_seen), o'qilmagan nuqta ham shundan.

create table if not exists public.announcements (
  id bigserial primary key,
  title text not null check (char_length(title) between 3 and 120),
  body text not null default '' check (char_length(body) <= 600),
  tag text not null default 'yangilik' check (tag in ('yangilik', 'musobaqa', 'aksiya', 'hamkor')),
  button_text text check (char_length(button_text) <= 40),
  -- ilova ichidagi yo'l (/app/...) yoki Telegram Mini App: startapp=<kod> (shu bot) / tg:<bot>[?startapp=<kod>] (hamkor bot)
  action text check (action is null or action ~ '^(/app[A-Za-z0-9/_?=&-]*|startapp=[A-Za-z0-9_-]{1,64}|tg:[A-Za-z0-9_]{5,32}(\?startapp=[A-Za-z0-9_-]{1,64})?)$'),
  color text not null default 'gold' check (color in ('gold', 'blue', 'green', 'purple', 'red', 'navy')),
  carousel boolean not null default false,
  audience text not null default 'all' check (audience in ('all', 'premium', 'free')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  views int not null default 0,
  clicks int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index if not exists announcements_live_idx on public.announcements (status, starts_at desc);

create table if not exists public.announcement_seen (
  user_id uuid not null references public.profiles(id) on delete cascade,
  announcement_id bigint not null references public.announcements(id) on delete cascade,
  seen_at timestamptz not null default now(),
  clicked_at timestamptz,
  primary key (user_id, announcement_id)
);

alter table public.announcements enable row level security;
alter table public.announcement_seen enable row level security;

-- O'qish: faol, vaqti kelgan, auditoriyasi mos e'lonlar; admin — hammasi
create policy announcements_read on public.announcements for select to authenticated using (
  public.current_role_is('admin')
  or (status = 'active' and starts_at <= now() and (ends_at is null or ends_at > now())
      and (audience = 'all' or (audience = 'premium') = public.is_premium()))
);
-- Yozish — faqat admin
create policy announcements_admin_write on public.announcements for all to authenticated
  using (public.current_role_is('admin')) with check (public.current_role_is('admin'));

create policy announcement_seen_own on public.announcement_seen for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.announcements, public.announcement_seen from anon;
-- Hisoblagichlar (views, clicks) ustunlariga mijozdan yozish huquqi berilmaydi — faqat trigger
grant select, delete on public.announcements to authenticated;
grant insert (title, body, tag, button_text, action, color, carousel, audience, starts_at, ends_at, status, created_by),
      update (title, body, tag, button_text, action, color, carousel, audience, starts_at, ends_at, status, updated_at)
  on public.announcements to authenticated;
grant select on public.announcement_seen to authenticated;
grant all on public.announcements, public.announcement_seen to service_role;
grant usage, select on sequence public.announcements_id_seq to authenticated, service_role;

-- Ko'rildi: faqat o'ziga ko'rinadigan e'lonlar; birinchi marta ko'rganda views +1
create or replace function public.announcements_seen(p_ids bigint[])
returns int language plpgsql security invoker set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then return 0; end if;
  with vis as (select id from announcements where id = any(p_ids)), -- RLS: faqat ko'rinadiganlar
  ins as (
    insert into announcement_seen (user_id, announcement_id) select auth.uid(), id from vis
    on conflict do nothing returning announcement_id
  )
  select count(*) into n from ins;
  return n;
end $$;

create or replace function public.announcement_click(p_id bigint)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from announcements where id = p_id) then return; end if;
  insert into announcement_seen (user_id, announcement_id, clicked_at) values (auth.uid(), p_id, now())
  on conflict (user_id, announcement_id) do update set clicked_at = coalesce(announcement_seen.clicked_at, now());
end $$;

-- announcement_seen ga yozish va hisoblagichlar — definer trigger (mijozda insert/update huquqi yo'q)
create or replace function public.announcement_seen_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update announcements set views = views + 1, clicks = clicks + (new.clicked_at is not null)::int where id = new.announcement_id;
  elsif old.clicked_at is null and new.clicked_at is not null then
    update announcements set clicks = clicks + 1 where id = new.announcement_id;
  end if;
  return new;
end $$;
drop trigger if exists announcement_seen_count on public.announcement_seen;
create trigger announcement_seen_count after insert or update on public.announcement_seen
  for each row execute function public.announcement_seen_count();

grant insert (user_id, announcement_id, clicked_at), update (clicked_at) on public.announcement_seen to authenticated;
create policy announcement_seen_insert on public.announcement_seen for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.announcements a where a.id = announcement_id));
create policy announcement_seen_update on public.announcement_seen for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on function public.announcements_seen(bigint[]) from public, anon;
revoke all on function public.announcement_click(bigint) from public, anon;
grant execute on function public.announcements_seen(bigint[]), public.announcement_click(bigint) to authenticated;
