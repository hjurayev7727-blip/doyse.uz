-- Savoldagi xato haqida xabar: admin qarori; tasdiqlansa savol muomaladan olinadi (review) va
-- shu savol bo'yicha birinchi tasdiqlangan xabar egasiga +3 kun Premium (bir marta).
alter table public.reports add column rewarded boolean not null default false;

create or replace function public.decide_report(p_report bigint, p_admin uuid, p_accept boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r reports%rowtype;
  first_one boolean;
begin
  if not exists (select 1 from profiles where id = p_admin and role in ('admin', 'reviewer')) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select * into r from reports where id = p_report for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if r.status <> 'open' then return jsonb_build_object('ok', false, 'reason', 'done', 'status', r.status); end if;
  if not p_accept then
    update reports set status = 'rejected' where id = p_report;
    return jsonb_build_object('ok', true, 'user_id', r.user_id, 'rewarded', false);
  end if;
  first_one := not exists (select 1 from reports where question_id = r.question_id and rewarded);
  update reports set status = 'accepted', rewarded = first_one where id = p_report;
  update questions set status = 'review' where id = r.question_id and status = 'published';
  if first_one then perform public.add_premium_days(r.user_id, 3, 'report'); end if;
  return jsonb_build_object('ok', true, 'user_id', r.user_id, 'rewarded', first_one, 'question_id', r.question_id);
end $$;
revoke all on function public.decide_report(bigint, uuid, boolean) from public, anon, authenticated;
grant execute on function public.decide_report(bigint, uuid, boolean) to service_role;
