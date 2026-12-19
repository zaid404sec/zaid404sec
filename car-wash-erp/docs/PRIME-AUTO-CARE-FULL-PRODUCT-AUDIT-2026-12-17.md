# PRIME AUTO CARE — Full Product Audit
**Audit date:** 17 December 2026 (Asia/Kolkata)  
**Scope:** Owner handover brief (15 pages), GitHub source and release history, supplied APK/EXE/source archives, current Vercel project/deployments, and read-only inspection of the production Supabase project.  
**Current source candidate:** `feature/prime-auto-care-v53-backup-agent`  
**Commit inspected:** `b562b3c54a81d19a5ec62cb869366bf0d5df6d33`  
**Application package version:** `2.22.2`  
**Supabase project:** `jkjudmkqaebrgllemris` (`primeautocare`)  
**Production website aliases:** `prime-auto-care-sigma.vercel.app` and `/booking/`

> This is an audit and risk baseline, not a release approval. All production database statements in this document came from read-only queries. No production rows, schema, RLS policies, secrets, Vercel aliases, or customer records were changed during this audit. A complete off-site database + Storage backup and restore rehearsal have not yet been obtained.

## 1. Executive decision

**Upgrade the existing application and keep the existing Supabase project. Do not reset or replace the database.** The current application has a substantial working source base, an existing shared workspace, multiple modules, deployed booking/review/communications functions, and a canonical shared ledger. A wholesale rewrite is not justified by the audit evidence and would create unnecessary data migration risk.

The highest-risk data finding is that the business ledger is stored primarily as a JSONB payload in `public.washdesk_sync`, with a separate, older member snapshot. The application deliberately separates the primary Owner login identity from the legacy canonical storage UUID. That relationship is part of the working authentication/sync contract and must remain intact.

The current repository and 2.22.2 candidate are **not release-ready**. The latest branch head has no verified CI run attached to it. The successful 2.22.1 build is an older commit and is debug-signed on Android. The cloud-wide export/import, production acceptance, dynamic owner-managed booking catalogue, local generative AI, and fully automated official WhatsApp delivery are not complete.

## 2. Inputs inspected

| Input | What was inspected | Audit result |
|---|---|---|
| Product handover PDF | All 15 pages, including module list, architecture, data protection, testing matrix, release gate and deliverables | Read completely; acceptance contract adopted |
| GitHub repository | Repository metadata, main and feature comparison, PR #124/#125, package/build manifests, web/app sources, sync client, booking API, Android WhatsApp plugin, migrations and regression scripts | Editable source exists; feature branch is 176 commits ahead of `main` and 54 commits ahead of the premium 3D base |
| Android ZIP/APK | 2.22.1 owner download archive, embedded status/readme/checksum files and APK metadata | 2.22.1 APK is a debug-signed v53 side-by-side candidate; not an authenticated production update |
| Windows ZIP/EXE | Installer archive, release manifest and Electron builder configuration | NSIS x64 build configuration exists; no physical Windows install/upgrade/printing test performed in this environment |
| Source/handover ZIP | Source tree, AI handover, feature map, signing notes, app setup and build scripts | Contains app/web/backend source, SQL, tests and packaging workflows; native Android project is generated in CI |
| Supplied master reference ZIP | Requirements, business rules, module map, acceptance tests and implementation order | Read as supporting history; current owner brief overrides older/outdated content |
| Supabase production project | Project metadata, all public tables, migration list, edge-function list, row counts, ledger aggregates, foreign links, RLS policies, SECURITY DEFINER inventory, Storage bucket inventory and advisors | Read-only audit completed; no backup or migration performed |
| Vercel | Project settings, domain aliases, recent deployment history and deployment events | Current Git-linked candidate deployment failed; an older static preview is READY; production aliases untouched |

## 3. Architecture and repository findings

### Existing architecture
- The business application is currently a single large HTML application with modular JavaScript bundles, Supabase JS and shared business logic. It is packaged for Android using Capacitor and for Windows using Electron.
- The public website and booking page are separate static HTML routes. Their 3D scene is a separate vanilla Three.js module; the project is not currently a Next.js/React/R3F application.
- The existing stack is maintainable enough to upgrade incrementally. Introducing Next.js, React, R3F, Tailwind or Tauri solely to match a suggested technology list would increase rewrite and migration surface without proving a business benefit.
- Windows Electron uses the `WashDesk` application-data folder. Preserve this folder in upgrades; do not reset it.
- Android candidate package ID is `com.washdesk.carwash.v53`. The historical installed v52 app used a different package ID, and the original signing key is unavailable in the supplied files. Treat v53 as a separate install until a matching production signing identity is supplied or a deliberate migration plan is approved.

