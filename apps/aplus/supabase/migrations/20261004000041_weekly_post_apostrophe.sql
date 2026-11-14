-- Haftalik chempionat e'loni: o‘/g‘ belgilari (G‘olibga)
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
    '🎁 G‘olibga — <b>1 oylik Premium</b>' || chr(10) ||
    '🏆 Natijalar va top-10 ertaga shu kanalda' || chr(10) || chr(10) ||
    'Hamma bir xil savollarni ishlaydi, javoblar musobaqa tugagach ochiladi.',
    jsonb_build_array(jsonb_build_array(jsonb_build_object('text', '🏁 Qatnashish', 'url', 'https://t.me/aplushuquq_bot?start=musobaqa'))));
  return new_id;
end $$;
