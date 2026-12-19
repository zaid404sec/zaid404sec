# Production Supabase ↔ Git source reconciliation

**Snapshot:** 19 December 2026  
**Repository:** `zaid404sec/zaid404sec`  
**Working branch:** `work/prime-auto-care-2.22.3-release`

## Projects discovered

| Project | Ref | Region | Status | Migration ledger | Edge Functions |
|---|---|---|---|---:|---:|
| Production `primeautocare` | `jkjudmkqaebrgllemris` | `ap-northeast-2` | ACTIVE_HEALTHY | 38 | 14 |
| Separate `prime-auto-care-nova-staging` | `yhoontzxjndajxxyljxa` | `ap-south-1` | ACTIVE_HEALTHY | 32 | 0 |

The project named `prime-auto-care-nova-staging` is a distinct staging database. It is not a replacement for the production `primeautocare` project.

## Migration history discrepancy

The working branch contains 33 SQL migration files. The live production migration ledger contains 38 entries. Its latest record is:

```text
version: 20261216120342
name:    global_phone_normalization
```

The repository currently contains:

```text
20261216124500_global_phone_normalization.sql
```

The version timestamp differs. The live ledger also contains entries whose names do not map one-to-one to the current filenames, including:

- `owner_device_enrollment_owner_claim_v1`
- `owner_only_recovery_code_for_fresh_app_install`
- `pin_owner_recovery_code_to_zaid_owner`
- `allow_registered_workspace_owners_full_shared_access`

Some other ledger rows appear to be separately recorded/re-applied versions of migrations with different labels. The ledger alone does not contain the original SQL bodies, so filename similarity is not proof of schema equivalence.

**Required action:** obtain the historical SQL from the source branch/PR or a trusted deployment backup, compare the live schema objects and migration effects, then reconcile the Git migration history. Do not rename files, create replacement SQL from a migration name, re-apply migrations, or alter production history until the exact lineage is proven.

## Edge Function inventory

Production has 14 active functions. The original branch source had 12 function directories. Two deployed functions were absent from the Git tree:

| Function | Deployed version | verify_jwt | Source recovery |
|---|---:|---|---|
| `owner-cloud-backup` | 1 | false | Deployed source copied to `supabase/functions/owner-cloud-backup/index.ts`; code verifies the bearer token using `auth.getUser` and checks the existing workspace membership role is `owner`. |
| `booking-api-nova` | 2 | true | Deployed source copied to `supabase/functions/booking-api-nova/index.ts`; this endpoint currently returns HTTP 503 for `create-public` pending consent/abuse-prevention controls. |

The recovered files were scanned for hard-coded JWTs, private keys and Supabase secret literals. None were found. Only environment-variable names are referenced. The source was copied into the working branch; it was not deployed or edited in Supabase. The build workflow now runs Deno type checks against both files.

Other active function versions were enumerated read-only. Compare source checksums, secrets configuration and behavior per function before any deployment.

## Security and performance advisor snapshot

The production advisor reported:

- 23 INFO findings for RLS-enabled tables with no policies. Several are described as server-only tables; each table's intended access path still needs validation.
- 10 warnings for SECURITY DEFINER functions callable by authenticated users.
- One anonymous-access policy finding.
- Leaked-password protection disabled in Supabase Auth.
- 32 foreign keys without covering indexes (INFO).
- 14 indexes reported unused (INFO).

Do not use a blanket `REVOKE EXECUTE`, blanket RLS policy, or blanket grant as a fix. Check every function body, caller, role and intended client workflow, then test authenticated, unauthenticated and cross-workspace cases.

## Safety boundary and verification

- This inspection used read-only Supabase project, migration, Edge Function, table and advisor operations.
- No SQL was run against production. No migration was applied.
- No production records, storage objects, Auth users, secrets or settings were changed.
- No Edge Function was deployed, replaced or disabled.
- No Supabase project was paused, reset, restored or branched.

The database is production data. Any future schema change requires a verified backup, exact migration/schema diff, test-environment rehearsal, a reviewed rollback plan and explicit release approval.
