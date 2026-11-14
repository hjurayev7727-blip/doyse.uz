-- Admin boshqaruvi (2026-10-07, 20-poll): bloklash, xodim huquqlari, ustoz ulushi,
-- guruhga alohida tarif/o'rin/Telegram guruh, arxiv, a'zolik muddati, bot admin bo'lgan chatlar.

alter table public.profiles
  add column if not exists blocked_at timestamptz,
  add column if not exists blocked_reason text,
  add column if not exists perms text[] not null default '{}',
  add column if not exists teacher_share smallint check (teacher_share between 0 and 100);

alter table public.groups
  add column if not exists archived_at timestamptz,
  add column if not exists seats int check (seats is null or seats between 1 and 1000),
  add column if not exists options jsonb,
  add column if not exists tg_chat_id bigint,
  add column if not exists tg_title text;

alter table public.group_members
  add column if not exists paid_until timestamptz,
  add column if not exists expiry_notified_at timestamptz;

-- Mavjud a'zolar: oxirgi tasdiqlangan guruh to'lovi bo'yicha muddat
update public.group_members m set paid_until = x.until
from (
  select r.group_id, r.user_id, max(p.paid_at + make_interval(months => p.months)) as until
  from group_requests r join payments p on p.id = r.payment_id
  where p.status = 'paid'
  group by 1, 2
) x
where x.group_id = m.group_id and x.user_id = m.user_id and m.paid_until is null;

-- Bot a'zo/admin bo'lgan guruh va kanallar (Telegram guruhni bog'lash ro'yxati)
create table if not exists public.bot_chats (
  chat_id    bigint primary key,
  title      text,
  type       text,
  status     text not null,
  updated_at timestamptz not null default now()
);
alter table public.bot_chats enable row level security;
revoke all on public.bot_chats from anon, authenticated;
insert into public.bot_chats (chat_id, title, type, status) values
  (-5597674331, 'A+ Huquq · Kurs', 'group', 'administrator'),
  (-1004432841744, 'FAQAT A+ (1-guruh)', 'supergroup', 'administrator')
on conflict (chat_id) do nothing;
update public.groups set tg_chat_id = -5597674331, tg_title = 'A+ Huquq · Kurs' where tg_chat_id is null;

-- Huquq: admin — hammasi; boshqalar — perms ro'yxatidagilar
create or replace function public.has_perm(p_user uuid, p_perm text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = p_user and blocked_at is null and (role = 'admin' or p_perm = any (perms)));
$$;
revoke all on function public.has_perm(uuid, text) from public, anon;
grant execute on function public.has_perm(uuid, text) to authenticated, service_role;

-- Guruh tarifi: guruhning o'z tariflari, bo'lmasa umumiy sozlama
create or replace function public.group_option(p_group bigint, p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select o from groups g, jsonb_array_elements(g.options) o where g.id = p_group and g.options is not null and o ->> 'code' = p_code limit 1),
    (select o from app_settings s, jsonb_array_elements(s.value -> 'options') o where s.key = 'group_course' and o ->> 'code' = p_code limit 1)
  );
$$;
revoke all on function public.group_option(bigint, text) from public, anon, authenticated;
grant execute on function public.group_option(bigint, text) to service_role;

-- So'rov qabul qiladigan guruhlar: arxivlanmagan, o'rni to'lmagan
create or replace function public.open_groups()
returns table (id bigint, name text, teacher_name text, members int)
language sql stable security definer set search_path = public as $$
  select g.id, g.name, p.full_name, (select count(*)::int from group_members m where m.group_id = g.id)
  from groups g join profiles p on p.id = g.teacher_id
  where g.accepts_requests and g.archived_at is null
    and (g.seats is null or (select count(*) from group_members m where m.group_id = g.id) < g.seats)
  order by g.id;
$$;

create or replace function public.create_group_request(p_user uuid, p_group bigint, p_name text, p_phone text, p_receipt text, p_sha256 text, p_option text default 'oy')
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups%rowtype;
  opt jsonb;
  req_id bigint;
  pay_id bigint;
