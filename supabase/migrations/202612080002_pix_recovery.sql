-- Called by the application only after an authenticated TichuPay lookup returned 404.
-- Never retire an attempt with evidence that the gateway created a charge.
create or replace function public.shop_expire_missing_pix(p_external text)
returns boolean language plpgsql set search_path = '' as $$
declare o public.shop_orders; a public.shop_payments; deadline timestamptz;
begin
  select * into o from public.shop_orders
    where id=(select order_id from public.shop_payments where external_id=p_external) for update;
  if not found or o.paid_at is not null or o.payment_state<>'pending' then return false; end if;
  select * into a from public.shop_payments where external_id=p_external for update;
  if a.state<>'creating' or a.gateway_id is not null or a.txid is not null or a.expires_at is not null or
     exists(select 1 from public.shop_payments where order_id=o.id and generation>a.generation) then
    return false;
  end if;
  deadline := least(a.created_at+interval '30 minutes', (o.delivery->>'paymentBy')::timestamptz);
  if now()<deadline+interval '1 minute' then return false; end if;
  update public.shop_payments set state='expired', checked_at=now() where external_id=p_external;
  update public.shop_orders set payment_state='expired' where id=o.id;
  return true;
end $$;

revoke execute on function public.shop_expire_missing_pix(text) from public, anon, authenticated;
grant execute on function public.shop_expire_missing_pix(text) to service_role;
