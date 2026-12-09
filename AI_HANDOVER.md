# Prime Auto Care / WashDesk — AI Handover Entry Point

**Current merged release: 2.20.1 — WhatsApp Business native routing fix.** Post-merge CI passed on 9 December 2026.

**Read first:** [AI_HANDOVER/QUICK_REFERENCE_2.20.1.txt](AI_HANDOVER/QUICK_REFERENCE_2.20.1.txt) and [AI_HANDOVER/RELEASE_2.20.1_STATUS.md](AI_HANDOVER/RELEASE_2.20.1_STATUS.md). They document the old Capacitor `intent://` handoff defect, the new explicit Android plugin, all affected buttons, the PDF routing limitation, CI verification and required Owner handset acceptance.

Repository: https://github.com/zaid404sec/zaid404sec
PR #103: https://github.com/zaid404sec/zaid404sec/pull/103 (merged).
Main commit: `048c6a7b0bac5b804c2ec459e5e608d6b52a9bbf`.
Successful main workflow: https://github.com/zaid404sec/zaid404sec/actions/runs/48382324963 (attempt 2).

Canonical application source: [car-wash-erp/](car-wash-erp/). Preserve all live Supabase business data. Never reset the workspace, clear app data or uninstall a working app to troubleshoot an app/UI bug. Keep v39/older installations until v40 signs into the existing Owner account and the same cloud records are verified.

Previous 2.20.0 December payroll updates remain active: Tushar INR 15,000/month, Lalo INR 15,000/month, Shiv INR 350/day from 1 December 2026; November base rates are unchanged.

Do not expose Owner passwords, workspace pairing codes, Supabase privileged keys, GitHub tokens, provider credentials or Android signing keys.