### Current release state
- Current feature branch package version: `2.22.2`.
- PR #124 and PR #125 are draft/open, not merged.
- The most recent branch head `b562b3c54a81d19a5ec62cb869366bf0d5df6d33` has no verified workflow run/status at the time of this audit.
- The supplied 2.22.1 START-HERE manifest identifies commit `722c9b8c6ddac8bdba718e9301ebbee04710ceba` and workflow run `49816163226`. The run's four jobs (Windows installer, Android APK, booking/Google Reviews backend type-check, source/handover release packaging) all report success and its artifacts remain available. This confirms build/static-check completion for that older release only; it is not proof of the current 2.22.2 head or of real-device acceptance.
- The current workflow builds Android using Capacitor and Windows with Electron/NSIS. Android becomes a production-signed release only when the original keystore secrets are configured; otherwise CI intentionally produces a debug APK.
- The supplied v2.22.1 release status itself lists open acceptance gates. The release ZIP must not be described as a fully accepted production release.

## 4. Supabase data protection audit

### Project and schema
- Project status: `ACTIVE_HEALTHY`; PostgreSQL 17.11; region `ap-northeast-2`.
- 37 applied migrations were returned by the Supabase migration inventory.
- 36 public tables were inventoried. All 36 have Row Level Security enabled.
- The main CRM/finance collections are held in JSON arrays in `public.washdesk_sync.payload`, rather than each being a standalone relational table.
- Supporting relational tables include workspace membership/metadata, invoice counters, service booking workflow, booking notifications, communications, Google Reviews, OAuth/Vault references, AI/review data and device pairing/permissions.
- Two Storage buckets exist: `pac-communication-media` (private) and `pac-google-growth-media` (public). The Storage metadata query returned zero objects in each bucket. Storage still needs to be exported separately as part of a proper backup.

### Canonical business snapshot
The application deliberately retains a legacy canonical data-owner UUID in `washdesk_workspaces.owner_auth_user_id`, while the verified Owner login is a separate workspace member. The canonical `washdesk_sync` row is the row keyed by that legacy canonical UUID. The installed handover documents this intentional mapping; the database merge function confirms that authenticated Owner writes resolve to that canonical key.

Canonical snapshot record counts:

| Collection | Records |
|---|---:|
| Customers | 309 |
| Vehicles | 413 |
| Services | 24 |
| Invoices | 532 |
| Payments | 465 |
| Staff | 4 |
| Staff advances | 109 |
| Attendance | 150 |
| Expenses | 173 |
| Products | 4 |
| Purchases | 6 |
| Stock movements | 320 |
| Message recipients | 0 |

There is one workspace, 48 workspace-member rows (1 Owner role and 47 member roles), 86 Auth user rows and 2 `washdesk_sync` rows. These identities must not be deleted or remapped merely because some Auth users are not current workspace members.

### Secondary snapshot reconciliation
The second sync row is a member-owned snapshot/replica, not a second customer book to append blindly:
- It contains 89 customer, 99 vehicle, 110 invoice and 97 payment entries.
- Every ID in those four collections already exists in the canonical snapshot; no additional business IDs are contributed by this row.
- All 110 repeated invoice records and all 97 repeated payment records are identical.
- Three repeated customer IDs and 22 repeated vehicle IDs contain field differences. Timestamp comparison showed the canonical version is newer in all of those conflicting groups; the replica is never newer. The remaining repeated records have equal record stamps.
- The canonical snapshot has zero duplicate IDs within customers, vehicles, invoices or payments.

**Migration decision:** keep the canonical row unchanged as the source of truth. Do not concatenate the second row into the CRM or ledger. A backup/import package must preserve the canonical UUID mapping and retain the secondary snapshot separately for audit/history unless a deliberate record-level recovery is justified.

### Relationship and ledger checks
- No vehicles are missing their customer reference; no orphaned vehicle-to-customer links were found.
- No invoices are missing their customer reference; no orphaned invoice-to-customer or invoice-to-vehicle links were found.
- All 465 payment rows link to an existing invoice ID. No payment row lacked an invoice reference.
- 532 invoices total ₹106,030.00; 465 payments total ₹94,120.00.
- Current calculated outstanding is ₹11,910.00 across 55 invoices. The canonical snapshot has 22 zero-total invoices; there are no negative-total invoices, no negative/credit payment rows and no invoice where recorded payments exceed the invoice gross total.
- These are audit baseline values, not proof that the UI's outstanding statement has already passed its acceptance test. They must be recalculated from the same canonical snapshot after backup/restore and compared exactly.

### Booking baseline
`public.pac_bookings` contains 20 rows at audit time: 11 completed, 4 rejected, 3 cancelled and 2 pending. Booking workflow and its notification history must be retained as relational data in export/import.

