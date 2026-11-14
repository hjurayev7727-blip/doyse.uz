-- 09.10: har guruh o'z kalendarida (MAGIC — kursni boshidan, Du–Sha). Guruh rejasidagi kun → asl kurs kuni (quiz savollari, materiallar),
-- jonli quiz kunlari guruhga qarab (1-GROUP Du–Pa, MAGIC Du–Ju).
alter table public.course_items add column if not exists source_day date;
alter table public.groups add column if not exists quiz_days smallint[] not null default '{1,2,3,4}';
