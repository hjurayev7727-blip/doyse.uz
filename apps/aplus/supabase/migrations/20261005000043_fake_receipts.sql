-- Soxta cheklar (2026-10-05 so'rovnomasi): admin chekni "soxta" deb belgilaydi; 2-soxta chekdan keyin
-- foydalanuvchi qo'lda to'lov (chek) yubora olmaydi.
alter table public.payments add column fake boolean not null default false;
alter table public.profiles add column fake_receipts smallint not null default 0;

-- Chekni soxta deb belgilaydi (kutilayotgan bo'lsa — rad etadi). Bir to'lov bir marta sanaladi.
create or replace function public.mark_fake_payment(p_admin uuid, p_payment bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pay payments%rowtype;
  n smallint;
begin
  if not exists (select 1 from profiles where id = p_admin and role = 'admin') then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select * into pay from payments where id = p_payment for update;
  if not found or pay.status = 'paid' then return jsonb_build_object('ok', false, 'reason', 'status'); end if;
  if pay.fake then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  update payments set fake = true, status = 'rejected', reviewed_by = coalesce(reviewed_by, p_admin),
    reject_reason = coalesce(reject_reason, 'Soxta chek')
  where id = p_payment;
  update profiles set fake_receipts = fake_receipts + 1 where id = pay.user_id returning fake_receipts into n;
  return jsonb_build_object('ok', true, 'user_id', pay.user_id, 'fakes', n);
end $$;
revoke all on function public.mark_fake_payment(uuid, bigint) from public, anon, authenticated;
grant execute on function public.mark_fake_payment(uuid, bigint) to service_role;

create or replace function public.create_manual_payment(p_user uuid, p_plan text, p_receipt text, p_sha256 text)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pl plans%rowtype;
  new_id bigint;
begin
  if (select fake_receipts from profiles where id = p_user) >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'blocked');
  end if;
  select * into pl from plans where code = p_plan and is_active;
  if not found or not public.plan_available(p_plan, p_user) then return jsonb_build_object('ok', false, 'reason', 'plan'); end if;
  if exists (select 1 from payments where user_id = p_user and status = 'pending' and provider = 'manual') then
    return jsonb_build_object('ok', false, 'reason', 'pending');
  end if;
  if exists (select 1 from payments where receipt_sha256 = p_sha256 and status in ('pending', 'paid')) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate_receipt');
  end if;
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, plan_code, receipt_sha256)
  values (p_user, 'manual', pl.price_uzs, pl.months, 'pending', p_receipt, pl.code, p_sha256)
  returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;