## 5. Security and database advisories

- All 36 public tables have RLS enabled; 23 currently have no table-level policies. This can be intentional when access is exclusively through guarded server functions or security-definer RPCs, but each table needs a documented access path before changing policies.
- Supabase Security Advisor reported 10 SECURITY DEFINER functions callable by authenticated users. Some are required by the application and perform Owner/member checks; every function must be reviewed for caller authorization, fixed search_path, input validation and least privilege. Do not revoke them wholesale.
- Advisor also reported anonymous-access warnings for several tables even though the direct `pg_policies` inventory showed authenticated-only roles on those policies. Resolve this discrepancy using a controlled role/grant test before changing permissions.
- Leaked-password protection is reported disabled. Enablement should be planned and tested with owner sign-in/recovery before production rollout.
- Performance advisor reported 32 unindexed foreign keys and 14 unused indexes. Add indexes only after query-plan and workload review; do not blindly drop unused or alter constraints.
- Health advisor returned no lints.

## 6. Website, booking and 3D findings

- The public website and `/booking/` routes are static HTML files with a shared 3D script.
- The current scene loads a pinned generic mid-size SUV GLB and uses Three.js, GLTFLoader, Meshopt and KTX2. Pointer/touch rotation, scroll-led wash-state changes, lazy loading and reduced-motion/data-saver/WebGL fallbacks are implemented in source.
- The 3D model is currently fetched from an external CC0 host at runtime. The CC0 licence was verified from the model publisher's listing, but the binary and editable/original asset are not bundled in the source handover. For a robust final release, self-host the verified model, record its source/licence and checksum, and keep a local poster/fallback.
- Public home, booking and booking API source scans show no out-of-scope service copy. The app source also has no such visible catalogue entry.
- Owner-managed public-booking configuration fields exist in the service editor (enable/disable, public name, vehicle class, duration and per-category pricing), and the booking API loads the service array from the canonical Owner sync snapshot. However, none of the 24 active canonical service records currently has `publicBookingEnabled=true`; the live public catalogue therefore relies on legacy name-based fallback rules for wash records. The live service records have two quote-required entries (Interior Cleaning and Cutter Polish); the Engine Cleaning record is not marked quote-required in the current database even though the previous release notes describe it as enquiry/quote-only. This mismatch must be resolved in staging with an owner-approved service policy before the public catalogue is accepted. The source has the configuration capability, but the live configuration is not yet explicitly migrated to it.
- Real mobile/desktop 3D, reduced-motion, low-end graphics, booking collision and conversion tests have not been run for this current branch.
- Vercel domains remain attached to the existing project. The latest Git-linked candidate deployment is ERROR due to the disconnected GitHub integration; a prior static preview is READY but is not the latest feature-branch build. Neither was promoted to the production aliases.
- Business address values conflict: the canonical snapshot's address is blank while an older replica has a populated address. Do not publish the older address until owner-approved. The canonical hours are 08:30–19:30; the older replica has different hours. The latest owner-approved hours should be used consistently.

## 7. Business application feature map and known gaps

| Area | Existing source evidence | Audit status |
|---|---|---|
| Dashboard and reports | In-app financial/operational screens and report/export modules | Present in source; needs end-to-end reconciliation tests |
| Customers / CRM / vehicles | Shared customer/vehicle collections, filters, customer history and scanner module | Present; verify conflict/edit behaviour and real phone/plate flows |
| Bookings | Supabase booking API, availability, status lifecycle and notification tables | Present; validate website-to-app lifecycle and race-safe slots |
| Service catalogue | Shared app service records and editor fields; API reads canonical collection; 24 active services, 0 explicitly public-enabled, 2 currently quote-required | Configuration capability exists; live values still rely on legacy name fallback and need an owner-approved staging migration / E2E test |
| Job/wash workflow | In-app operational workflows need mapping to T04/T12 and cross-platform tests | Not acceptance-proven |
| Invoices / PDFs | PDF bundles and native Android logo/frame work exist in candidate source | Present; layout, totals, pagination, sharing and repeat-send need device proof |
| Payments / outstanding | Payment ledger in canonical JSON and PDF statement/share modules | Data links reconcile; actual partial/split settlement and statement UI need tests |
| Staff / attendance / advances | Present collections and payroll/report screens | Present; permissions and calculations need acceptance tests |
| Inventory / purchasing / expenses | Stock ledger, purchases, products, expenses and validation | Present; reconcile stock and reporting across devices |
| Loyalty | Older rules exist; release handover says atomic concurrent redemption is not guaranteed | Not complete for multi-device production |
| WhatsApp | Native document-share bridge and communication queue/webhook functions | Owner-confirmed manual sharing source exists; actual target/caption/attachment tests outstanding; official delivery API not configured |
| Business AI | Deterministic read-only assistant and partial Gemini text route | Not a tool-using agent; Gemini key is not provisioned and generation is not live-tested |
| Cloud export/import | Existing portable device backup only | Critical gap; full workspace/schema/storage export, dry-run import and rollback not implemented |
| Light/dark / native experience | Theme controls and responsive shared screen code are present | Requires APK/EXE parity and real device acceptance |
| Source and future updates | Versioned repo, build workflow, SQL migrations, scripts and handover docs | Present but release automation must be tied to a tested commit and update/signing strategy |