begin
  if (select fake_receipts from profiles where id = p_user) >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'blocked');
  end if;
  select * into g from groups where id = p_group and accepts_requests and archived_at is null;
  if not found then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
  if g.teacher_id = p_user then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  if exists (select 1 from group_members where group_id = p_group and user_id = p_user) then
    return jsonb_build_object('ok', false, 'reason', 'member');
  end if;
  if g.seats is not null and (select count(*) from group_members where group_id = p_group) >= g.seats then
    return jsonb_build_object('ok', false, 'reason', 'full');
  end if;
  if exists (select 1 from payments where user_id = p_user and status = 'pending' and provider = 'manual') then
    return jsonb_build_object('ok', false, 'reason', 'pending');
  end if;
  if exists (select 1 from payments where receipt_sha256 = p_sha256 and status in ('pending', 'paid')) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate_receipt');
  end if;
  opt := public.group_option(p_group, p_option);
  if opt is null then return jsonb_build_object('ok', false, 'reason', 'option'); end if;
  insert into group_requests (user_id, group_id, full_name, phone, option_code)
  values (p_user, p_group, left(trim(p_name), 120), left(trim(p_phone), 20), p_option)
  returning id into req_id;
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, receipt_sha256, group_request_id)
  values (p_user, 'manual', (opt ->> 'price_uzs')::int, (opt ->> 'months')::int, 'pending', p_receipt, p_sha256, req_id)
  returning id into pay_id;
  update group_requests set payment_id = pay_id where id = req_id;
  return jsonb_build_object('ok', true, 'request_id', req_id, 'payment_id', pay_id, 'group_id', p_group, 'teacher_id', g.teacher_id);
end $$;

-- To'lovni tasdiqlash: admin, «payments» huquqi borlar yoki (guruh to'lovida) shu guruh ustozi
create or replace function public.approve_payment(p_admin uuid, p_payment bigint)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p payments%rowtype;
  base timestamptz;
  gid bigint;
begin
  select * into p from payments where id = p_payment for update;
  if not (public.has_perm(p_admin, 'payments')
          or (p.group_request_id is not null and exists (
                select 1 from group_requests r join groups g on g.id = r.group_id
                where r.id = p.group_request_id and g.teacher_id = p_admin))) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if p.id is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if p.status = 'paid' then return jsonb_build_object('ok', true, 'already', true); end if;
  if p.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', 'status'); end if;

  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p.user_id;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
  values (p.user_id, coalesce(p.plan_code, case when p.group_request_id is not null then 'guruh' else 'premium' end), base, base + make_interval(months => p.months), 'payment', p.id);

  update payments set status = 'paid', paid_at = now(), reviewed_by = p_admin where id = p_payment;

  if p.group_request_id is not null then
    update group_requests set status = 'joined', decided_at = now() where id = p.group_request_id returning group_id into gid;
    if gid is not null then
      insert into group_members (group_id, user_id, paid_until) values (gid, p.user_id, now() + make_interval(months => p.months))
      on conflict (group_id, user_id) do update
        set paid_until = greatest(now(), coalesce(group_members.paid_until, now())) + make_interval(months => p.months),
            expiry_notified_at = null;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'already', false, 'ends_at', base + make_interval(months => p.months), 'group_id', gid);
end $$;

