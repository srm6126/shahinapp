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

-- ============================================================
-- v10: মোবাইল + PIN দিয়ে Cloud Account Login (Admin ও Dealer)
-- নতুন ডিভাইসে Cloud-এর Account দিয়েই লগইন হয়, তাই Local ডেটা খালি থাকলেও সব দেখা যায়।
-- Admin PIN বদলালে pin_hash-ও নিজে থেকে আপডেট হয় (পুরোনো hash সমস্যা আর হবে না)।
-- ============================================================
create or replace function public.shahin_cloud_login_account(p_mobile text, p_pin text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  v_token text;
  v_role text;
  v_status text;
  v_name text;
  v_rev bigint;
  v_payload jsonb;
  v_mobile text := regexp_replace(coalesce(p_mobile,''),'[^0-9]','','g');
  v_rec jsonb;
begin
  if v_mobile = '' or p_pin is null then
    raise exception 'Mobile number and PIN required';
  end if;

  select payload, revision into v_payload, v_rev from public.shahin_cloud_state where id=1;
  if v_payload is null then raise exception 'Cloud not initialized'; end if;

  -- ১) payload.users থেকে মোবাইল + PIN মিলিয়ে অ্যাকাউন্ট খোঁজা
  select d.value into v_rec
    from jsonb_each(coalesce(v_payload->'users','{}'::jsonb)) d
   where regexp_replace(coalesce(d.value->>'mobile',''),'[^0-9]','','g') = v_mobile
     and coalesce(d.value->>'pin','') = p_pin
   limit 1;

  if v_rec is not null then
    v_role := coalesce(v_rec->>'role','dealer');
    v_status := coalesce(v_rec->>'status','active');
    v_name := coalesce(v_rec->>'name','');
    if v_role not in ('admin','dealer') then
      raise exception 'Only Admin and Dealer accounts can log in';
    end if;
    if v_status = 'pending' then raise exception 'ACCOUNT_PENDING'; end if;
    if v_status in ('inactive','rejected') then raise exception 'ACCOUNT_INACTIVE'; end if;
  end if;

  -- ২) Admin: payload.adminMobile + adminPin (অথবা পুরোনো pin_hash)
  if v_role is null then
    if regexp_replace(coalesce(v_payload->>'adminMobile',''),'[^0-9]','','g') = v_mobile then
      if coalesce(v_payload->>'adminPin','') = p_pin then
        v_role := 'admin';
      else
        select (pin_hash = crypt(p_pin, pin_hash)) into v_role
          from public.shahin_cloud_admin where id=1;
        if coalesce(v_role,'') <> '' and v_role is not null then
          v_role := 'admin';
        else
          v_role := null;
        end if;
      end if;
    end if;
  end if;

  if v_role is null then raise exception 'Mobile or PIN incorrect'; end if;

  -- ৩) Admin PIN বদলে থাকলে hash ঠিক করে দেওয়া (নিরাপদে)
  if v_role = 'admin' and coalesce(v_payload->>'adminPin','') <> '' then
    if exists(select 1 from public.shahin_cloud_admin where id=1) then
      update public.shahin_cloud_admin
         set pin_hash = crypt(v_payload->>'adminPin', gen_salt('bf'))
       where id=1 and pin_hash <> crypt(v_payload->>'adminPin', pin_hash);
    else
      insert into public.shahin_cloud_admin(id,pin_hash)
      values(1, crypt(v_payload->>'adminPin', gen_salt('bf')));
    end if;
  end if;

  v_token := encode(gen_random_bytes(32),'hex');
  insert into public.shahin_cloud_sessions(token_hash,role,expires_at)
  values(encode(digest(v_token,'sha256'),'hex'),v_role,now()+interval '30 days');

  return jsonb_build_object('token',v_token,'role',v_role,'revision',coalesce(v_rev,0),'name',coalesce(v_name,''),'mobile',v_mobile);
end $$;
revoke all on function public.shahin_cloud_login_account(text,text) from public;
grant execute on function public.shahin_cloud_login_account(text,text) to anon, authenticated;

-- ============================================================
-- v10: নতুন Dealer Registration সরাসরি Cloud-এ Pending হিসেবে জমা হয়
-- ফলে Admin অন্য ডিভাইসে লগইন করলেও আবেদনটি দেখতে পায়।
-- ============================================================
create or replace function public.shahin_cloud_register(p_name text, p_mobile text, p_pin text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  v_payload jsonb;
  v_rev bigint;
  v_mobile text := regexp_replace(coalesce(p_mobile,''),'[^0-9]','','g');
  v_id text;
begin
  if v_mobile = '' then raise exception 'Mobile number required'; end if;
  if p_pin !~ '^[0-9]{4,12}$' then raise exception 'PIN must be 4-12 digits'; end if;

  select payload, revision into v_payload, v_rev from public.shahin_cloud_state where id=1 for update;
  if v_payload is null then raise exception 'Cloud not initialized'; end if;

  if exists(
    select 1 from jsonb_each(coalesce(v_payload->'users','{}'::jsonb)) d
     where regexp_replace(coalesce(d.value->>'mobile',''),'[^0-9]','','g') = v_mobile
  ) then
    raise exception 'Account already exists for this mobile';
  end if;

  v_id := 'u_pending_' || substr(md5(random()::text || clock_timestamp()::text),1,10);
  v_payload := jsonb_set(
    v_payload,
    array['users', v_id],
    jsonb_build_object(
      'id', v_id, 'name', coalesce(p_name,''), 'mobile', v_mobile, 'pin', p_pin,
      'role','dealer', 'status','pending', 'createdAt', to_jsonb(now())
    ),
    true
  );

  update public.shahin_cloud_state
     set payload = v_payload, revision = revision + 1, updated_at = now()
   where id = 1
   returning revision into v_rev;

  return jsonb_build_object('ok',true,'id',v_id,'revision',v_rev);
end $$;
revoke all on function public.shahin_cloud_register(text,text,text) from public;
grant execute on function public.shahin_cloud_register(text,text,text) to anon, authenticated;

