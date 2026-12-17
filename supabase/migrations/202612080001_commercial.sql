create table public.shop_delivery (
  uf text primary key check (uf in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
  min_days integer not null check (min_days between 1 and 90),
  max_days integer not null check (max_days between min_days and 90)
);
create table public.shop_paused (sku text primary key);
create table public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  reference bigint generated always as identity unique,
  access_hash text not null unique,
  tracking_hash text not null unique,
  created_at timestamptz not null default now(),
  buyer jsonb not null,
  items jsonb not null,
  total_cents bigint not null check (total_cents >= 100),
  freight_cents bigint not null default 0 check (freight_cents >= 0),
  delivery jsonb not null,
  quote_hash text not null,
  payment_state text not null default 'pending' check (payment_state in ('pending','paid','expired','cancelled','review')),
  paid_at timestamptz,
  admin_seen boolean not null default false
);
create table public.shop_payments (
  external_id text primary key,
  order_id uuid not null references public.shop_orders(id),
  generation integer not null check (generation > 0),
  gateway_id text unique,
  txid text unique,
  state text not null default 'creating' check (state in ('creating','pending','paid','expired','cancelled','review')),
  pix text,
  qr text,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  checked_at timestamptz,
  unique(order_id, generation)
);
create unique index shop_one_live_attempt on public.shop_payments(order_id)
  where state in ('creating','pending','paid','review');
create table public.shop_volumes (
  id uuid primary key,
  order_id uuid not null references public.shop_orders(id),
  carrier text not null,
  carrier_code text not null,
  shipped_at timestamptz not null,
  arrival_date date not null,
  state text not null check (state in ('shipped','in_transit','delivered','exception')),
  items jsonb not null,
  unique(order_id, carrier, carrier_code)
);
create table public.shop_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.shop_orders(id),
  kind text not null,
  at timestamptz not null default now(),
  volume_id uuid references public.shop_volumes(id),
  state text,
  arrival_date date
);
create table public.shop_mail (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.shop_orders(id),
  kind text not null check (kind in ('paid','merchant','shipment','forecast')),
  event_id bigint references public.shop_events(id),
  unique nulls not distinct (order_id, kind, event_id),
  payload jsonb,
  state text not null default 'queued' check (state in ('queued','sent','attention')),
  attempts int not null default 0,
  first_attempt timestamptz,
  next_attempt timestamptz not null default now(),
  provider_id text
);
create table public.shop_limits (bucket text primary key, hits integer not null, until_at timestamptz not null);
create index shop_open_payments on public.shop_payments(checked_at nulls first) where state in ('pending','creating');
create index shop_event_order on public.shop_events(order_id,id);
create index shop_volume_order on public.shop_volumes(order_id);
create index shop_mail_due on public.shop_mail(next_attempt) where state = 'queued';

