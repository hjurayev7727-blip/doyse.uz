-- 10.10: «Kun qahramoni» — kunning barcha topshiriqlarini birinchi yopgan o'quvchi (20:00 hisobida)
insert into public.badges (code, title, description, icon) values
  ('day_hero', 'Kun qahramoni', 'Guruhda kunning barcha topshiriqlarini birinchi bo‘lib yopdingiz', '🥇')
on conflict (code) do nothing;
