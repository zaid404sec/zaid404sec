# Prime Auto Care — Windows Local AI Setup (Owner Guide)

## What this installs
Your Android APK and Windows app remain the dashboards. Supabase remains the shared online database. Docker runs n8n on this PC; Ollama is installed natively on Windows. The phone never connects to PC localhost. When this PC is off, local drafting stops; hosted website enquiries must remain in Supabase and wait for the runner.

## Before you start
1. Run **Check-Prime-Auto-Care-PC.ps1**. It reports Windows, RAM, disk, CPU, GPU, Docker, Ollama and port status.
2. Install Docker Desktop only from https://www.docker.com/products/docker-desktop/ and follow https://docs.docker.com/desktop/setup/install/windows-install/. Start Docker Desktop and wait for the engine to say Running.
3. Install Ollama only from https://ollama.com/download/windows. Start Ollama.
4. Check Docker Desktop business licensing before use. The applicable terms may require a paid subscription depending on business size/revenue.

## Setup
1. Extract this folder to a stable path such as C:\PrimeAutoCare-AI.
2. Double-click **Setup-Prime-Auto-Care-AI.bat**. The matching PowerShell script runs automatically.
3. The setup checks Docker and Ollama, creates local-only passwords, validates Compose, starts n8n/Postgres, waits for the n8n health endpoint and imports the included inactive workflow templates once. Re-running setup preserves existing n8n workflow edits.
4. If no Ollama model exists, it suggests a small model based on installed RAM. It downloads only after you type YES. Model size is shown by Ollama during pull.
5. Open http://localhost:5678 on this PC only and create the first n8n Owner account.

## Daily buttons
- PC check: double-click Check-Prime-Auto-Care-PC.bat
- Start: double-click Start-Prime-Auto-Care-AI.bat
- Stop: double-click Stop-Prime-Auto-Care-AI.bat (keeps persistent data)
- Status: double-click Status-Prime-Auto-Care-AI.bat
- Diagnose: double-click Diagnose-Prime-Auto-Care-AI.bat
- Backup: double-click Backup-Prime-Auto-Care-AI.bat

## Security
- n8n is bound to 127.0.0.1; do not expose port 5678 publicly or through router forwarding.
- Ollama is native to Windows; the n8n container reaches it through host.docker.internal.
- Local .env is generated on this PC and ignored by Git. Never email or upload it.
- Never put a Supabase service-role key, Meta token, signing key or worker secret in this package.
- The local backend worker is deliberately not activated by this setup alone. The secure Owner pairing gateway and live marketing schema/function deployment are still required before workflows can read/write leads. Imported workflows remain inactive; WhatsApp and Instagram sending nodes are disabled. No Evolution/Baileys sender is included.
- First acceptance test must use a test lead and stop at an AI draft awaiting Owner approval.

## Honest limitations at this checkpoint
This package installs the local n8n/Ollama runtime foundation. It is not yet the completed marketing integration: the live Supabase marketing tables are absent, the public lead-capture Edge Function and agent webhook are not deployed, and the secure local-runner pairing/approval path must be completed and tested. Do not treat a running n8n container as proof of working marketing automation.
