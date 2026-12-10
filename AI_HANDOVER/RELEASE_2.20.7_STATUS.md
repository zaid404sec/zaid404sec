# Prime Auto Care / WashDesk 2.20.7 — Android plugin and outstanding recovery

**Status:** Release candidate; CI and real-device acceptance pending.  
**Version:** 2.20.7  
**Android application ID:** com.washdesk.carwash.v46  
**PWA cache:** v48  
**Branch:** fix/2.20.7-compiled-whatsapp-plugin-and-outstanding-pdf

## Reproduced regression
The 2.20.6 APK contained WhatsAppBusinessPlugin but its compiled MainActivity DEX had only a constructor and no onCreate() method. As a result, JavaScript registerPlugin('WhatsAppBusiness') was not backed by a registered native plugin. This explains the Owner's exact runtime error.

## Fix
- Generate MainActivity.java in the exact Capacitor app package directory.
- Explicitly call registerPlugin(WhatsAppBusinessPlugin.class) before super.onCreate(savedInstanceState).
- Keep the existing native Java plugin and FileProvider.
- Add post-Gradle validation of the actual APK manifest and DEX bytecode. Release must fail unless the APK app ID/version are correct and MainActivity.onCreate includes registerPlugin and WhatsAppBusinessPlugin.

## Outstanding PDF
- A4 bill-wise PDF template retained.
- Customer profile now exposes Download outstanding PDF separately from Share outstanding PDF on WhatsApp.
- Generation, saving and WhatsApp handoff use separate error handling, so WhatsApp failure does not cancel PDF save/download.
- Save tries native Downloads using FileSharer, then browser download fallback if native save fails.
- WhatsApp share uses the current saved customer mobile, bill-wise due caption, total due and payment follow-up.
- No generic share chooser fallback; it can lose recipient context. WhatsApp JID is undocumented and handset verification remains mandatory.

## CRM reminder
- Fixed wash interval of exactly seven days. UI readonly, min/max/value all 7; save path forces 7.
- Due date computed from the latest non-cancelled service invoice date + 7 days.
- If overdue, draft offers a booking for tomorrow, calculated from the current send date + one day.
- Existing WhatsApp service consent check remains.

## Safety
v46 is debug-signed and side-by-side. Keep v45 and older installed. Confirm cloud workspace/business records and a fresh backup before retiring old versions. v46 has separate local storage; offline-only unsynced records do not migrate. No Supabase data/schema reset, owner/role change or website deployment.

## WhatsApp limitation
The JID extra is undocumented and can be ignored by WhatsApp Business, especially for first-time chats. Intent launch success does not prove the selected recipient. User must verify recipient, attachment and caption and press Send. Automatic server-addressed messaging requires configured Meta Cloud API credentials, approved templates and user opt-in; not included.

## Required owner acceptance
- Test Open customer WhatsApp on a known saved contact.
- Test new and repeat invoice PDF shares.
- Test Download outstanding PDF independently, then Share outstanding PDF.
- Verify statement rows and total outstanding.
- Edit customer mobile and verify the next chat target.
- Confirm CRM fixed seven-day interval and overdue/tomorrow message.
- Verify Windows EXE business modules.

CI will verify compiled APK DEX registration after Gradle; it cannot replace physical-device WhatsApp and PDF acceptance.
