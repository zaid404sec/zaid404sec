# Prime Auto Care — Windows Local AI Setup (Free-First Owner Guide)

## Architecture and safe default

**Default mode: `offline-demo`.** This package does not connect to any Supabase project, does not read or copy customer data, and does not require a Supabase URL/key. It does not restore or reactivate NOVA, create a paid cloud database, or send messages. The existing production Supabase remains the canonical shared business/CRM database when its separately approved schema and functions are available.

The local PostgreSQL service has two isolated databases:
- `n8n`: n8n's own workflow/credential execution state.
- `pac_agent_runtime`: local AI worker jobs, leases, retry attempts, redacted run events and draft-cache metadata only. It does not store customer phone/email, invoice/payment/payroll data or the canonical lead/customer ledger.

The `pac_agent_worker` role is non-superuser, cannot create databases/roles, and cannot connect to the `n8n` database. PostgreSQL port 5432 is never published. n8n is bound to Windows loopback only; the runner gateway is private to the Compose network. Ollama is native to Windows and is not exposed by Docker.

## Before enabling any automation

The repository CI validates PowerShell parsing, Compose configuration, PostgreSQL worker-database provisioning/permissions, local backup encryption and package safety. These are automated package tests; they are not a physical Windows device rehearsal and do not activate production CRM/payment tables.

Do not install this package or Ollama on the Owner's PC until the Owner chooses to do so after the package build and review. When this package is eventually used, Docker Desktop is needed for local containers. Ollama is optional at setup and is not downloaded or installed automatically.

## Setup after package review

1. Extract the package to a stable local folder such as `C:\PrimeAutoCare-AI`.
2. Run `Check-Prime-Auto-Care-PC.bat` to inspect the PC. This script makes no changes.
3. Run `Setup-Prime-Auto-Care-AI.bat`. It creates/preserves local secrets, validates Compose and starts PostgreSQL, the idempotent agent-DB migration, the private gateway and n8n. Existing n8n named volumes and encryption keys are preserved.
4. Setup imports the three workflow templates only once. They remain inactive; no customer messages or social posts are sent.
5. Open `http://localhost:5678` on this PC only and complete n8n's local Owner account setup.

## Local database access

Create a Postgres credential in n8n only when a local worker workflow is being explicitly tested:
- Host: `postgres`
- Port: `5432`
- Database: `pac_agent_runtime`
- User: `pac_agent_worker`
- Password: the generated `PAC_AGENT_WORKER_PASSWORD` in the ignored local `.env` file.
- SSL: disabled only on the private Docker bridge network.

Do not place the password or any production service-role key in workflow JSON. Do not grant the worker access to `n8n` database internals.

## Optional Owner-approved cloud pairing

Production pairing is deliberately unavailable in `offline-demo`. It can be enabled only after the actual production CRM migration and Edge Functions are deployed through their approved gates and the Owner app can successfully verify the pairing status endpoint.

When the Owner app is able to create a real one-time token, it must display the matching server endpoint. The pairing wizard accepts the one-time URL/token, validates a real authenticated heartbeat, then switches local `.env` to `PAC_BACKEND_MODE=paired`. A failed heartbeat restores the old local configuration. The 64-character token is stored only in ignored local `.env` and injected only into the private gateway; n8n workflow JSON never receives it. The Owner can revoke or rotate the token in the app.

A local gateway health response means only that its process is running. It reports `automationReady=false` until both the approved remote endpoint and a valid token exist. It does not pretend that the PC is paired or that production CRM is healthy.

## Consent and message safety

The website can store an enquiry in canonical Supabase only after the approved lead-capture function is enabled. The local runner processes only opaque lead IDs and redacted metadata. AI responses first become drafts awaiting Owner approval. WhatsApp requires recorded opt-in and approved official Meta credentials; review invitations and publishing remain off until their separate Owner approvals. Queue accepted/delivered statuses are never inferred from an AI draft.

When the PC is off, local AI execution pauses; it does not create a second offline business ledger. Website enquiries stay in canonical Supabase and wait for the PC to reconnect.

## Local backup and restore

The encrypted local backup includes:
- PostgreSQL `n8n` database dump;
- PostgreSQL `pac_agent_runtime` database dump;
- n8n configuration/credential volume;
- local `.env` (including local-only secrets and any configured pair token).

AES-256-CBC encryption plus HMAC-SHA256 protects the archive. The manifest contains SHA-256 hashes for each included file. Restore verifies the authentication tag and every hash before asking for the exact word `RESTORE`. It restores both databases and the n8n configuration, then leaves containers stopped. A paired local token may have been revoked or expired since the backup; the Owner must verify pairing status before restarting automation.

Keep the encrypted backup and password in separate secure locations. Never upload plaintext `.env` or local backups to GitHub/CI.

## Commands

- PC check: `Check-Prime-Auto-Care-PC.bat`
- Start: `Start-Prime-Auto-Care-AI.bat`
- Stop: `Stop-Prime-Auto-Care-AI.bat` (preserves volumes)
- Status: `Status-Prime-Auto-Care-AI.bat`
- Diagnose: `Diagnose-Prime-Auto-Care-AI.bat`
- Pair/rotate: `Pair-Prime-Auto-Care-AI.bat` (only after backend approval)
- Backup: `Backup-Prime-Auto-Care-AI.bat`
- Restore: `Restore-Prime-Auto-Care-AI.bat`

## Honest release state

At this checkpoint, production lacks the canonical `washdesk_customer_payment_transactions` table/RPCs and `marketing_leads`, `agent_activity_logs`, `pac_local_runner_pairs` tables. Production functions `lead-capture`, `agent-webhook`, and `local-runner-pair` are not deployed. Therefore the Android/Windows CRM cannot receive real website leads or pair a production PC yet. No production migrations or data changes have been made. CI tests use synthetic disposable databases only. No real Windows Docker/Ollama end-to-end test or message delivery has been performed.
