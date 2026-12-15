# Prime Auto Care — Master Update Supplement
Date: 2026-12-15
Branch: feature/prime-auto-care-master-update-dec-2026
Baseline: WashDesk 2.20.13 / Android package com.washdesk.carwash.v52

## Authoritative business-scope correction
The owner explicitly corrected the master brief: **PPF is not a Prime Auto Care service.** Remove it from public service catalogues, booking, internal flows, CRM categories, marketing, chatbot facts, reports, and customer-facing copy. This supplement supersedes every PPF / paint-protection / film-installation reference in the original master package and previous drafts. Prime Auto Care's services are vehicle washing, exterior cleaning, foam washing, outside wash, waxing, polishing, interior cleaning, engine cleaning and other owner-configured automotive cleaning/detailing services. Do not create PPF leads or quote workflows.

## Corrected owner scope\n- PPF is explicitly excluded from Prime Auto Care products, services, booking, quote, chatbot, CRM and marketing flows. This owner correction overrides PPF references in the original prompt and all older documents.\n- 4+1 loyalty now counts fully paid wash invoices only, matched to the same Private customer and exact vehicle; qualifying redeemed complimentary wash invoices advance the cycle. Interior cleaning, engine cleaning, polishing, taxi, commercial, mixed private/taxi customers and manually complimentary bills do not earn the reward.\n\n## Work in this branch
- Add E.164 validation and country-aware phone normalization using libphonenumber-js.
- Extend plate OCR candidate extraction for Indian, UAE/Dubai-style and generic international text. OCR candidates remain suggestions; staff confirmation is mandatory.
- Extend the public booking catalogue for interior cleaning, engine cleaning and car polishing as quote-confirmed services (no invented prices).
- Add booking country-code selection and server-side E.164 storage, preserving legacy duplicate-submission detection.
- Apply a consistent restrained gold/graphite depth system to app and public/booking surfaces, with reduced-motion handling.
- Preserve the production Supabase schema, customer records, invoice history, Owner workspace and existing app identity.

## Existing live configuration and release gates
- Live booking settings read from Supabase: timezone Asia/Kolkata, opening 08:30, closing 19:30, 30-minute slots, capacity 2, 14-day horizon, public enabled. The live owner-approved settings were aligned to 08:30–19:30 on 2026-12-15; timezone, slot duration, capacity, booking horizon and public-enabled flag were preserved.
- The existing release CI can build Windows and Android from source, but the production signing keystore was not supplied. The resulting APK remains a CI/debug-signed artifact and must not be assumed capable of in-place update of another signing identity.
- Actual Android / WhatsApp Business / Windows acceptance needs owner-device testing. CI success alone does not prove message delivery or phone OCR quality.
- No provider secrets or Firebase service-account keys were supplied. Unattended WhatsApp / closed-app push remains disabled unless configured and validated.
