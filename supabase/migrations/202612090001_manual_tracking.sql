alter table public.shop_orders add column if not exists email_automatic boolean not null default true;

-- Store the channel when the order is first created. Revisions and retries
-- keep the channel of the original order, including across deployments.
create or replace function public.shop_begin(p_access text, p_track text, p_buyer jsonb, p_items jsonb,
  p_total bigint, p_delivery jsonb, p_quote text, p_generation int, p_email_automatic boolean)
returns jsonb language plpgsql set search_path = '' as $$
begin
  if p_generation = 1 then
    insert into public.shop_orders(access_hash,tracking_hash,buyer,items,total_cents,delivery,quote_hash,email_automatic)
      values(p_access,p_track,p_buyer,p_items,p_total,p_delivery,p_quote,p_email_automatic)
      on conflict(access_hash) do nothing;
  end if;
  return public.shop_begin(p_access,p_track,p_buyer,p_items,p_total,p_delivery,p_quote,p_generation);
end $$;

create or replace function public.shop_queue_automatic_mail()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists(select 1 from public.shop_orders where id=new.order_id and not email_automatic) then
    return null;
  end if;
  return new;
end $$;

create or replace trigger shop_automatic_mail before insert on public.shop_mail
for each row execute function public.shop_queue_automatic_mail();

revoke execute on function public.shop_begin(text,text,jsonb,jsonb,bigint,jsonb,text,int,boolean),
  public.shop_queue_automatic_mail() from public, anon, authenticated;
grant execute on function public.shop_begin(text,text,jsonb,jsonb,bigint,jsonb,text,int,boolean) to service_role;
