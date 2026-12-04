-- SHAHIN APP multi-device cloud sync (run once in Supabase SQL Editor)
create extension if not exists pgcrypto;
create table if not exists public.shahin_cloud_state (
  id integer primary key check (id = 1),
  payload jsonb not null,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);
create table if not exists public.shahin_cloud_admin (
  id integer primary key default 1 check (id = 1),
  pin_hash text not null
);
create table if not exists public.shahin_cloud_sessions (
  token_hash text primary key,
  role text not null check (role in ('admin','dealer')),
  expires_at timestamptz not null
);
alter table public.shahin_cloud_state enable row level security;
alter table public.shahin_cloud_admin enable row level security;
alter table public.shahin_cloud_sessions enable row level security;
revoke all on public.shahin_cloud_state from anon, authenticated;
revoke all on public.shahin_cloud_admin from anon, authenticated;
revoke all on public.shahin_cloud_sessions from anon, authenticated;

create or replace function public.shahin_cloud_bootstrap(p_pin text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_token text; v_rev bigint;
begin
 if p_pin !~ '^[0-9]{6,12}$' then raise exception 'Admin PIN must be 6-12 digits'; end if;
 if exists(select 1 from shahin_cloud_admin where id=1) then raise exception 'Cloud already initialized; use PIN login'; end if;
 insert into shahin_cloud_admin(id,pin_hash) values(1,crypt(p_pin,gen_salt('bf')));
 insert into shahin_cloud_state(id,payload,revision) values(1,p_payload,1)
 on conflict(id) do update set payload=excluded.payload,revision=shahin_cloud_state.revision+1,updated_at=now();
 select revision into v_rev from shahin_cloud_state where id=1;
 v_token:=encode(gen_random_bytes(32),'hex');
 insert into shahin_cloud_sessions(token_hash,role,expires_at) values(encode(digest(v_token,'sha256'),'hex'),'admin',now()+interval '30 days');
 return jsonb_build_object('token',v_token,'role','admin','revision',v_rev);
end $$;

create or replace function public.shahin_cloud_login(p_role text, p_pin text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_token text; v_ok boolean:=false; v_rev bigint;
begin
 if p_role='admin' then
   if not exists(select 1 from shahin_cloud_admin where id=1) then raise exception 'CLOUD_NOT_INITIALIZED'; end if;
   select (pin_hash=crypt(p_pin,pin_hash)) into v_ok from shahin_cloud_admin where id=1;
 elsif p_role='dealer' then
   select exists(select 1 from shahin_cloud_state s, jsonb_each(coalesce(s.payload->'dealers','{}'::jsonb)) d where d.value->>'pin'=p_pin and coalesce((d.value->>'active')::boolean,true)) into v_ok;
   if not v_ok then select coalesce(payload->'dealer'->>'pin','')=p_pin into v_ok from shahin_cloud_state where id=1; end if;
 else raise exception 'Invalid role'; end if;
 if not coalesce(v_ok,false) then raise exception 'PIN incorrect or account not found'; end if;
 v_token:=encode(gen_random_bytes(32),'hex');
 insert into shahin_cloud_sessions(token_hash,role,expires_at) values(encode(digest(v_token,'sha256'),'hex'),p_role,now()+interval '30 days');
 select revision into v_rev from shahin_cloud_state where id=1;
 return jsonb_build_object('token',v_token,'role',p_role,'revision',v_rev);
end $$;

create or replace function public.shahin_cloud_read(p_token text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_role text; v_payload jsonb; v_rev bigint; v_updated timestamptz;
begin
 select role into v_role from shahin_cloud_sessions where token_hash=encode(digest(p_token,'sha256'),'hex') and expires_at>now();
 if v_role is null then raise exception 'Session expired; login again'; end if;
 select payload,revision,updated_at into v_payload,v_rev,v_updated from shahin_cloud_state where id=1;
 return jsonb_build_object('payload',v_payload,'revision',v_rev,'updated_at',v_updated);
end $$;

create or replace function public.shahin_cloud_write(p_token text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare v_role text; v_rev bigint; v_updated timestamptz;
begin
 select role into v_role from shahin_cloud_sessions where token_hash=encode(digest(p_token,'sha256'),'hex') and expires_at>now();
 if v_role is null then raise exception 'Session expired; login again'; end if;
 update shahin_cloud_state set payload=p_payload,revision=revision+1,updated_at=now() where id=1 returning revision,updated_at into v_rev,v_updated;
 return jsonb_build_object('revision',v_rev,'updated_at',v_updated);
end $$;

revoke all on function public.shahin_cloud_bootstrap(text,jsonb) from public;
revoke all on function public.shahin_cloud_login(text,text) from public;
revoke all on function public.shahin_cloud_read(text) from public;
revoke all on function public.shahin_cloud_write(text,jsonb) from public;
grant execute on function public.shahin_cloud_bootstrap(text,jsonb) to anon, authenticated;
grant execute on function public.shahin_cloud_login(text,text) to anon, authenticated;
grant execute on function public.shahin_cloud_read(text) to anon, authenticated;
grant execute on function public.shahin_cloud_write(text,jsonb) to anon, authenticated;

-- PIN-only login endpoint: determines Admin/Dealer role from the PIN.
-- The app calls this distinct RPC to avoid stale/ambiguous old function signatures.
create or replace function public.shahin_cloud_login_pin(p_pin text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  v_token text;
  v_role text;
  v_ok boolean := false;
  v_rev bigint;
  v_dealers jsonb;
begin
  if p_pin is null or p_pin !~ '^[0-9]{6,12}$' then
    raise exception 'PIN must be 6-12 digits';
  end if;

  if exists(select 1 from public.shahin_cloud_admin where id=1) then
    select (pin_hash = crypt(p_pin, pin_hash))
      into v_ok from public.shahin_cloud_admin where id=1;
    if coalesce(v_ok,false) then v_role := 'admin'; end if;
  end if;

  if v_role is null then
    select coalesce(payload->'dealers','{}'::jsonb)
      into v_dealers from public.shahin_cloud_state where id=1;

    if jsonb_typeof(v_dealers) = 'object' then
      select exists(
        select 1 from jsonb_each(v_dealers) d
        where d.value->>'pin' = p_pin
          and coalesce(nullif(d.value->>'active','')::boolean,true)
      ) into v_ok;
    elsif jsonb_typeof(v_dealers) = 'array' then
      select exists(
        select 1 from jsonb_array_elements(v_dealers) d(value)
        where d.value->>'pin' = p_pin
          and coalesce(nullif(d.value->>'active','')::boolean,true)
      ) into v_ok;
    else
      v_ok := false;
    end if;

    if not coalesce(v_ok,false) then
      select coalesce(payload->'dealer'->>'pin','') = p_pin
        into v_ok from public.shahin_cloud_state where id=1;
    end if;
    if coalesce(v_ok,false) then v_role := 'dealer'; end if;
  end if;

  if v_role is null then raise exception 'PIN incorrect or account not found'; end if;

  v_token := encode(gen_random_bytes(32),'hex');
  insert into public.shahin_cloud_sessions(token_hash,role,expires_at)
  values(encode(digest(v_token,'sha256'),'hex'),v_role,now()+interval '30 days');
  select revision into v_rev from public.shahin_cloud_state where id=1;
  return jsonb_build_object('token',v_token,'role',v_role,'revision',coalesce(v_rev,0));
end $$;
revoke all on function public.shahin_cloud_login_pin(text) from public;
grant execute on function public.shahin_cloud_login_pin(text) to anon, authenticated;