-- Only the application server can access commercial data. Supabase Auth is used separately for staff.
do $$ declare t text;
begin
  foreach t in array array['shop_delivery','shop_paused','shop_orders','shop_payments','shop_volumes','shop_events','shop_mail','shop_limits'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select, insert, update, delete on public.%I to service_role',t);
  end loop;
end $$;
grant usage, select on sequence public.shop_orders_reference_seq, public.shop_events_id_seq, public.shop_mail_id_seq to service_role;

create function public.shop_rate(p_bucket text, p_limit int, p_seconds int) returns boolean
language sql set search_path = '' as $$
  insert into public.shop_limits as r(bucket,hits,until_at)
    values(p_bucket,1,now()+make_interval(secs=>p_seconds))
  on conflict(bucket) do update set
    hits=case when r.until_at<=now() then 1 else least(r.hits+1,p_limit+1) end,
    until_at=case when r.until_at<=now() then excluded.until_at else r.until_at end
  returning hits <= p_limit;
$$;

create function public.shop_begin(p_access text, p_track text, p_buyer jsonb, p_items jsonb,
  p_total bigint, p_delivery jsonb, p_quote text, p_generation int)
returns jsonb language plpgsql set search_path = '' as $$
declare o public.shop_orders; a public.shop_payments; n int;
begin
  if p_generation = 1 then
    insert into public.shop_orders(access_hash,tracking_hash,buyer,items,total_cents,delivery,quote_hash)
      values(p_access,p_track,p_buyer,p_items,p_total,p_delivery,p_quote)
      on conflict(access_hash) do nothing;
  end if;
  select * into o from public.shop_orders where access_hash=p_access for update;
  if not found then return jsonb_build_object('error','Pedido não encontrado.'); end if;
  select * into a from public.shop_payments where order_id=o.id order by generation desc limit 1;
  if a.generation=p_generation then
    if o.quote_hash<>p_quote then return jsonb_build_object('error','Esta tentativa já tem outro pedido.'); end if;
    return jsonb_build_object('order',to_jsonb(o),'payment',to_jsonb(a));
  end if;
  n := coalesce(a.generation,0)+1;
  if p_generation<>n or (n>1 and (a.state not in ('expired','cancelled') or o.paid_at is not null or o.payment_state='review')) then
    return jsonb_build_object('error','A cobrança anterior ainda está em andamento.');
  end if;
  if n>1 then
    if o.buyer<>p_buyer or o.items<>p_items or o.total_cents<>p_total then
      return jsonb_build_object('error','A sacola mudou. Inicie um novo pedido.');
    end if;
    update public.shop_orders set quote_hash=p_quote,delivery=p_delivery,payment_state='pending'
      where id=o.id returning * into o;
  end if;
  insert into public.shop_payments(external_id,order_id,generation)
    values('ADS-'||o.id::text||'-'||n,o.id,n) returning * into a;
  return jsonb_build_object('order',to_jsonb(o),'payment',to_jsonb(a));
end $$;

create function public.shop_observe(p_external text,p_gateway text,p_txid text,p_state text,
  p_amount bigint,p_paid_at timestamptz,p_pix text,p_qr text,p_expires timestamptz)
returns text language plpgsql set search_path = '' as $$
declare o public.shop_orders; a public.shop_payments; k text; collision boolean;
begin
  select * into o from public.shop_orders where id=(select order_id from public.shop_payments where external_id=p_external) for update;
  if not found then return 'unknown'; end if;
  select * into a from public.shop_payments where external_id=p_external for update;
  collision := exists(select 1 from public.shop_payments where external_id<>p_external and (gateway_id=p_gateway or txid=p_txid));
  if p_state='review' or o.total_cents<>p_amount or collision or
     (a.gateway_id is not null and a.gateway_id is distinct from p_gateway) or
     (a.txid is not null and a.txid is distinct from p_txid) or
     (p_state='paid' and o.paid_at is not null and a.state<>'paid') then
    if o.payment_state<>'review' then
      update public.shop_orders set payment_state='review' where id=o.id;
      insert into public.shop_events(order_id,kind) values(o.id,'payment_review');
    end if;
    return 'review';
  end if;
  if o.payment_state='review' then return 'review'; end if;
  if a.state='paid' or (a.state in ('expired','cancelled') and p_state<>'paid') then return a.state; end if;
  if p_state='paid' and exists(select 1 from public.shop_payments where order_id=o.id and generation>a.generation) then
    update public.shop_orders set payment_state='review' where id=o.id;
    insert into public.shop_events(order_id,kind) values(o.id,'payment_review');
    return 'review';
  end if;
  update public.shop_payments set state=p_state,gateway_id=p_gateway,txid=p_txid,
    pix=coalesce(p_pix,pix),qr=coalesce(p_qr,qr),expires_at=coalesce(p_expires,expires_at),checked_at=now()
    where external_id=p_external;
  update public.shop_orders set payment_state=p_state,paid_at=coalesce(paid_at,p_paid_at)
    where id=o.id;
  if p_state='paid' then
    insert into public.shop_events(order_id,kind) values(o.id,'paid');
    foreach k in array array['paid','merchant'] loop
      insert into public.shop_mail(order_id,kind) values(o.id,k) on conflict do nothing;
    end loop;
  end if;
  return p_state;
end $$;

create function public.shop_save_volume(p_order uuid,p_volume uuid,p_carrier text,p_code text,
  p_shipped timestamptz,p_arrival date,p_state text,p_items jsonb)
returns text language plpgsql set search_path = '' as $$
declare o public.shop_orders; v public.shop_volumes; e bigint; k text; invalid boolean;
begin
  select * into o from public.shop_orders where id=p_order for update;
  if not found or o.payment_state<>'paid' then return 'Registre volumes apenas em pedidos pagos.'; end if;
  select * into v from public.shop_volumes where id=p_volume;
  if found and v.order_id<>p_order then return 'Volume inválido.'; end if;
  if date_trunc('minute',p_shipped)<date_trunc('minute',o.paid_at) or p_shipped>now() or p_arrival<(p_shipped at time zone 'America/Sao_Paulo')::date then
    return 'Confira a data de despacho e a previsão.';
  end if;
  p_shipped := greatest(p_shipped,o.paid_at);
  if exists(select 1 from public.shop_volumes where order_id=p_order and id<>p_volume and carrier=p_carrier and carrier_code=p_code) then
    return 'Este código já está em outro volume do pedido.';
  end if;
  with assigned as (
    select piece->>'sku' sku, sum((piece->>'quantity')::int) qty from (
      select jsonb_array_elements(items) piece from public.shop_volumes where order_id=p_order and id<>p_volume
      union all select jsonb_array_elements(p_items)
    ) x group by 1
  ), ordered as (
    select item->>'sku' sku,(item->>'quantity')::int qty from jsonb_array_elements(o.items) item
  ) select exists(select 1 from assigned a left join ordered b using(sku) where b.qty is null or a.qty>b.qty) into invalid;
  if invalid then return 'A quantidade dos volumes excede a quantidade comprada.'; end if;
  if v.id is not null and (v.carrier,v.carrier_code,v.shipped_at,v.arrival_date,v.state,v.items)
       is not distinct from (p_carrier,p_code,p_shipped,p_arrival,p_state,p_items) then return null; end if;
  insert into public.shop_volumes(id,order_id,carrier,carrier_code,shipped_at,arrival_date,state,items)
    values(p_volume,p_order,p_carrier,p_code,p_shipped,p_arrival,p_state,p_items)
    on conflict(id) do update set carrier=excluded.carrier,carrier_code=excluded.carrier_code,
      shipped_at=excluded.shipped_at,arrival_date=excluded.arrival_date,state=excluded.state,items=excluded.items;
  k := case when v.id is null then 'shipment' when v.arrival_date<>p_arrival then 'forecast' else 'volume_update' end;
  insert into public.shop_events(order_id,kind,volume_id,state,arrival_date)
    values(p_order,k,p_volume,p_state,p_arrival) returning id into e;
  if k in ('shipment','forecast') then
    insert into public.shop_mail(order_id,kind,event_id,payload) values(p_order,k,e,
      jsonb_build_object('carrier',p_carrier,'code',p_code,'arrival',p_arrival));
  end if;
  return null;
end $$;

create function public.shop_claim_mail() returns setof public.shop_mail
language sql set search_path = '' as $$
  update public.shop_mail set attempts=attempts+1,first_attempt=coalesce(first_attempt,now()),
    next_attempt=now()+interval '5 minutes'
  where id in (select id from public.shop_mail where state='queued' and next_attempt<=now()
    order by id limit 10 for update skip locked)
  returning *;
$$;

revoke execute on function public.shop_rate(text,int,int),
  public.shop_begin(text,text,jsonb,jsonb,bigint,jsonb,text,int),
  public.shop_observe(text,text,text,text,bigint,timestamptz,text,text,timestamptz),
  public.shop_save_volume(uuid,uuid,text,text,timestamptz,date,text,jsonb),
  public.shop_claim_mail() from public, anon, authenticated;
grant execute on function public.shop_rate(text,int,int),
  public.shop_begin(text,text,jsonb,jsonb,bigint,jsonb,text,int),
  public.shop_observe(text,text,text,text,bigint,timestamptz,text,text,timestamptz),
  public.shop_save_volume(uuid,uuid,text,text,timestamptz,date,text,jsonb),
  public.shop_claim_mail() to service_role;