## 8. Non-negotiable risks before the next release

1. **No tested full backup exists yet.** Create a dated, checksummed database/schema backup and a separate Storage inventory/export. Rehearse restore into an isolated staging Supabase project before schema or production changes.
2. **Preserve canonical identities.** Keep the workspace Owner login, legacy canonical data key, 48 workspace members, 86 Auth users, invoice counters, booking tables and the secondary replica mapping. Do not merge secondary JSON snapshots into the live ledger.
3. **Android signing.** The original private signing key is not present in supplied source/archives. A new debug keystore cannot update the installed v52 app; keep the old installation and data safe. Only build a production update after verifying a matching certificate or follow an owner-approved side-by-side migration.
4. **Current branch not built.** Re-run all build and validation jobs against the exact 2.22.2 commit before generating release downloads.
5. **Dynamic booking catalogue.** Move service availability, prices, durations, active flags and enquiry-only behaviour into owner-controlled settings/database configuration.
6. **Financial and PDF acceptance.** Run standard/discount/tax/partial/split/zero-balance cases, invoice snapshot immutability, idempotent save, customer/vehicle statement, exact PDF attachment and WhatsApp caption tests.
7. **Security.** Reconcile Supabase Advisor results with grants/RLS and inspect all exposed SECURITY DEFINER functions before changing access.
8. **3D packaging.** Bundle and self-host the licensed model and optimize a fallback; keep 3D lazy and optional.
9. **Address and public identity.** Use no unconfirmed business address. Keep the current production domain paths unchanged.
10. **No paid/secret dependency for core operations.** Local AI remains optional; WhatsApp actual business-initiated delivery uses the official provider with owner-reviewed costs and confirmed statuses.

## 9. Implementation order

### Phase 0 — audit baseline (this report)
Freeze current production writes during schema work; retain untouched repo branches and source archives; confirm exact canonical data owner mapping and record totals.

### Phase 1 — backup and staging
Obtain full schema/data export plus Storage object manifest/export; checksum; restore to isolated staging; reconcile counts, invoice gross, payment sum, outstanding and selected customer histories. No live migration before this passes.

### Phase 2 — domain model and safe cloud portability
Define a versioned export manifest for canonical workspace data, relational PAC tables, settings, counters, deletion markers and selected files. Exclude credentials/passwords/tokens from export; preserve Auth IDs only as opaque references and provide explicit remapping/invite workflow. Build dry-run preview, deterministic dedupe/conflict report, staged transactional import and rollback.

### Phase 3 — functional parity
Complete the owner-managed service catalogue, booking/job lifecycle, deterministic paise-level ledger and idempotent billing/payment paths. Make all modules share the same Supabase business rules.

### Phase 4 — invoices and messaging
Finish branded invoice/receipt/customer/vehicle statement PDFs, save/print and exact Android/Windows WhatsApp Business handoff. Keep the official API optional until credentials, templates, callback and pricing are approved.

### Phase 5 — website/booking/3D
Bundle the licensed 3D model, implement dynamic service catalogue and real conflict-safe slots, then test preview on mobile/desktop with 3D and fallback modes. Preserve current public URLs and promote only after acceptance.

### Phase 6 — AI and automation
Add optional local Ollama integration behind an authenticated narrow tool API; read-only by default, human approval for mutations, audit trail, kill switch. Core operations must work with AI disabled.

### Phase 7 — acceptance, release and handover
Run every T01–T15 case with evidence on real Android and Windows devices and two independent authorized clients. Build and sign artifacts, verify signatures and checksums, create source ZIP, migration/backup docs, release manifest, test evidence and update instructions. Do not mark done before the booking → job → invoice → payment → outstanding statement release gate passes across platforms.

## 10. Audit conclusion

The system has a substantial base and its current Supabase data appears internally consistent in the canonical workspace snapshot. The current database should be preserved and upgraded additively. The secondary snapshot contains overlapping cached copies, not a second customer list to append. The urgent task is a verified database + Storage backup and staging restore, followed by cloud portability and functional acceptance—not a destructive rebuild or UI-only refresh.

**Production state remains unchanged by this audit.**
