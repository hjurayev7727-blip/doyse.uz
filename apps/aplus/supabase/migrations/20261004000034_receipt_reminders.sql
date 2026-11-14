-- Chek: tarif tanlamay yuborilgan chek saqlanadi (tarif tanlangach yuboriladi); tarif tanlab chek yubormaganlarga bir martalik eslatma
alter table public.profiles
  add column bot_pay_file text,
  add column bot_pay_file_at timestamptz,
  add column bot_pay_reminded_at timestamptz;
