# PRIME AUTO CARE — Acceptance Test Matrix
**Derived from the Owner's 17 December 2026 Full Product Upgrade & Developer Handover Brief.**  
**Status date:** 17 December 2026  
**Rule:** A source-code control or CI build is not a product acceptance pass. Record actual device/build, test user/role, fixture, result, evidence path and retest after every failed case. Never use production customer PII as a test fixture.

| ID | Test | Pass evidence required | Current status |
|---|---|---|---|
| T01 | Clean install and launch APK + EXE | Install on supported Android and Windows, show matching release version, confirm permissions, app data folder and launch | NOT RUN — candidate APK is debug-signed and cannot update the old package |
| T02 | Cross-device customer creation | Create synthetic customer on one authorized Android device; verify same stable ID and record on a second phone and Windows | NOT RUN |
| T03 | Existing customer history | Open selected existing customer; reconcile linked vehicles, bookings, invoices, payments and due against canonical source snapshot | PARTIAL — canonical DB relationship scan found no orphaned customer/vehicle/invoice links; cross-device UI history not tested |
| T04 | Booking lifecycle | Create, confirm, reschedule, cancel and complete; show slot conflict protection, audit/status history and notification behavior | PARTIAL — backend lifecycle source and 20 existing rows found; full E2E not run |
| T05 | International phone and vehicle plates | Test Indian and UAE plates, manual fallback, +91 and one non-Indian E.164 number; verify normalized search without changing original display values | NOT RUN — implementation exists; real-device tests outstanding |
| T06 | Invoice arithmetic | Test standard, discount, configured tax, partial, split, refund/reversal, zero-balance and retry; reconcile to paise | PARTIAL — canonical totals reconcile in SQL; test matrix against app operations not run |
| T07 | Invoice PDF + WhatsApp share | Verify approved logo, layout/frame, invoice identity, customer/vehicle, lines, amounts, caption, correct attached file and manual Send handoff | NOT RUN — native/web source paths exist; physical WhatsApp Business attachment/routing not verified |
| T08 | Customer- and vehicle-level outstanding statements | Verify all invoice/payment rows, partial settlement, balance refresh, PDF and recipient/file correspondence | PARTIAL — SQL baseline: ₹11,910 across 55 open invoices; statement PDFs not verified |
| T09 | Repeat and failure handling | Double-tap/slow network/cancel share; no duplicate invoice/payment and no wrong/stale PDF; visible retry/error state | NOT RUN |
| T10 | Full cloud export/import | Export canonical data + workspace tables + selected files; checksum; dry-run into isolated target; import transactionally; compare counts, totals, links and restore | NOT IMPLEMENTED — device-only backup is not a cloud workspace backup |
| T11 | Roles and permissions | Member cannot access Owner-only settings, export, refund, destructive actions or another workspace; verify RLS and server-side checks | PARTIAL — all public tables have RLS; 23 have no direct policies and 10 authenticated SECURITY DEFINER routines require full review; no role attack test run |
| T12 | Public website booking | Book from mobile and desktop; booking appears in Owner app and notifications; repeated/parallel request cannot take a reserved slot | NOT RUN — API and UI source present |
| T13 | Interactive 3D and fallback | Desktop + Android; drag/touch, scroll stages, reduced motion, data saver, WebGL unavailable, slow model/CDN; CTA usable before 3D loads | PARTIAL — implementation found; the GLB remains externally hosted and device acceptance is pending |
| T14 | Reports | Run date ranges; reconcile daily/weekly/monthly revenue, expenses, payments, staff and outstanding to database rows; CSV/PDF exports | NOT RUN |
| T15 | AI disabled | Disable/unavailable AI and confirm booking, billing, payment, statement, sync and notifications still operate without AI | NOT RUN |

## Mandatory release-gate walkthrough
Use synthetic customer/vehicle records and a test service/slot in an isolated staging workspace:
1. Customer makes a website booking.
2. Owner/staff sees the booking and checks it in as a job.
3. Job is completed and converted into one invoice.
4. Invoice PDF is generated and saved.
5. Invoice is shared with the correct WhatsApp Business recipient and prefilled caption; owner manually presses Send.
6. Record partial payment and then final settlement.
7. Generate the updated customer/vehicle outstanding statement.
8. Open the same customer, invoice, payment and balance on Android and Windows from the existing canonical Supabase workspace.
9. Export, dry-run import to an isolated project, restore, and compare counts and financial totals exactly.

## Evidence format
For every test record: test ID; app version and commit SHA; APK/EXE hash; Android model/OS or Windows build; user role (Owner or member); synthetic fixture reference; steps; expected result; actual result; pass/fail; screenshot/log path with secrets and customer PII redacted; defect link; fix commit; retest result.

## Current release decision
No T01–T15 full acceptance passes are recorded for the 2.22.2 feature-branch head. The 2.22.1 CI build is a compilation/static-check result on an earlier commit. Do not promote the production aliases or label the candidate complete until the mandatory release-gate walkthrough and data restore test pass.
