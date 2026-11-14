-- Asosiy (chegirmasiz) narx. price_uzs undan kichik bo'lsa — tarif chegirmada: mijozga eski narx ustidan chizilib ko'rsatiladi.
-- Kelishuv (egasi, 2026-10-01): asosiy narxlar 1 oy — 49 000, 3 oy — 129 000; hozirgi 29 000 / 59 000 — chegirma.
alter table public.plans add column list_price_uzs int check (list_price_uzs is null or list_price_uzs > 0);
comment on column public.plans.list_price_uzs is 'Asosiy (chegirmasiz) narx; price_uzs undan kichik bo''lsa — chegirma';

update public.plans set list_price_uzs = 49000 where code = 'oy1' and list_price_uzs is null;
update public.plans set list_price_uzs = 129000 where code = 'oy3' and list_price_uzs is null;
