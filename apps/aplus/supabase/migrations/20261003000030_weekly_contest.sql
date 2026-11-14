-- Har yakshanba 20:00 — ochiq chempionat (qaror №42): avtomatik yaratiladi, e'lon qilinadi, g'olibga 1 oylik Premium.
alter table public.contests
  add column kind text,                    -- 'weekly' — avtomatik yakshanba chempionati
  add column announced_at timestamptz,     -- bot orqali "bugun 20:00" xabari yuborilgan
  add column prize_awarded_at timestamptz; -- g'olib(lar)ga Premium berilgan

-- Keyingi yakshanba 20:00 (Toshkent) chempionatini yaratadi, agar shu vaqtdan ±36 soat ichida boshqa musobaqa bo'lmasa.
-- Yaratilganda kanalga shu kuni 12:00 da e'lon navbatga qo'yiladi. Qaytaradi: yangi musobaqa id yoki null.
create or replace function public.ensure_weekly_contest(p_chat text) returns bigint
language plpgsql volatile security definer set search_path = public as $$
declare
  local_now timestamp := now() at time zone 'Asia/Tashkent';
  sunday date := (local_now::date + ((7 - extract(isodow from local_now)::int) % 7));
  starts timestamptz;
  ids bigint[];
  new_id bigint;
begin
  starts := (sunday + time '20:00') at time zone 'Asia/Tashkent';
  if starts <= now() then
    sunday := sunday + 7;
    starts := (sunday + time '20:00') at time zone 'Asia/Tashkent';
  end if;
  if exists (select 1 from contests where starts_at between starts - interval '36 hours' and starts + interval '36 hours') then
    return null;
  end if;
  ids := contest_pick(45, null);
  if coalesce(array_length(ids, 1), 0) < 5 then return null; end if;
  insert into contests (title, question_ids, starts_at, ends_at, is_premium, kind)
  values ('Yakshanba chempionati — ' || extract(day from sunday)::int || '-' ||
            (array['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'])[extract(month from sunday)::int],
          ids, starts, starts + interval '90 minutes', false, 'weekly')
  returning id into new_id;

  insert into channel_posts (chat, send_at, text, buttons)
  values (p_chat, (sunday + time '12:00') at time zone 'Asia/Tashkent',
    '🏁 <b>Bugun 20:00 — Yakshanba chempionati!</b>' || chr(10) || chr(10) ||
    '📝 ' || array_length(ids, 1) || ' ta savol · 90 daqiqa · ishtirok bepul' || chr(10) ||
    '🎁 G''olibga — <b>1 oylik Premium</b>' || chr(10) ||
    '🏆 Natijalar va top-10 ertaga shu kanalda' || chr(10) || chr(10) ||
    'Hamma bir xil savollarni ishlaydi, javoblar musobaqa tugagach ochiladi.',
    jsonb_build_array(jsonb_build_array(jsonb_build_object('text', '🏁 Qatnashish', 'url', 'https://t.me/aplushuquq_bot?start=musobaqa'))));
  return new_id;
end $$;

-- Bugun boshlanadigan, hali bot orqali e'lon qilinmagan musobaqalar
create or replace function public.contests_to_broadcast() returns table (id bigint, title text, starts_at timestamptz, questions int, is_premium boolean, kind text)
language sql stable security definer set search_path = public as $$
  select c.id, c.title, c.starts_at, coalesce(array_length(c.question_ids, 1), 0), c.is_premium, c.kind from contests c
  where c.announced_at is null and c.starts_at > now()
    and (c.starts_at at time zone 'Asia/Tashkent')::date = (now() at time zone 'Asia/Tashkent')::date;
$$;

-- Haftalik chempionat g'olib(lar)iga (1-o'rin, teng bo'lsa — hammasi) 30 kun Premium, bir marta
create or replace function public.award_weekly_prize(p_contest bigint) returns uuid[]
language plpgsql volatile security definer set search_path = public as $$
declare
  winners uuid[];
  w uuid;
begin
  update contests set prize_awarded_at = now()
  where id = p_contest and kind = 'weekly' and finalized and prize_awarded_at is null;
  if not found then return '{}'; end if;
  select coalesce(array_agg(user_id), '{}') into winners from contest_entries where contest_id = p_contest and rank = 1;
  foreach w in array winners loop
    perform add_premium_days(w, 30, 'prize');
  end loop;
  return winners;
end $$;

revoke all on function public.ensure_weekly_contest(text), public.contests_to_broadcast(), public.award_weekly_prize(bigint) from public, anon, authenticated;
grant execute on function public.ensure_weekly_contest(text), public.contests_to_broadcast(), public.award_weekly_prize(bigint) to service_role;
