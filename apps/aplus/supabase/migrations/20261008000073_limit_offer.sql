-- Bepul limitga birinchi marta yetganda bir martalik shaxsiy taklif (−20%, 24 soat) — 08.10 qarori
alter table public.profiles add column if not exists limit_offer_at timestamptz;
