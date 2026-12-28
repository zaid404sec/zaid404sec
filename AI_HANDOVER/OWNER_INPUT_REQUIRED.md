# OWNER INPUT REQUIRED — PRIME AUTO CARE

Updated 28 December 2026 · PR #129 · work/pac-complete-implementation-20261227

The 360-item checklist does not require another upload: all LEG-001..LEG-360 text is present in Annex B of the uploaded Master Completion Mandate and has been cross-walked.

| Exact input/action | Why required | Affected IDs | Secure provision route | Safe work continuing |
|---|---|---|---|---|
| Original first ERP requirements PDF, if not already among earlier supplied project material | Earliest source-of-truth and unique requirements reconciliation. | PAC-018 and any new PAC rows | Upload original PDF in conversation/Library. | All other app, web, financial, CRM and platform implementation. |
| Original invoice PDF sample | Exact template matching only. | PAC-330 | Upload original PDF. | PDF engine, billing calculations and interim premium layout. |
| Original outstanding statement PDF sample | Exact template matching only. | PAC-331 | Upload original PDF. | Statement calculations, PDF engine and share improvements. |
| Two original reference videos (or stable source URLs) | Annex B LEG-341 requires reviewing the two supplied videos for visual, 3D, interaction, mobile and booking requirements; they were not recovered from accessible Library/repository searches. | PAC-556 | Share the original video files or stable URLs in the project conversation/Library; no screenshot collage if the video motion/interactions matter. | All written website/booking implementation and link audit continue. |
| Original Android production signing key/certificate | Safe in-place update compatibility must be fingerprint-matched; current APK is debug-signed. | PAC-502..503 | Configure through secure GitHub encrypted secrets. Do not paste key/password in chat. | Source tests and isolated QA APK. |
| Windows Authenticode publisher certificate | Current installer is unsigned. | PAC-506 | Configure through secure signing infrastructure. Do not paste private key in chat. | Source and unsigned development build. |
| Owner-controlled backup/restore evidence and approval | Required before isolated staging/production migration. | PAC-489..498 and gated collections/catalogue/CRM migrations | Verified backup, isolated restore, hashes and approved change record. | Source, migration design and synthetic tests. |
| Provider credentials/scopes as available (Firebase, Turnstile, n8n/Ollama/Evolution, Meta/Instagram) | Real provider-connected events/delivery require account credentials and permissions. | PAC-392..455 | Configure in provider dashboards/secret stores. Never share secret values in chat. | Workflows, app controls and synthetic regression. |
| Physical Android/Windows QA devices and later UAT window | Native install/update, permissions, share and background/locked push acceptance. | PAC-507, PAC-546, PAC-547 and UAT | After stable fresh candidates and safe signing instructions. | All source implementation and CI tests. |
| Vercel Git/project linkage for a PR preview | Current production serves an older branch; preview must match current PR head. | PAC-537..540, PAC-551 | Existing Vercel project settings; no new project required. | Website source and API smoke tests. |

No passwords, API secrets, private keys or recovery codes are requested in chat. Production deployment, migration and customer-message approval remain separate.