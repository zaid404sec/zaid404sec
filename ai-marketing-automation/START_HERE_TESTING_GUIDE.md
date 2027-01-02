# Prime Auto Care - AI Marketing Automation Test Setup

This is a LOCAL TEST STACK, not a live production messaging deployment. Keep it on your own PC. The n8n editor and Evolution API are bound to 127.0.0.1; PostgreSQL, Redis and Ollama are reachable only inside the Docker network.

## Important safety before starting

1. The original AI Marketing SQL is approval-gated. Do not change its APPROVAL_REQUIRED marker until the Owner has approved the least-privilege access model described in car-wash-erp/docs/AI-MARKETING-CRM-SECURITY-REVIEW.md.
2. Take and verify an Owner Cloud Backup before any database migration. The service-name migration also requires a verified backup SHA-256. Neither migration has been run.
3. Do not scan your live Prime Auto Care WhatsApp QR code or send any bulk messages while testing. Evolution API is a WhatsApp Web gateway, not the official Meta WhatsApp Business Platform. Test with a separate number only after accepting the account and policy risks.
4. WhatsApp marketing automation checks whatsapp_opt_in=true and whatsapp_opt_out_at is null. An ordinary enquiry or one inbound chat does not automatically grant permission for future promotional messages. This consent requirement follows the WhatsApp Business Messaging Policy: https://whatsappbusiness.com/policy/
5. Keep all imported workflows inactive until the Supabase schema and Edge Functions are approved/deployed and the n8n credentials are configured.
6. Test opt-out with a synthetic lead that is explicitly opted-in: send the exact inbound text `STOP` through the local Evolution test session. Verify the lead is updated to `whatsapp_opt_in=false`, `whatsapp_opt_out_at` is populated, `next_followup_at` is cleared, a `WHATSAPP_OPT_OUT` log row appears, and the workflow exits without a reply. An ordinary inbound message must never set opt-in.
7. Test consent revocation during both 30–90 second waits: opt out the synthetic lead during the wait and verify the final post-wait consent lookup selects the no-send branch. The send request must not be issued.
8. In the Owner CRM screen, use a synthetic opted-in lead to record an opt-out. Verify the UI refreshes to opted-out, `next_followup_at` is cleared, and one `WHATSAPP_OPT_OUT` activity row appears. Repeat as a restricted staff member and verify the RPC denies access.
9. Use the Owner CRM controls to Mark Booked and Request Review on separate synthetic leads. Confirm the dialog, then verify the lead status and matching `LEAD_BOOKED` / `REVIEW_REQUESTED` audit action. The review action must not send or queue a message.

## The four local setup commands

Run these in PowerShell from the ai-marketing-automation folder:

1. Copy the sample environment file:
   Copy-Item .env.example .env

2. Edit .env and replace the PostgreSQL password, N8N_ENCRYPTION_KEY and EVOLUTION_API_KEY with strong random values. Do not reuse your Supabase password or a GitHub token.

3. Start the local stack:
   docker compose up -d

4. Check the containers:
   docker compose ps

Open n8n at http://localhost:5678 and Evolution API at http://localhost:8080. Both are local-only. Ollama is internal to Docker and can be tested with:
docker compose exec ollama ollama pull llama3.2

The first model download can be large. A 7B model needs substantially more RAM/disk and has not been selected as the default. Check your PC resources before pulling qwen2.5:7b.

## Customer-level outstanding collection (APK and EXE)

The development branch also contains the additive migration:
`car-wash-erp/supabase/migrations/20261227000200_customer_level_outstanding_collections.sql`.

It reuses the existing `washdesk_sync.payload.payments` invoice-payment records as the balance source of truth and adds one owner-only transaction/audit header per customer collection. It supports FIFO allocation, validated manual allocation, idempotency, and controlled full-collection reversal. It does not create a second independently editable customer balance.

**Do not run this migration until a verified Owner Cloud Backup exists.** The app intentionally keeps the Collect Outstanding Payment button disabled until the authenticated transaction-history table is detected. After the migration is installed, test ₹500 → ₹200 (₹300 remaining), ₹500 → ₹500 (₹0 remaining), FIFO across multiple invoices, retry/duplicate submission, reversal, and cross-device refresh on a test workspace before using it with real collections.

## Supabase configuration

After the Owner approves the secure model and a verified backup exists:

1. Configure Supabase Edge Function Secrets: SUPABASE_SERVICE_ROLE_KEY (server only), PAC_AGENT_WEBHOOK_SECRET, and TURNSTILE_SECRET_KEY.
2. Configure the public Cloudflare Turnstile site key in the website environment. Lead capture deliberately fails closed until both the public widget token and the server secret are valid.
3. Review and execute supabase/ai_marketing_setup.sql only after changing the approval marker from APPROVAL_REQUIRED to APPROVED under the Owner-approved security model.
4. Deploy the two Edge Functions from car-wash-erp/supabase/functions: agent-webhook and lead-capture. Do not place the service-role key in GitHub files, APK, EXE, browser JavaScript or n8n workflow JSON.
5. The public form connector is a helper. It is not wired into the production forms by this draft. Add the Turnstile widget and call the connector from the confirmed enquiry-success path only after the Edge Function is deployed. Do not change the booking API's success/failure contract.

## Importing the n8n workflows

In n8n, use Workflows → Import from File and import the three JSON files from workflows/. They are inactive by default. Configure the HTTP Header Auth credentials on the indicated nodes:
- Prime Auto Care Agent Webhook: header x-pac-agent-secret with the same PAC_AGENT_WEBHOOK_SECRET set in Supabase.
- Evolution API: header apikey with the EVOLUTION_API_KEY stored in your local .env.
- Instagram Graph API: official Meta access token credential after app review and permissions are approved.

Use the webhook URLs shown in each workflow. Configure the Supabase database webhook to send lead inserts to the n8n lead webhook only after the SQL is approved. Configure Evolution API's incoming-message webhook to the WhatsApp webhook. Do not activate the workflows until you have checked the consent and no-send branches.

## App verification

The AI Marketing & CRM tab is included in the shared app source for APK and Windows EXE. It requires the Owner session and the approved Supabase tables. Before approval/deployment it will show a clear schema/setup message rather than fake KPI values.

Test the following after the approved schema is installed:
- Reached Today and Explained by AI Today use Asia/Kolkata date boundaries and the exact event type.
- Interested Leads count matches the database and All Leads / Booked / Interested filters return the correct records.
- WhatsApp, Call and Email launch the correct external apps. These buttons open the app only; they do not press Send.
- Mark Booked and Request Review update only the lead status.
- New agent log rows appear in the Realtime activity feed.
- Staff/Member accounts cannot open the AI Marketing & CRM tab.
- No customer or invoice data is changed by the dashboard.

The existing release pipeline builds both platforms from the same branch. A source-level check is not a substitute for installing and testing both builds on an Android device and a Windows machine.

## Stop / remove the local stack

To stop containers but keep data volumes:
docker compose down

Do not use docker compose down -v unless you deliberately intend to delete the local n8n, Ollama, PostgreSQL, Redis and Evolution data volumes.
