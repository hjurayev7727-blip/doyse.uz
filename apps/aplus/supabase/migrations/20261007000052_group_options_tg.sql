-- Guruh darsi: ikki tarif (oylik / imtihongacha chegirma bilan) va Telegram guruhga shaxsiy havola
update public.app_settings
   set value = '{"price_uzs": 300000, "months": 1, "options": [
     {"code": "oy", "title": "1 oy", "price_uzs": 300000, "months": 1},
     {"code": "imtihon", "title": "Imtihongacha (23-dekabr)", "price_uzs": 600000, "months": 3, "list_price_uzs": 750000}
   ]}'::jsonb
 where key = 'group_course';

alter table public.group_requests
  add column if not exists option_code text not null default 'oy',
  add column if not exists tg_invite text;

drop function if exists public.create_group_request(uuid, bigint, text, text, text, text);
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
  select o into opt from app_settings s, jsonb_array_elements(s.value -> 'options') o
   where s.key = 'group_course' and o ->> 'code' = p_option;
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
revoke all on function public.create_group_request(uuid, bigint, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_group_request(uuid, bigint, text, text, text, text, text) to service_role;

-- Kurs Telegram guruhi (bot admin; shaxsiy havolalar shu guruhga)
insert into public.app_settings (key, value) values ('course_tg_chat', '{"chat_id": null, "title": null}')
on conflict (key) do nothing;
