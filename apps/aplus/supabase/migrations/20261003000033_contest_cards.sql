-- Musobaqa: oraliq natija posti va ishtirokchilarga natija kartochkalari — har biri bir marta
alter table public.contests
  add column interim_posted_at timestamptz,
  add column cards_sent_at timestamptz;
