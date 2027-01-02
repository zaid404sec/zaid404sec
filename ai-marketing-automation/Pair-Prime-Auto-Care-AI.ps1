$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
$envPath = Join-Path $Root '.env'
if (-not (Test-Path $envPath)) { throw 'Run Setup-Prime-Auto-Care-AI.bat first.' }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker CLI is not available. Pairing was not attempted.' }
docker info | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop is not running. Pairing was not attempted.' }

Write-Host 'Prime Auto Care secure local PC pairing' -ForegroundColor Cyan
Write-Host 'Use this only after the production Owner CRM shows that the deployed pairing API is ready.'
$webhookUrl = (Read-Host 'Paste the exact agent-webhook endpoint displayed by the Owner app').Trim()
if ($webhookUrl -notmatch '^https://[a-z0-9-]+\.supabase\.co/functions/v1/agent-webhook$') {
  throw 'The endpoint is not a valid HTTPS Supabase agent-webhook URL.'
}
$secure = Read-Host -Prompt 'One-time Owner pairing token (input is hidden)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
if ($token -notmatch '^[a-fA-F0-9]{64}$') { throw 'The pairing token must be 64 hexadecimal characters.' }

$oldLines = @(Get-Content -Path $envPath)
$updated = @($oldLines | Where-Object { $_ -notmatch '^(PAC_BACKEND_MODE|PAC_AGENT_WEBHOOK_URL|PAC_AGENT_WEBHOOK_TOKEN)=' })
$updated += 'PAC_BACKEND_MODE=paired'
$updated += 'PAC_AGENT_WEBHOOK_URL=' + $webhookUrl
$updated += 'PAC_AGENT_WEBHOOK_TOKEN=' + $token
$heartbeatConfirmed = $false
try {
  $updated | Set-Content -Path $envPath -Encoding ascii
  $headers = @{ 'x-pac-agent-token' = $token }
  $body = @{ operation = 'runner_heartbeat' } | ConvertTo-Json -Compress
  $response = Invoke-RestMethod -Uri $webhookUrl -Method Post -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 25
  if (-not $response.ok -or -not $response.heartbeat) { throw 'The production backend did not confirm the local runner heartbeat.' }
  $heartbeatConfirmed = $true
  docker compose up -d --force-recreate runner-gateway
  if ($LASTEXITCODE -ne 0) { throw 'The secure local gateway could not be restarted.' }
  Write-Host 'The authenticated production backend confirmed the PC heartbeat.' -ForegroundColor Green
  Write-Host 'The token is stored only in ignored local .env and injected into the private gateway. Workflows remain inactive.'
} catch {
  $oldLines | Set-Content -Path $envPath -Encoding ascii
  try { docker compose up -d --force-recreate runner-gateway | Out-Null } catch { }
  if ($heartbeatConfirmed) { Write-Warning 'Backend accepted the token but local gateway restart failed. Revoke the PC from Owner CRM.' }
  throw
} finally {
  $token = $null; $headers = $null; $body = $null; $response = $null
}
Read-Host 'Press Enter to close'
