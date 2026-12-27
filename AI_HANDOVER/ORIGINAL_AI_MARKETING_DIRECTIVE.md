# AUTONOMOUS EXECUTION DIRECTIVE: END-TO-END AI MARKETING AUTOMATION + SUPABASE CRM DASHBOARD (ZERO QUESTIONS)

## STRICT OPERATING RULES (READ BEFORE STARTING)
1. **DO NOT ASK ME ANY QUESTIONS.** Do not ask for file names, framework confirmations, preferences, or step-by-step approvals.
2. **INSPECT THE GITHUB REPOSITORY YOURSELF.** Automatically scan the root directory of my connected GitHub repository (`pubspec.yaml`, `package.json`, `requirements.txt`, `Cargo.toml`, `src/`, `lib/`, etc.) to detect the exact framework used for my existing `.apk` (Android) and `.exe` (Windows) apps and locate my existing Supabase client configuration.
3. **EXECUTE ALL PHASES IN ONE CONTINUOUS RUN.** Do not stop between phases. Write complete, production-ready code with zero placeholders (`// TODO` or `// add code here` are strictly forbidden).
4. **FINAL RESPONSE FORMAT:** When everything is finished, reply ONLY with a clear summary stating:
   - What you added/updated in my GitHub repo for the new `.apk` and `.exe`
   - Where the updated `.apk` and `.exe` build files/workflows are located
   - The exact copy-paste SQL file, Docker file, and n8n JSON files you generated in the repo for me to test.

---

## WHAT YOU MUST BUILD & DELIVER AUTOMATICALLY

