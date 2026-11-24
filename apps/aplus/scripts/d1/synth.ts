// Sinov uchun soxta (sintetik) A+ bazasi: prod hajmiga yaqin foydalanuvchi va to'lov ma'lumotlari, shaxsiy ma'lumot yo'q.
// Barcha migratsiyalar + seed + kontent bundle (PGlite), keyin generate_series bilan qatorlar. setseed — har safar bir xil.
import { createTestDb } from "../../tests/helpers/db";

export async function buildSynthetic(users = 1381) {
  const db = await createTestDb({ bundle: true });
  const teachers = 8;
  await db.exec(`
    select setseed(0.42);
    insert into auth.users (id, email, raw_user_meta_data)
      select ('00000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid, 'u' || i || '@sinov.invalid',
             jsonb_build_object('full_name', case i % 4 when 0 then 'Talaba ' || i when 1 then 'Ученик ' || i when 2 then 'O''g''il bola ' || i else 'Qiz 🌸 ' || i end)
      from generate_series(1, ${users + teachers}) i;
    update public.profiles p set
      telegram_id = 900000000 + s.i, telegram_username = 'sinov_' || s.i, phone = '+99890' || lpad((s.i * 7919 % 10000000)::text, 7, '0'),
      bot_enabled = s.i % 3 <> 0, streak_days = s.i % 17, perms = case when s.i % 97 = 0 then array['payments']::text[] else '{}' end,
      partner = s.i % 211 = 0, partner_payout = case when s.i % 422 = 0 then 'cash' else 'premium' end,
      created_at = now() - make_interval(days => (s.i % 60)::int), last_active_on = current_date - (s.i % 9)::int
    from (select id, row_number() over (order by id) i from public.profiles) s where s.id = p.id;
    update public.profiles set role = 'teacher' where telegram_id > 900000000 + ${users};

    insert into public.groups (teacher_id, name, seats, billing_day, grants_premium, options)
      select (select id from public.profiles where role = 'teacher' order by id offset (g % ${teachers}) limit 1),
             'Guruh ' || g, case when g % 3 = 0 then null else 40 + g end, case when g % 2 = 0 then 1 + g % 28 end, g % 4 = 0,
             case when g % 5 = 0 then '[{"code":"oy","months":1,"price_uzs":250000},{"code":"imtihon","months":3,"price_uzs":600000}]'::jsonb end
      from generate_series(1, 15) g;
    insert into public.group_members (group_id, user_id, joined_at, paid_until)
      select g.id, p.id, now() - make_interval(days => (p.telegram_id % 40)::int),
             case when p.telegram_id % 5 = 0 then null else now() + make_interval(days => (p.telegram_id % 70)::int - 20) end
      from public.profiles p join public.groups g on g.id = 1 + (p.telegram_id % 15)
      where p.role = 'student' and p.telegram_id % 2 = 0;

    -- taklif zanjiri
    insert into public.bot_starts (telegram_id, source, referrer, created_at)
      select p.telegram_id, 'ref', (select id from public.profiles r where r.telegram_id = 900000001 + (p.telegram_id % 50)), p.created_at - interval '5 minutes'
      from public.profiles p where p.telegram_id % 7 = 0 and p.telegram_id > 900000060;

    -- to'lovlar: qo'lda (kutilmoqda/to'langan/rad), Payme, Stars
    insert into public.payments (user_id, provider, amount_uzs, months, status, plan_code, receipt_path, receipt_sha256, created_at, paid_at, external_id, reject_reason)
      select p.id,
             (array['manual','manual','payme','stars']::payment_provider[])[1 + (p.telegram_id % 4)::int],
             case when p.telegram_id % 2 = 0 then 49000 else 129000 end, case when p.telegram_id % 2 = 0 then 1 else 3 end,
             case when p.telegram_id % 4 >= 2 then 'paid' when p.telegram_id % 11 = 0 then 'rejected' when p.telegram_id % 13 = 0 then 'pending' else 'paid' end::payment_status,
             case when p.telegram_id % 2 = 0 then 'oy1' else 'oy3' end,
             case when p.telegram_id % 4 < 2 then 'receipts/' || p.id || '.jpg' end,
             case when p.telegram_id % 4 < 2 then encode(sha256(p.id::text::bytea), 'hex') end,
             now() - make_interval(days => (p.telegram_id % 50)::int), now() - make_interval(days => (p.telegram_id % 50)::int),
             case when p.telegram_id % 4 >= 2 then 'ext-' || p.telegram_id end,
             case when p.telegram_id % 11 = 0 and p.telegram_id % 4 < 2 then 'Chek o''qilmaydi' end
      from public.profiles p where p.role = 'student' and p.telegram_id % 3 = 0;
    insert into public.subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
      select user_id, plan_code, paid_at, paid_at + make_interval(months => months), 'payment', id from public.payments where status = 'paid';

    -- Payme buyurtma va tranzaksiyalari (har holatda)
    insert into public.payme_orders (code, user_id, kind, plan_code, months, amount_uzs, status, created_at)
      select 'A' || upper(substr(md5(p.id::text), 1, 9)), p.id, 'plan', 'oy1', 1, 49000,
             (array['new','paid','cancelled','refunded'])[1 + (p.telegram_id % 4)::int], now() - make_interval(hours => (p.telegram_id % 300)::int)
      from public.profiles p where p.telegram_id % 10 = 1;
    insert into public.payme_transactions (id, order_code, amount, state, payme_time, create_time, perform_time, cancel_time, reason)
      select 'ptx' || o.code, o.code, 4900000, case o.status when 'new' then 1 when 'paid' then 2 when 'cancelled' then -1 else -2 end,
             (extract(epoch from o.created_at) * 1000)::bigint, (extract(epoch from o.created_at) * 1000)::bigint,
             case when o.status in ('paid','refunded') then (extract(epoch from o.created_at) * 1000)::bigint + 5000 else 0 end,
             case when o.status in ('cancelled','refunded') then (extract(epoch from o.created_at) * 1000)::bigint + 9000 else 0 end,
             case when o.status in ('cancelled','refunded') then 5 end
      from public.payme_orders o;

    insert into public.group_requests (user_id, group_id, full_name, phone, option_code, status, created_at)
      select p.id, 1 + (p.telegram_id % 15)::int, coalesce(nullif(p.full_name, ''), 'Sinov'), p.phone, 'oy',
             (array['pending','joined','rejected'])[1 + (p.telegram_id % 3)::int], now() - interval '2 days'
      from public.profiles p where p.role = 'student' and p.telegram_id % 9 = 0;
    -- payments.group_request_id ↔ group_requests.payment_id (FK sikli — import tartibi tekshiruvi)
    insert into public.payments (user_id, provider, amount_uzs, months, status, group_request_id, receipt_path, receipt_sha256, created_at)
      select r.user_id, 'manual', 250000, 1, 'pending', r.id, 'receipts/g' || r.id || '.jpg', encode(sha256(('g' || r.id)::bytea), 'hex'), r.created_at
      from public.group_requests r where r.status = 'pending'
        and not exists (select 1 from public.payments p where p.user_id = r.user_id and p.status = 'pending' and p.provider = 'manual');
    update public.group_requests r set payment_id = p.id from public.payments p where p.group_request_id = r.id;
    insert into public.app_settings (key, value) values ('d1_sinov', '{"izoh": "sintetik", "ro''yxat": [1, 2.5, true, null]}') on conflict do nothing;
  `);
  return db;
}
