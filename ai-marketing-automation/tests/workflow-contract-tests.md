# Local AI automation contract tests — required before enabling workflows

These are acceptance tests, not evidence that the production integration has passed.

## Windows runtime
- [ ] Windows 10 22H2+/Windows 11 x64 check completes without admin elevation.
- [ ] Check script reports RAM, CPU, GPU, disk, WSL/virtualization, Docker, Ollama and port conflicts.
- [ ] Setup refuses to continue when Docker engine or Ollama API is unavailable.
- [ ] Setup generates unique local Postgres and n8n encryption secrets; no secret is committed.
- [ ] Model download requires explicit Owner confirmation.
- [ ] n8n is reachable only through 127.0.0.1:5678; no public bind or router port.
- [ ] n8n data and Postgres volume survive stop/start and Windows restart.
- [ ] Stop does not use docker compose down -v and does not delete volumes.
- [ ] Backup can be restored into an isolated local instance and verified by SHA-256.

## Supabase / security
- [ ] Additive migration is tested against a disposable database with the actual prerequisite schema.
- [ ] Owner can read/update only the correct workspace's leads; anon/member/staff cannot.
- [ ] Activity log browser writes are denied; only trusted server code can insert.
- [ ] Public lead capture rejects invalid origin, invalid Turnstile proof, invalid source and abusive request rate.
- [ ] Repeated website submission resolves to one workspace-scoped lead.
- [ ] Local runner pairing is Owner-authenticated, one-time, revocable and stores only a hash.
- [ ] No Supabase service-role key is present in n8n, APK, EXE, website or source archive.

## Workflow A — lead intake
- [ ] One staging lead is read only through the restricted gateway.
- [ ] Ollama creates a fact-bounded classification/summary.
- [ ] The summary is saved once; repeated workflow execution is idempotent.
- [ ] The activity row is recorded as an actual workflow event.
- [ ] No message is sent and no lead is marked reached/explained solely because a draft exists.

## Workflow B — content drafting and approval
- [ ] Draft includes platform, objective, audience, language and proposed time.
- [ ] Prices/services are drawn only from approved business data.
- [ ] Content edits invalidate prior approval.
- [ ] Draft is persisted and visible to the Owner; no publishing occurs before explicit approval.

## Pause / resume
- [ ] Stop n8n; staging jobs remain queued and heartbeat becomes offline after timeout.
- [ ] Restart n8n; exactly one worker resumes each eligible job.
- [ ] Retry/dead-letter behavior is tested without duplicate sends.

## Release
- [ ] Supabase migration and functions deployed only after Owner approval and verified backup.
- [ ] Android and Windows dashboard live queries match independent server-side counts.
- [ ] Real Android/Windows Owner sessions pass the same lead + activity + draft scenario.
- [ ] Provider send tests use an approved internal test recipient only.
