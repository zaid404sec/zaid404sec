# Prime Auto Care AI Marketing & CRM - Security and Scope Review

**Status:** Owner approval required before database migration, automation activation or public form integration.

## 1. Original owner prompt is preserved

The original “AUTONOMOUS EXECUTION DIRECTIVE: END-TO-END AI MARKETING AUTOMATION + SUPABASE CRM DASHBOARD (ZERO QUESTIONS)” has not been edited. The requested table names, lead statuses, activity types, dashboard labels, n8n workflow filenames and connector filename are retained in the implementation plan and draft files.

## 2. Exact database-access conflict

The original prompt requests:
- anonymous/authenticated inserts from public Vercel websites;
- full read/write access for APK, EXE and n8n webhooks.

The Prime Auto Care Master Implementation Brief (Section 6, page 7) explicitly says not to expose service-role keys, not to open unrestricted public table read/write, and to obtain Owner approval before changing that access model.

### Proposed least-privilege model

| Actor | Proposed access |
|---|---|
| Anonymous website visitor | No direct table access. Submit through a validated server-side Edge Function only. |
| Public main/booking websites | Send only the enquiry fields required by the form; no service-role key in browser JavaScript. |
| WashDesk Owner | Read/update leads in the Owner's workspace; view activity logs; limited approved lead status updates. |
| WashDesk Staff/Member | No AI Marketing CRM access unless a future permission is specifically approved. Existing booking-only access stays unchanged. |
| n8n local automation | Server-side credential only; restricted to the one Prime Auto Care workspace and approved actions. No service-role credential in imported workflow JSON. |
| Activity logs | Append-only for clients. Owner can read. Privileged workflow writes use server-side validation. |

The supplied supabase/ai_marketing_setup.sql is deliberately gated by a session setting. It does not execute until its approval marker is deliberately changed to APPROVED. It creates the requested marketing_leads and agent_activity_logs tables with the requested core columns, plus workspace_id for tenant isolation and WhatsApp consent timestamps/flags. No public/anon policies are created.

## 3. WhatsApp consent and automation

The original task asks for automated follow-ups and review requests. The workflow must check recorded permission, honor opt-outs, and avoid sending marketing messages just because a person once initiated a conversation. WhatsApp's Business Messaging Policy recommends clear opt-ins by message category and says businesses must honor opt-outs. See:
- https://whatsappbusiness.com/policy/
- https://www.secure.facebook.com/business/learn/lessons/whatsapp-business-policy-compliance

The proposed lead schema defaults whatsapp_opt_in to false. Drafting a response is separate from sending. A human-approved message or an explicitly consented and policy-compliant template is required before any business-initiated WhatsApp message is sent.\n\n**Opt-out implementation:** inbound exact STOP / UNSUBSCRIBE / REMOVE ME / OPT OUT commands are recorded through the secret-authenticated `agent-webhook`, set `whatsapp_opt_in=false`, stamp `whatsapp_opt_out_at`, clear `next_followup_at` and append a `WHATSAPP_OPT_OUT` activity event. The opt-out workflow exits without replying or sending a campaign. Inbound WhatsApp messages never create opt-in. Both the sales and daily follow-up workflows re-fetch the current lead and re-check opt-out immediately after the timed wait and directly before their send node. The workflows remain inactive until the owner-approved schema and credentials exist.

**Owner CRM controls:** The versioned AI CRM migration also provides `washdesk_owner_opt_out_whatsapp(workspace_id, phone)` and `washdesk_owner_update_crm_lead_status(workspace_id, lead_id, status)`. Both functions independently check `auth.uid()` against the active workspace's Owner membership, execute the lead update and append its activity event in one database transaction, and are granted only to authenticated clients. The CRM app calls these RPCs; it does not send a service-role key to the browser. `Mark Booked` and `Request Review` are confirmed, audited state changes. `Request Review` only records the request; it does not send a WhatsApp message or claim a review invitation was delivered.

## 4. Evolution API compatibility and risk

The owner prompt explicitly asks for Evolution API. Its v2 Docker documentation requires PostgreSQL and Redis in addition to the API service:
- https://github.com/EvolutionAPI/evolution-api/blob/main/docker-compose.yaml
- https://github.com/evolution-foundation/docs-evolution/blob/main/v2/en/install/docker.mdx

Evolution API is a WhatsApp Web gateway, not the official Meta WhatsApp Business Platform. The Compose file and workflows must therefore remain local and disconnected from a real business number until the Owner explicitly accepts the reliability, policy and account-risk trade-off. Do not scan a business WhatsApp QR or start any campaign as part of importing the workflows.

## 5. Exact Google Review Center conflict

The AI directive requests:
- Request Review lead status;
- a daily workflow that sends a review request after completed bookings.

Master Implementation Brief Section 12 (page 12) requires removing the complete in-app Google Review Center and associated app-only navigation/actions. Section 6 (page 7) says not to silently remove or rewrite the Request Review status behaviour; show the overlap for Owner review.

Proposed safe interpretation:
- Keep Review_Requested as a lead status and the dashboard status control.
- Do not restore the Google Review Center screen.
- Do not automatically send a review invitation or publish a review reply from this workflow until the Owner confirms the intended review-request channel and approves the consent policy.
- Keep the requested n8n workflow file as an importable, disabled draft.

**Owner decision required:** confirm whether Request Review means only recording the lead status, or whether a separately approved review invitation may be prepared/sent outside the removed Google Review Center.

## 6. Production backup / service rename gate

The live owner service catalogue is stored within the existing washdesk_sync.payload.services JSON array. The canonical Owner row has 25 services. Two distinct service IDs both display WATER WASH ONLY and have different saved prices; both IDs are retained and renamed to Water-Only Wash, never merged. Superbike - Special Care Wash is not present and no approved price was found; it is not inserted.

Forward and rollback rename scripts are in:
- car-wash-erp/supabase/migrations/20261227000100_pac_owner_service_display_names.sql
- car-wash-erp/supabase/migrations/20261227000100_pac_owner_service_display_names.rollback.sql

They require a verified Owner Cloud Backup SHA-256 before execution. The Owner-only backup function requires an authenticated Owner session; no backup has been created by this repository work. The service scripts have not been run.

## 7. External contact actions

The app dashboard contact buttons open the customer's WhatsApp chat, telephone dialler or mail client. They do not send messages automatically. The user must review and manually send. WhatsApp marketing opt-in remains false unless it is actually recorded.

## 8. Current infrastructure and credentials

- Existing Supabase project and workspace remain in place.
- No database DDL/data migration has been applied.
- No service-role key, Gemini key, Evolution API key, n8n credential or Firebase credential is stored in the repository.
- Closed-app Android push remains unconfigured until a valid Firebase project configuration for the existing Android package is supplied through encrypted GitHub secrets.
- No live WhatsApp number has been paired with Evolution API.
