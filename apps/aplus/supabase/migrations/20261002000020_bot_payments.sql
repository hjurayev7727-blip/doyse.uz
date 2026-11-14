-- Botda Premium sotib olish: foydalanuvchi tarifni tanlaydi (bot_pay_plan), keyin chek rasmini botga yuboradi.
alter table public.profiles
  add column bot_pay_plan text,
  add column bot_pay_at timestamptz;
