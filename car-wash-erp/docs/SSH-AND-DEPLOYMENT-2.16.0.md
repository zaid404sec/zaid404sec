# Prime Auto Care — SSH, GitHub and Deployment Handover (2.16.0)

## Access model

- Source of truth: GitHub repository zaid404sec/zaid404sec.
- This update is on branch fix/2.16.0-payroll-period-invoice-scan until its tests and review are complete.
- Production business data remains in the existing Supabase project. No SQL migration or data rewrite was applied by this branch.
- Owner account verified in the workspace: primeautoconsult@gmail.com.
- Public website and booking routes remain on the existing Vercel project and domains.

## Git / SSH setup

1. Use a dedicated SSH key on a trusted computer:
   ssh-keygen -t ed25519 -C "prime-auto-care-deploy"
2. Add only the public key (.pub) to the appropriate GitHub account/deploy key settings.
3. Keep the private key file local and protected. Do not upload it to chat, GitHub commits, source ZIPs, APK assets or Vercel public environment variables.
4. Verify the connection with ssh -T git@github.com from the computer where the key was created.
5. Clone the existing repository using its SSH URL and check out the release branch only when needed.
6. Do not change the default branch, production domain aliases, Supabase URL, Owner membership or signing setup as part of a routine code update.

## GitHub Actions build

The existing workflow .github/workflows/build-installers.yml builds:
- Android APK.
- Windows x64 NSIS installer (with its existing portable fallback).
- Backend Edge Function type checks.
- Source, complete handover and full release ZIPs with SHA-256 manifests.

The workflow installs dependencies from car-wash-erp/package.json, bundles assets using npm run prepare:assets, and runs npm run validate. Do not bypass a failing validation step to publish a release.

## Supabase safety

- Never paste service-role keys, database passwords, JWT signing secrets, SSH private keys or WhatsApp access tokens into source files or chat.
- Do not run database reset, schema push, migration up, seed scripts or bulk UPDATE/DELETE commands on the production project as a troubleshooting shortcut.
- For schema changes, prepare a versioned migration, export/verify a backup, review RLS and permissions, test against a non-production project, then request owner approval before applying it to production.
- Existing data in public.washdesk_sync is business-critical. Do not replace the canonical snapshot with an older device snapshot or edit raw payload data manually.

## Vercel deployment

The existing Prime Auto Care production project/domain aliases should be kept. Website deployment should be triggered only after the matching source/booking tests pass. Verify the production deployment reports READY and then test both:
- https://prime-auto-care-sigma.vercel.app/
- https://prime-auto-care-sigma.vercel.app/booking/

A READY deployment alone does not prove the public page or booking submission has passed an end-to-end browser test.

## Signing and update warning

The provided CI APK is debug-signed. The original production Android signing keystore was not included in the handover. In-place updates require the same application ID and signing certificate as the installed package. Keep the old app installed and retain an exported backup until the new package is confirmed. Never commit the keystore or passwords.

## Secrets and free automation

- Prefer GitHub Actions (repository workflow) for reproducible validation and builds; ordinary build artifacts do not require OpenAI API usage.
- Do not add paid WhatsApp automation or paid AI usage by default.
- Official WhatsApp Cloud API requires Meta business configuration and credentials; until those are configured and end-to-end tested, use the manual share flow.
- AI assistant actions that create payments, advance adjustments, refunds or other financial entries must require explicit Owner approval.