create or replace function public.reject_payment(p_admin uuid, p_payment bigint, p_reason text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p payments%rowtype;
begin
  select * into p from payments where id = p_payment for update;
  if not (public.has_perm(p_admin, 'payments')
          or (p.group_request_id is not null and exists (
                select 1 from group_requests r join groups g on g.id = r.group_id
                where r.id = p.group_request_id and g.teacher_id = p_admin))) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if p.id is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if p.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', 'status'); end if;
  update payments set status = 'rejected', reviewed_by = p_admin, reject_reason = left(p_reason, 500) where id = p_payment;
  if p.group_request_id is not null then
    update group_requests set status = 'rejected', decided_at = now() where id = p.group_request_id;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- To'lovni qaytarish (refund): Premium va guruh a'zoligi bekor
create or replace function public.refund_payment(p_admin uuid, p_payment bigint, p_reason text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p payments%rowtype;
  gid bigint;
begin
  if not public.has_perm(p_admin, 'payments') then return jsonb_build_object('ok', false, 'reason', 'forbidden'); end if;
  select * into p from payments where id = p_payment for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if p.status <> 'paid' then return jsonb_build_object('ok', false, 'reason', 'status'); end if;
  update payments set status = 'refunded', reviewed_by = p_admin, reject_reason = left(p_reason, 500) where id = p_payment;
  delete from subscriptions where payment_id = p_payment and starts_at > now();
  update subscriptions set ends_at = now() where payment_id = p_payment and ends_at > now();
  if p.group_request_id is not null then
    select group_id into gid from group_requests where id = p.group_request_id;
    delete from group_members where group_id = gid and user_id = p.user_id;
  end if;
  return jsonb_build_object('ok', true, 'user_id', p.user_id, 'group_id', gid);
end $$;
revoke all on function public.refund_payment(uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.refund_payment(uuid, bigint, text) to service_role;

-- Stars: guruhning o'z tarifi va a'zolik muddati
create or replace function public.record_stars_payment(
  p_user uuid, p_kind text, p_ref text, p_group bigint, p_charge text, p_stars int
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  existing bigint;
  opt jsonb;
  pl plans%rowtype;
  amount int;
  months int;
  plan_code text;
  req_id bigint;
  pay_id bigint;
  base timestamptz;
  p_name text;
  p_phone text;
begin
  select id into existing from payments where provider = 'stars' and external_id = p_charge;
  if existing is not null then return jsonb_build_object('ok', true, 'already', true, 'payment_id', existing); end if;

  if p_kind = 'group' then
    if not exists (select 1 from groups where id = p_group) then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
    opt := public.group_option(p_group, p_ref);
    if opt is null then return jsonb_build_object('ok', false, 'reason', 'option'); end if;
    amount := (opt ->> 'price_uzs')::int;
    months := (opt ->> 'months')::int;
    select coalesce(nullif(full_name, ''), 'Stars'), coalesce(phone, '+0000000') into p_name, p_phone from profiles where id = p_user;
    insert into group_requests (user_id, group_id, full_name, phone, option_code, status, decided_at)
    values (p_user, p_group, left(p_name, 120), left(p_phone, 20), p_ref, 'joined', now())
    returning id into req_id;
  elsif p_kind = 'plan' then
    select * into pl from plans where code = p_ref;
    if not found then return jsonb_build_object('ok', false, 'reason', 'plan'); end if;
    amount := pl.price_uzs;
    months := pl.months;
    plan_code := pl.code;
  else
    return jsonb_build_object('ok', false, 'reason', 'kind');
  end if;

  insert into payments (user_id, provider, amount_uzs, months, status, external_id, plan_code, group_request_id, paid_at)
  values (p_user, 'stars', amount, months, 'paid', p_charge, plan_code, req_id, now())
  returning id into pay_id;
  if req_id is not null then
    update group_requests set payment_id = pay_id where id = req_id;
    insert into group_members (group_id, user_id, paid_until) values (p_group, p_user, now() + make_interval(months => months))
    on conflict (group_id, user_id) do update
      set paid_until = greatest(now(), coalesce(group_members.paid_until, now())) + make_interval(months => months), expiry_notified_at = null;
  end if;

  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p_user;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
  values (p_user, coalesce(plan_code, 'guruh'), base, base + make_interval(months => months), 'payment', pay_id);

  return jsonb_build_object('ok', true, 'already', false, 'payment_id', pay_id, 'request_id', req_id, 'stars', p_stars);
end $$;

-- Admin: foydalanuvchilar ro'yxati filtr va qidiruv bilan (Toshkent vaqti)
create or replace function public.admin_users(p_filter text, p_q text, p_offset int, p_limit int)
returns table (id uuid, full_name text, telegram_username text, role text, region text, created_at timestamptz, blocked_at timestamptz, fake_receipts int, total bigint)
language sql stable security definer set search_path = public as $$
  with base as (
    select p.* from profiles p
    where case p_filter
      when 'premium' then exists (select 1 from subscriptions s where s.user_id = p.id and s.starts_at <= now() and s.ends_at > now())
      when 'bepul' then not exists (select 1 from subscriptions s where s.user_id = p.id and s.starts_at <= now() and s.ends_at > now())
      when 'tugayapti' then (select max(ends_at) from subscriptions s where s.user_id = p.id and s.starts_at <= now()) between now() and now() + interval '7 days'
      when 'bugun' then exists (select 1 from daily_usage u where u.user_id = p.id and u.day = public.uz_today() and u.questions > 0)
      when 'yoq7' then not exists (select 1 from daily_usage u where u.user_id = p.id and u.day >= public.uz_today() - 7 and u.questions > 0)
      when 'xodim' then p.role <> 'student' or cardinality(p.perms) > 0
      when 'blok' then p.blocked_at is not null or p.fake_receipts > 0
      else true end
    and (coalesce(p_q, '') = '' or p.full_name ilike '%' || p_q || '%' or p.telegram_username ilike '%' || ltrim(p_q, '@') || '%'
         or (regexp_replace(p_q, '\D', '', 'g') <> '' and p.phone like '%' || regexp_replace(p_q, '\D', '', 'g') || '%'))
  )
  select b.id, b.full_name, b.telegram_username, b.role::text, b.region, b.created_at, b.blocked_at, b.fake_receipts::int, count(*) over ()
  from base b
  order by b.created_at desc
  offset greatest(p_offset, 0) limit least(greatest(p_limit, 1), 100);
$$;
revoke all on function public.admin_users(text, text, int, int) from public, anon, authenticated;
grant execute on function public.admin_users(text, text, int, int) to service_role;
