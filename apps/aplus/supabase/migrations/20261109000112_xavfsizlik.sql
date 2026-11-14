-- Xavfsizlik (09.11.2026): pullik savollar bankini ommaviy yuklab olishni yopish.
-- Avval har qanday kirgan foydalanuvchi /rest/v1/questions?select=* bilan butun nashr qilingan bankni olardi.
-- Endi faqat o'z urinishlaridagi (mashq, kunlik, imtihon, musobaqa, vazifa, takrorlash) savollar ko'rinadi —
-- barcha urinish turlarida question_ids to'ldirilgan (09.11 tekshirildi). Admin/kontent sahifalari service key bilan ishlaydi.
drop policy if exists questions_read on public.questions;
create policy questions_read on public.questions for select to authenticated
  using (
    status = 'published'
    and exists (select 1 from public.attempts a where a.user_id = (select auth.uid()) and questions.id = any (a.question_ids))
  );
create index if not exists attempts_user_id_idx on public.attempts (user_id);
