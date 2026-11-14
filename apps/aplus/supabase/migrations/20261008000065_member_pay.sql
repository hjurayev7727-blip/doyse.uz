-- Dars guruhi a'zosi (Premium guruh orqali) Premium emas, Dars to'lovini qiladi: a'zo uchun so'rov cheklovi olib tashlanadi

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
  -- A'zo ham to'lay oladi: bepul (sinov) a'zo — birinchi to'lov, muddatli — uzaytirish (o'rin tekshirilmaydi)
  if not exists (select 1 from group_members where group_id = p_group and user_id = p_user)
     and g.seats is not null and (select count(*) from group_members where group_id = p_group) >= g.seats then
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
  insert into payments (user_id, provider, amount_uzs, months, status, receipt_path, receipt_sha256, group_request_id, promo_code)
  values (p_user, 'manual', public.discounted(p_user, (opt ->> 'price_uzs')::int, 'dars'), (opt ->> 'months')::int, 'pending', p_receipt, p_sha256, req_id, public.discount_code_for(p_user, 'dars'))
  returning id into pay_id;
  update group_requests set payment_id = pay_id where id = req_id;
  return jsonb_build_object('ok', true, 'request_id', req_id, 'payment_id', pay_id, 'group_id', p_group, 'teacher_id', g.teacher_id);
end $$;
