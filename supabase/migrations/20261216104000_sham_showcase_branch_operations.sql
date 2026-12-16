-- Showroom project ONLY. Apply after the existing sham_show_* schema.
begin;
create table if not exists sham_show_private.approved_branch_media (
 branch text not null references public.sham_show_branches(id) on delete cascade,
 photo text not null check (length(photo)<=1600 and photo ~ '^https://[a-zA-Z0-9][a-zA-Z0-9.-]*/[^[:space:]<>]*$'),
 primary key(branch,photo)
);
revoke all on sham_show_private.approved_branch_media from public,anon,authenticated;

create table if not exists public.sham_show_branch_display (
 branch text primary key references public.sham_show_branches(id) on delete cascade,
 state text not null check(state in ('available','busy','crowded','closed')),
 eta_minutes int check(eta_minutes between 0 and 600),
 photo text,
 foreign key(branch,photo) references sham_show_private.approved_branch_media(branch,photo)
);
create table if not exists public.sham_show_branch_managers (
 branch text primary key references public.sham_show_branches(id) on delete cascade,
 user_id uuid not null unique references auth.users(id) on delete restrict,
 username text not null unique check(username ~ '^manager-show-[a-z0-9][a-z0-9-]{0,40}$')
);
create table if not exists sham_show_private.manager_allowlist (
 username text primary key check(username ~ '^manager-show-[a-z0-9][a-z0-9-]{0,40}$'),
 email text not null unique check(email=username||'@sham-accounts.example.invalid')
);
revoke all on sham_show_private.manager_allowlist from public,anon,authenticated;

create table if not exists public.sham_show_promotions (
 id bigint generated always as identity primary key,
 branch text not null references public.sham_show_branches(id) on delete cascade,
 audience text not null check(audience in ('customer','cashier','both')),
 title text not null check(length(btrim(title)) between 1 and 100),
 body text not null check(length(btrim(body)) between 1 and 700),
 created_at timestamptz not null default now()
);
create index if not exists sham_show_promotions_branch_created on public.sham_show_promotions(branch,created_at desc);

create table if not exists public.sham_show_item_costs (
 branch text not null, product text not null,
 unit_cost integer not null check(unit_cost between 0 and 100000000),
 primary key(branch,product),
 foreign key(branch,product) references public.sham_show_branch_menu(branch,product) on delete restrict
);
create table if not exists sham_show_private.order_cost_snapshot (
 order_id bigint not null references public.sham_show_orders(id) on delete cascade,
 product text not null, unit_cost integer check(unit_cost >= 0),
 primary key(order_id,product)
);
revoke all on sham_show_private.order_cost_snapshot from public,anon,authenticated;

create or replace function sham_show_private.has_manage(p_branch text) returns boolean
language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and (
   sham_show_private.is_staff(null,'admin') or exists (
      select 1 from public.sham_show_branch_managers m where m.branch=p_branch and m.user_id=(select auth.uid())
   )
 )
$$;

alter table public.sham_show_branch_display enable row level security;
alter table public.sham_show_branch_managers enable row level security;
alter table public.sham_show_promotions enable row level security;
alter table public.sham_show_item_costs enable row level security;
revoke all on public.sham_show_branch_display,public.sham_show_branch_managers,public.sham_show_promotions,public.sham_show_item_costs from public,anon,authenticated;
grant select on public.sham_show_branch_display to anon,authenticated;
grant select on public.sham_show_branch_managers,public.sham_show_promotions,public.sham_show_item_costs to authenticated;

create policy sham_show_display_read on public.sham_show_branch_display for select to anon,authenticated using(true);
create policy sham_show_mgr_read on public.sham_show_branch_managers for select to authenticated using(
 user_id=(select auth.uid()) or sham_show_private.is_staff(null,'admin')
);
create policy sham_show_cost_manage on public.sham_show_item_costs for select to authenticated using(sham_show_private.has_manage(branch));

create or replace function sham_show_private.branch_display_set(p_branch text,p_state text,p_eta_minutes int,p_photo text)
returns public.sham_show_branch_display language plpgsql security definer set search_path='' as $$
declare rec public.sham_show_branch_display; url text:=nullif(btrim(p_photo),'');
begin
 if not sham_show_private.has_manage(p_branch) then raise exception 'manager required' using errcode='42501'; end if;
 perform 1 from public.sham_show_branches b where b.id=p_branch for update;
 if not found then raise exception 'invalid branch'; end if;
 if p_photo is null then select d.photo into url from public.sham_show_branch_display d where d.branch=p_branch; end if;
 if url is not null and not exists(select 1 from sham_show_private.approved_branch_media a where a.branch=p_branch and a.photo=url)
 then raise exception 'photo not approved for this branch' using errcode='42501'; end if;
 if p_state='closed' then p_eta_minutes:=null; end if;
 insert into public.sham_show_branch_display(branch,state,eta_minutes,photo) values(p_branch,p_state,p_eta_minutes,url)
 on conflict (branch) do update set state=excluded.state,eta_minutes=excluded.eta_minutes,photo=excluded.photo
 returning * into rec;
 return rec;
