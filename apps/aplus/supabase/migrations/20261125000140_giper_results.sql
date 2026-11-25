-- GIPER (25.11.2026, APL-0008): 21:00 qog'oz test (G-NN) javoblari botga yoziladi, bot baholaydi.
-- Har talaba har variantga bitta qator (qayta yuborsa — oxirgisi). Reyting 22:30 dagi kalit bilan guruhga chiqadi.
create table if not exists public.giper_results (
  variant text not null,
  tg_user_id bigint not null,
  name text,
  username text,
  correct int not null,
  closed int not null,
  open int not null,
  answered int not null,
  late boolean not null default false,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (variant, tg_user_id)
);
alter table public.giper_results enable row level security;