### TASK 1: Create Complete Supabase Database Schema (`supabase/ai_marketing_setup.sql`)
Generate a ready-to-run SQL file in my repository at `supabase/ai_marketing_setup.sql` that creates:
1. **`marketing_leads` table:**
   - `id` (UUID, primary key, default `gen_random_uuid()`)
   - `name` (TEXT, not null)
   - `phone` (TEXT, not null)
   - `email` (TEXT)
   - `source` (TEXT — e.g., `'Vercel_Main'`, `'Vercel_Booking'`, `'Instagram_DM'`, `'Local_Scraper'`)
   - `status` (TEXT, default `'New'` — allowed values: `'New'`, `'AI_Explained'`, `'Interested'`, `'Booked'`, `'Review_Requested'`)
   - `ai_summary` (TEXT — short summary written by Ollama of the customer's interest/conversation)
   - `last_contacted_at` (TIMESTAMPTZ)
   - `next_followup_at` (TIMESTAMPTZ)
   - `created_at` (TIMESTAMPTZ, default `now()`)
2. **`agent_activity_logs` table:**
   - `id` (UUID, primary key, default `gen_random_uuid()`)
   - `action_type` (TEXT — `'AD_REACHED'`, `'AI_EXPLAINED'`, `'LEAD_INTERESTED'`, `'FOLLOWUP_SENT'`, `'REVIEW_SENT'`, `'IG_POSTED'`)
   - `lead_id` (UUID, nullable, references `marketing_leads(id)`)
   - `description` (TEXT, not null)
   - `created_at` (TIMESTAMPTZ, default `now()`)
3. **Realtime & RLS Policies:**
   - Enable Supabase Realtime on both `marketing_leads` and `agent_activity_logs`.
   - Enable Row Level Security (RLS) with complete policies allowing anonymous/authenticated inserts from my Vercel websites and full read/write access for my APK, EXE, and n8n webhooks.

---

### TASK 2: Build & Integrate the "AI Marketing & CRM" Dashboard into My Existing `.apk` and `.exe`
Inspect my existing app UI and navigation structure in the GitHub repo, and add a new screen/tab titled **"AI Marketing & CRM"** using the exact same framework, styling, and Supabase connection already in the project:
1. **Top KPI Summary Cards (Today's Live Metrics):**
   - **Reached Today:** Live count of `AD_REACHED` events in `agent_activity_logs` for today's date.
   - **Explained by AI Today:** Live count of `AI_EXPLAINED` events for today's date.
   - **Interested Leads:** Live count of rows in `marketing_leads` where `status = 'Interested'`.
2. **Interested Leads CRM Section (Actionable Lead Cards):**
   - Fetch all leads from `marketing_leads` where `status = 'Interested'` (ordered by newest first), plus a filter toggle to view `All Leads` or `Booked`.
   - Each lead card must clearly display: **Customer Name**, **Phone Number**, **Email**, **Lead Source badge**, and **AI Conversation Summary (`ai_summary`)**.
   - Include **3 working one-tap action buttons** on every card (compatible with both Android `.apk` and Windows `.exe` URL launchers):
     - **WhatsApp:** Opens `https://wa.me` + clean_phone_with_country_code so I can personally chat and close the deal.
     - **Call:** Opens `tel:<phone>`.
     - **Email:** Opens `mailto:<email>?subject=Regarding%20Your%20Inquiry` (if email exists).
   - Include a quick status dropdown/button (`Mark Booked`, `Request Review`) that updates Supabase directly.
3. **Live Agent Activity Log Feed (Real-Time Monitoring):**
   - Subscribe to Supabase Realtime (`agent_activity_logs`) to display a live scrolling feed at the bottom of the dashboard showing timestamps and exact descriptions of what the AI agents are currently doing in the background.
4. **Update Build Scripts / CI Workflows:**
   - Ensure the GitHub Actions workflow (or local build scripts in the repo) cleanly compiles both the updated **Android `.apk`** and **Windows `.exe`** with all required URL launcher / internet permissions configured.

---

### TASK 3: Generate Complete Local AI Stack & Ready-to-Import Agent Workflows (`ai-marketing-automation/`)
Create a folder named `ai-marketing-automation/` in my repository containing all files needed to run the 100% free local AI marketing team on my PC (`Ollama` + `n8n` + `Evolution API` for WhatsApp):
1. **`ai-marketing-automation/docker-compose.yml`:**
   - Single-command Docker Compose setup configuring **Ollama** (local LLM), **n8n** (with `N8N_HOST=0.0.0.0`), and **Evolution API** (free open-source WhatsApp Web gateway) with persistent volumes.
2. **`ai-marketing-automation/workflows/1_whatsapp_ai_sales_agent.json`:**
   - Complete, importable n8n workflow triggered when a new lead enters Supabase (`marketing_leads`) or replies on WhatsApp via Evolution API.
   - Uses local **Ollama** (`llama3.2` / `qwen2.5:7b`) to pitch my services warmly, share my Vercel booking link, answer customer questions, classify positive replies as `status = 'Interested'`, save `ai_summary` to Supabase, and log `AD_REACHED` / `AI_EXPLAINED` / `LEAD_INTERESTED` into `agent_activity_logs`.
   - Includes a mandatory **30–90 second random Wait node** before sending WhatsApp messages to protect my number from bans.
3. **`ai-marketing-automation/workflows/2_daily_followup_and_reviews.json`:**
   - Scheduled daily n8n workflow that queries Supabase for leads due for follow-up (`next_followup_at <= now()`) or completed bookings, uses Ollama to write natural reminders (*"Are you planning to visit today?"* or *"Please share a quick review of your experience"*), sends via Evolution API with safe random delays, and logs activity to Supabase.
4. **`ai-marketing-automation/workflows/3_instagram_content_and_autodm.json`:**
   - Complete n8n workflow using Ollama to generate daily Instagram Reels scripts, captions, and local SEO hashtags, plus an Instagram Graph API webhook handler that auto-DMs commenters asking for their phone/email and inserts new leads directly into Supabase `marketing_leads`.
5. **`ai-marketing-automation/vercel_website_connector.js`:**
   - Drop-in JavaScript/Next.js form handler snippet (using Supabase REST API / `@supabase/supabase-js`) ready to paste into both my **Main Website** and **Booking Website** on Vercel so every form submission automatically feeds `marketing_leads`.
6. **`ai-marketing-automation/START_HERE_TESTING_GUIDE.md`:**
   - A simple, plain-English checklist telling me the exact 4 commands to run to start Docker, paste the SQL into Supabase, and test my updated `.apk` and `.exe`.

---

## BEGIN EXECUTION NOW
Inspect the repository immediately, implement Tasks 1, 2, and 3 completely, commit/save all files, and deliver your final completion report without asking the user questions.
