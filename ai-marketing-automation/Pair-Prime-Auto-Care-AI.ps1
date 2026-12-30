$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
$envPath = Join-Path $Root '.env'

if (-not (Test-Path $envPath)) {
  throw 'Run Setup-Prime-Auto-Care-AI.bat first so the local configuration file exists.'
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw 'Docker Desktop is not installed. Do not continue pairing until local setup is complete.'
}
docker info | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Docker Desktop is not running. Start Docker Desktop and retry.'
}

$lines = @(Get-Content -Path $envPath)
$webhookLine = $lines | Where-Object { $_ -match '^PAC_AGENT_WEBHOOK_URL=' } | Select-Object -First 1
if (-not $webhookLine) {
  throw 'The local backend URL is missing. Run the setup wizard again.'
}
$webhookUrl = $webhookLine.Substring('PAC_AGENT_WEBHOOK_URL='.Length).Trim()
if ($webhookUrl -notmatch '^https://[a-z0-9-]+\.supabase\.co/functions/v1/agent-webhook$') {
  throw 'The configured backend URL is not a valid HTTPS Supabase agent-webhook endpoint.'
}
if ($webhookUrl -notmatch '^https://yhoontzxjndajxxyljxa\.supabase\.co/functions/v1/agent-webhook$') {
  throw 'This package is configured for isolated staging only (staging-only) environment. Production pairing is blocked until the Owner approves the production release.'
}

Write-Host 'Prime Auto Care secure local PC pairing' -ForegroundColor Cyan
Write-Host 'Create a one-time pairing token in the Owner-only AI Marketing & CRM screen, then enter it below.'
$secure = Read-Host -Prompt 'One-time Owner pairing token (input is hidden)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
}
finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $secure.Dispose()
}
if ($token -notmatch '^[a-fA-F0-9]{64}$') {
  throw 'The pairing token format is invalid. Create a fresh token in the Owner app and retry.'
}

$oldLines = @($lines)
$updated = @($lines | Where-Object { $_ -notmatch '^PAC_AGENT_WEBHOOK_TOKEN=' })
$updated += 'PAC_AGENT_WEBHOOK_TOKEN=' + $token
$heartbeatConfirmed = $false
try {
  $updated | Set-Content -Path $envPath -Encoding ascii

  $headers = @{ 'x-pac-agent-token' = $token }
  $body = @{ operation = 'runner_heartbeat' } | ConvertTo-Json -Compress
  $response = Invoke-RestMethod -Uri $webhookUrl -Method Post -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 25
  if (-not $response.ok -or -not $response.heartbeat) {
    throw 'The backend did not confirm the local runner heartbeat.'
  }
  $heartbeatConfirmed = $true

  docker compose up -d --force-recreate runner-gateway
  if ($LASTEXITCODE -ne 0) {
    throw 'The secure local gateway could not be restarted.'
  }

  Write-Host 'This Windows PC is paired successfully. The token is stored only in the ignored local .env file and injected into the private gateway container.' -ForegroundColor Green
  Write-Host 'All workflows remain inactive. No WhatsApp, SMS, email or Instagram messages were sent.'
}
catch {
  $oldLines | Set-Content -Path $envPath -Encoding ascii
  try { docker compose up -d --force-recreate runner-gateway | Out-Null } catch { }
  if ($heartbeatConfirmed) {
    Write-Warning 'The backend accepted this pairing token, but local gateway startup failed. Revoke this PC pairing in the Owner CRM before creating another token.'
  }
  throw
}
finally {
  $token = $null
  $headers = $null
  $body = $null
  $response = $null
}
Read-Host 'Press Enter to close'
