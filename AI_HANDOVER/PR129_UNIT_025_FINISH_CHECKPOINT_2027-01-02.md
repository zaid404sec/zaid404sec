# UNIT-025 FINISH CHECKPOINT — INVOICE LATER-PAYMENT RECEIPT
Date: 2 January 2027 (Asia/Kolkata)
Repository: zaid404sec/zaid404sec · PR #129 open/draft/unmerged
Branch: work/pac-complete-implementation-20261227
PR head: ab2252fcca53974acdb0e2e650ee1b61b0e01f54
Base: work/prime-auto-care-2.22.3-release
App: 2.22.22 · Android package com.washdesk.carwash.v53

## Source changes
1. Commit 8114b4f1600ef4567f1404b0550cae9c07ed002e adds a Print / save receipt action in invoice payment history. It uses the canonical collection event for full amount, multi-invoice allocations, date, method, reference, receiver and saved customer outstanding. It shows the selected invoice's active net paid/current due and prevents reversed rows from being printed as valid receipts. Legacy single-invoice receipts use their actual payment row.
2. Commit f54f17dd82306c3485d886b0019228c4874a803f records the new control in docs/functional-audit/button-inventory.csv. The control remains NOT TESTED for physical use.
3. Commit ab2252fcca53974acdb0e2e650ee1b61b0e01f54 aligns package.json and package-lock.json at 2.22.22. Android ID remains com.washdesk.carwash.v53.

## Regression and CI
- A runtime source fixture tested canonical customer collection event rendering with two invoice allocations; full collection amount, both allocations, selected-invoice balance, customer outstanding and reversed-payment rejection passed.
- The new renderer regression runs in the application test suite.
- Earlier build #1851 initially failed the exact interactive control inventory because the new receipt button raised the count to 787 while 786 rows were listed. Commit f54f17d added its explicit NOT TESTED inventory row; no regression guard was weakened.
- Installer workflow #1853 / 53287392545: success (Android, Windows x64, Edge type-check and source/release packaging).
- Local AI / disposable PostgreSQL #580 / 53287392552: success (customer-payment FIFO/idempotency/reversal/Owner RLS, CRM, vehicle and n8n worker isolation).
- Website/booking smoke #907 / 53287392587: success.
- Push Local AI/PostgreSQL #579 / 53287387839: success.
- PR head: ab2252fcca53974acdb0e2e650ee1b61b0e01f54. The PR build used synthetic merge checkout SHA 0ecb8d258d72fb58f96f2c96916a12bdfa1517d2; the release manifest records both.

## Artifacts — actual inner file hashes
| Artifact | GitHub artifact ID | Size | SHA-256 |
|---|---|---:|---|
| Business APK | 18461607672 | 57,915,538 | b58de3055c0edeb4cc0a13001dd8a591d3af97cbea726e7633fa9850dd616f59 |
| Windows x64 installer EXE | 18461747264 | 107,789,495 | 2c368c59fe3ef913bc25fa730b03f3293a98b8ab222d28785988eeada8cd0dfe |
| Project source ZIP | 18461478512 | 1,666,378 | 5cb3e82a579a33fbecbd4d18d1fb92cf2d8032cea3809e55ef7f40c0c9e3d1da |
| Full release ZIP | 18460569860 | 140,076,996 | e7ee9552aa3fe42a68c87c19dedccd1fe927e32a164474dcbc6dcc29e866c84c |
| Local AI setup ZIP | 18461403707 | 122,731 | ba549ce3fe1602b9899c79c74bfd020b0dfd7aeedd0b23aab3e7056def55e900 |

APK and EXE hashes were recomputed after artifact extraction and match the release manifest/SHA256SUMS. Source and release ZIP hashes above are for the inner project/release packages, not the GitHub artifact wrapper ZIPs.

## Outstanding gates
- Android APK is DEBUG signed; original production keystore is not configured. Do not install over the existing application or uninstall/clear data until certificate matching and continuity are proven.
- Windows installer is unsigned; Authenticode certificate is not configured.
- No physical Android/Windows Owner acceptance. The new receipt control remains NOT TESTED in the 787-control inventory.
- Production customer-payment RPCs/table remain absent. Disposable PostgreSQL tests do not install production schema.
- Staging is paused. No verified backup SHA, isolated restore evidence, staging validation hash or explicit Owner production-approval reference.
- Firebase closed-app push config absent. No Vercel preview/production deployment, Search Console public URL confirmation, Google review OAuth, external WhatsApp send or Instagram campaign was performed.
- Separate Super Admin application is not part of this build; there is no separate Admin APK/EXE target.
- Outstanding statement sample remains unavailable; PDF visual parity is not accepted.

## Next and rollback
Next: safely obtain Owner-approved staging backup/restore evidence, then test the already-gated migration in isolated staging only. Stop before production pending explicit approval. Continue the separate Super Admin implementation as an open deliverable.
Rollback only with normal scoped git revert commits after reviewing descendants and dependencies. Never reset, force-push, delete records or restore from an unverified backup.
