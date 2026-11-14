-- Dars oylik to'lov nazorati (2026-10-07, 8-poll): muddat — qo'shilgan kundan +1 oy; -3/-1/0 eslatma, 3 kun kechikish,
-- 4-kun qizil + ustozga so'rov; chiqarishni faqat ustoz qiladi; test rejimida xabarlar faqat adminga.

alter table public.group_members
  add column if not exists notice_key text,
  add column if not exists red_at timestamptz,
  add column if not exists ext_requested_at timestamptz;

-- Yangi a'zo: muddat ko'rsatilmasa — qo'shilgan kundan +1 oy
create or replace function public.group_member_default_due() returns trigger
language plpgsql as $$
begin
  if new.paid_until is null then
    new.paid_until := coalesce(new.joined_at, now()) + interval '1 month';
  end if;
  return new;
end $$;
drop trigger if exists group_member_default_due on public.group_members;
create trigger group_member_default_due before insert on public.group_members
  for each row execute function public.group_member_default_due();

-- Mavjud muddatsiz a'zolar (bepul/sinov): qo'shilgan kundan +1 oy
update public.group_members set paid_until = joined_at + interval '1 month' where paid_until is null;

-- To'lov tasdiqlansa — qizil holat va so'rov tozalanadi
create or replace function public.group_member_paid_reset() returns trigger
language plpgsql as $$
begin
  if new.paid_until is distinct from old.paid_until and new.paid_until > now() then
    new.red_at := null;
    new.ext_requested_at := null;
  end if;
  return new;
end $$;
drop trigger if exists group_member_paid_reset on public.group_members;
create trigger group_member_paid_reset before update on public.group_members
  for each row execute function public.group_member_paid_reset();

insert into public.app_settings (key, value) values ('billing', '{"test": true}')
on conflict (key) do nothing;
