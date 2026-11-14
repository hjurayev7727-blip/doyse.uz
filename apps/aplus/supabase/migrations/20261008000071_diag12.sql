-- Diagnostika 20 → 12 savol (07.10: ko'pchilik 1–3-savolda tashlab ketgan, tugatish o'rtacha 15 daqiqa).
-- Har sohadan 2 ta + 2 ta qo'shimcha; faqat qisqa turlar (single, fill_blank) — moslashtirish va amaliy vaziyatsiz.
create or replace function public.start_diagnostic(p_user uuid) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  existing uuid;
  ids bigint[];
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('diag:' || p_user::text));
  select id into existing from attempts
   where user_id = p_user and mode = 'practice' and label = 'diagnostic' and finished_at is null
   order by started_at desc limit 1;
  if existing is not null then return existing; end if;

  select coalesce(array_agg(id order by dom, rn), '{}') into ids from (
    select id, dom, rn from (
      select q.id, public.domain_of(d.number) dom,
             row_number() over (partition by public.domain_of(d.number) order by abs(q.difficulty - 2), random()) rn
      from questions q left join documents d on d.id = q.document_id
      where q.status = 'published' and q.pool = 'practice' and q.type in ('single', 'fill_blank')
    ) s where rn <= 3
    order by rn, random() limit 12
  ) picked;
  if coalesce(array_length(ids, 1), 0) = 0 then raise exception 'no_questions' using errcode = 'P0001'; end if;

  insert into attempts (user_id, mode, label, question_ids) values (p_user, 'practice', 'diagnostic', ids) returning id into new_id;
  return new_id;
end $$;

-- Diagnostikani tashlab ketganlarga bir martalik eslatma (2 soatdan keyin); hozirgi tugallanmaganlar allaqachon xabar olgan
alter table public.profiles add column if not exists diag_reminded_at timestamptz;
update public.profiles p set diag_reminded_at = now()
where p.diagnostic_at is null and exists (select 1 from public.attempts a where a.user_id = p.id and a.label = 'diagnostic' and a.finished_at is null);
