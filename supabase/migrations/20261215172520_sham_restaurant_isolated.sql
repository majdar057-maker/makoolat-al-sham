-- Only for a new, empty restaurant Supabase project. Never run on XO.
begin;
create schema sham_private;
revoke all on schema sham_private from public, anon, authenticated;
grant usage on schema sham_private to authenticated;

create table public.sham_branches (
 id text primary key check (id ~ '^[a-z0-9-]{1,60}$'),
 name text not null, address text not null default '', active boolean not null default false,
 lat real check (lat between -90 and 90), lon real check (lon between -180 and 180),
 delivery_fee integer not null default 0 check (delivery_fee between 0 and 100000000)
);
create table public.sham_products (
 id text primary key check (id ~ '^[a-z0-9-]{1,60}$'),
 name text not null,category text not null,image text,description text not null default '',badge text not null default ''
);
create table public.sham_branch_menu (
 branch text references public.sham_branches on delete restrict,
 product text references public.sham_products on delete restrict,
 price integer not null check (price between 0 and 100000000),
 stock integer not null default 0 check (stock between 0 and 1000000),
 primary key (branch,product)
);
create table public.sham_staff (
 user_id uuid primary key references auth.users on delete restrict,
 branch text references public.sham_branches on delete restrict,
 role text not null check (role in ('sales','delivery','admin')),
 display_name text not null check (length(display_name) between 1 and 100),
 available boolean not null default false,
 check ((role = 'admin') = (branch is null))
);
create table public.sham_orders (
 id bigint generated always as identity primary key,
 branch text not null references public.sham_branches on delete restrict,
 customer uuid not null references auth.users on delete restrict,
 driver uuid references public.sham_staff(user_id) on delete restrict,
 status text not null default 'new' check(status in ('new','accepted','ready','assigned','done','cancelled')),
 type text not null check(type in ('pickup','delivery')),
 destination text, time text, contact_phone text, pin jsonb,
 lines jsonb not null, sub bigint not null check(sub >= 0),
 price bigint not null check(price >= 0), delivery_fee integer not null check(delivery_fee >= 0),
 at timestamptz not null default now(),done_at timestamptz, assigned_at timestamptz,
 request_key uuid not null, unique(customer,request_key)
);
create table public.sham_order_events (
 id bigint generated always as identity primary key, order_id bigint not null references public.sham_orders on delete restrict,
 kind text not null, reason text, actor uuid not null references auth.users on delete restrict, at timestamptz not null default now()
);
create table public.sham_reviews (
 order_id bigint primary key references public.sham_orders on delete restrict,
 food integer not null check(food between 1 and 5), speed integer not null check(speed between 1 and 5),
 at timestamptz not null default now()
);
create index sham_staff_scope on public.sham_staff(branch,role,user_id);
create index sham_orders_branch_date on public.sham_orders(branch,at desc);
create index sham_orders_customer_date on public.sham_orders(customer,at desc);
create index sham_orders_driver_date on public.sham_orders(driver,assigned_at desc);
create unique index sham_one_busy_driver on public.sham_orders(driver) where driver is not null and status='assigned';
create index sham_event_order on public.sham_order_events(order_id,id);

alter table public.sham_branches enable row level security;
alter table public.sham_products enable row level security;
alter table public.sham_branch_menu enable row level security;
alter table public.sham_staff enable row level security;
alter table public.sham_orders enable row level security;
alter table public.sham_order_events enable row level security;
alter table public.sham_reviews enable row level security;

-- A locked-down, non-API schema for privilege checks and controlled mutations.
create function sham_private.is_staff(p_branch text,p_want text) returns boolean language sql stable security definer set search_path='' as $$
 select exists (select 1 from public.sham_staff x where x.user_id=(select auth.uid()) and
   (x.role='admin' or (x.branch=p_branch and x.role=p_want)))
$$;
create function sham_private.can_see_staff(p_user uuid,p_branch text) returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid())=p_user or exists(select 1 from public.sham_staff s where s.user_id=(select auth.uid())
  and (s.role='admin' or (s.role='sales' and s.branch=p_branch)))
