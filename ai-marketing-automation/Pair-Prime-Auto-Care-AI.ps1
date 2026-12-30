$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
if (-not (Test-Path '.env')) { throw 'Run Setup-Prime-Auto-Care-AI.bat first so the local configuration file exists.' }
Write-Host 'Prime Auto Care secure local PC pairing' -ForegroundColor Cyan
Write-Host 'Create a one-time pairing token in the Owner-only AI Marketing & CRM screen, then paste it below.'
$secure = Read-Host 'One-time Owner pairing token (input is hidden)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
if ($token -notmatch '^[a-fA-F0-9]{64}$') { throw 'The pairing token format is invalid. Create a fresh token in the Owner app and retry.' }

$lines = @(Get-Content '.env')
$oldLine = $lines | Where-Object { $_ -match '^PAC_AGENT_WEBHOOK_TOKEN=' } | Select-Object -First 1
$oldLines = @($lines)
$updated = @($lines | Where-Object { $_ -notmatch '^PAC_AGENT_WEBHOOK_TOKEN=' })
$updated += 'PAC_AGENT_WEBHOOK_TOKEN=' + $token
$updated | Set-Content -Path '.env' -Encoding ascii

$webhookLine = $lines | Where-Object { $_ -match '^PAC_AGENT_WEBHOOK_URL=' } | Select-Object -First 1
$webhookUrl = 'https://yhoontzxjndajxxyljxa.supabase.co/functions/v1/agent-webhook'
if ($webhookLine) { $webhookUrl = $webhookLine.Substring('PAC_AGENT_WEBHOOK_URL='.Length).Trim() }
if ($webhookUrl -notmatch '^https://yhoontzxjndajxxyljxa\\.supabase\\.co/functions/v1/agent-webhook
  $headers = @{ 'x-pac-agent-token' = $token }
  $body = @{ operation = 'runner_heartbeat' } | ConvertTo-Json -Compress
  $response = Invoke-RestMethod -Uri $webhookUrl -Method Post -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 25
  if (-not $response.ok -or -not $response.heartbeat) { throw 'The backend did not confirm the local runner heartbeat.' }
  docker compose up -d --force-recreate runner-gateway
  if ($LASTEXITCODE -ne 0) { throw 'The secure local gateway could not be restarted.' }
  Write-Host 'This Windows PC is paired successfully. The token is stored only in the ignored local .env file and injected into the private gateway container.' -ForegroundColor Green
  Write-Host 'All workflows remain inactive. No WhatsApp, SMS, email or Instagram messages were sent.'
} catch {
  $rollback = @($oldLines | Where-Object { $_ -notmatch '^PAC_AGENT_WEBHOOK_TOKEN=' })
  if ($oldLine) { $rollback += $oldLine }
  $rollback | Set-Content -Path '.env' -Encoding ascii
  docker compose up -d --force-recreate runner-gateway | Out-Null
  throw
}
Read-Host 'Press Enter to close'
) { throw 'This setup is staging-only. Production pairing is blocked until the Owner approves a separate release.' }
try {
  $headers = @{ 'x-pac-agent-token' = $token }
  $body = @{ operation = 'runner_heartbeat' } | ConvertTo-Json -Compress
  $response = Invoke-RestMethod -Uri $webhookUrl -Method Post -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 25
  if (-not $response.ok -or -not $response.heartbeat) { throw 'The backend did not confirm the local runner heartbeat.' }
  docker compose up -d --force-recreate runner-gateway
  if ($LASTEXITCODE -ne 0) { throw 'The secure local gateway could not be restarted.' }
  Write-Host 'This Windows PC is paired successfully. The token is stored only in the ignored local .env file and injected into the private gateway container.' -ForegroundColor Green
  Write-Host 'All workflows remain inactive. No WhatsApp, SMS, email or Instagram messages were sent.'
} catch {
  $rollback = @($oldLines | Where-Object { $_ -notmatch '^PAC_AGENT_WEBHOOK_TOKEN=' })
  if ($oldLine) { $rollback += $oldLine }
  $rollback | Set-Content -Path '.env' -Encoding ascii
  docker compose up -d --force-recreate runner-gateway | Out-Null
  throw
}
Read-Host 'Press Enter to close'
