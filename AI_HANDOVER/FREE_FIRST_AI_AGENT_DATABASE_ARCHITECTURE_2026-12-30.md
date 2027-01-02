# Prime Auto Care — Free-First AI Agent Database Architecture

**Owner decision:** Free-first only. Do not create a paid Supabase branch, restore/reactivate the inactive NOVA staging project, create a Neon project, buy a VPS, or provision any cloud database without separate Owner approval.

**Verified repository:** `zaid404sec/zaid404sec` is public.  
**Existing PR:** #129, branch `work/pac-complete-implementation-20261227`.  
**Last inspected PR head:** `a714a28fb4e8941e07942b1bca6e191d51deb75b` (recheck live HEAD before editing).

## 1. Architecture decision

Use three separate layers:

1. **Production Supabase remains the canonical online business database.** Keep customer, vehicle, booking, invoice, payment, staff, payroll, inventory, CRM lead, consent, Owner approval and app-visible activity records here. Do not create a second editable business ledger.
2. **Local PostgreSQL on the Owner's Windows PC stores AI worker execution state only.** Reuse the existing PostgreSQL service in `ai-marketing-automation/docker-compose.yml`. Keep the `n8n` database exclusively for n8n internals. Create a separate `pac_agent_runtime` database and a least-privilege worker role. Do not publish port 5432 to Windows or the internet. Store job IDs, leases, retry attempts, idempotency keys, model/draft cache and redacted local run checkpoints. Do not store invoice/payment/payroll data, customer phone/email, or a service-role secret.
3. **GitHub Actions uses disposable PostgreSQL 17 service containers for migrations/RLS tests.** The repository is public. GitHub documents standard hosted runners for public repos as free and unlimited, and documents PostgreSQL service containers for temporary workflow databases. Use synthetic fixtures only; these databases are destroyed after each job. Never copy production customer data, backups or credentials into CI.

References:
- https://docs.github.com/en/actions/reference/runners/github-hosted-runners
- https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers

## 2. Correct data flow

Website enquiry → protected production Edge Function → canonical Supabase lead row → when the PC is online, paired local n8n claims a bounded job → local Ollama creates an AI draft → protected backend stores the result/activity in Supabase → Owner approves inside APK/EXE → only then can an allowed messaging/publishing workflow run.

When the PC is off, local n8n/Ollama work pauses. The website enquiry stays in Supabase and is processed after the PC is online again. Do not promise local automation runs while the PC is switched off.

## 3. Important production boundary

The local `pac_agent_runtime` DB does **not** replace `public.marketing_leads`, `public.agent_activity_logs`, the customer payment transaction table or the customer payment RPCs. It does not fix the current Supabase schema-cache error. APK/EXE cannot connect to a private Windows localhost DB over the internet. Production Supabase migrations/functions remain required and stay behind verified backup, isolated restore, RLS/security review and explicit Owner approval gates.

## 4. Current repository issues to correct

At the last inspected PR head:

- `docker-compose.yml` already runs PostgreSQL for n8n.
- `init-databases.sql` still creates an `evolution_api` database even though Evolution API was rejected and is absent from Compose. Remove that stale setup.
- Compose currently does not mount that SQL file. Make DB provisioning/upgrade explicit, idempotent and safe for an already-created Docker volume; first-run init scripts alone are insufficient.
- `.env.example` and `Setup-Prime-Auto-Care-AI.ps1` hard-code the inactive NOVA staging URL and refuse production pairing. Change local default to `PAC_BACKEND_MODE=offline-demo`, requiring no Supabase URL, key or customer data for local health tests.
- Only after the production backend is approved may the Owner app mint a short-lived/rotatable one-time PC pairing token. Configure the production Edge Function URL through the secure pairing response or a validated Owner-controlled setting. Never store service_role on the PC, in n8n workflow JSON, APK, EXE or ZIP.

## 5. Local DB implementation requirements