$$;
create function sham_private.order_visible(p_order bigint) returns boolean language sql stable security definer set search_path='' as $$
 select exists (
 select 1 from public.sham_orders o where o.id=p_order and (
   o.customer=(select auth.uid()) or sham_private.is_staff(o.branch,'sales') or
   (o.driver=(select auth.uid()) and sham_private.is_staff(o.branch,'delivery'))
 ))
$$;

create policy sham_branch_catalog on public.sham_branches for select to anon,authenticated using(true);
create policy sham_product_catalog on public.sham_products for select to anon,authenticated using(true);
create policy sham_menu_catalog on public.sham_branch_menu for select to anon,authenticated using(true);
create policy sham_staff_branch on public.sham_staff for select to authenticated using(sham_private.can_see_staff(user_id,branch));
create policy sham_order_scope on public.sham_orders for select to authenticated using(
 customer=(select auth.uid()) or sham_private.is_staff(branch,'sales') or
 (driver=(select auth.uid()) and sham_private.is_staff(branch,'delivery'))
);
-- No order audit actor IDs disclosed to customers or delivery personnel.
create policy sham_event_staff on public.sham_order_events for select to authenticated using(
 exists(select 1 from public.sham_orders o where o.id=order_id and sham_private.is_staff(o.branch,'sales'))
);
create policy sham_review_scope on public.sham_reviews for select to authenticated using(
 exists(select 1 from public.sham_orders o where o.id=order_id and
  (o.customer=(select auth.uid()) or sham_private.is_staff(o.branch,'sales')))
);

revoke all on public.sham_branches,public.sham_products,public.sham_branch_menu,public.sham_staff,public.sham_orders,public.sham_order_events,public.sham_reviews from public,anon,authenticated;
grant select on public.sham_branches,public.sham_products,public.sham_branch_menu to anon,authenticated;
grant select on public.sham_staff,public.sham_orders,public.sham_order_events,public.sham_reviews to authenticated;

-- One order write lock per branch; held for stock, driver selection, and status mutations.
-- The input JSON never supplies prices, names, order owners or roles.
create function sham_private.reserved_lines(p_branch text,p_lines jsonb) returns jsonb language plpgsql set search_path='' as $$
declare a jsonb; x record; result jsonb:='[]';
begin
 if p_lines is null or jsonb_typeof(p_lines)<>'array' then raise exception 'invalid lines'; end if;
 if jsonb_array_length(p_lines) not between 1 and 40 then raise exception 'invalid line count'; end if;
 for a in select value from jsonb_array_elements(p_lines) order by value->>'id' loop
  if jsonb_typeof(a)<>'object' or coalesce(a->>'id','') !~ '^[a-z0-9-]{1,60}$' or
     coalesce(a->>'qty','') !~ '^([1-9]|[1-4][0-9]|50)$' or char_length(coalesce(a->>'note','')) > 240 then
    raise exception 'invalid item';
  end if;
  select i.product, i.price, i.stock, p.name into x
    from public.sham_branch_menu i join public.sham_products p on p.id=i.product
    where i.branch=p_branch and i.product=a->>'id' for update of i;
  if not found or x.stock < (a->>'qty')::integer then raise exception 'insufficient stock'; end if;
  update public.sham_branch_menu set stock=stock-(a->>'qty')::integer where branch=p_branch and product=x.product;
  result:=result||jsonb_build_array(jsonb_build_object('id',x.product,'name',x.name,'price',x.price,
    'qty',(a->>'qty')::integer,'note',coalesce(a->>'note','')));
 end loop;
 return result;
end $$;

create function sham_private.release_lines(p_branch text,p_lines jsonb) returns void language sql set search_path='' as $$
 update public.sham_branch_menu i set stock=i.stock+line.qty
 from (select a->>'id' as id,sum((a->>'qty')::integer)::integer as qty from jsonb_array_elements(p_lines) a group by 1) line
 where i.branch=p_branch and i.product=line.id
