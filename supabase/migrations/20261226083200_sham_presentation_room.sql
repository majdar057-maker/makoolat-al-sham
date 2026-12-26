-- Private synthetic presentation data only. Does not read or modify existing tables.
create schema if not exists sham_presentation;
revoke all on schema sham_presentation from public, anon, authenticated;
create table if not exists sham_presentation.rooms (
  token_hash bytea primary key,
  payload jsonb not null,
  rev bigint not null default 0,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  check (octet_length(payload::text) <= 4000000)
);
alter table sham_presentation.rooms enable row level security;
revoke all on sham_presentation.rooms from public, anon, authenticated;

create or replace function public.sham_presentation_exchange_v1(
  p_token text, p_expected bigint default null, p_payload jsonb default null
) returns jsonb language plpgsql security definer
set search_path = pg_catalog, pg_temp
as $$
declare r sham_presentation.rooms%rowtype;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' then
    return jsonb_build_object('ok',false);
  end if;
  select * into r from sham_presentation.rooms
    where token_hash=sha256(convert_to(p_token,'UTF8')) and expires_at>now() for update;
  if not found then return jsonb_build_object('ok',false); end if;
  if p_payload is null then
    return jsonb_build_object('ok',true,'rev',r.rev,'payload',r.payload);
  end if;
  if p_expected is distinct from r.rev then
    return jsonb_build_object('ok',true,'conflict',true,'rev',r.rev,'payload',r.payload);
  end if;
  if jsonb_typeof(p_payload->'state') is distinct from 'object'
    or jsonb_typeof(p_payload->'settings') is distinct from 'object'
    or jsonb_typeof(p_payload->'state'->'orders') is distinct from 'array'
    or jsonb_array_length(p_payload->'state'->'orders')>300
    or octet_length(p_payload::text)>4000000 then
    return jsonb_build_object('ok',false);
  end if;
  update sham_presentation.rooms set payload=p_payload,rev=rev+1,updated_at=now()
    where token_hash=r.token_hash returning * into r;
  return jsonb_build_object('ok',true,'rev',r.rev,'payload',r.payload);
end $$;
revoke all on function public.sham_presentation_exchange_v1(text,bigint,jsonb) from public, authenticated;
grant execute on function public.sham_presentation_exchange_v1(text,bigint,jsonb) to anon;
