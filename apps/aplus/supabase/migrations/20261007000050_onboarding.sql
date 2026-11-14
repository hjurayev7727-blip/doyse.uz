-- Yangi foydalanuvchi tanishtiruvi: bir marta ko'rsatiladi. Hozirgi foydalanuvchilar — ko'rgan deb belgilanadi.
alter table public.profiles add column if not exists onboarded_at timestamptz;
update public.profiles set onboarded_at = now() where onboarded_at is null;
