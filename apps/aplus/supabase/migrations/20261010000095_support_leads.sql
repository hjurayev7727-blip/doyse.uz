-- Lid oqimi (10.10, @mabrurdev retsepti): operatorga kelgan so'rov → AI xulosa, harorat (hot/warm/cold), javob qoralamasi.
-- Foydalanuvchiga faqat inson tasdiqlagandan keyin ketadi: lead_decide qatorni atomik ravishda pending → sent/edited/rejected qiladi
-- (ikki operator bir vaqtda bossa ham faqat bittasi yuboradi). Faqat server (service role). Takror ishga tushirilsa ham xato bermaydi.

create table if not exists public.support_leads (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  user_id     uuid references public.profiles (id) on delete set null,
  telegram_id bigint,
  channel     text not null check (channel in ('bot', 'app')),
  name        text not null default '' check (length(name) <= 200),
  question    text not null check (length(question) between 1 and 3000),
  summary     text not null check (length(summary) between 1 and 300),
  temp        text not null check (temp in ('hot', 'warm', 'cold')),
  reason      text not null default '' check (length(reason) <= 200),
  draft       text not null check (length(draft) between 1 and 1200),
  cta         text not null default 'none' check (cta in ('none', 'premium', 'dars')),
  status      text not null default 'pending' check (status in ('pending', 'sent', 'edited', 'rejected')),
  sent_text   text check (length(sent_text) <= 3500),
  decided_by  uuid references public.profiles (id) on delete set null,
  decided_at  timestamptz,
  check (telegram_id is not null or user_id is not null),
  check ((status = 'pending') = (decided_at is null))
);
create index if not exists support_leads_pending_idx on public.support_leads (created_at desc) where status = 'pending';
create index if not exists support_leads_created_idx on public.support_leads (created_at desc);

-- Qaror: faqat pending bo'lsa o'zgaradi. p_status: sent (qoralama), edited (o'z matni), rejected.
-- Qaytaradi: yangilangan qator (jsonb) yoki null — allaqachon hal qilingan / topilmadi.
create or replace function public.lead_decide(p_lead bigint, p_by uuid, p_status text, p_text text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare r support_leads;
begin
  if p_status not in ('sent', 'edited', 'rejected') then raise exception 'bad status'; end if;
  update support_leads
     set status = p_status, decided_by = p_by, decided_at = now(),
         sent_text = case when p_status = 'rejected' then null else left(coalesce(nullif(trim(p_text), ''), draft), 3500) end
   where id = p_lead and status = 'pending'
  returning * into r;
  if not found then return null; end if;
  return to_jsonb(r);
end $$;

alter table public.support_leads enable row level security;
revoke all on public.support_leads from anon, authenticated;
revoke all on function public.lead_decide(bigint, uuid, text, text) from public, anon, authenticated;
grant all on public.support_leads to service_role;
grant execute on function public.lead_decide(bigint, uuid, text, text) to service_role;
