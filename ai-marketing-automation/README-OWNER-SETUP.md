# Prime Auto Care — Windows Local AI Setup (Owner Guide)

## What this installs

**Safety default:** this package is pinned to the isolated NOVA staging Supabase project. It does not connect to the production Supabase project. Production pairing/deployment is blocked in this setup until the Owner approves a separate release.
Your Android APK and Windows app remain the dashboards. Supabase remains the shared online database. Docker runs n8n on this PC; Ollama is installed natively on Windows. The phone never connects to PC localhost. When this PC is off, local drafting stops; hosted website enquiries must remain in Supabase and wait for the runner.

## Before you start
1. Run **Check-Prime-Auto-Care-PC.ps1**. It reports Windows, RAM, disk, CPU, GPU, Docker, Ollama and port status.
2. Install Docker Desktop only from https://www.docker.com/products/docker-desktop/ and follow https://docs.docker.com/desktop/setup/install/windows-install/. Start Docker Desktop and wait for the engine to say Running.
3. Install Ollama only from https://ollama.com/download/windows. Start Ollama.
4. Check Docker Desktop business licensing before use. The applicable terms may require a paid subscription depending on business size/revenue.

## Setup
1. Extract this folder to a stable path such as C:\PrimeAutoCare-AI.
2. Double-click **Setup-Prime-Auto-Care-AI.bat**. The matching PowerShell script runs automatically.
3. The setup checks Docker and Ollama, creates local-only passwords, validates Compose, starts n8n/Postgres plus a private internal runner gateway, waits for n8n and imports the included inactive workflow templates once. Re-running setup preserves existing n8n workflow edits.
4. If no Ollama model exists, it recommends a starter model using RAM, reported GPU memory and free disk. It shows an estimated download size and downloads only after you type YES.
5. Open http://localhost:5678 on this PC only and create the first n8n Owner account. The setup imports all three workflow templates but leaves them inactive.

## Pair the Windows PC
1. After the Owner-approved CRM backend and pairing function have been deployed, open AI Marketing & CRM in the Owner app and choose **Create PC pairing token**.
2. On this Windows PC, double-click **Pair-Prime-Auto-Care-AI.bat** and paste the one-time token. Input is hidden; the script verifies it with the backend before restarting the private gateway.
3. The token is saved only in the ignored local `.env` file. Only the internal gateway receives it; it is not placed in workflow JSON or exposed to the n8n editor. The Owner can revoke or rotate it from the CRM screen.
4. If the pairing function has not been deployed yet, skip pairing. Local n8n/Ollama setup can be installed later, but CRM integration will remain unavailable.

## Daily buttons
- PC check: double-click Check-Prime-Auto-Care-PC.bat
- Start: double-click Start-Prime-Auto-Care-AI.bat
- Stop: double-click Stop-Prime-Auto-Care-AI.bat (keeps persistent data)
- Status: double-click Status-Prime-Auto-Care-AI.bat
- Diagnose: double-click Diagnose-Prime-Auto-Care-AI.bat
- Pair / rotate: double-click Pair-Prime-Auto-Care-AI.bat
- Backup: double-click Backup-Prime-Auto-Care-AI.bat
- Restore: double-click Restore-Prime-Auto-Care-AI.bat and provide the encrypted .pacbackup file path

## Encrypted backup and restore
- Backup creates a PostgreSQL dump, n8n configuration copy and local .env snapshot, then packages and encrypts them with AES-256-CBC plus HMAC-SHA256 using a password you choose.
- Only the encrypted .pacbackup file remains in the backups folder; plaintext staging files are deleted automatically.
- Restore verifies the backup authentication tag and every manifest SHA-256 before asking for the exact word RESTORE. It restores the database/configuration and leaves all containers stopped.
- Keep the backup file and password in separate secure locations. Restore may replace local n8n workflows and credentials; create a fresh encrypted backup before restoring whenever the current PC is still usable.

## Security
- n8n is bound to 127.0.0.1; do not expose port 5678 publicly or through router forwarding. The runner gateway has no published host port and is reachable only on the private Docker network.
- Ollama is native to Windows; the n8n container reaches it through host.docker.internal.
- Local .env is generated on this PC and ignored by Git. Never email or upload it.
- Never put a Supabase service-role key, Meta token, signing key or worker secret in this package.
- The local backend worker is deliberately not activated by this setup alone. The secure Owner pairing gateway source exists, but the staging marketing schema and Edge Functions are not deployed yet. The production database is not touched by this package. Imported workflows remain inactive; WhatsApp and Instagram sending nodes are disabled. No Evolution/Baileys sender is included.
- First acceptance test must use a test lead and stop at an AI draft awaiting Owner approval.

## Honest limitations at this checkpoint
This package contains the local n8n/Ollama runtime, private token gateway, Owner pairing UI/function source and three inactive workflow templates. It is not yet an end-to-end production integration: the live Supabase marketing tables and local-runner pair table are absent, the public lead-capture, agent webhook and pairing Edge Functions are not deployed, and no isolated database/RLS test or real Windows end-to-end test has passed. Do not treat a running n8n container as proof of working marketing automation.
