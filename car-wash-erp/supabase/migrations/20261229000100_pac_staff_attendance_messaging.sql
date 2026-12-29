-- Optional, Owner-controlled attendance notifications.
-- Additive only: defaults remain disabled and no existing attendance or payroll
-- records are read, rewritten, removed, or sent by this migration.
-- Apply only in an isolated restored staging workspace after the project's
-- normal backup/restore/review gate; production application requires separate
-- Owner approval.

alter table public.pac_communication_settings
  add column if not exists staff_attendance_enabled boolean not null default false,
  add column if not exists staff_attendance_channels text[] not null default array[]::text[],
  add column if not exists staff_attendance_events text[] not null default array[]::text[],
  add column if not exists whatsapp_staff_attendance_template text not null default '';

do $constraints$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'pac_staff_attendance_channels_valid'
      and conrelid = 'public.pac_communication_settings'::regclass
  ) then
    alter table public.pac_communication_settings
      add constraint pac_staff_attendance_channels_valid
      check (staff_attendance_channels <@ array['whatsapp','sms','voice']::text[]);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'pac_staff_attendance_events_valid'
      and conrelid = 'public.pac_communication_settings'::regclass
  ) then
    alter table public.pac_communication_settings
      add constraint pac_staff_attendance_events_valid
      check (staff_attendance_events <@ array['check_in','lunch_start','lunch_end','check_out']::text[]);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'pac_staff_attendance_whatsapp_template_valid'
      and conrelid = 'public.pac_communication_settings'::regclass
  ) then
    alter table public.pac_communication_settings
      add constraint pac_staff_attendance_whatsapp_template_valid
      check (whatsapp_staff_attendance_template = '' or whatsapp_staff_attendance_template ~ '^[A-Za-z0-9_]{3,128}$');
  end if;
end
$constraints$;

comment on column public.pac_communication_settings.staff_attendance_enabled is
  'Explicit Owner opt-in. Defaults false. Does not imply provider delivery is configured.';
comment on column public.pac_communication_settings.staff_attendance_channels is
  'Owner-selected service message channels for check-in, lunch and check-out events.';
comment on column public.pac_communication_settings.staff_attendance_events is
  'Owner-selected attendance events that may create idempotent service-message jobs.';
comment on column public.pac_communication_settings.whatsapp_staff_attendance_template is
  'Approved WhatsApp utility template name; body must accept staff name and message parameters.';
