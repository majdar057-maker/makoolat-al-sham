begin;
create table if not exists sham_show_private.referrals(
 user_id uuid primary key references auth.users on delete restrict,
 code text not null unique check(code ~ '^SH-[A-F0-9]{12}$')
);
create table if not exists sham_show_private.driver_last(
 order_id bigint primary key references public.sham_show_orders(id) on delete cascade,
 driver uuid not null references auth.users on delete restrict,
 lat double precision not null check(lat between -90 and 90),
 lon double precision not null check(lon between -180 and 180),
 updated_at timestamptz not null default clock_timestamp()
);
alter table sham_show_private.referrals enable row level security;
alter table sham_show_private.driver_last enable row level security;
revoke all on sham_show_private.referrals,sham_show_private.driver_last from public,anon,authenticated;
alter table public.sham_show_orders
 add column if not exists order_note text check(length(order_note)<=240),
 add column if not exists eta_at timestamptz;
create function sham_show_private.referral_code() returns text
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); val text;
begin
 if u is null or not exists(select 1 from sham_show_private.customers where user_id=u) then raise exception 'customer required' using errcode='42501';end if;
 select code into val from sham_show_private.referrals where user_id=u;
 if val is not null then return val;end if;
 insert into sham_show_private.referrals as r (user_id,code)
 values(u,'SH-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)))
 on conflict(user_id) do update set code=r.code returning code into val;
 return val;
end $$;
create function public.sham_show_referral_code() returns text
language sql security invoker set search_path='' as $$select sham_show_private.referral_code()$$;
create function sham_show_private.ping_driver(p_order bigint,p_lat double precision,p_lon double precision) returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or p_lat is null or p_lon is null or not(p_lat between -90 and 90 and p_lon between -180 and 180) then raise exception 'invalid location' using errcode='22023';end if;
 perform 1 from public.sham_show_orders where id=p_order and status='assigned' and type='delivery' and driver=u for update;
 if not found then raise exception 'assigned driver only' using errcode='42501';end if;
 insert into sham_show_private.driver_last as x(order_id,driver,lat,lon,updated_at)
 values(p_order,u,p_lat,p_lon,clock_timestamp())
 on conflict(order_id) do update set driver=excluded.driver,lat=excluded.lat,lon=excluded.lon,updated_at=excluded.updated_at
 where x.updated_at<clock_timestamp()-interval '4 seconds';
 return true;
end $$;
create function sham_show_private.last_driver(p_order bigint)
returns table(lat double precision,lon double precision,updated_at timestamptz)
language sql stable security definer set search_path='' as $$
 select l.lat,l.lon,l.updated_at
 from sham_show_private.driver_last l join public.sham_show_orders o on o.id=l.order_id
 where o.id=p_order and o.status='assigned' and o.type='delivery' and o.driver=l.driver
 and (o.customer=auth.uid() or o.driver=auth.uid()) and l.updated_at>now()-interval '90 seconds'
$$;
create function sham_show_private.stop_driver(p_order bigint) returns boolean
language sql security definer set search_path='' as $$
 with d as (delete from sham_show_private.driver_last where order_id=p_order and driver=auth.uid() returning 1)
 select exists(select 1 from d)
$$;
create function public.sham_show_driver_ping(p_order bigint,p_lat double precision,p_lon double precision) returns boolean
language sql security invoker set search_path='' as $$select sham_show_private.ping_driver(p_order,p_lat,p_lon)$$;
create function public.sham_show_driver_last(p_order bigint) returns table(lat double precision,lon double precision,updated_at timestamptz)
language sql stable security invoker set search_path='' as $$select * from sham_show_private.last_driver(p_order)$$;
create function public.sham_show_driver_stop(p_order bigint) returns boolean
language sql security invoker set search_path='' as $$select sham_show_private.stop_driver(p_order)$$;
create function sham_show_private.erase_driver() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status<>'assigned' or new.driver is distinct from old.driver then
  delete from sham_show_private.driver_last where order_id=new.id;
 end if;
 return new;
end $$;
create trigger sham_show_erase_driver after update of status,driver on public.sham_show_orders
for each row execute function sham_show_private.erase_driver();

create function sham_show_private.set_eta() returns trigger
language plpgsql security definer set search_path='' as $$
declare m integer; s text; start_at timestamptz:=now();
begin
 select d.eta_minutes,d.state into m,s from public.sham_show_branch_display d where d.branch=new.branch;
 if s='closed' then raise exception 'branch is not accepting orders' using errcode='22023';end if;
 if m is not null and new.type='delivery' then
  if new.time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  then start_at:=(((now() at time zone 'Asia/Damascus')::date + new.time::time) at time zone 'Asia/Damascus');end if;
  new.eta_at:=start_at+make_interval(mins=>m);
 end if;
 return new;
end $$;
create trigger sham_show_set_eta before insert on public.sham_show_orders
for each row execute function sham_show_private.set_eta();

create function sham_show_private.place_features(p_branch text,p_lines jsonb,p_type text,p_destination text,p_time text,p_request uuid,p_expected_price bigint,p_contact_phone text default null,p_pin jsonb default null,p_note text default null)
returns public.sham_show_orders language plpgsql security definer set search_path='' as $$
declare o public.sham_show_orders; u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from sham_show_private.customers where user_id=u) then raise exception 'customer required' using errcode='42501';end if;
 if p_request is null or p_expected_price is null or p_expected_price<0 or length(coalesce(p_note,''))>240 then
  raise exception 'invalid checkout details' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('sham-request:'||u::text||':'||p_request::text,0));
 select * into o from public.sham_show_orders where customer=u and request_key=p_request;
 if found then
  if o.price is distinct from p_expected_price then raise exception 'cart price changed; refresh and reconfirm' using errcode='22023';end if;
  return o;
 end if;
 select * into o from sham_show_private.place(p_branch,p_lines,p_type,p_destination,p_time,p_request,p_contact_phone,p_pin);
 if o.price is distinct from p_expected_price then raise exception 'cart price changed; refresh and reconfirm' using errcode='22023';end if;
 if nullif(btrim(p_note),'') is not null then update public.sham_show_orders set order_note=btrim(p_note) where id=o.id returning * into o;end if;
 return o;
