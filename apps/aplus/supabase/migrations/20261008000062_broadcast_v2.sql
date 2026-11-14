-- Ommaviy xabar v2: qoralamalar, rejalashtirish, rasm, yuborilganni o'chirish (message_id saqlanadi), bir vaqtda ikki yuboruvchi bo'lmasin.
alter table public.broadcasts drop constraint if exists broadcasts_status_check;
alter table public.broadcasts add constraint broadcasts_status_check check (status in ('draft', 'tested', 'scheduled', 'sending', 'done', 'deleting', 'deleted'));
alter table public.broadcasts drop constraint if exists broadcasts_body_check;
alter table public.broadcasts add constraint broadcasts_body_check check (char_length(body) between 1 and 4000);
alter table public.broadcasts
  add column if not exists scheduled_at timestamptz,
  add column if not exists photo_file_id text,
  add column if not exists lock_until timestamptz,
  add column if not exists deleted_count int not null default 0;
alter table public.broadcast_recipients
  add column if not exists message_id bigint,
  add column if not exists deleted boolean not null default false;

-- Navbatdagi ishni egallash (bir vaqtda faqat bitta ishlovchi): 90 soniyalik qulf
create or replace function public.claim_broadcast(p_id bigint) returns boolean
language sql volatile security definer set search_path = public as $$
  update broadcasts set lock_until = now() + interval '90 seconds'
  where id = p_id and (lock_until is null or lock_until < now())
  returning true;
$$;
revoke all on function public.claim_broadcast(bigint) from public, anon, authenticated;
grant execute on function public.claim_broadcast(bigint) to service_role;
