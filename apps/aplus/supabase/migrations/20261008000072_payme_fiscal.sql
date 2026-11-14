-- Payme fiskal chek (Merchant API): CheckPerformTransaction javobiga "detail" qo'shiladi —
-- Payme chekni shu ma'lumot bilan o'zi yaratadi va fiskallashtiradi (2026-10-08, Payme talabi).
-- IKPU 10899001001000000 «Прочие образовательные услуги», qadoq 1236092 «человек», QQS 0% (aylanma soliq).
-- Chekdagi nom — umumiy «Ta'lim xizmati» (foydalanuvchi qarori).
-- Asosiy mantiq o'zgarmaydi: eski funksiya payme_rpc_core bo'lib qoladi, ustiga yupqa qobiq.

alter function public.payme_rpc(text, jsonb) rename to payme_rpc_core;
revoke all on function public.payme_rpc_core(text, jsonb) from public, anon, authenticated;

create or replace function public.payme_rpc(p_method text, p_params jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r jsonb := payme_rpc_core(p_method, p_params);
  o payme_orders%rowtype;
begin
  if p_method <> 'CheckPerformTransaction' or not (r ? 'result') then return r; end if;
  select * into o from payme_orders where code = p_params -> 'account' ->> 'order_id';
  return jsonb_build_object('result', (r -> 'result') || jsonb_build_object('detail', jsonb_build_object(
    'receipt_type', 0,
    'items', jsonb_build_array(jsonb_build_object(
      'title', 'Ta''lim xizmati',
      'price', o.amount_uzs::bigint * 100,
      'count', 1,
      'code', '10899001001000000',
      'package_code', '1236092',
      'vat_percent', 0
    ))
  )));
end $$;

revoke all on function public.payme_rpc(text, jsonb) from public, anon, authenticated;
grant execute on function public.payme_rpc(text, jsonb), public.payme_rpc_core(text, jsonb) to service_role;
