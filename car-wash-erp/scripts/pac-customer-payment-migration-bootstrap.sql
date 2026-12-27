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
as $$ select null::uuid $$;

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
language sql
as $$ select p_payload $$;