end $$;

create or replace function sham_show_private.manager_set(p_branch text,p_username text)
returns public.sham_show_branch_managers language plpgsql security definer set search_path='' as $$
declare rec public.sham_show_branch_managers; selected_user uuid; uname text:=lower(btrim(p_username));
begin
 if (select auth.uid()) is null or not sham_show_private.is_staff(null,'admin')
 then raise exception 'global admin required' using errcode='42501'; end if;
 if uname is null or uname !~ '^manager-show-[a-z0-9][a-z0-9-]{0,40}$' then raise exception 'unapproved manager account'; end if;
 select u.id into selected_user from sham_show_private.manager_allowlist a
 join auth.users u on lower(u.email)=a.email
 where a.username=uname and split_part(lower(u.email),'@',1)=uname and u.email_confirmed_at is not null
 for update of u;
 if not found or exists(select 1 from public.sham_show_staff s where s.user_id=selected_user)
 then raise exception 'unapproved manager account'; end if;
 insert into public.sham_show_branch_managers(branch,user_id,username) values(p_branch,selected_user,uname)
 on conflict(branch) do update set user_id=excluded.user_id,username=excluded.username
 returning * into rec;
 return rec;
end $$;

create or replace function sham_show_private.promotion_add(p_branch text,p_audience text,p_title text,p_body text)
returns public.sham_show_promotions language plpgsql security definer set search_path='' as $$
declare rec public.sham_show_promotions;
begin
 if not sham_show_private.has_manage(p_branch) then raise exception 'manager required' using errcode='42501'; end if;
 insert into public.sham_show_promotions(branch,audience,title,body) values(p_branch,case p_audience when 'customers' then 'customer' when 'cashiers' then 'cashier' else p_audience end,btrim(p_title),btrim(p_body))
 returning * into rec;
 return rec;
end $$;

create or replace function sham_show_private.item_finance_set(p_branch text,p_product text,p_price int,p_stock int,p_unit_cost int)
returns public.sham_show_branch_menu language plpgsql security definer set search_path='' as $$
declare rec public.sham_show_branch_menu;
begin
 if not sham_show_private.has_manage(p_branch) then raise exception 'manager required' using errcode='42501'; end if;
 perform 1 from public.sham_show_branches b where b.id=p_branch for update;
 if not found then raise exception 'invalid branch'; end if;
 insert into public.sham_show_branch_menu(branch,product,price,stock) values(p_branch,p_product,p_price,p_stock)
 on conflict (branch,product) do update set price=excluded.price,stock=excluded.stock returning * into rec;
 if p_unit_cost is not null then
  insert into public.sham_show_item_costs(branch,product,unit_cost) values(p_branch,p_product,p_unit_cost)
  on conflict (branch,product) do update set unit_cost=excluded.unit_cost;
 else
  delete from public.sham_show_item_costs where branch=p_branch and product=p_product;
 end if;
 return rec;
end $$;

create or replace function sham_show_private.snapshot_order_costs() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='UPDATE' then
  if old.status in ('done','cancelled') or new.branch<>old.branch then
   raise exception 'historical cost snapshot cannot be moved or changed';
  end if;
 end if;
 -- Existing snapshots are not updated on price/cost changes. Old lines lacking a snapshot remain unknown.
 insert into sham_show_private.order_cost_snapshot(order_id,product,unit_cost)
 select new.id, line->>'id', case when TG_OP='INSERT' then c.unit_cost
   when exists(select 1 from jsonb_array_elements(old.lines) v where v->>'id'=line->>'id') then null
   else c.unit_cost end
 from jsonb_array_elements(new.lines) line
 left join public.sham_show_item_costs c on c.branch=new.branch and c.product=line->>'id'
 on conflict(order_id,product) do nothing;
 return new;
end $$;
create trigger sham_show_line_cost_snapshot after insert or update of lines on public.sham_show_orders
for each row execute function sham_show_private.snapshot_order_costs();

