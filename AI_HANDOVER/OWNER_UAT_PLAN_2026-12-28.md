# PRIME AUTO CARE / WASHDESK — OWNER UAT PLAN (28 December 2026)

**Status:** Prepared for a later owner test window; **not a request to test the current candidate yet**.  
**Repository:** `zaid404sec/zaid404sec`  
**PR:** [#129](https://github.com/zaid404sec/zaid404sec/pull/129)  
**Branch:** `work/pac-complete-implementation-20261227`

## 1. Entry conditions before owner testing is requested

Owner testing must not start until:
- Current PR-head Android and Windows build workflows both complete successfully.
- Same-run APK, Windows installer, source, handover and full release ZIPs are downloaded, hash-verified and recorded against one exact head SHA.
- The Android signing certificate has been compared to the installed production application certificate. Until a match is confirmed, do not uninstall or install over the existing app. A debug-signed v53 APK must be treated as a separate candidate and not used as an in-place upgrade.
- Windows installer signing status is recorded. The currently inspected Windows installer is unsigned; do not present it as trusted publisher-signed.
- A safe staging workspace exists with synthetic customer/vehicle data. Production customer data must not be used as a test fixture.
- Required migrations have been reviewed, applied only to isolated staging after a verified backup/restore rehearsal, and rolled back successfully at least once.
- Owner-supplied invoice and outstanding-statement PDF samples are available for exact template comparison.
- A Vercel preview of PR #129 exists and passes mobile/desktop checks. No production alias change is part of this UAT.

## 2. Android test sequence (synthetic data only)

1. Record device model, Android version, app package, versionCode/versionName, APK SHA-256 and signing certificate fingerprint.
2. Verify installation/update behavior only after the signing gate above is met. Keep the existing app and its data intact.
3. Sign in as Owner and verify the existing shared workspace is selected; confirm no duplicate workspace or customer set is created.
4. Create a synthetic customer with two vehicles, then edit the customer and vehicle details. Verify stable IDs and history links remain intact.
5. Create a booking from the public booking preview and verify it appears in owner booking management. Test duplicate submit, unavailable slot, accept/reject and staff role limits.
6. Create a New Bill with two services, save once, and confirm invoice number, line items, totals, customer, vehicle and status. Double-tap/slow-network retries must not duplicate the invoice.
7. Record full payment and then a separate partial-payment scenario using Cash and Online/UPI. Verify payment date/reference, status and amount-due calculations.
8. Create two synthetic outstanding invoices for one customer; collect a partial amount using default FIFO, then test a manual split allocation. Verify the exact invoice allocation rows, remaining due and duplicate protection.
9. Test an audited reversal in staging and ensure original payment/allocation history remains visible.
10. Verify dashboard, customer profile, invoice detail, daily/monthly PDF, Excel and outstanding statement reconcile to the same synthetic ledger.
11. Test inventory receipt, adjustment, purchase credit/partial supplier payment and expense record; confirm stock and payable totals update only once.
12. Test staff attendance and advance recovery on dates around month-end. Check normal, invalid, duplicate, failed-save and retry paths; verify no stale submit lock.
13. Generate invoice and outstanding PDFs; check page count, logo, text, totals and vehicle/customer fields against Owner samples. Save/open the file independently from WhatsApp share.
14. Open WhatsApp Business compose with a synthetic customer, verify exact recipient, attachment and caption, then send only to the owner's own approved test chat. A composer opening is not delivery evidence.
15. Test foreground/local notification separately from FCM. Test closed/background/locked delivery only after Firebase Android and server credentials are configured and actual delivery receipt/log is captured.
16. Toggle airplane mode, restart the app, reconnect, and verify queued offline work syncs once without overwriting a newer remote change.

## 3. Windows test sequence

1. Record Windows edition/build, installer SHA-256, EXE SHA-256, publisher/certificate state and install directory.
2. Install in a separate Windows test profile or machine; do not modify the production workstation until signing and backup gates pass.
3. Sign in as Owner; verify dashboard and all owner modules. Sign in as restricted Member/Staff and verify owner-level actions are denied both in UI and backend.
4. Repeat the Android synthetic customer/vehicle, booking, invoice, payment, outstanding collection, reversal, purchase, stock, expense, staff and reports scenarios.
5. Verify resize behaviour, laptop resolution, keyboard navigation, printing, downloads, PDF open/save and offline/reconnect behavior.
6. Verify app data directory and upgrade path without deleting existing customer, invoice, booking or payment history.
7. Verify all packaged JS bundles, fonts and logo assets load inside the installed app (not only in the repository).

## 4. Main Website and Booking Website preview

1. Record exact preview URL, Vercel deployment ID, PR head SHA and route root.
2. Test home, services, gallery, contact and 3D hero with WebGL enabled and disabled.
3. Test keyboard, touch, reduced-motion and data-saver fallback; ensure 3D does not block booking.
4. Test booking page on small Android viewport, large phone, tablet and desktop/laptop.
5. Confirm available slots come from the isolated test backend; create one synthetic booking and verify it is persisted once.
6. Test missing fields, invalid contact, double-submit, network failure, unavailable slot and successful confirmation.
7. Verify the live production URLs remain unchanged during preview testing. Production promotion requires a separate approval.

## 5. Evidence to capture for every test

- Exact PR head SHA and artifact SHA-256.
- Platform/device model, OS version, app version, signing fingerprint and role/test account type (do not record passwords/tokens).
- Synthetic fixture IDs only (no real customer PII).
- Steps, expected result, actual result, screenshots/logs and exported files.
- For financial operations: invoice IDs, payment/collection IDs, original amount, allocated amount, remaining balance and reconciliation result.
- For notifications/messages: delivery state from provider logs; never infer delivery from a local toast, queued job or opened WhatsApp composer.

## 6. Owner acceptance sign-off

The owner UAT checklist must be completed only after the developer marks the corresponding PAC acceptance row YES with the above evidence. All failures remain NO and are returned to the developer with the exact fixture, platform and evidence. This plan does not authorize production migration, campaign activation, WhatsApp sends to customers or Vercel alias promotion.
