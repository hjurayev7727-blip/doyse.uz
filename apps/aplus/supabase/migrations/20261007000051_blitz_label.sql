-- Blits urinishi uchun yorliq
alter table public.attempts drop constraint if exists attempts_label_check;
alter table public.attempts add constraint attempts_label_check check (label in ('diagnostic', 'smart', 'blitz'));
