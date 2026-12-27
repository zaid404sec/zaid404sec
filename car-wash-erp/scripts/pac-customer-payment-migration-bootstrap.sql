-- Test-only prerequisites for executing the additive payment migration on an
-- ephemeral PostgreSQL instance in CI. This file is never run against Supabase.
create role anon nologin;
create role authenticated nologin;

create schema auth;
create table auth.users (
  id uuid primary key
);
create or replace function auth.uid()
returns uuid
language sql
stable
as $auth$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $auth$;

create table public.washdesk_workspaces (
  id uuid primary key,
  owner_auth_user_id uuid not null references auth.users(id),
  business_name text not null default 'Prime Auto Care'
);
create table public.washdesk_workspace_members (
  workspace_id uuid not null references public.washdesk_workspaces(id),
  auth_user_id uuid not null references auth.users(id),
  role text not null,
  primary key (workspace_id,auth_user_id)
);
create table public.washdesk_sync (
  user_id uuid primary key references auth.users(id),
  payload jsonb not null
);

create or replace function public.washdesk_safe_number(p_value text)
returns numeric
language sql
immutable
as $$
  select case
    when trim(coalesce(p_value,'')) ~ '^-?[0-9]+(\.[0-9]+)?$'
      then trim(p_value)::numeric
    else 0::numeric
  end
$$;

create or replace function public.washdesk_merge_sync_owner_internal(p_payload jsonb)
returns jsonb
language plpgsql
as $function$
begin
  update public.washdesk_sync
  set payload=p_payload
  where user_id=(select auth.uid());
  if not found then
    raise exception 'Test owner snapshot was not found.';
  end if;
  return p_payload;
end;
$function$;

insert into auth.users(id)
values ('a1111111-1111-4111-8111-111111111111');

insert into public.washdesk_workspaces(id,owner_auth_user_id,business_name)
values ('b2222222-2222-4222-8222-222222222222','a1111111-1111-4111-8111-111111111111','Prime Auto Care test');

insert into public.washdesk_workspace_members(workspace_id,auth_user_id,role)
values ('b2222222-2222-4222-8222-222222222222','a1111111-1111-4111-8111-111111111111','owner');

insert into public.washdesk_sync(user_id,payload)
values (
  'a1111111-1111-4111-8111-111111111111',
  jsonb_build_object(
    'customers',jsonb_build_array(
      jsonb_build_object('id','cust-a','name','Alice Partial'),
      jsonb_build_object('id','cust-b','name','Bob Full'),
      jsonb_build_object('id','cust-c','name','Carol FIFO'),
      jsonb_build_object('id','cust-d','name','Dina Split'),
      jsonb_build_object('id','cust-m','name','Manu Manual'),
      jsonb_build_object('id','cust-e','name','Erin Overpayment')
    ),
    'invoices',jsonb_build_array(
      jsonb_build_object('id','inv-a1','customerId','cust-a','number','A-001','date','2026-12-20','createdAt',100,'grandTotal',500,'cancelled',false,'complimentary',false),
      jsonb_build_object('id','inv-b1','customerId','cust-b','number','B-001','date','2026-12-20','createdAt',200,'grandTotal',500,'cancelled',false,'complimentary',false),
      jsonb_build_object('id','inv-c1','customerId','cust-c','number','C-001','date','2026-12-20','createdAt',100,'grandTotal',500,'cancelled',false,'complimentary',false),
      jsonb_build_object('id','inv-c2','customerId','cust-c','number','C-002','date','2026-12-21','createdAt',200,'grandTotal',1000,'cancelled',false,'complimentary',false),
      jsonb_build_object('id','inv-d1','customerId','cust-d','number','D-001','date','2026-12-20','createdAt',100,'grandTotal',500,'cancelled',false,'complimentary',false),
      jsonb_build_object('id','inv-m1','customerId','cust-m','number','M-001','date','2026-12-20','createdAt',100,'grandTotal',200,'cancelled',false,'complimentary',false),
      jsonb_build_object('id','inv-m2','customerId','cust-m','number','M-002','date','2026-12-21','createdAt',200,'grandTotal',300,'cancelled',false,'complimentary',false),
      jsonb_build_object('id','inv-e1','customerId','cust-e','number','E-001','date','2026-12-20','createdAt',100,'grandTotal',500,'cancelled',false,'complimentary',false)
    ),
    'payments',jsonb_build_array(),
    'paymentEvents',jsonb_build_array()
  )
);