create or replace function sham_show_private.sales_margin(p_branch text,p_date date)
returns table(product text,name text,qty bigint,revenue bigint,food_cost bigint,margin bigint,missing_qty bigint)
language plpgsql stable security definer set search_path='' as $$
begin
 if p_branch is null or p_date is null or not (sham_show_private.has_manage(p_branch) or sham_show_private.is_staff(p_branch,'sales'))
 then raise exception 'cashier or manager required' using errcode='42501'; end if;
 return query with daily as (
  select line->>'id' as sku,line->>'name' as label,(line->>'qty')::bigint as units,
    (line->>'price')::bigint*(line->>'qty')::bigint as sale,(line->>'qty')::bigint*c.unit_cost as cost
  from public.sham_show_orders o
  cross join lateral jsonb_array_elements(o.lines) line
  left join sham_show_private.order_cost_snapshot c on c.order_id=o.id and c.product=line->>'id'
  where o.branch=p_branch and o.status='done'
   and o.done_at>=(p_date::timestamp at time zone 'Asia/Damascus')
   and o.done_at<((p_date+1)::timestamp at time zone 'Asia/Damascus')
 ) select sku,max(label),sum(units)::bigint,sum(sale)::bigint,
   case when count(*)=count(cost) then sum(cost)::bigint end,
   case when count(*)=count(cost) then (sum(sale)-sum(cost))::bigint end,
   coalesce(sum(units) filter(where cost is null),0)::bigint
 from daily group by sku order by max(label),sku;
end $$;

create or replace function sham_show_private.promotion_visible(p_branch text,p_audience text)
returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and (
  sham_show_private.has_manage(p_branch) or
  (p_audience in ('cashier','both') and sham_show_private.is_staff(p_branch,'sales')) or
  (p_audience in ('customer','both') and exists (
    select 1 from sham_show_private.customers c where c.user_id=(select auth.uid())
  ))
 )
$$;
create policy sham_show_promotion_read on public.sham_show_promotions for select to authenticated using(
 sham_show_private.promotion_visible(branch,audience)
);
create policy sham_show_order_manager on public.sham_show_orders for select to authenticated using(sham_show_private.has_manage(branch));
create policy sham_show_event_manager on public.sham_show_order_events for select to authenticated using(
 exists(select 1 from public.sham_show_orders o where o.id=order_id and sham_show_private.has_manage(o.branch))
);
create policy sham_show_review_manager on public.sham_show_reviews for select to authenticated using(
 exists(select 1 from public.sham_show_orders o where o.id=order_id and sham_show_private.has_manage(o.branch))
);

create or replace function public.sham_show_branch_display_set(p_branch text,p_state text,p_eta_minutes int,p_photo text)
returns public.sham_show_branch_display language sql security invoker set search_path='' as $$
 select sham_show_private.branch_display_set(p_branch,p_state,p_eta_minutes,p_photo)
$$;
create or replace function public.sham_show_manager_set(p_branch text,p_username text)
returns public.sham_show_branch_managers language sql security invoker set search_path='' as $$
 select sham_show_private.manager_set(p_branch,p_username)
$$;
create or replace function public.sham_show_promotion_add(p_branch text,p_audience text,p_title text,p_body text)
returns public.sham_show_promotions language sql security invoker set search_path='' as $$
 select sham_show_private.promotion_add(p_branch,p_audience,p_title,p_body)
$$;
create or replace function public.sham_show_item_finance_set(p_branch text,p_product text,p_price int,p_stock int,p_unit_cost int)
returns public.sham_show_branch_menu language sql security invoker set search_path='' as $$
 select sham_show_private.item_finance_set(p_branch,p_product,p_price,p_stock,p_unit_cost)
$$;
create or replace function public.sham_show_sales_margin(p_branch text,p_date date)
returns table(product text,name text,qty bigint,revenue bigint,food_cost bigint,margin bigint,missing_qty bigint)
language sql stable security invoker set search_path='' as $$
 select * from sham_show_private.sales_margin(p_branch,p_date)
$$;

revoke execute on function sham_show_private.has_manage(text),sham_show_private.promotion_visible(text,text),
 sham_show_private.branch_display_set(text,text,int,text),sham_show_private.manager_set(text,text),
 sham_show_private.promotion_add(text,text,text,text),sham_show_private.item_finance_set(text,text,int,int,int),
 sham_show_private.snapshot_order_costs(),sham_show_private.sales_margin(text,date),
 public.sham_show_branch_display_set(text,text,int,text),public.sham_show_manager_set(text,text),
 public.sham_show_promotion_add(text,text,text,text),public.sham_show_item_finance_set(text,text,int,int,int),
 public.sham_show_sales_margin(text,date) from public,anon,authenticated;
grant execute on function sham_show_private.has_manage(text),sham_show_private.promotion_visible(text,text),
 sham_show_private.branch_display_set(text,text,int,text),sham_show_private.manager_set(text,text),
 sham_show_private.promotion_add(text,text,text,text),sham_show_private.item_finance_set(text,text,int,int,int),
 sham_show_private.sales_margin(text,date),public.sham_show_branch_display_set(text,text,int,text),
 public.sham_show_manager_set(text,text),public.sham_show_promotion_add(text,text,text,text),
 public.sham_show_item_finance_set(text,text,int,int,int),public.sham_show_sales_margin(text,date) to authenticated;
commit;