$$;

create function sham_private.place(p_branch text,p_lines jsonb,p_type text,p_destination text,p_time text,p_request uuid,p_contact_phone text default null,p_pin jsonb default null)
returns public.sham_orders language plpgsql security definer set search_path='' as $$
declare o public.sham_orders; b public.sham_branches; payload jsonb; subtotal bigint; delivery integer;
  u uuid:=auth.uid();
begin
 if u is null then raise exception 'sign in required' using errcode='42501'; end if;
 if p_request is null or p_type is null or p_type not in ('pickup','delivery') then raise exception 'invalid checkout'; end if;
 if p_type='delivery' and (p_destination is null or length(btrim(p_destination)) not between 3 and 300)
 then raise exception 'invalid destination'; end if;
 if p_contact_phone is not null and p_contact_phone !~ '^[+]?[0-9]{7,15}$' then raise exception 'invalid contact phone'; end if;
 if p_pin is not null then
   if jsonb_typeof(p_pin)<>'object' or jsonb_typeof(p_pin->'lat') is distinct from 'number' or jsonb_typeof(p_pin->'lon') is distinct from 'number' then raise exception 'invalid pin'; end if;
   if abs((p_pin->>'lat')::numeric)>90 or abs((p_pin->>'lon')::numeric)>180 then raise exception 'invalid pin'; end if;
 end if;
 if nullif(p_time,'') is not null and p_time<>'الآن' then
   if p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'invalid time'; end if;
   if p_time::time <= (now() at time zone 'Asia/Damascus')::time then raise exception 'choose a later time today'; end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('sham-request:'||u::text||':'||p_request::text,0));
 select * into o from public.sham_orders where customer=u and request_key=p_request;
 if found then return o; end if;
 select * into b from public.sham_branches where id=p_branch and active for update;
 if not found then raise exception 'branch is not accepting orders'; end if;
 payload:=sham_private.reserved_lines(p_branch,p_lines);
 select sum((x->>'price')::bigint*(x->>'qty')::integer) into subtotal from jsonb_array_elements(payload) x;
 delivery:=case when p_type='delivery' then b.delivery_fee else 0 end;
 insert into public.sham_orders(branch,customer,type,destination,time,lines,sub,price,delivery_fee,request_key,contact_phone,pin)
 values(p_branch,u,p_type,case when p_type='delivery' then btrim(p_destination) else null end,coalesce(nullif(p_time,''),'الآن'),
 payload,subtotal,subtotal+delivery,delivery,p_request,case when p_type='delivery' then p_contact_phone end,case when p_type='delivery' then p_pin end) returning * into o;
 insert into public.sham_order_events(order_id,kind,actor) values(o.id,'new',u);
 return o;
end $$;

create function sham_private.find_driver(p_branch text) returns uuid language sql stable set search_path='' as $$
 select x.user_id from public.sham_staff x
 where x.branch=p_branch and x.role='delivery' and x.available
 and not exists(select 1 from public.sham_orders o where o.driver=x.user_id and o.status='assigned')
 order by
  (select count(*) from public.sham_orders o where o.driver=x.user_id and
    o.assigned_at >= (date_trunc('day',now() at time zone 'Asia/Damascus') at time zone 'Asia/Damascus') and
    o.assigned_at < ((date_trunc('day',now() at time zone 'Asia/Damascus')+interval '1 day') at time zone 'Asia/Damascus')),
  x.user_id
 limit 1
$$;

