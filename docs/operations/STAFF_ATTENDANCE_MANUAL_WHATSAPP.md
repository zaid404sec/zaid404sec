# Staff attendance WhatsApp message workflow — UNIT-021

## Scope
This workflow prepares deterministic, individual WhatsApp message drafts from attendance events that the Owner has just saved. It is separate from the optional server-side attendance notification queue and does not require an AI service, n8n, an SMS provider or a configured messaging worker.

## Owner workflow
1. In Staff & Payroll → Daily staff attendance, change one or more Check-in, Lunch start, Lunch end or Check-out times for the relevant staff members.
2. Leave “Prepare WhatsApp attendance messages” enabled (it is enabled by default) and save attendance.
3. The app commits attendance and any corresponding message drafts together. If the attendance save fails, both the attendance edit and newly prepared message rows are rolled back.
4. Use Open Next or an individual Open WhatsApp action. The app uses the staff member's registered mobile number and saved date/time, formatted in Asia/Kolkata.
5. Review the text in WhatsApp Business and press Send yourself.
6. Return to the app and select Mark Sent only after pressing Send. Use Skip if the message was not sent.

## Exact message templates
- Check-in: Good morning {{staff_name}}. Your check-in has been recorded at {{event_time}}. Have a productive day — PRIME AUTO CARE.
- Lunch start: Hello {{staff_name}}, your lunch break started at {{event_time}}. Please return at your scheduled time.
- Lunch return: Hello {{staff_name}}, your lunch return has been recorded at {{event_time}}.
- Check-out: Hello {{staff_name}}, your shift has been completed. Check-out recorded at {{event_time}}. Thank you for your work today.

## State model
DRAFT → OPENED_IN_WHATSAPP → OWNER_CONFIRMED_SENT, or DRAFT / OPENED_IN_WHATSAPP → SKIPPED. An open error or invalid phone is recorded as FAILED. Opening the chat is never treated as a sent message, and the app does not independently verify WhatsApp delivery.

Drafts carry an event key made from staff ID, date, event type and saved time so re-saving an unchanged attendance time does not generate another draft. Staff messages contain an immutable staff-name/phone/text snapshot; updating staff details does not rewrite an existing draft.

## Data and release safety
Draft history is stored as an append-only record collection in the existing workspace payload. The source includes an additive migration that adds staffAttendanceMessages to the existing client and server merge lists so concurrent device updates are merged by stable message ID. This migration is not applied to production; an Owner-approved database update is required before claiming multi-device conflict-safe history. No new table, messaging credential or automated sender is introduced. The existing Owner-only automated attendance provider flow remains separate and unchanged. All five added UI controls are recorded as NOT TESTED until actual Android and Windows user-action testing is completed.