end $$;
create function public.sham_show_place_features(p_branch text,p_lines jsonb,p_type text,p_destination text,p_time text,p_request uuid,p_expected_price bigint,p_contact_phone text default null,p_pin jsonb default null,p_note text default null)
returns public.sham_show_orders language sql security invoker set search_path='' as $$
 select sham_show_private.place_features(p_branch,p_lines,p_type,p_destination,p_time,p_request,p_expected_price,p_contact_phone,p_pin,p_note)
$$;
revoke all on function sham_show_private.erase_driver(),sham_show_private.set_eta() from public,anon,authenticated;
revoke all on function sham_show_private.referral_code(),public.sham_show_referral_code(),sham_show_private.ping_driver(bigint,double precision,double precision),public.sham_show_driver_ping(bigint,double precision,double precision),sham_show_private.last_driver(bigint),public.sham_show_driver_last(bigint),sham_show_private.stop_driver(bigint),public.sham_show_driver_stop(bigint),sham_show_private.place_features(text,jsonb,text,text,text,uuid,bigint,text,jsonb,text),public.sham_show_place_features(text,jsonb,text,text,text,uuid,bigint,text,jsonb,text) from public,anon,authenticated;
grant execute on function sham_show_private.referral_code(),public.sham_show_referral_code(),sham_show_private.ping_driver(bigint,double precision,double precision),public.sham_show_driver_ping(bigint,double precision,double precision),sham_show_private.last_driver(bigint),public.sham_show_driver_last(bigint),sham_show_private.stop_driver(bigint),public.sham_show_driver_stop(bigint),sham_show_private.place_features(text,jsonb,text,text,text,uuid,bigint,text,jsonb,text),public.sham_show_place_features(text,jsonb,text,text,text,uuid,bigint,text,jsonb,text) to authenticated;
commit;