create function sham_private.advance(p_order bigint,p_next text) returns public.sham_orders language plpgsql security definer set search_path='' as $$
declare o public.sham_orders; current_branch text; selected uuid; previous text; u uuid:=auth.uid();
begin
 select branch into current_branch from public.sham_orders where id=p_order;
 if not found or u is null then raise exception 'order not available' using errcode='42501'; end if;
 if not sham_private.is_staff(current_branch,'sales') and not sham_private.is_staff(current_branch,'delivery')
 then raise exception 'order not available' using errcode='42501'; end if;
 perform 1 from public.sham_branches where id=current_branch for update;
 select * into o from public.sham_orders where id=p_order for update;
 previous:=o.status;
 if not ((sham_private.is_staff(o.branch,'sales') and (
 (o.status='new' and p_next='accepted') or (o.status='accepted' and p_next='ready') or
 (o.status='ready' and o.type='delivery' and p_next='assigned') or
 (o.status='ready' and o.type='pickup' and p_next='done'))) or
 (o.status='assigned' and p_next='done' and (
 sham_private.is_staff(o.branch,'sales') or (o.driver=u and sham_private.is_staff(o.branch,'delivery')))))
 or p_next is null then raise exception 'transition not permitted' using errcode='42501'; end if;
 if o.type='delivery' and p_next in ('ready','assigned') then
   selected:=sham_private.find_driver(o.branch);
   if selected is not null then p_next:='assigned'; else p_next:='ready'; end if;
 else selected:=o.driver;
 end if;
 if p_next=previous then return o; end if;
 if p_next='assigned' and previous='accepted' then
  insert into public.sham_order_events(order_id,kind,actor) values(o.id,'ready',u);
 end if;
 update public.sham_orders set status=p_next,driver=selected,
 assigned_at=case when p_next='assigned' then now() else assigned_at end,
 done_at=case when p_next='done' then now() else null end
 where id=p_order returning * into o;
 insert into public.sham_order_events(order_id,kind,actor) values(o.id,p_next,u);
 return o;
end $$;

create function sham_private.change_order(p_order bigint,p_lines jsonb,p_reason text,p_cancel boolean)
returns public.sham_orders language plpgsql security definer set search_path='' as $$
declare o public.sham_orders; current_branch text; payload jsonb; subtotal bigint; u uuid:=auth.uid();
begin
 select branch into current_branch from public.sham_orders where id=p_order;
 if not found or u is null or not sham_private.is_staff(current_branch,'sales')
 then raise exception 'order not available' using errcode='42501'; end if;
 if coalesce(length(btrim(p_reason)),0) not between 3 and 300 then raise exception 'reason required'; end if;
 perform 1 from public.sham_branches where id=current_branch for update;
 select * into o from public.sham_orders where id=p_order for update;
 if o.status not in ('new','accepted','ready') then raise exception 'order is no longer editable'; end if;
 perform sham_private.release_lines(o.branch,o.lines);
 if p_cancel then
   update public.sham_orders set status='cancelled' where id=o.id returning * into o;
 else
   payload:=sham_private.reserved_lines(o.branch,p_lines);
   select sum((x->>'price')::bigint*(x->>'qty')::integer) into subtotal from jsonb_array_elements(payload) x;
   update public.sham_orders set lines=payload,sub=subtotal,price=subtotal+delivery_fee where id=o.id returning * into o;
 end if;
 insert into public.sham_order_events(order_id,kind,reason,actor) values(o.id,case when p_cancel then 'cancelled' else 'edited' end,btrim(p_reason),u);
 return o;
end $$;

create function sham_private.review(p_order bigint,p_food int,p_speed int)
returns public.sham_reviews language plpgsql security definer set search_path='' as $$
declare r public.sham_reviews; u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from public.sham_orders o where o.id=p_order and o.customer=u and o.status='done')
 then raise exception 'order not available' using errcode='42501'; end if;
 insert into public.sham_reviews(order_id,food,speed) values(p_order,p_food,p_speed)
 returning * into r;
 return r;
end $$;

create function sham_private.driver_available(p_available boolean)
returns public.sham_staff language plpgsql security definer set search_path='' as $$
declare x public.sham_staff; u uuid:=auth.uid(); b text;
begin
 select branch into b from public.sham_staff where user_id=u and role='delivery';
 if not found or p_available is null then raise exception 'driver required' using errcode='42501'; end if;
 perform 1 from public.sham_branches where id=b for update;
 update public.sham_staff set available=p_available where user_id=u and role='delivery' returning * into x;
 return x;
