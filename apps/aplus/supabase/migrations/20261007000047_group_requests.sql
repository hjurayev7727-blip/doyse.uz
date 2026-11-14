-- Darsga faqat ustoz biriktiradi: so'rov + to'lov (karta + chek) → admin tasdiqlaydi → avtomatik guruhga qo'shiladi.
-- Oddiy taklif havolasi (invite_code) endi so'rov sahifasiga olib boradi; ustozning maxsus havolasi (free_code) — to'lovsiz qo'shadi.

alter table public.groups
  add column if not exists free_code text unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  add column if not exists accepts_requests boolean not null default true;
update public.groups set free_code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) where free_code is null;
alter table public.groups alter column free_code set not null;

create table if not exists public.group_requests (
  id          bigserial primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  group_id    bigint not null references public.groups (id) on delete cascade,
  full_name   text not null check (length(full_name) between 2 and 120),
  phone       text not null check (length(phone) between 7 and 20),
  status      text not null default 'pending' check (status in ('pending', 'joined', 'rejected')),
  payment_id  bigint references public.payments (id) on delete set null,
  created_at  timestamptz not null default now(),
  decided_at  timestamptz
);
create index if not exists group_requests_group_idx on public.group_requests (group_id, status, created_at desc);
create index if not exists group_requests_user_idx on public.group_requests (user_id, created_at desc);

alter table public.group_requests enable row level security;
revoke all on public.group_requests from anon, authenticated;
grant select on public.group_requests to authenticated;
create policy group_requests_read on public.group_requests for select to authenticated
  using (user_id = auth.uid() or public.can_manage_group(group_id));

alter table public.payments add column if not exists group_request_id bigint references public.group_requests (id) on delete set null;

-- Guruh darsi narxi (admin sozlamasi): oyiga 300 000 so'm, to'lagan oy Premium ham beriladi
insert into public.app_settings (key, value) values ('group_course', '{"price_uzs": 300000, "months": 1}')
on conflict (key) do nothing;

-- So'rov qabul qiladigan guruhlar (Dars sahifasidagi tanlov)
create or replace function public.open_groups()
returns table (id bigint, name text, teacher_name text, members int)
language sql stable security definer set search_path = public as $$
  select g.id, g.name, p.full_name, (select count(*)::int from group_members m where m.group_id = g.id)
  from groups g join profiles p on p.id = g.teacher_id
  where g.accepts_requests
  order by g.id;
$$;
revoke all on function public.open_groups() from public, anon;
grant execute on function public.open_groups() to authenticated;

-- Taklif havolasi: oddiy (so'rov) yoki ustozning maxsus (to'lovsiz) kodi
drop function if exists public.group_by_invite(text);
create function public.group_by_invite(p_code text)
returns table (id bigint, name text, teacher_name text, members int, grants_premium boolean, is_free boolean)
language sql stable security definer set search_path = public as $$
  select g.id, g.name, p.full_name, (select count(*)::int from group_members m where m.group_id = g.id), g.grants_premium,
    g.free_code = p_code
  from groups g join profiles p on p.id = g.teacher_id
  where g.invite_code = p_code or g.free_code = p_code;
$$;
revoke all on function public.group_by_invite(text) from public, anon;
grant execute on function public.group_by_invite(text) to authenticated;

