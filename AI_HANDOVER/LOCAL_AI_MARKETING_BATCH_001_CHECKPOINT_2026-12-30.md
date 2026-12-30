# Local AI Marketing Package — BATCH-001 checkpoint

**Date:** 30 December 2026 (Asia/Kolkata)  
**Repository:** zaid404sec/zaid404sec  
**PR:** #129 — Open / Draft / Unmerged  
**Branch:** work/pac-complete-implementation-20261227  
**Checkpoint source head at creation:** ebfc23ca1371df4ffee131754be928ae6ecb1a7c

## Live baseline verified

- PR #129 was read from GitHub; branch and base remain unchanged.
- Current application source remains WashDesk 2.22.20 / Android package com.washdesk.carwash.v53.
- Read-only Supabase schema inspection of project jkjudmkqaebrgllemris confirmed that public.marketing_leads and public.agent_activity_logs are absent.
- Read-only Supabase function inspection confirmed that lead-capture and agent-webhook are not currently deployed in the production project. Their source files exist in the PR branch.
- Existing public workspace model is public.washdesk_workspaces plus public.washdesk_workspace_members. The migration uses those existing Owner identities; it does not create a second Owner table.
- Existing communications primitives remain pac_communication_jobs, pac_communication_settings and pac_communication_events.

## Source changes made on this existing branch

- Replaced the previous local Compose topology. It no longer includes Evolution API, Redis or a Docker-hosted Ollama instance. It now runs pinned n8n 3.7.5 and a private n8n Postgres database; n8n's host port is loopback-only. Ollama is expected to be installed natively on Windows and reached by n8n using host.docker.internal.
- Replaced .env.example with local-only configuration placeholders. Real .env is generated locally and ignored by Git.
- Added PC readiness check, setup, start, stop, status, diagnostics and backup PowerShell actions.
- Added one-click BAT launchers for each Owner action.
- Added novice Owner setup guide and workflow/acceptance contract checklist.
- Added additive migration 20261230000100_ai_marketing_crm.sql for marketing_leads and agent_activity_logs. It follows the current dashboard/Edge Function field names, references the existing workspace, restricts authenticated reads/updates to the workspace Owner, denies anon access, and reserves activity-log inserts for trusted service-side code.
- Added a GitHub Actions validation workflow for PowerShell parsing, Compose syntax and local-only/security checks.

## Not completed / not proven

- The migration has NOT been applied to production. No production database write occurred.
- The new migration has not yet been run against a disposable PostgreSQL database with the full prerequisite schema. RLS tests as anon/member/staff/Owner have not yet been executed.
- The lead-capture and agent-webhook Edge Functions have not been deployed. Public lead capture therefore remains unavailable until the migration and functions are reviewed, approved and deployed.
- The existing agent-webhook source currently uses a shared PAC_AGENT_WEBHOOK_SECRET. A complete Owner-authenticated one-time PC pairing/revocation UI and hashed pairing gateway are not yet implemented. Do not enter a production secret into the distributed .env or source.
- n8n workflow JSON exports and automated workflow import are not yet complete. The added contract checklist is not a set of working workflows.
- The Owner setup package has not been executed on the Owner's Windows PC. Docker Desktop/Ollama hardware fit, native Ollama connectivity from the container, n8n first-run, persistent restart and backup/restore have not been physically tested.
- The current backup action is not yet a verified encrypted/restore-tested backup solution.
- Android/Windows Marketing dashboard integration and real end-to-end lead → AI draft → Owner approval are not tested.
- No WhatsApp/Instagram sends or publishing are enabled. No provider credentials were requested or placed in source.
- No APK/EXE rebuild was triggered/verified for this package checkpoint. No Vercel deployment or PR merge occurred.

## Next required work

1. Complete secure Owner pairing/revocation with a one-time credential hash stored server-side; modify the existing agent gateway to authenticate the paired runner.
2. Finish and export all required n8n workflows and have the setup wizard import them automatically with no manual workflow authoring.
3. Add the marketing migration and Edge Function tests to CI; validate migration and RLS against an isolated copy of the prerequisite schema.
4. Update the existing marketing dashboard to expose runner pairing/status, draft queue and accurate state labels without replacing other modules.
5. Deploy the migration/functions only after verified backup and explicit Owner approval; then perform staging and physical Android/Windows end-to-end tests.
6. Build the setup package ZIP and matching APK/EXE from one verified CI run after source integration is complete.

**Release status:** Local runtime foundation committed; marketing integration is NOT COMPLETE and NOT END-TO-END TESTED. Keep PR #129 Draft / Open / Unmerged.
