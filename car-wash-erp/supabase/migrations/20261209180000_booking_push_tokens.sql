-- Prime Auto Care 2.19.0: server-only FCM token registry for authorised Android booking devices.
-- Additive only. Existing Owner, membership, bookings, billing and payroll rows are untouched.

create table if not exists public.pac_booking_push_tokens (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.washdesk_workspaces(id) on delete cascade,
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  platform text not null default 'android' check (platform in ('android')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists pac_booking_push_tokens_active_workspace_idx
  on public.pac_booking_push_tokens(workspace_id, auth_user_id, last_seen_at desc)
  where revoked_at is null;

alter table public.pac_booking_push_tokens enable row level security;
revoke all on public.pac_booking_push_tokens from public, anon, authenticated;
grant all on public.pac_booking_push_tokens to service_role;

comment on table public.pac_booking_push_tokens is
  'Server-only FCM tokens for the Owner and explicitly authorised booking-alert devices. Tokens are never exposed to browser roles.';