- Keep `n8n` and `pac_agent_runtime` as separate databases on the existing PostgreSQL server.
- Create a separate `pac_agent_worker` login role; it must not be a superuser, database owner or able to access n8n internals.
- n8n accesses the agent DB via a credential stored in n8n, over the private Docker network.
- Keep Postgres port 5432 unpublished.
- Add versioned idempotent schema migrations and an upgrade script; protect existing volumes and workflow state.
- Suggested tables: `schema_migrations`, `agent_jobs`, `agent_job_attempts`, `agent_run_events`, `agent_draft_cache`.
- Each job needs a unique idempotency key, lease expiry, retry count, next retry time and timestamps. Recover expired leases on PC restart. Use bounded retry/dead-letter behaviour and prevent duplicate sends.
- Store only minimum/redacted values. Prefer opaque Supabase lead UUIDs over personal fields; do not keep phone/email/payment/payroll records in this local DB.
- Include the local agent DB in encrypted local backup/restore and test restore to a disposable local volume.

## 6. Free test plan

Use the public GitHub Actions repository to:
- Run PostgreSQL 17 service containers.
- Reconstruct a minimum base schema from version-controlled migrations/fixtures; never use a live data dump.
- Apply candidate payment and AI CRM migrations on clean disposable DBs.
- Test Owner vs member vs anon permissions, workspace isolation, idempotency, FIFO/manual allocations, reversals, grants, RLS and rollback.
- Test Supabase-specific Auth/Realtime/Edge Function behaviour with a local Supabase CLI stack where feasible; plain PostgreSQL alone does not reproduce all Supabase services.
- Destroy the DB at job end. Upload only sanitized logs/reports.

## 7. Optional Neon Free — not selected

Neon advertises a $0 Free plan with 100 CU-hours/project/month, 1 GB Postgres storage and 5 GB egress; free compute suspends after five minutes idle and cannot be kept always-on. It has no uptime SLA and lacks some higher-tier security/compliance features. It is not required for this architecture and must not be created without separate Owner approval. If ever used, limit it to non-sensitive prototypes/metadata, not canonical Prime Auto Care data.

Official source: https://neon.com/docs/introduction/plans

## 8. Acceptance tests before Owner installation

1. Public GitHub Actions PostgreSQL 17 migration/RLS/payment/CRM test passes without any paid cloud resource.
2. Local Compose contains separate `n8n` and `pac_agent_runtime` databases, least-privilege role, private network and no published DB port.
3. Fresh setup and upgrade setup both provision local agent DB without wiping n8n workflows/volumes.
4. Offline demo starts without Supabase credentials and converts a synthetic enquiry to an AI draft awaiting approval.
5. Stop/restart resumes jobs without duplicate jobs/sends.
6. Encrypted backup/restore contains both local databases and passes a disposable restore.
7. README clearly states production APK/EXE CRM is blocked until the approved Supabase schema/functions are deployed.
8. Do not ask Owner to install Docker/Ollama until updated package, tests and setup instructions are ready.

## Copy-paste implementation instruction

Implement this architecture on existing PR #129. Recheck live PR HEAD. Do not create/restore any cloud database, Supabase branch, inactive staging project, Neon project or VPS. Reuse the current local PostgreSQL service; create a separate `pac_agent_runtime` database and least-privilege role while preserving n8n's internal database. Add `offline-demo` mode using synthetic leads, requiring no Supabase keys. Use GitHub Actions disposable PostgreSQL 17 containers for migration/RLS/payment/CRM tests; this is a public repo with free standard hosted runners. Remove stale Evolution DB setup and hard-coded NOVA URL. Keep production Supabase canonical. Do not claim local DB fixes production schema errors. Do not apply production migrations or deploy functions until verified backup, isolated restore, security review and explicit Owner approval. Preserve records, Owner access, workflows and backup volumes. Report exact test results and remaining blockers honestly; do not ask Owner to install anything until package is ready.
