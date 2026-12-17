create function public.shop_open_payment_attempts()
returns setof public.shop_payments
language sql stable set search_path = '' as $$
  select p.*
  from public.shop_payments p
  join public.shop_orders o on o.id=p.order_id
  where p.state in ('creating','pending')
    and o.payment_state='pending'
    and o.paid_at is null
  order by p.checked_at nulls first,p.created_at,p.external_id
  limit 10
$$;

revoke execute on function public.shop_open_payment_attempts() from public, anon, authenticated;
grant execute on function public.shop_open_payment_attempts() to service_role;