end $$;

create function sham_private.menu_set(p_branch text,p_product text,p_price int,p_stock int)
returns public.sham_branch_menu language plpgsql security definer set search_path='' as $$
declare line public.sham_branch_menu;
begin
 if (select auth.uid()) is null or not sham_private.is_staff(null,'admin') then raise exception 'admin required' using errcode='42501'; end if;
 perform 1 from public.sham_branches where id=p_branch for update;
 insert into public.sham_branch_menu(branch,product,price,stock) values(p_branch,p_product,p_price,p_stock)
 on conflict (branch,product) do update set price=excluded.price,stock=excluded.stock returning * into line;
 return line;
end $$;

-- The helper parameters never grant a role. All entry points re-check auth.uid().
revoke execute on all functions in schema sham_private from public,anon,authenticated;
grant execute on function sham_private.is_staff(text,text),sham_private.can_see_staff(uuid,text) to authenticated;
grant execute on function sham_private.place(text,jsonb,text,text,text,uuid,text,jsonb),sham_private.advance(bigint,text),
 sham_private.change_order(bigint,jsonb,text,boolean),sham_private.review(bigint,int,int),
 sham_private.driver_available(boolean),sham_private.menu_set(text,text,int,int) to authenticated;

create function public.sham_place(p_branch text,p_lines jsonb,p_type text,p_destination text,p_time text,p_request uuid,p_contact_phone text default null,p_pin jsonb default null)
 returns public.sham_orders language sql security invoker set search_path='' as $$
 select sham_private.place(p_branch,p_lines,p_type,p_destination,p_time,p_request,p_contact_phone,p_pin)
$$;
create function public.sham_advance(p_order bigint,p_next text)
 returns public.sham_orders language sql security invoker set search_path='' as $$
 select sham_private.advance(p_order,p_next)
$$;
create function public.sham_change(p_order bigint,p_lines jsonb,p_reason text)
 returns public.sham_orders language sql security invoker set search_path='' as $$
 select sham_private.change_order(p_order,p_lines,p_reason,false)
$$;
create function public.sham_cancel(p_order bigint,p_reason text)
 returns public.sham_orders language sql security invoker set search_path='' as $$
 select sham_private.change_order(p_order,null,p_reason,true)
$$;
create function public.sham_review(p_order bigint,p_food int,p_speed int)
 returns public.sham_reviews language sql security invoker set search_path='' as $$
 select sham_private.review(p_order,p_food,p_speed)
$$;
create function public.sham_driver_available(p_available boolean)
 returns public.sham_staff language sql security invoker set search_path='' as $$
 select sham_private.driver_available(p_available)
$$;
create function public.sham_menu_set(p_branch text,p_product text,p_price int,p_stock int)
 returns public.sham_branch_menu language sql security invoker set search_path='' as $$
 select sham_private.menu_set(p_branch,p_product,p_price,p_stock)
$$;
revoke execute on function public.sham_place(text,jsonb,text,text,text,uuid,text,jsonb),public.sham_advance(bigint,text),
 public.sham_change(bigint,jsonb,text),public.sham_cancel(bigint,text),public.sham_review(bigint,int,int),
 public.sham_driver_available(boolean),public.sham_menu_set(text,text,int,int) from public,anon,authenticated;
grant execute on function public.sham_place(text,jsonb,text,text,text,uuid,text,jsonb),public.sham_advance(bigint,text),
 public.sham_change(bigint,jsonb,text),public.sham_cancel(bigint,text),public.sham_review(bigint,int,int),
 public.sham_driver_available(boolean),public.sham_menu_set(text,text,int,int) to authenticated;

-- Supabase uses RLS when filtering events from these replicated tables.
-- There are no DELETE events or direct customer bulk writes.
do $$
begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  execute 'alter publication supabase_realtime add table public.sham_orders, public.sham_reviews, public.sham_order_events, public.sham_staff, public.sham_branch_menu';
 end if;
end $$;
commit;