-- To'lovsiz qo'shilish faqat ustozning maxsus havolasi orqali
create or replace function public.join_group(p_user uuid, p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups%rowtype;
begin
  select * into g from groups where free_code = p_code;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if g.teacher_id = p_user then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  insert into group_members (group_id, user_id) values (g.id, p_user) on conflict do nothing;
  return jsonb_build_object('ok', true, 'group_id', g.id, 'name', g.name);
end $$;

-- So'rov + chek: to'lov "kutilmoqda" holatida yaratiladi
create or replace function public.create_group_request(p_user uuid, p_group bigint, p_name text, p_phone text, p_receipt text, p_sha256 text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  g groups%rowtype;
  cfg jsonb;
  req_id bigint;
  pay_id bigint;
begin
  if (select fake_receipts from profiles where id = p_user) >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'blocked');
  end if;
  select * into g from groups where id = p_group and accepts_requests;
  if not found then return jsonb_build_object('ok', false, 'reason', 'group'); end if;
  if g.teacher_id = p_user then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  if exists (select 1 from group_members where group_id = p_group and user_id = p_user) then
    return jsonb_build_object('ok', false, 'reason', 'member');
  end if;
  if exists (select 1 from payments where user_id = p_user and status = 'pending' and provider = 'manual') then
    return jsonb_build_object('ok', false, 'reason', 'pending');
  end if;
  if exists (select 1 from payments where receipt_sha256 = p_sha256 and status in ('pending', 'paid')) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate_receipt');
  end if;
  select value into cfg from app_settings where key = 'group_course';
  insert into group_requests (user_id, group_id, full_name, phone)
  values (p_user, p_group, left(trim(p_name), 120), left(trim(p_phone), 20))
  returning id into req_id;
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, receipt_sha256, group_request_id)
  values (p_user, 'manual', coalesce((cfg->>'price_uzs')::int, 300000), coalesce((cfg->>'months')::int, 1), 'pending', p_receipt, p_sha256, req_id)
  returning id into pay_id;
  update group_requests set payment_id = pay_id where id = req_id;
  return jsonb_build_object('ok', true, 'request_id', req_id, 'payment_id', pay_id, 'group_id', p_group, 'teacher_id', g.teacher_id);
end $$;
revoke all on function public.create_group_request(uuid, bigint, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_group_request(uuid, bigint, text, text, text, text) to service_role;

-- Tasdiqlash: Premium muddati + guruh to'lovi bo'lsa — avtomatik guruhga qo'shish
create or replace function public.approve_payment(p_admin uuid, p_payment bigint)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p payments%rowtype;
  base timestamptz;
  gid bigint;
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select * into p from payments where id = p_payment for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if p.status = 'paid' then return jsonb_build_object('ok', true, 'already', true); end if;
  if p.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', 'status'); end if;

  select greatest(now(), coalesce(max(ends_at), now())) into base from subscriptions where user_id = p.user_id;
  insert into subscriptions (user_id, plan, starts_at, ends_at, source)
  values (p.user_id, coalesce(p.plan_code, case when p.group_request_id is not null then 'guruh' else 'premium' end), base, base + make_interval(months => p.months), 'payment');

  update payments set status = 'paid', paid_at = now(), reviewed_by = p_admin where id = p_payment;

  if p.group_request_id is not null then
    update group_requests set status = 'joined', decided_at = now() where id = p.group_request_id returning group_id into gid;
    if gid is not null then
      insert into group_members (group_id, user_id) values (gid, p.user_id) on conflict do nothing;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'already', false, 'ends_at', base + make_interval(months => p.months), 'group_id', gid);
end $$;

create or replace function public.reject_payment(p_admin uuid, p_payment bigint, p_reason text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  update payments set status = 'rejected', reviewed_by = p_admin, reject_reason = left(p_reason, 500)
  where id = p_payment and status = 'pending';
  if not found then return jsonb_build_object('ok', false, 'reason', 'status'); end if;
  update group_requests set status = 'rejected', decided_at = now()
  where id = (select group_request_id from payments where id = p_payment) and status = 'pending';
  return jsonb_build_object('ok', true);
end $$;

-- To'lov rad etilsa yoki soxta deb belgilansa — guruh so'rovi ham yopiladi
create or replace function public.group_request_on_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.group_request_id is not null and new.status = 'rejected' and old.status is distinct from 'rejected' then
    update group_requests set status = 'rejected', decided_at = now() where id = new.group_request_id and status = 'pending';
  end if;
  return new;
end $$;
drop trigger if exists payments_group_request on public.payments;
create trigger payments_group_request after update of status on public.payments
  for each row execute function public.group_request_on_payment();
